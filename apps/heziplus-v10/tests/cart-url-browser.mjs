import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import puppeteer from 'puppeteer'
import { preview } from 'vite'
import { renderClientareaTemplate } from './helpers/render-clientarea.mjs'

const server = await preview({ configFile: false, base: '/web/HeziPlus/', build: { outDir: 'HeziPlus' }, preview: { host: '127.0.0.1', port: 0 } })
const origin = new URL(server.resolvedUrls.local[0]).origin
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const output = '.tmp/cart-url-browser'
const account = { id: 42, username: 'Cart mode fixture', email: 'cart-mode@example.test', credit: '20.00', customfield: { is_sub_account: 0 } }
const common = { website_name: 'Cart mode fixture', currency_prefix: '¥', currency_code: 'CNY', lang_home_open: 0, recharge_open: 1 }
const menu = [
    { id: 1, name: 'Overview', url: '/home.htm' },
    { id: 2, name: 'Catalog mode fixture', url: '/cart/goodsList.htm?fpg_id=8&spg_id=12&keywords=Cloud%20server#plans' },
]
const errors = [], requests = [], writes = [], documents = [], results = []
let browser
let mode = '0'

function assertCatalogUrl(value, selectedMode, filters = false) {
    const url = new URL(value, origin)
    assert.equal(url.origin, origin)
    assert.equal(url.pathname, selectedMode === '1' ? '/clientarea.html' : '/goodsList.html')
    assert.equal(url.searchParams.get('view'), selectedMode === '1' ? 'cart' : null)
    if (filters) {
        assert.equal(url.searchParams.get('fpg_id'), '8')
        assert.equal(url.searchParams.get('spg_id'), '12')
        assert.equal(url.searchParams.get('keywords'), 'Cloud server')
        assert.equal(url.hash, '#plans')
    }
}

