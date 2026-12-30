import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import puppeteer from 'puppeteer'

// All backend traffic is intercepted. This test never changes a real cart or creates an order.
const base = process.argv[2] || 'http://127.0.0.1:5175'
const output = resolve('.tmp/commerce-check')
await mkdir(output, { recursive: true })
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const errors = []
const mutations = []
const customerRequests = []
let changedCart = false
const payload = { product_id: '101', qty: 2, config_options: { cycle: 1, configoption: { 1: 4 } }, customfield: {}, self_defined_field: {} }
const moduleHtml = `<!doctype html><html><head><meta charset="UTF-8"></head><body><div class="goods"><div class="template" style="display:block;padding:20px;height:auto"><h2>香港云服务器</h2><label for="module-memory">内存</label><select id="module-memory"><option>4 GB</option><option>8 GB</option></select><p>2 核 CPU · SSD 云硬盘</p><div style="height:280px">按月计费 ¥60.00</div></div></div><script>document.querySelector('.template').__vue__={};window.addEventListener('message',e=>{if(e.data?.type!=='iframeBuy')return;if(document.querySelector('select').value==='8 GB'){if(!document.querySelector('.el-form-item__error')){const error=document.createElement('div');error.className='el-form-item__error';error.textContent='Choose a supported configuration';document.querySelector('.template').append(error)}return}document.querySelector('.el-form-item__error')?.remove();window.parent.postMessage({type:'iframeBuy',params:${JSON.stringify(payload)},price:60},location.origin)});</script></body></html>`
try {
    const page = await browser.newPage()
    page.on('pageerror', error => errors.push(error.message))
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        const reply = (data, status = 200) => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, data, msg: 'Fixture response' }) })
        if (['/src/views/header/index.js', '/src/views/footer/index.js'].includes(url.pathname)) return request.respond({ status: 200, contentType: 'application/javascript', body: '' })
        if (url.pathname.startsWith('/src/utils/jwtVerifier')) return request.respond({ status: 200, contentType: 'application/javascript', body: 'export default {install(){}}' })
        if (url.pathname === '/cart/goods_iframe.htm') return request.respond({ status: 200, contentType: 'text/html', body: moduleHtml })
        if (!url.pathname.startsWith('/console/')) return request.continue()
        if (request.method() !== 'GET') mutations.push({ path: url.pathname, method: request.method(), body: JSON.parse(request.postData() || '{}') })
        const path = url.pathname.replace('/console/v1', '')
        if (request.headers().authorization === 'Bearer fixture-customer') customerRequests.push(path)
        if (path === '/common') return reply({ currency_prefix: '¥', currency_code: 'CNY', cart_change_product: 1, custom_fields: { before_settle: 0 } })
        if (path === '/product/101') return reply({ product: { id: 101, name: '香港云服务器', product_group_id_first: 1, product_group_id_second: 2 } })
        if (path === '/product/group/second') return reply({ list: [{ id: 2, name: '香港云服务器', type: '' }] })
        if (path === '/product') return reply({ list: [{ id: 101, name: '香港云服务器', price: '30.00' }], count: 1 })
        if (path === '/cart') return reply(request.method() === 'GET' ? { list: [{}, {}, {}, changedCart ? { ...payload, product_id: '999' } : payload] } : {})
        if (path === '/cart/3') return reply({})
        if (path === '/product/101/config_option') return reply({ price: '60.00', price_total: '60.00', billing_cycle: '月', preview: [{ name: '内存', value: '4 GB' }] })
        return reply({}, 404)
    })
    await page.setViewport({ width: 1440, height: 1000 })
    await page.goto(`${base}/goods.html?id=101`, { waitUntil: 'networkidle0' })
    await page.waitForFunction(() => !document.querySelector('.product-configuration__actions .arco-btn')?.disabled)
    const clickText = text => page.evaluate(label => { const button = [...document.querySelectorAll('button')].find(node => node.textContent.trim() === label); if (!button) throw new Error(`Missing button: ${label}`); button.click() }, text)
    await clickText('切换商品')
    const search = '.product-switcher input.arco-input'
    await page.waitForSelector('.arco-drawer a[href*="goods.html"]', { visible: true })
    await page.type(search, '  cloud  ')
    const searchResult = page.waitForResponse(response => new URL(response.url()).pathname === '/console/v1/product', { timeout: 5000 })
    await page.keyboard.press('Enter')
    assert.equal(new URL((await searchResult).url()).searchParams.get('keywords'), 'cloud')
    await page.keyboard.press('Escape')
    await page.waitForSelector(search, { hidden: true })
    await page.evaluate(() => window.postMessage({ type: 'iframeBuy', params: { product_id: 999, qty: 1, config_options: {} } }, location.origin))
    assert.equal(mutations.length, 0, 'Unrelated messages must not write a cart')
    const frame = page.frames().find(frame => frame.url().includes('/cart/goods_iframe.htm'))
    assert.ok(frame)
    assert.equal(new URL(frame.url()).searchParams.has('config'), false, 'New purchases must use module defaults, never config={}')
    const initialHeight = await page.$eval('.module-configuration iframe', node => node.clientHeight)
    await page.waitForFunction(() => document.querySelector('.module-configuration iframe')?.clientHeight < 1200)
    assert.ok(initialHeight < 1200, 'Iframe height must remain tied to content')
    await clickText('加入购物车')
    await page.waitForSelector('.arco-modal')
    assert.equal(mutations.length, 1)
    assert.equal(mutations[0].path, '/console/v1/cart')
    assert.deepEqual(mutations[0].body, payload)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.arco-modal', { hidden: true })
    await frame.select('#module-memory', '8 GB')
    await clickText('加入购物车')
    await page.waitForFunction(() => document.querySelector('.product-configuration__footer .arco-alert')?.textContent.includes('请检查'))
    assert.equal(await frame.$eval('#module-memory', node => node.value), '8 GB', 'Invalid forms must preserve entered configuration')
    assert.equal(mutations.length, 1)
    await frame.select('#module-memory', '4 GB')
    await page.screenshot({ path: `${output}/goods-desktop.png`, fullPage: true })

    await page.setViewport({ width: 390, height: 844 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.evaluate(() => localStorage.setItem('arco-locale', 'en-US'))
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForFunction(() => !document.querySelector('.product-configuration__actions .arco-btn')?.disabled)
    assert.equal(await page.evaluate(() => localStorage.getItem('lang')), 'en-us', 'The legacy module must use the current locale')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    await page.screenshot({ path: `${output}/goods-mobile-en.png`, fullPage: true })
    await page.evaluate(() => {
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
            if (this === sessionStorage && key.startsWith('heziplus.checkout.')) throw new Error('Fixture unavailable')
            return set.call(this, key, value)
        }
    })
    await clickText('Buy now')
    await page.waitForFunction(() => location.pathname === '/settlement.html')
    const saved = await page.evaluate(async () => {
        const { readCheckout, checkoutReference } = await import('/src/views/commerce/checkout-storage.js')
        return readCheckout(checkoutReference()).product_information
    })
    assert.equal(saved.product_id, payload.product_id)
    assert.deepEqual(saved.config_options, payload.config_options)

    await page.evaluate(value => { localStorage.setItem('arco-locale', 'zh-CN'); sessionStorage.setItem('product_information', JSON.stringify(value)) }, { ...payload, position: 3 })
    await page.goto(`${base}/goods.html?id=101&change=true`, { waitUntil: 'networkidle0' })
    await page.waitForFunction(() => !document.querySelector('.product-configuration__actions .arco-btn')?.disabled)
    changedCart = true
    await clickText('保存配置')
    await page.waitForFunction(() => document.querySelector('.product-configuration__footer .arco-alert')?.textContent.includes('购物车中的商品已发生变化'))
    assert.equal(mutations.some(item => item.method === 'PUT'), false, 'Changed cart positions must never be overwritten')
    changedCart = false
    await clickText('保存配置')
    await page.waitForFunction(() => location.pathname === '/shoppingCar.html')
    const update = mutations.find(item => item.method === 'PUT' && item.path === '/console/v1/cart/3')
    assert.ok(update)
    assert.equal(update.body.position, 3)

    await page.goto(`${base}/goods_iframe.html?id=101&iframe_token=ignored-top-level&admin_order_mobile=1`, { waitUntil: 'networkidle0' })
    await page.waitForFunction(() => document.querySelector('.module-configuration iframe')?.style.visibility === 'visible')
    assert.equal(await page.$('.commerce-heading'), null)
    assert.equal(await page.$('.product-configuration__footer'), null)
    assert.equal(await page.$eval('.module-configuration iframe', node => {
        const query = new URL(node.src).searchParams
        return query.has('iframe_token') || query.has('admin_order_mobile')
    }), false, 'A top-level product frame never accepts admin credentials')
    const cachedCommon = await page.evaluate(() => localStorage.getItem('heziplus.product-common.v1'))
    await page.evaluate(() => {
        localStorage.setItem('jwt', 'fixture-signed-in-user')
        sessionStorage.setItem('product_information', JSON.stringify({ product_id: '101', qty: 1, config_options: { unrelated: true } }))
        const frame = document.createElement('iframe')
        frame.id = 'admin-order-fixture'
        frame.src = '/goods_iframe.html?id=101&admin_order_mobile=1&iframe_token=fixture-customer&unrelated=ignored'
        document.body.append(frame)
    })
    await page.waitForFunction(() => {
        const outer = document.querySelector('#admin-order-fixture')
        return outer.contentDocument.querySelector('.module-configuration iframe')?.style.visibility === 'visible'
    })
    const admin = page.frames().find(frame => frame.url().includes('goods_iframe.html?id=101&admin_order_mobile=1'))
    assert.ok(await admin.$('.commerce-page.is-embedded'), 'Admin orders retain the HeziPlus shell')
    const native = new URL(admin.childFrames()[0].url())
    assert.equal(native.pathname, '/cart/goods_iframe.htm')
    assert.deepEqual(Object.fromEntries(native.searchParams), { id: '101', admin_order_mobile: '1', iframe_token: 'fixture-customer' })
    const customerQuote = await page.evaluate(() => new Promise(resolve => {
        const outer = document.querySelector('#admin-order-fixture').contentWindow
        function onQuote(event) {
            if (event.source === outer && event.data.type === 'iframeBuy') {
                window.removeEventListener('message', onQuote)
                resolve(event.data)
            }
        }
        window.addEventListener('message', onQuote)
        outer.postMessage({ type: 'iframeBuy' }, location.origin)
    }))
    assert.deepEqual(customerQuote.params, payload)
    assert.equal(Number(customerQuote.price), 60)
    assert.deepEqual(customerRequests.sort(), ['/common', '/product/101', '/product/101/config_option'])
    assert.equal(await page.evaluate(() => localStorage.getItem('jwt')), 'fixture-signed-in-user')
    assert.equal(await page.evaluate(() => localStorage.getItem('heziplus.product-common.v1')), cachedCommon)
    assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem('product_information')).config_options.unrelated), true)
    await admin.goto(`${base}/goods_iframe.html?id=101&iframe_token=fixture-customer`, { waitUntil: 'networkidle0' })
    await admin.waitForSelector('.module-configuration iframe')
    assert.equal(new URL(admin.childFrames()[0].url()).searchParams.has('admin_order_mobile'), false)
    await page.evaluate(() => {
        sessionStorage.removeItem('product_information')
        localStorage.removeItem('jwt')
    })
    await page.goto(`${base}/index_iframe.html?id=101`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.commerce-heading')
    assert.ok(await page.$('.product-configuration__footer'))
    await page.goto(`${base}/goods.html`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.arco-empty')
    assert.equal(await page.$('.module-configuration iframe'), null)
    assert.deepEqual(errors, [])
    console.log(JSON.stringify({ passed: ['configuration bridge / defaults', 'unrelated message ignored', 'add to cart payload', 'modal Escape', 'invalid form preserves configuration', 'content height', 'mobile English / reduced motion', 'legacy locale sync', 'buy to native checkout', 'changed cart position blocked', 'edit raw cart position', 'both configuration containers', 'admin iframe uses scoped customer for product, settings and quote', 'mobile and legacy admin iframe preserve theme', 'missing product'], mutations: mutations.length, runtimeErrors: errors, screenshots: output }, null, 2))
} finally { await browser.close() }
