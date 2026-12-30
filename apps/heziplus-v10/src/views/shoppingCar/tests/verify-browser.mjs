import puppeteer from 'puppeteer'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// All backend calls and the original module iframe are isolated fixtures.
const base = (process.argv[2] || 'http://127.0.0.1:5175').replace(/\/$/, '')
const output = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../.tmp/cart-check')
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const page = await browser.newPage()
const failures = []
const writes = []
const iframeUrls = []
let failCart = false
let beforeSettle = 0
const productDescriptions = {
    11: `<body>[{"theme":2,&nbsp;"toConfigure":[{"title":"Backend configuration",&#160;"value":"Fiber uplink"}]}]</body>`,
    12: '<p><strong onclick="window.cartDescriptionExecuted = true">Backend HTML details</strong> <a href="javascript:window.cartDescriptionExecuted=true">Details link</a></p><script>window.cartDescriptionExecuted = true</script>',
}
const quotePreviews = {
    11: {
        preview: [
            { name: 'CPU', value: '<strong>2 cores</strong><br><span onmouseover="window.cartPreviewExecuted = true">Burst mode</span>', price: 100 },
            [{ name: 'OS', value: ['<b>Debian 12</b>', 'UEFI'], price: 0 }],
            '<em>Managed service</em><script>window.cartPreviewExecuted = true</script>',
        ],
        other: { son_previews: [[{ name: 'Child memory', value: '4 GB', price: '7.50' }]] },
        sub_host: [{ preview: JSON.stringify([{ name: 'Child bandwidth', value: '10 Gbps', price: '12.25' }]) }],
    },
    12: {
        preview: '<style>.item { color: rgb(12, 45, 78) }</style><div class="Hui-toConfigure"><div class="Hui-titleIcon"><span class="item">Region</span><p>Hong Kong</p></div></div>',
        sub_host: [
            { preview: `<body>${JSON.stringify([{ name: 'Wrapped preview', value: 'Hong Kong', price: '3.25' }])}</body>` },
            { preview: await readFile(new URL('../../goodsList/tests/server-config.fixture.html', import.meta.url), 'utf8') },
        ],
    },
    13: { preview: { 0: { name: 'Indexed memory', value: '8 GB', price: '4.50' }, 2: { name: 'Indexed storage', value: 'SSD' } } },
}
const seed = () => [
    { product_id: 90, name: 'Domain hidden', qty: 1, customfield: { is_domain: 1 } },
    { product_id: 11, name: 'Alpha cloud', description: productDescriptions[11], qty: 1, stock_control: 1, stock_qty: 5, config_options: { cpu: 2 }, customfield: { product_related_limit: { related: [12] } } },
    { product_id: 12, name: 'Beta network', description: productDescriptions[12], qty: 1, stock_control: 1, stock_qty: 5, config_options: { region: 'HK' }, customfield: {} },
    { product_id: 13, name: 'Out of stock', qty: 1, stock_control: 1, stock_qty: 0, customfield: {} },
    { product_id: 14, name: 'Unavailable product', qty: 1, customfield: {} },
]
let cart = seed()
page.on('pageerror', error => failures.push(error.message))
await page.evaluateOnNewDocument(() => {
    localStorage.setItem('jwt', 'cart-test')
    if (!localStorage.getItem('arco-locale')) localStorage.setItem('arco-locale', 'en-US')
})
let batchCount = 0
await page.setRequestInterception(true)
page.on('request', async request => {
    const url = new URL(request.url())
    const method = request.method()
    const respond = body => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
    if (['/src/views/header/index.js', '/src/views/footer/index.js'].includes(url.pathname)) return request.respond({ status: 200, contentType: 'application/javascript', body: '' })
    if (url.pathname === '/cart/shoppingCar.htm') return request.respond({ status: 200, contentType: 'text/html', body: `<script id="addons_js" addons_js='[{"name":"PromoCode"},{"name":"EventPromotion"}]'></script>` })
    if (url.pathname === '/clientarea.html') return request.respond({ status: 200, contentType: 'text/html', body: '<p>Navigation target</p>' })
    if (url.pathname === '/cart/goods_iframe.htm') {
        iframeUrls.push(url.href)
        return request.respond({ status: 200, contentType: 'text/html', body: `<div class="template"><div class="goods">Mocked server module</div></div><script>document.querySelector('.template').__vue__={};window.fixtureConfiguration=JSON.parse(sessionStorage.getItem('product_information')||'null');window.addEventListener('message',event=>{if(event.data.type==='iframeBuy')window.parent.postMessage({type:'iframeBuy',params:window.fixtureConfiguration},location.origin)})</script>` })
    }
    if (url.pathname.startsWith('/console/v1/')) {
        const path = url.pathname.replace('/console/v1', '')
        if (path === '/common') return respond({ status: 200, data: { website_name: 'Cart fixture', currency_prefix: '$', currency_code: 'USD', custom_fields: { before_settle: beforeSettle } } })
        if (path === '/cart' && method === 'GET') return respond(failCart ? { status: 500, msg: 'Cart refresh failed' } : { status: 200, data: { list: structuredClone(cart) } })
        if (/^\/product\/(11|12)$/.test(path) && method === 'GET') return respond({ status: 200, data: { product: { id: Number(path.split('/')[2]), name: path.endsWith('/11') ? 'Alpha cloud' : 'Beta network', product_group_id_first: 1, product_group_id_second: 2 } } })
        if (path.startsWith('/event_promotion/product/')) return respond({ status: 200, list: [{ id: 8, type: 'reduce', full: 100, value: 20 }], addon_event_promotion_does_not_participate: 'bottom' })
        if (path === '/promo_code/apply') {
            assert.equal(JSON.parse(request.postData()).amount, 100)
            return respond({ status: 200, data: { discount: 10, exclude_with_client_level: 0 } })
        }
        if (path === '/product/config_option/batch') {
            const { products } = JSON.parse(request.postData())
            assert.deepEqual(products.map(row => row.product_id), [12, 11])
            if (++batchCount === 1) return respond({status:409,msg:'Quota changed'})
            return respond({status:200,data:{list:products.map((row,index)=>({
                status:200, data:{price:100*row.qty, price_total:100*row.qty-(index===0?10:0),duration:1},
            }))}})
        }
        if (path.startsWith('/product/') && path.endsWith('/config_option')) {
            const id = Number(path.split('/')[2])
            if (id === 14) return respond({ status: 404, msg: 'Product no longer available' })
            const data = JSON.parse(request.postData())
            const price = 100 * data.qty
            const code = data.config_options.promo_code === 'SAVE10' ? 10 * data.qty : 0
            const event = String(data.config_options.event_promotion) === '8' ? 20 : 0
            return respond({ status: 200, data: { price, price_total: price - code - event, base_price: 100, billing_cycle: 'Month', duration: 1, ...quotePreviews[id], price_client_level_discount: 0, price_promo_code_discount: code, price_event_promotion_discount: event } })
        }
        if (method !== 'GET') {
            const data = JSON.parse(request.postData() || '{}')
            writes.push({ path, method, data })
            if (path === '/cart/batch') {
                for (const position of [...data.positions].sort((a, b) => b - a)) cart.splice(position, 1)
                return respond({ status: 200, data: {} })
            }
            const match = path.match(/^\/cart\/(\d+)(\/qty)?$/)
            if (match) {
                const row = cart[Number(match[1])]
                if (match[2]) row.qty = data.qty
                else Object.assign(row, data)
                return respond({ status: 200, data: {} })
            }
        }
        return respond({ status: 200, data: {} })
    }
    if (url.origin !== new URL(base).origin && !url.protocol.startsWith('data')) return request.abort()
    return request.continue()
})
const ready = () => page.waitForFunction(() => {
    const input = document.querySelector('[data-testid="cart-select-1"] input')
    return input && !input.disabled
}, { timeout: 30000 })
const clickSelect = position => page.click(`[data-testid="cart-select-${position}"]`)
const productGroups = () => page.$$eval('[data-testid="cart-table"] .cart-product', groups => groups.map(group => {
    const heading = group.querySelector('.cart-product-heading')
    return {
        selection: heading?.querySelector('[data-testid^="cart-select-"]')?.dataset.testid,
        heading: heading?.textContent.trim(),
        edit: Boolean(heading?.querySelector('.cart-edit')),
        columns: [...group.querySelectorAll('.cart-product-table table thead th')].map(cell => cell.textContent.trim()),
    }
}))
try {
    await page.setViewport({ width: 1440, height: 1000 })
    await page.goto(base + '/shoppingCar.html', { waitUntil: 'networkidle0' })
    await ready()
    assert.equal(await page.$('[data-testid="cart-select-0"]'), null)
    assert.equal(await page.$eval('[data-testid="cart-select-3"] input', input => input.disabled), true)
    assert.equal(await page.$eval('[data-testid="cart-select-4"] input', input => input.disabled), true)
    const groups = await productGroups()
    assert.deepEqual(groups.map(group => group.selection), ['cart-select-1', 'cart-select-2', 'cart-select-3', 'cart-select-4'])
    for (const group of groups) {
        assert.deepEqual(group.columns, ['Configuration details', 'Unit price', 'Quantity', 'Subtotal', 'Actions'])
    }
    assert.match(groups[0].heading, /Alpha cloud/)
    assert.equal(groups[0].edit, true)
    await page.waitForFunction(() => document.querySelectorAll('.cart-config').length >= 3)
    assert.equal(await page.$('.cart-description'), null)
    const [alpha, beta, stock] = await page.$$eval('[data-testid="cart-table"] .cart-product', items => items.slice(0, 3).map(item => {
        const config = item.querySelector('.cart-config')
        const unsafe = 'script, [onclick], [onmouseover], a[href^="javascript:"]'
        return {
            config: config?.textContent,
            htmlValue: config?.querySelector('strong')?.textContent,
            unsafe: Boolean(config?.querySelector(unsafe)),
        }
    }))
    assert.equal(alpha.htmlValue, '2 cores')
    assert.match(alpha.config, /Burst mode/)
    assert.match(alpha.config, /Debian 12.*UEFI/s)
    assert.match(alpha.config, /Managed service/)
    assert.match(alpha.config, /Child memory.*4 GB.*\$7\.50.*Child bandwidth.*10 Gbps.*\$12\.25/s)
    assert.doesNotMatch(alpha.config, /Backend configuration|Fiber uplink|toConfigure/)
    assert.match(beta.config, /Wrapped preview.*Hong Kong.*\$3\.25/s)
    assert.deepEqual(await page.$eval('.cart-config .Hui-titleIcon', node => [
        getComputedStyle(node).display, getComputedStyle(node.querySelector('.item')).color,
    ]), ['grid', 'rgb(12, 45, 78)'])
    assert.doesNotMatch(beta.config, /Backend HTML details/)
    assert.deepEqual(await page.$eval('.cart-config-rich main.server-config', node => [
        getComputedStyle(node).borderTopColor, getComputedStyle(node.querySelector('dd')).color,
        getComputedStyle(node.querySelector('.server-config__notice')).marginTop, node.querySelectorAll('.server-config__row').length,
    ]), ['rgb(232, 236, 242)', 'rgb(39, 93, 201)', '16px', 7])
    assert.match(stock.config, /Indexed memory.*8 GB.*\$4\.50.*Indexed storage.*SSD/s)
    assert.equal(alpha.unsafe || beta.unsafe, false)
    assert.equal(await page.evaluate(() => Boolean(window.cartPreviewExecuted || window.cartDescriptionExecuted)), false)
    await page.type('[data-testid="cart-search"] input', 'Alpha')
    await page.waitForFunction(() => !document.querySelector('[data-testid="cart-select-2"]'))
    assert.deepEqual((await productGroups()).map(group => group.selection), ['cart-select-1'])
    // A filtered-out linked item still needs to be named before the first quantity change.
    assert.match(await page.$eval('.cart-guide-note', node => node.textContent), /Beta network × 1/)
    await clickSelect(1)
    assert.match(await page.$eval('[data-testid="cart-total"]', element => element.textContent), /100\.00/)
    const quantity = await page.$('[data-testid="cart-quantity-1"] input')
    await quantity.click({ clickCount: 3 })
    await quantity.press('Backspace')
    await quantity.type('5')
    await quantity.press('Enter')
    await quantity.press('Tab')
    await page.waitForFunction(() => document.querySelector('[data-testid="cart-subtotal-1"]')?.textContent.includes('500.00'))
    assert.deepEqual(writes.filter(write => write.path.endsWith('/qty')).map(write => [write.path, write.data.qty]), [['/cart/1/qty', 5], ['/cart/2/qty', 5]])
    await ready()
    await page.type('.cart-promo-form input', 'SAVE10')
    await page.click('.cart-promo-form button')
    await page.waitForFunction(() => document.querySelector('[data-testid="cart-subtotal-1"]')?.textContent.includes('450.00'))
    assert.equal(writes.find(write => write.path === '/cart/1' && write.data.customfield.promo_code === 'SAVE10')?.data.position, 1)
    await page.click('.cart-promotion .arco-select-view')
    await page.waitForFunction(() => [...document.querySelectorAll('.arco-select-option')].some(element => element.getBoundingClientRect().width > 0))
    await page.$$eval('.arco-select-option', options => {
        const option = options.find(element => element.getBoundingClientRect().width > 0 && element.textContent.includes('Spend'))
        if (!option) throw new Error('Promotion option not found')
        option.click()
    })
    await page.waitForFunction(() => document.querySelector('[data-testid="cart-subtotal-1"]')?.textContent.includes('430.00'))
    await ready()
    await page.waitForSelector('.cart-discount-trigger', { visible: true })
    await page.hover('.cart-discount-trigger')
    await page.waitForSelector('.cart-discount-details', { visible: true })
    assert.deepEqual(await page.$$eval('.cart-discount-details > div', rows => rows.map(row => [
        row.querySelector('dt').textContent.trim(),
        row.querySelector('dd').textContent.trim(),
    ])), [['Promo code discount', '−$50.00'], ['Promotion discount', '−$20.00']])
    await page.hover('.cart-toolbar')
    await ready()
    await page.$eval('[data-testid="cart-search"] input', input => { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })) })
    await page.waitForSelector('[data-testid="cart-delete-2"]')
    await page.click('[data-testid="cart-delete-2"]')
    await page.waitForSelector('.arco-modal')
    await page.click('.arco-modal-footer .arco-btn-primary')
    await page.waitForFunction(() => !document.body.textContent.includes('Beta network'))
    assert.deepEqual(writes.find(write => write.path === '/cart/batch').data.positions, [2])
    await ready()
    await page.waitForSelector('.arco-modal-wrapper', { hidden: true })
    failCart = true
    await page.click('.cart-toolbar button')
    await page.waitForFunction(() => document.body.textContent.includes('Cart refresh failed'))
    assert.equal(await page.$eval('[data-testid="cart-delete-1"]', element => element.disabled), true)
    assert.equal(await page.$eval('[data-testid="cart-checkout"]', element => element.disabled), true)
    failCart = false
    await page.click('.cart-toolbar button')
    await ready()
    await mkdir(output, { recursive: true })
    await page.screenshot({ path: resolve(output, 'desktop.png'), fullPage: true })
    await page.setViewport({ width: 390, height: 844 })
    await page.screenshot({ path: resolve(output, 'mobile.png'), fullPage: true })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(await page.$$eval('.cart-product-table', groups => groups.length > 0 && groups.every(group => {
        return group.scrollWidth > group.clientWidth && ['auto', 'scroll'].includes(getComputedStyle(group).overflowX)
    })), true, 'Every product table scrolls independently on mobile')
    cart = seed()
    await page.goto(base + '/shoppingCar.html', { waitUntil: 'networkidle0' })
    await ready()
    await clickSelect(1)
    await page.click('[data-testid="cart-checkout"]')
    assert.match(await page.$eval('.cart-alerts', element => element.textContent), /Related/)
    await clickSelect(2)
    // Some mobile browsers silently ignore storage writes instead of throwing.
    await page.evaluate(() => {
        const setItem = Storage.prototype.setItem
        window.fixtureRejectLocal = true
        Storage.prototype.setItem = function (key, value) {
            if (key.startsWith('heziplus.checkout.') && (this === sessionStorage || window.fixtureRejectLocal)) return
            return setItem.call(this, key, value)
        }
    })
    await page.click('[data-testid="cart-checkout"]')
    await page.waitForFunction(() => /could not be saved/.test(document.querySelector('.cart-alerts')?.textContent))
    assert.equal(new URL(page.url()).pathname, '/shoppingCar.html')
    await page.evaluate(() => { window.fixtureRejectLocal = false })
    await page.click('[data-testid="cart-checkout"]')
    await page.waitForFunction(() => location.pathname === '/settlement.html')
    await page.waitForFunction(() => document.querySelectorAll('.product-panel .arco-card-header-title').length === 2)
    assert.deepEqual(await page.$$eval('.product-panel .arco-card-header-title', nodes => nodes.map(node => node.textContent.trim())), ['Alpha cloud', 'Beta network'])
    const saved = await page.evaluate(async () => {
        const { checkoutReference, readCheckout } = await import('/src/views/commerce/checkout-storage.js')
        return readCheckout(checkoutReference())
    })
    assert.deepEqual(saved.shoppingCartList, [1, 2])
    assert.equal(saved.shoppingCartSnapshot[0].position, 1)
    assert.equal(saved.shoppingCartSnapshot[0].product_id, 11)
    assert.equal(saved.shoppingCartSnapshot[0].quote, undefined)
    cart = seed()
    cart[1].qty = 3
    cart[1].config_options.password = 'fixture-only-password'
    cart[2].qty = 3
    await page.goto(base + '/shoppingCar.html', { waitUntil: 'networkidle0' })
    await ready()
    await page.$eval('.cart-edit', button => button.click())
    await page.waitForFunction(() => location.pathname === '/goods.html' && location.search.includes('change=true'))
    await page.waitForFunction(() => document.querySelector('.product-configuration__actions .arco-btn-primary')?.disabled === false)
    const forwarded = await page.$eval('.module-configuration iframe', frame => JSON.parse(frame.contentWindow.sessionStorage.getItem('product_information')))
    assert.equal(forwarded.product_id, 11)
    assert.equal(forwarded.position, 1)
    assert.equal(forwarded.qty, 3)
    assert.deepEqual(forwarded.config_options, { cpu: 2, password: 'fixture-only-password' })
    assert.deepEqual([...new URL(iframeUrls.at(-1)).searchParams.keys()], ['id', 'change'])
    assert.equal(new URL(iframeUrls.at(-1)).searchParams.get('change'), 'true')
    assert.equal(iframeUrls.at(-1).includes('fixture-only-password'), false)
    await page.click('.product-configuration__actions .arco-btn-primary')
    await page.waitForFunction(() => location.pathname === '/shoppingCar.html')
    assert.equal(writes.at(-1).path, '/cart/1')
    assert.equal(writes.at(-1).data.qty, 3)
    await page.goto(base + '/goods.html?id=12', { waitUntil: 'networkidle0' })
    await page.waitForFunction(() => document.querySelector('.product-configuration__actions .arco-btn-primary')?.disabled === false)
    assert.equal(await page.$eval('.module-configuration iframe', frame => frame.contentWindow.sessionStorage.getItem('product_information')), null)
    assert.deepEqual([...new URL(iframeUrls.at(-1)).searchParams.keys()], ['id'])
    await page.goto(base + '/shoppingCar.html', { waitUntil: 'networkidle0' })
    await ready()
    await clickSelect(1)
    await clickSelect(2)
    await page.evaluate(() => localStorage.removeItem('jwt'))
    await page.click('[data-testid="cart-checkout"]')
    await page.waitForFunction(() => location.pathname === '/clientarea.html' && new URLSearchParams(location.search).get('view') === 'login')
    const login = new URL(page.url())
    assert.equal(login.searchParams.get('returnUrl'), '/settlement.html?cart=1')
    assert.match(login.hash, /^#checkout=[\w-]+$/)
    assert.equal(await page.evaluate(() => Object.keys(localStorage)
        .filter(key => key.startsWith('heziplus.checkout.'))
        .some(key => localStorage.getItem(key).includes('fixture-only-password'))), false)
    beforeSettle = 1
    await page.goto(base + '/shoppingCar.html', { waitUntil: 'networkidle0' })
    await ready()
    await clickSelect(1)
    await clickSelect(2)
    await page.click('[data-testid="cart-checkout"]')
    await page.waitForFunction(() => location.pathname === '/clientarea.html' && new URLSearchParams(location.search).get('view') === 'account')
    beforeSettle = 0
    await page.evaluate(() => localStorage.setItem('arco-locale', 'zh-CN'))
    await page.goto(base + '/shoppingCar.html', { waitUntil: 'networkidle0' })
    await ready()
    assert.match(await page.$eval('h1', element => element.textContent), /\u8d2d\u7269\u8f66/)
    assert.deepEqual((await productGroups())[0].columns, ['配置详情', '单价', '数量', '小计', '操作'])
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.screenshot({ path: resolve(output, 'mobile-zh.png'), fullPage: true })
    cart = [...seed(), ...Array.from({ length: 8 }, (_, index) => ({
        product_id: 11, name: `Paged cloud ${index + 1}`, qty: 1, config_options: { cpu: 2 }, customfield: {},
    }))]
    await page.setViewport({ width: 1440, height: 1000 })
    await page.goto(base + '/shoppingCar.html', { waitUntil: 'networkidle0' })
    await ready()
    assert.deepEqual((await productGroups()).map(group => group.selection), Array.from({ length: 10 }, (_, index) => `cart-select-${index + 1}`))
    await page.$$eval('.cart-pagination .arco-pagination-item', items => {
        items.find(item => item.textContent.trim() === '2').click()
    })
    await page.waitForSelector('[data-testid="cart-select-11"]')
    assert.deepEqual((await productGroups()).map(group => group.selection), ['cart-select-11', 'cart-select-12'])
    cart = seed()
    for (const item of [cart[1],cart[2]]) {
        item.qty = 1
        item.customfield.promo_code = 'SAVE10'
    }
    await page.reload({waitUntil:'networkidle0'})
    await ready()
    await clickSelect(2)
    await clickSelect(1)
    await page.waitForSelector('.cart-summary [role=alert]')
    assert.ok(await page.$eval('[data-testid="cart-checkout"]', node=>node.disabled))
    await page.click('.cart-summary [role=alert] button')
    await page.waitForFunction(()=>document.querySelector('[data-testid="cart-total"]').textContent.includes('190.00'))
    await clickSelect(1)
    assert.match(await page.$eval('[data-testid="cart-total"]', node=>node.textContent),/90\.00/)
    assert.deepEqual(failures, [])
    console.log(JSON.stringify({ passed: true, checks: 'per-product headers and tables, hidden product descriptions and safe structured configuration previews, raw positions after filtering and pagination, stock/quote availability, exact stock cap, linked quantity sync, promo apply/repricing, event selection/repricing, discount details, confirmed raw-position delete, stale cart lock/recovery, 390px table scroll, related checkout gate, snapshot navigation, native goods session backfill and save-back, sensitive configuration excluded from iframe URL, stale module snapshot cleared, login/account gates, zh-CN/en-US', writes: writes.length, output }))
} catch (failure) {
    console.log('Failure body:', await page.$eval('body', element => element.textContent).catch(() => 'unavailable'))
    console.log('Writes:', JSON.stringify(writes))
    throw failure
} finally {
    await browser.close()
}
