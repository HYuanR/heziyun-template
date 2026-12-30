import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'

// The real clientarea entry, shell, context, detail page and API adapters run unchanged.
// Every backend response belongs to this fixture; non-GET and external requests are blocked.
const root = fileURLToPath(new URL('../', import.meta.url))
const entry = fs.readFileSync(path.join(root, 'clientarea.html'), 'utf8')
const unresolved = '{:json_encode($addons)}'
const detailPath = '/console/v1/heziplus/productdetail'
let inline = unresolved, mode = 'ready', heldMetadata, heldImage
const requests = [], runtimeErrors = [], details = []
const server = await createServer({
    root, configFile: false, appType: 'custom', cacheDir: path.join(root, '.tmp/productdetail-loading-vite'), plugins: [vue()],
    resolve: { alias: { '@': path.join(root, 'src') } }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
server.middlewares.use(async (request, response, next) => {
    if (!request.url.startsWith('/clientarea.html')) return next()
    const html = entry.replace('<html ', `<html id="addons_js" addons_js='${typeof inline === 'string' ? inline : JSON.stringify(inline)}' `)
    response.setHeader('Content-Type', 'text/html')
    response.end(await server.transformIndexHtml(request.url, html))
})
await server.listen()
const base = server.resolvedUrls.local[0].replace(/\/$/, '')
const common = { website_name: 'Product fixture', currency_prefix: '$', currency_code: 'USD', recharge_open: 1, lang_home_open: 0 }
const account = { id: 7, username: 'Fixture customer', email: 'fixture@example.test', credit: '128.50', customfield: { is_sub_account: 0 } }
let browser, page
async function respond(request, data) {
    if (request.isInterceptResolutionHandled()) return
    try { await request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 200, data }) }) }
    catch (failure) { if (!/Invalid InterceptionId|Invalid interception|Target closed|Session closed/i.test(failure.message)) throw failure }
}
async function prepare() {
    page = await browser.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', error => runtimeErrors.push(error.message))
    await page.setViewport({ width: 1440, height: 960 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.evaluateOnNewDocument(() => { localStorage.setItem('jwt', 'fixture-only-jwt'); localStorage.setItem('arco-locale', 'en-US'); localStorage.setItem('lang', 'en-us') })
    await page.setRequestInterception(true)
    page.on('request', async request => {
        const url = new URL(request.url())
        if (url.origin !== base) return request.abort()
        if (url.pathname.startsWith('/src/utils/jwtVerifier')) return request.respond({ status: 200, contentType: 'application/javascript', body: 'export default {install(){}}' })
        if (url.pathname === '/home.htm') {
            heldMetadata = request
            return
        }
        if (url.pathname === '/slow.png') { heldImage = request; return }
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        requests.push(url.pathname)
        if (request.method() !== 'GET') { runtimeErrors.push('Unexpected mutation ' + url.pathname); return request.abort() }
        if (url.pathname === detailPath) {
            details.push(url.search)
            if (mode === 'redirect') return request.respond({ status: 302, headers: { Location: '/clientarea.html?view=productdetail&' + url.searchParams } })
            if (mode === 'error') return request.respond({ status: 503, contentType: 'text/html', body: '<p>Default template unavailable</p>' })
            const body = `<!doctype html><main class="product_detail template">
                <div class="el-container"><aside class="el-aside">Legacy menu</aside>
                <section class="el-container"><main class="el-main"><button onclick="history.back()">Back</button></main></section></div>
                <div role="alert">Default contract notice</div>
                ${mode === 'slow' ? '<img src="/slow.png">' : ''}
                ${mode === 'script' ? '<script>throw new Error("Fixture detail script")</script>' : '<script>document.addEventListener("DOMContentLoaded",()=>parent.postMessage({type:"hezi-default-detail-document"},location.origin))</script>'}
            </main>`
            return request.respond({ status: 200, contentType: 'text/html', body })
        }
        const endpoint = url.pathname.replace('/console/v1', '')
        if (endpoint === '/common') return respond(request, common)
        if (endpoint === '/account' || endpoint === '/index') return respond(request, { account })
        if (endpoint === '/menu') return respond(request, { menu: [{ id: 1, name: 'Overview', url: 'home.htm' }, { id: 2, name: 'Products', url: 'productList.htm' }, { id: 3, name: 'Account', url: 'account.htm' }] })
        if (endpoint === '/cart') return respond(request, { list: [] })
        if (endpoint === '/huixin/getGroup') return respond(request, { logo1: '' })
        return respond(request, { list: [], count: 0 })
    })
}
async function open(params = '&id=20') {
    await page.goto(base + '/clientarea.html?view=productdetail' + params, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.client-header')
}
async function ready() {
    const element = await page.waitForSelector('.original-product-detail', { visible: true })
    const frame = await element.contentFrame()
    await frame.waitForSelector('.hezi-plugin-frame .product_detail button', { visible: true })
    await page.waitForSelector('.detail-state', { hidden: true })
    assert.ok(await page.$('.clientarea-app > .client-sidebar'))
    assert.equal(await frame.$eval('.el-aside', node => getComputedStyle(node).display), 'none')
    assert.equal(await frame.$eval('[role="alert"]', node => node.innerText), 'Default contract notice')
    return frame
}
try {
    const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
    browser = await puppeteer.launch({ headless: true, executablePath })
    await prepare()
    await open('&id=20&m=23&tab=network&queryParam=ignored&returnUrl=' + encodeURIComponent('/clientarea.html?view=productList&tab=all&status=Active'))
    const frame = await ready()
    assert.ok(heldMetadata, 'The detail is usable before shell metadata finishes')
    assert.deepEqual(details, ['?id=20&m=23&tab=network'])
    // Modules and their styles arrive after the default document is already visible.
    await frame.addStyleTag({ content: `
        .el-main { padding:20px; background:white }
        #product_detail_cloud { padding:20px 24px 24px }
        .el-container:nth-child(2) > .el-main:has(#product_detail_cloud[data-hezi-module]) { margin:60px 0 0 !important }
        @media (max-width:768px) {
            #product_detail_cloud { padding:10px 10px 20px }
            .el-container:nth-child(2) > .el-main:has(#product_detail_cloud[data-hezi-module]) { margin:40px 0 0 !important }
            html body .product_detail.template .el-container:nth-child(2) > .el-main:has(#product_detail_cloud[data-hezi-module="mf_cloud"]) { margin:40px 0 0 !important }
        }` })
    await frame.$eval('.el-main', main => main.insertAdjacentHTML('beforeend', '<div id="product_detail_cloud"></div>'))
    const layout = module => frame.$eval('.el-main', (main, name) => {
        const content = main.querySelector('#product_detail_cloud')
        if (name) content.dataset.heziModule = name
        else delete content.dataset.heziModule
        const style = getComputedStyle(main)
        return [style.margin, style.padding, style.backgroundColor, getComputedStyle(content).padding]
    }, module)
    for (const width of [390, 1440]) {
        await page.setViewport({ width, height: 960 })
        assert.deepEqual(await layout('mf_cloud'), ['30px 0px 0px', '0px', 'rgb(244, 247, 252)', width === 390 ? '0px 10px 20px' : '0px 24px 24px'])
        const originalPadding = width === 390 ? '10px 10px 20px' : '20px 24px 24px'
        assert.deepEqual(await layout('mf_dcim'), ['30px 0px 0px', '0px', 'rgb(244, 247, 252)', originalPadding])
        assert.deepEqual(await layout(null), ['0px', '20px', 'rgb(255, 255, 255)', originalPadding])
    }
    console.log('PASS mobile and desktop offsets for cloud and DCIM details, unmarked pages unaffected')
    await heldMetadata.respond({ status: 503, body: '' })
    await page.waitForSelector('.client-page-alert')
    assert.equal((await ready()).url(), frame.url())
    await frame.click('button')
    await page.waitForSelector('.products-page')
    assert.equal(page.url(), base + '/clientarea.html?view=productList&tab=all&status=Active')
    assert.equal(details.length, 1, 'A failed metadata request does not reload the detail')
    console.log('PASS direct detail before plugin metadata, preserved parameters, filtered list return')

    inline = [{ name: 'EContract', id: 6 }]
    mode = 'slow'
    await open()
    const slow = await ready()
    assert.ok(heldImage)
    assert.equal(await slow.$eval('img', image => image.complete), false)
    await heldImage.abort()
    await slow.waitForFunction(() => document.readyState === 'complete')
    await page.evaluate(async () => (await import('/src/theme/index.js')).setTheme('dark'))
    await slow.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
    assert.equal(details.length, 2)
    console.log('PASS native contract notice, slow optional asset and theme sync without reload')

    mode = 'script'
    await open()
    await ready()
    assert.deepEqual(runtimeErrors.splice(0), ['Fixture detail script'])
    assert.equal(await page.$('.product-module-page .arco-alert'), null)
    console.log('PASS script failure without a ready signal keeps the default document visible')

    for (const issue of ['error', 'redirect']) {
        mode = issue
        const before = details.length
        await open('&id=20&m=23')
        await page.waitForSelector('.product-module-page .arco-alert-error button')
        if (issue === 'error') {
            const errorFrame = await (await page.waitForSelector('.original-product-detail', {visible:true})).contentFrame()
            assert.equal(await errorFrame.$eval('p', node => node.innerText), 'Default template unavailable')
        }
        assert.deepEqual(details.slice(before), ['?id=20&m=23'])
        mode = 'ready'
        await page.click('.product-module-page .arco-alert-error button')
        const recovered = await ready()
        assert.deepEqual(details.slice(before), ['?id=20&m=23', '?id=20&m=23'])
        await recovered.click('button')
        await page.waitForFunction(() => location.search === '?view=product&m=23')
        console.log('PASS ' + issue + ' recovery and menu return')
    }
    const count = details.length
    await open('&m=23')
    await page.waitForSelector('.product-detail .arco-alert-error')
    assert.equal(details.length, count)
    assert.ok(!requests.some(url => /\/(host|e_contract)\//.test(url)), 'The shell never preloads host, contract or module data')
    assert.deepEqual(runtimeErrors, [])
    console.log('PASS no duplicate product requests or invalid-ID requests')
} finally { await browser?.close(); await server.close() }