try {
    await mkdir(output, { recursive: true })
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 1000 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    page.setDefaultNavigationTimeout(60000)
    page.on('pageerror', error => errors.push(error.message))
    await page.evaluateOnNewDocument(() => {
        if (window !== top) return
        localStorage.setItem('jwt', 'cart-mode-fixture')
        localStorage.setItem('arco-locale', 'en-US')
    })
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.origin !== origin) return request.abort()
        if (request.method() !== 'GET') {
            writes.push({ method: request.method(), path: url.pathname })
            return request.abort()
        }
        const html = body => request.respond({ status: 200, contentType: 'text/html', body })
        if (request.isNavigationRequest()) documents.push({ mode, main: request.frame() === page.mainFrame(), path: url.pathname + url.search + url.hash })
        if (url.pathname === '/clientarea.html') {
            return html(renderClientareaTemplate(readFileSync('HeziPlus/clientarea.html', 'utf8'), {
                cart: url.searchParams.get('view') === 'cart', cartMode: mode,
            }).replace(/addons_js='[^']*'/, "addons_js='[]'"))
        }
        if (url.pathname === '/home.htm') return html('<html><div id="addons_js" addons_js="[]"></div></html>')
        if (url.pathname === '/goodsList.html') return html('<!doctype html><html><body><main class="catalog-mode-fixture">Standalone catalog</main></body></html>')
        if (url.pathname === '/cart/goodsList.htm') {
            return html('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}.native-catalog-fixture{min-height:450px;padding:20px;box-sizing:border-box}</style></head><body><main class="native-catalog-fixture">Native product catalog</main></body></html>')
        }
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const path = url.pathname.slice('/console/v1'.length)
        requests.push({ mode, path })
        const data = {
            '/account': { account }, '/index': { account }, '/common': common, '/menu': { menu },
            '/huixin/getMy': { introduce: 'Support fixture', commitment: 'Service' },
            '/cart': { list: [] },
        }[path] || { list: [], count: 0 }
        return request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 200, data }) })
    })

    async function openHome() {
        await page.goto(origin + '/clientarea.html?view=home', { waitUntil: 'networkidle0' })
        await page.waitForSelector('.hp-profile', { visible: true })
        await page.waitForFunction(() => Boolean(document.querySelector('.hp-products .hp-empty .arco-btn-primary')))
        assert.equal(await page.$eval('meta[name="hezi-cart-url"]', node => node.content), mode, 'The server setting reaches the member document')
    }

    async function assertArrived(selectedMode, filters = false) {
        assertCatalogUrl(page.url(), selectedMode, filters)
        if (selectedMode === '0') {
            await page.waitForSelector('.catalog-mode-fixture', { visible: true })
            assert.equal(await page.$('.client-cart-catalog'), null, 'Standalone mode opens the catalog document')
            return
        }
        await page.waitForSelector('.client-cart-catalog.is-ready', { visible: true, timeout: 15000 })
        const frame = page.frames().find(frame => frame.name() === 'hezi-member-cart')
        assert.ok(frame, 'Embedded mode creates the native catalog frame')
        const url = new URL(frame.url())
        assert.equal(url.pathname, '/cart/goodsList.htm')
        assert.equal(url.searchParams.has('view'), false, 'The shell view parameter stays outside the legacy catalog')
        if (filters) {
            assert.equal(url.searchParams.get('fpg_id'), '8')
            assert.equal(url.searchParams.get('spg_id'), '12')
            assert.equal(url.searchParams.get('keywords'), 'Cloud server')
            assert.equal(url.hash, '#plans')
        }
        assert.equal(await frame.$('iframe'), null, 'The catalog never embeds another member shell')
        assert.equal(page.frames().filter(frame => new URL(frame.url()).pathname === '/clientarea.html').length, 1, 'Only the top-level document owns the member cart route')
        assert.equal(await page.$('.client-header,.client-sidebar'), null, 'Embedded catalog uses the marketing layout')
        assert.ok(await frame.$('.native-catalog-fixture'))
    }

    for (const selectedMode of ['0', '1']) {
        mode = selectedMode
        const expected = mode === '1' ? '/clientarea.html?view=cart' : '/goodsList.html'
        await openHome()
        assert.equal(await page.$eval('.client-cart-trigger', node => node.getAttribute('href')), expected, 'The member header follows cart_url')
        assert.equal(await page.$eval('.hp-products .hp-empty .arco-btn-primary', node => node.getAttribute('href')), expected, 'The empty-products purchase action follows cart_url')
        const sidebar = '.client-sidebar a[href*="fpg_id=8"]'
        const sidebarHref = await page.$eval(sidebar, node => node.getAttribute('href'))
        assertCatalogUrl(sidebarHref, mode, true)

        await page.click('.hz-account-trigger')
        await page.waitForSelector('.hz-account-panel', { visible: true })
        assert.equal(await page.$eval('.hz-account-links a:last-of-type', node => node.getAttribute('href')), expected, 'The account menu follows cart_url')
        await page.click('.hz-account-trigger')

        await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('.client-cart-trigger')])
        await assertArrived(mode)
        await openHome()
        await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click(sidebar)])
        await assertArrived(mode, true)
        results.push({ mode, header: expected, sidebar: sidebarHref, final: new URL(page.url()).pathname + new URL(page.url()).search + new URL(page.url()).hash })
        await page.screenshot({ path: `${output}/mode-${mode}.png`, fullPage: true })
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(writes, [])
    await writeFile(`${output}/results.json`, JSON.stringify({ results, errors, writes, requests, documents }, null, 2))
    console.log('PASS production cart_url 0/1: member header, account menu, purchase action, sidebar filters and hash, native cart navigation, no iframe recursion or backend writes')
} catch (error) {
    console.error(JSON.stringify({ mode, errors, writes, documents: documents.slice(-10) }, null, 2))
    throw error
} finally {
    await browser?.close()
    await new Promise(resolve => server.httpServer.close(resolve))
}
