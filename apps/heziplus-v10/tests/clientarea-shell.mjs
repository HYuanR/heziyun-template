import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import puppeteer from 'puppeteer'
import { clientHref } from '../src/views/clientarea/routes.js'

// Run against the local Vite server. Only local source files go through to Vite.
const base = new URL(process.argv[2] || 'http://127.0.0.1:5173').origin
const account = { id: 42, username: 'Member', credit: '15.00', unpaid_order: 3, customfield: {} }
const fixtures = {
    '/common': { currency_prefix: '$', website_name: 'Test' },
    '/account': { account }, '/index': { account },
    '/menu': { menu: [{ id: 1, name: 'Overview', url: 'home.htm' }] },
    '/cart': { list: [{}, {}, { customfield: { is_domain: 1 } }] },
    '/order/42': { order: { id: 42, status: 'Paid', amount: '15.00', items: [] } },
    '/ticket/42': { ticket: { id: 42, title: 'Test', content: 'Question', replies: [] } },
}
const catalog = '/cart/goodsList.htm'
const accountModule = '/src/views/clientarea/pages/AccountPage.vue'
function reply(request, path) {
    if (path === accountModule) return request.continue()
    if (path === '/heziplus/productdetail') return request.respond({ contentType: 'text/html', body: '<main class="product_detail">Product detail</main>' })
    if (path === catalog) return request.respond({ contentType: 'text/html', body: '<main>Catalog</main>' })
    return request.respond({
        contentType: 'application/json', body: JSON.stringify({ status: 200, data: fixtures[path] || { list: [], count: 0 } }),
    })
}
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.evaluateOnNewDocument(() => {
        if (window !== top) return
        localStorage.setItem('arco-locale', 'en-US')
        const view = new URLSearchParams(location.search).get('view')
        localStorage.setItem('hui_sidebar_collapsed', view === 'orderDetail' ? '1' : '0')
        if (['login', 'cart'].includes(view)) localStorage.removeItem('jwt')
        else localStorage.setItem('jwt', 'shell-fixture')
    })
    let hold
    await page.setRequestInterception(true)
    page.on('request', request => {
        const { origin, pathname } = new URL(request.url())
        if (origin !== base || request.method() !== 'GET') return request.abort()
        if (pathname === hold) return
        if (pathname.startsWith('/src/utils/jwtVerifier')) return request.respond({ contentType: 'application/javascript', body: 'export default {install(){}}' })
        if (pathname === '/home.htm') return request.respond({ contentType: 'text/html', body: `<div id="addons_js" addons_js='[{"id":7,"name":"IdcsmartTicket"}]'></div>` })
        if (pathname === catalog || pathname.startsWith('/console/v1/')) {
            return reply(request, pathname.replace(/^\/console\/v1/, ''))
        }
        if (/^\/(?:clientarea\.html|src\/|api\/|@|node_modules\/|dev\/)/.test(pathname)) return request.continue()
        return request.abort()
    })

    async function checkContentStart(view) {
        const selector = view === 'cart' ? 'main.site-cart-content' : 'main.client-content'
        await page.waitForSelector(selector, { visible: true })
        const gap = await page.$eval(selector, main => {
            const cart = main.closest('.client-cart-layout')
            const header = document.querySelector('.client-header')
            const top = cart ? cart.getBoundingClientRect().top : header?.getBoundingClientRect().bottom ?? 0
            return main.getBoundingClientRect().top - top
        })
        assert.ok(Math.abs(gap) <= 1, `${view} at ${page.viewport().width}px unexpected gap ${gap}px`)
    }
    const pageLoaders = {
        home: 'main.client-content > .client-page-loading.client-loading:not(.client-route-loading)',
        account: 'main.client-content > .client-page-loading.client-route-loading',
        productdetail: '.client-page-view .client-page-loading.detail-state',
        cart: 'main.site-cart-content > .client-page-view > .client-page-loading',
    }
    const localLoaders = {
        productList: '.products-page > .arco-table > .arco-spin > .arco-spin-mask > .arco-spin-mask-icon',
        orderDetail: '.order-detail-page > .order-spin.arco-spin > .arco-spin-mask > .arco-spin-mask-icon',
        login: '.client-auth__panel .client-auth__state > .arco-spin',
    }
    async function checkLoader(view) {
        const selector = localLoaders[view] || pageLoaders[view]
        const scope = view === 'login' ? 'form' : localLoaders[view] ? 'mask' : 'page'
        await page.waitForSelector(selector, { visible: true })
        const offset = await page.$eval(selector, async (node, scope) => {
            await document.fonts.ready
            const box = node.getBoundingClientRect()
            const container = scope === 'page' ? node.closest('main.client-content, main.site-cart-content') : node.parentElement
            const bounds = container.getBoundingClientRect()
            if (scope !== 'page' && [node, container].some(el => getComputedStyle(el).position === 'fixed')) {
                throw new Error('Component loading must stay local')
            }
            const x = (box.left + box.right - bounds.left - bounds.right) / 2
            if (scope === 'form') {
                const panel = node.closest('.client-auth__panel').getBoundingClientRect()
                if (box.top < panel.top || box.bottom > panel.bottom || box.left < panel.left || box.right > panel.right) {
                    throw new Error('Login spinner outside the form')
                }
                return [x]
            }
            const bottom = scope === 'mask' ? bounds.bottom : innerHeight
            return [x, (box.top + box.bottom - bounds.top - bottom) / 2]
        }, scope)
        if (scope !== 'page') assert.equal(await page.$('main.client-content .client-page-loading'), null, view)
        const label = `${view} ${page.viewport().width}px ${scope} loading offset ${offset} px`
        assert.ok(offset.every(value => Math.abs(value) <= 2), label)
        console.log(label)
        return selector
    }
    async function open(view, path, params) {
        hold = path && (path === catalog || path === accountModule ? path : '/console/v1' + path)
        const [request] = await Promise.all([
            path && page.waitForRequest(req => new URL(req.url()).pathname === hold),
            page.goto(base + clientHref(view, params), { waitUntil: 'domcontentloaded' }),
        ])
        await checkContentStart(view)
        if (request) {
            const selector = await checkLoader(view)
            hold = undefined
            await reply(request, path)
            await page.waitForSelector(selector, { hidden: true })
        }
        await page.waitForFunction(() => Boolean(document.querySelector('.client-page-view')))
    }

    for (const [width, height] of [[1440, 900], [390, 844]]) {
        await page.setViewport({ width, height })
        await open('home', '/common')
        await page.waitForSelector('.client-cart-trigger .arco-badge-number')
        assert.equal(await page.$eval('.client-cart-trigger .arco-badge-number', el => el.textContent), '2')
        await page.click('.hz-account-trigger')
        await page.waitForSelector('.hz-account-panel', { visible: true })
        assert.equal(await page.$eval('.hz-account-links a[href="/goodsList.html"]', el => el.textContent.trim()), 'Cart')
        await open('account', accountModule)
        await open('productList', '/client/host')
        await open('orderDetail', '/order/42', { id: 42 })
        await page.click('.order-back-link')
        await page.waitForFunction(() => Boolean(document.querySelector('.finance-page')))
        await checkContentStart('finance')
        await open('productdetail', '/heziplus/productdetail', { id: 42 })
        await open('ticketDetail', null, { id: 42 })
        await open('login', '/common')
        await open('cart', catalog)
    }
    assert.deepEqual(errors, [])
    console.log('PASS desktop and mobile content alignment, page loading, local masks and cart count placement')
} finally {
    await browser.close()
}
