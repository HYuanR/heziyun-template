import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer, preview } from 'vite'
import puppeteer from 'puppeteer'
import { renderClientareaTemplate } from './helpers/render-clientarea.mjs'

const built = process.argv.includes('--build')
const server = built
    ? await preview({ configFile: false, base: '/web/HeziPlus/', build: { outDir: 'HeziPlus' }, preview: { host: '127.0.0.1', port: 0 } })
    : await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, hmr: false } })
if (!built) await server.listen()
const base = new URL(server.resolvedUrls.local[0]).origin
const output = `.tmp/clientarea-cart${built ? '-build' : ''}`
const account = { id: 42, username: 'Cart fixture', email: 'fixture@example.test', credit: '30.00', customfield: { is_sub_account: 0 } }
const common = { website_name: 'Cart fixture cloud', currency_prefix: '¥', currency_code: 'CNY', lang_home_open: 0, recharge_open: 1 }
const menu = [{ id: 1, name: 'Overview', url: 'home.htm' }, { id: 2, name: 'Embedded catalog', url: 'cart.htm' }, { id: 3, name: 'Finance', url: 'finance.htm' }]
const fixture = path => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px Arial;margin:20px}html,body,.template,.el-container{height:100vh;min-height:100vh;overflow:auto}.el-container{display:flex;flex-direction:column}.el-main{height:calc(100vh - 80px);overflow:auto}.top-menu{height:80px}.aside-menu{width:180px}.fixture-content{padding:20px;min-height:280px;box-sizing:border-box}.fixture-wrap{line-height:24px}.fixture-long{height:1400px;background:linear-gradient(#eef4ff,#ccdfff)}.fixture-image{display:block;width:100%;max-width:260px;height:auto}a,button{display:block;margin:12px 0}</style></head><body><div class="template"><section class="el-container"><aside class="aside-menu">Old cart sidebar</aside><section class="el-container"><header class="top-menu">Old cart header</header><main class="el-main"><div class="fixture-content"><h1>${path.includes('settlement') ? 'Fixture checkout' : 'Fixture catalog'}</h1><a id="blocked-member" href="/clientarea.html?view=account">Blocked member link</a><a id="blocked-external" href="https://example.invalid/escape">Blocked external link</a><a id="open-cart" href="/cart/shoppingCar.htm">Open cart</a><a id="checkout" href="/cart/settlement.htm">Checkout</a><button id="open-product" onclick="window.open('/cart/goods.htm?id=101','_blank')">Open product</button><form action="/clientarea.html?view=account"><button id="blocked-form">Blocked form</button></form><p class="fixture-wrap">${'Responsive product configuration content should wrap naturally on narrow screens. '.repeat(6)}</p>${path.includes('goodsList') ? '<div class="fixture-long">Long catalog content</div>' : ''}</div></main></section></section></div></body></html>`
const errors = [], requests = [], documents = [], layouts = []
let browser
try {
    await mkdir(output, { recursive: true })
    browser = await puppeteer.launch({ headless: true, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || [
        'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ].find(existsSync) })
    const page = await browser.newPage()
    page.setDefaultNavigationTimeout(60000)
    page.on('pageerror', cause => errors.push(cause.message))
    await page.evaluateOnNewDocument(() => {
        if (window !== top) return
        localStorage.setItem('arco-locale', 'en-US')
    })
    await page.setRequestInterception(true)
    page.on('request', async request => {
        const url = new URL(request.url())
        if (url.origin !== base) return request.abort()
        const html = body => request.respond({ contentType: 'text/html', body })
        if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents.push(url.pathname + url.search)
        if (built && url.pathname === '/clientarea.html') return html(renderClientareaTemplate(readFileSync('HeziPlus/clientarea.html', 'utf8'), { cart: url.searchParams.get('view') === 'cart', cartMode: '1' }).replace(/addons_js='[^']*'/, "addons_js='[]'"))
        if (!built && url.pathname === '/clientarea.html') {
            const response = await fetch(request.url())
            return html((await response.text()).replace(/<meta name="hezi-cart-url"[^>]*>/, '<meta name="hezi-cart-url" content="1">'))
        }
        if (url.pathname.startsWith('/src/utils/jwtVerifier')) return request.respond({ contentType: 'application/javascript', body: 'export default {install(){}}' })
        if (url.pathname === '/cart-height-image.svg') return request.respond({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="180"><rect width="200" height="180" fill="#0052d9"/></svg>' })
        if (url.pathname === '/cart/goodsList.htm') return html(fixture(url.pathname).replace('</head>', '<script src="/cart/template/pc/HeziPlus/api/goodsList.js"></script></head>'))
        if (url.pathname === '/cart/template/pc/HeziPlus/api/goodsList.js') {
            return request.respond({ contentType: 'application/javascript', body: `
                async function productGoods() {
                    const response = await fetch('/console/v1/product')
                    return { data: await response.json() }
                }
                async function eventPromotion(params) {
                    const response = await fetch('/console/v1/event_promotion/product/' + params.id + '/event_promotion')
                    return { data: await response.json() }
                }
                window.addEventListener('load', () => {
                    window.initialCardPromotions = (async () => {
                        await fetch('/console/v1/product/group/first')
                        const response = await productGoods()
                        const lists = await Promise.all(response.data.data.list.map(row => eventPromotion({ id: row.id })))
                        return lists.map(result => result.data.list)
                    })()
                })
            ` })
        }
        if (/^\/cart\/[\w-]+\.htm$/.test(url.pathname)) return html(fixture(url.pathname))
        if (url.pathname === '/home.htm') return html("<html><div id='addons_js' addons_js='[]'></div></html>")
        if (url.pathname.startsWith('/upload/') || url.pathname.startsWith('/storage/')) return request.respond({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="40"/>' })
        if (!url.pathname.startsWith('/console/')) return request.continue()
        const path = url.pathname.replace('/console/v1', '')
        requests.push({ path, method: request.method() })
        if (path === '/product') return request.respond({ contentType: 'application/json', body: JSON.stringify({
            status: 200, data: { list: [{ id: 101, event_promotions: [{ id: 9 }] }, { id: 102, event_promotions: [] }, { id: 103 }] },
        }) })
        if (path.startsWith('/event_promotion/product/')) return request.respond({ contentType: 'application/json', body: JSON.stringify({ status: 200, list: [{ id: 15 }] }) })
        if (path === '/account' && !request.headers().authorization) {
            return request.respond({ contentType: 'application/json', body: JSON.stringify({ status: 401 }) })
        }
        const data = { '/account': { account }, '/index': { account }, '/common': common, '/menu': { menu }, '/huixin/getMy': {}, '/huixin/getGroup': {}, '/cart': { list: [] }, '/order': { list: [], count: 0 } }[path] || { list: [], count: 0 }
        return request.respond({ contentType: 'application/json', body: JSON.stringify({ status: 200, data }) })
    })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    const cartReady = () => page.waitForSelector('.client-cart-catalog.is-ready', { visible: true, timeout: 15000 })
    const currentFrame = () => page.frames().find(frame => frame.name() === 'hezi-member-cart')
    async function settledHeight() {
        await page.waitForFunction(() => {
            const frame = document.querySelector('.client-cart-catalog')
            const body = frame?.contentDocument?.body
            return body && Math.abs(frame.getBoundingClientRect().height - Math.max(320, Math.ceil(body.getBoundingClientRect().height))) <= 2
        }, { timeout: 5000 })
        return page.$eval('.client-cart-catalog', frame => frame.getBoundingClientRect().height)
    }
    async function assertNoInnerScroll() {
        const metrics = await currentFrame().evaluate(() => ({
            viewport: innerHeight,
            contentBottom: document.querySelector('.fixture-content').getBoundingClientRect().bottom,
            scrollTop: document.scrollingElement.scrollTop,
            regions: [...document.querySelectorAll('html,body,.template,.el-container,.el-main')].map(node => ({
                selector: node.className || node.tagName,
                scrollHeight: node.scrollHeight, clientHeight: node.clientHeight,
                overflow: getComputedStyle(node).overflowY, scrollTop: node.scrollTop,
            })),
        }))
        assert.ok(metrics.contentBottom <= metrics.viewport + 2, `All content fits the iframe: ${JSON.stringify(metrics)}`)
        assert.equal(metrics.scrollTop, 0, 'The embedded document does not scroll')
        assert.ok(metrics.regions.every(region => !['auto', 'scroll'].includes(region.overflow) || region.scrollHeight <= region.clientHeight + 2), `No nested page shell scrolls: ${JSON.stringify(metrics)}`)
    }
    async function checkHeightUpdates(label) {
        const original = await settledHeight()
        await currentFrame().evaluate(() => {
            const extra = document.createElement('div')
            extra.id = 'height-extra'; extra.style.height = '700px'
            document.querySelector('.fixture-content').append(extra)
        })
        await page.waitForFunction(height => document.querySelector('.client-cart-catalog').getBoundingClientRect().height > height + 650, {}, original)
        const expanded = await settledHeight()
        await currentFrame().evaluate(() => document.getElementById('height-extra').remove())
        await page.waitForFunction(height => Math.abs(document.querySelector('.client-cart-catalog').getBoundingClientRect().height - height) <= 2, {}, original)
        await currentFrame().evaluate(() => {
            const img = new Image()
            img.className = 'fixture-image'
            document.querySelector('.fixture-content').append(img)
            setTimeout(() => { img.src = '/cart-height-image.svg' }, 50)
        })
        await page.waitForFunction(height => document.querySelector('.client-cart-catalog').getBoundingClientRect().height > height + 180, {}, original)
        await settledHeight()
        await currentFrame().evaluate(() => document.querySelector('.fixture-image').remove())
        await page.waitForFunction(height => Math.abs(document.querySelector('.client-cart-catalog').getBoundingClientRect().height - height) <= 2, {}, original)
        const stable = await page.evaluate(async () => {
            const heights = []
            for (let index = 0; index < 6; index++) {
                await new Promise(resolve => requestAnimationFrame(resolve))
                heights.push(document.querySelector('.client-cart-catalog').getBoundingClientRect().height)
            }
            return heights
        })
        assert.ok(stable.every(height => Math.abs(height - original) <= 2), `${label}: height remains stable after content shrinks`)
        await assertNoInnerScroll()
        return { label, original, expanded, stable }
    }
    async function assertCartShell() {
        await cartReady()
        await page.waitForFunction(() => document.querySelector('#header')?.children.length && document.querySelector('#footer')?.children.length)
        await page.waitForSelector('.Heziyun-loader-wrapper', { hidden: true })
        assert.equal(await page.$('.client-header,.client-sidebar,.clientarea-app'), null, 'Cart uses only the marketing shell')
        assert.equal(await page.evaluate(() => document.body.classList.contains('hezi-clientarea') || document.documentElement.classList.contains('hezi-clientarea')), false, 'Member global styling is absent')
        assert.ok(await page.$('.client-cart-layout .site-cart-content iframe'))
        assert.deepEqual(await currentFrame().evaluate(() => ['.top-menu', '.aside-menu'].map(selector => getComputedStyle(document.querySelector(selector)).display)), ['none', 'none'], 'The embedded legacy shell stays hidden')
    }
    await page.setViewport({ width: 1440, height: 1000 })
    await page.goto(`${base}/clientarea.html?view=cart`, { waitUntil: 'networkidle0' })
    await assertCartShell()
    assert.equal(await page.evaluate(() => localStorage.getItem('jwt')), null, 'The catalog opens without signing in')
    const promotions = await currentFrame().evaluate(() => window.initialCardPromotions)
    assert.deepEqual(promotions, [[{ id: 9 }], [], [{ id: 15 }]])
    assert.deepEqual(requests.filter(entry => entry.path.startsWith('/event_promotion/')).map(entry => entry.path),
        ['/event_promotion/product/103/event_promotion'], 'Only products missing the batched field need the plugin request')
    await currentFrame().evaluate(async () => {
        await window.productGoods()
        return window.eventPromotion({ id: 101, page: 2 })
    })
    assert.equal(requests.at(-1).path, '/event_promotion/product/101/event_promotion', 'Additional filters still use the plugin API')
    await page.goto(`${base}/clientarea.html?view=account`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.client-loading a[href*="view=login"]')
    await page.evaluate(() => localStorage.setItem('jwt', 'cart-fixture-jwt'))
    await page.goto(`${base}/clientarea.html?view=cart`, { waitUntil: 'networkidle0' })
    await assertCartShell()
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
        const resized = page.viewport().width !== viewport.width
        await page.setViewport(viewport)
        if (resized) { await page.reload({ waitUntil: 'networkidle0' }); await assertCartShell() }
        await settledHeight()
        await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 1, { timeout: 3000 })
        const layout = await page.evaluate(() => {
            const rect = selector => { const { top, bottom, left, right, width, height } = document.querySelector(selector).getBoundingClientRect(); return { top, bottom, left, right, width, height } }
            return { viewport: innerWidth, documentWidth: document.documentElement.scrollWidth, iframe: rect('.client-cart-catalog'), content: rect('.site-cart-content'), footer: rect('#footer'), header: rect('#header > *'), wide: [...document.querySelectorAll('body *')].filter(node => node.getBoundingClientRect().right > innerWidth + 1).slice(0, 12).map(node => ({ tag: node.tagName, class: typeof node.className === 'string' ? node.className : '', right: node.getBoundingClientRect().right })) }
        })
        assert.ok(layout.documentWidth <= viewport.width + 1, `${viewport.width}: no horizontal overflow: ${JSON.stringify(layout)}`)
        assert.ok(layout.iframe.left >= -1 && layout.iframe.right <= viewport.width + 1, `${viewport.width}: iframe fits viewport`)
        assert.ok(layout.iframe.top >= layout.header.bottom - 1, `${viewport.width}: iframe clears the marketing header`)
        assert.ok(layout.footer.top >= layout.iframe.bottom - 1, `${viewport.width}: footer follows embedded content`)
        assert.ok(layout.iframe.height > viewport.height, `${viewport.width}: long content expands beyond the viewport`)
        await assertNoInnerScroll()
        layouts.push(layout)
        await page.screenshot({ path: `${output}/cart-${viewport.width}.png`, fullPage: true })
        await page.evaluate(() => window.scrollTo({ top: document.scrollingElement.scrollHeight, behavior: 'instant' }))
        await page.waitForFunction(() => {
            const footer = document.querySelector('#footer').getBoundingClientRect()
            return footer.top < innerHeight && footer.bottom > 0
        }, { timeout: 3000 })
        layout.footerReachable = await page.evaluate(() => ({
            scrollTop: document.scrollingElement.scrollTop,
            scrollHeight: document.scrollingElement.scrollHeight,
            htmlOverflow: getComputedStyle(document.documentElement).overflowY,
            bodyOverflow: getComputedStyle(document.body).overflowY,
        }))
        if (viewport.width === 390) await page.screenshot({ path: `${output}/cart-390-footer.png` })
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        await page.mouse.move(viewport.width / 2, Math.min(viewport.height - 80, layout.iframe.top + 250))
        await page.mouse.wheel({ deltaY: 450 })
        await page.waitForFunction(() => document.scrollingElement.scrollTop > 100, { timeout: 3000 })
        await assertNoInnerScroll()
        layout.wheelScrollTop = await page.evaluate(() => document.scrollingElement.scrollTop)
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    }
    const heightUpdates = [await checkHeightUpdates('ResizeObserver')]
    const withoutResizeObserver = await page.evaluateOnNewDocument(() => { delete window.ResizeObserver })
    await page.reload({ waitUntil: 'networkidle0' })
    await assertCartShell()
    assert.equal(await page.evaluate(() => typeof ResizeObserver), 'undefined')
    heightUpdates.push(await checkHeightUpdates('Mutation/load fallback'))
    const narrowHeight = await settledHeight()
    await page.setViewport({ width: 640, height: 844 })
    await page.waitForFunction(height => document.querySelector('.client-cart-catalog').getBoundingClientRect().height < height - 30, {}, narrowHeight)
    const widerHeight = await settledHeight()
    await assertNoInnerScroll()
    await page.setViewport({ width: 390, height: 844 })
    await page.waitForFunction(height => Math.abs(document.querySelector('.client-cart-catalog').getBoundingClientRect().height - height) <= 2, {}, narrowHeight)
    await settledHeight()
    heightUpdates.push({ label: 'Responsive reflow without ResizeObserver', narrowHeight, widerHeight })
    await page.removeScriptToEvaluateOnNewDocument(withoutResizeObserver.identifier)
    const catalogHeight = await settledHeight()
    const frame = currentFrame()
    const catalogUrl = frame.url()
    await frame.click('#blocked-member')
    await frame.click('#blocked-external')
    await frame.click('#blocked-form')
    assert.equal(frame.url(), catalogUrl, 'Member, external and unrelated form destinations are blocked')
    await page.evaluate(() => window.postMessage({ type: 'hezi-cart-paid' }, location.origin))
    await frame.evaluate(() => parent.postMessage({ type: 'hezi-cart-paid' }, location.origin))
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)))
    assert.equal(new URL(page.url()).searchParams.get('view'), 'cart', 'Unrelated and non-checkout payment messages are ignored')
    await Promise.all([frame.waitForNavigation(), frame.click('#open-product')])
    await cartReady()
    assert.equal(new URL(frame.url()).pathname, '/cart/goods.htm', 'window.open keeps allowed commerce pages inside the iframe')
    const shortHeight = await settledHeight()
    assert.ok(shortHeight < catalogHeight - 1000, 'Navigating from long catalog to short product content shrinks the iframe')
    await assertNoInnerScroll()
    assert.equal((await browser.pages()).length, 2, 'Embedded commerce does not open a new tab')
    await Promise.all([frame.waitForNavigation(), frame.click('#open-cart')])
    await cartReady()
    assert.equal(new URL(frame.url()).pathname, '/cart/shoppingCar.htm')
    assert.equal(new URL(page.url()).searchParams.get('view'), 'cart', 'Inner commerce navigation preserves the outer page')

    await page.setViewport({ width: 1440, height: 1000 })
    await page.evaluate(() => { window.cartDocumentMarker = true })
    const consoleLink = '#header a[href="/clientarea.html?view=home"]'
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click(consoleLink)])
    await page.waitForSelector('.hp-profile')
    assert.equal(await page.evaluate(() => window.cartDocumentMarker), undefined, 'Returning to the console loads a member document')
    assert.ok(await page.$('.client-header'))
    assert.ok(await page.$('.client-sidebar'))
    assert.equal(await page.$('#header,#footer'), null, 'The member document omits marketing layout')
    await page.evaluate(() => { window.memberDocumentMarker = true })
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('.client-sidebar a[href="/clientarea.html?view=cart"]')])
    await assertCartShell()
    assert.equal(await page.evaluate(() => window.memberDocumentMarker), undefined, 'Member-to-cart navigation loads the marketing document')
    const settlementFrame = currentFrame()
    await Promise.all([settlementFrame.waitForNavigation(), settlementFrame.click('#checkout')])
    await cartReady()
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), settlementFrame.evaluate(() => parent.postMessage({ type: 'hezi-cart-paid' }, location.origin))])
    await page.waitForSelector('.finance-page')
    const paidUrl = new URL(page.url())
    assert.equal(paidUrl.searchParams.get('view'), 'finance')
    assert.equal(paidUrl.searchParams.get('tab'), 'orders')
    assert.ok(await page.$('.client-header'))
    assert.equal(await page.$('#header,#footer'), null, 'Payment returns to the member document without marketing layout')
    assert.ok(requests.every(request => request.method === 'GET'), 'The fixture performs no backend writes')
    assert.deepEqual(errors, [])
    await writeFile(`${output}/results.json`, JSON.stringify({ built, layouts, heightUpdates, catalogHeight, shortHeight, documents, requests, errors }, null, 2))
    console.log(`PASS cart marketing shell (${built ? 'production' : 'source'}): auto-height grows/shrinks with content and images; no nested page scroll; wheel over iframe scrolls the outer page; ResizeObserver fallback; desktop/mobile/footer; same-frame commerce; member/cart navigation; checkout returns to orders; no backend writes.`)
} catch (cause) {
    console.error(JSON.stringify({ errors, documents, requests }, null, 2))
    throw cause
} finally {
    await browser?.close()
    if (built) await new Promise(resolve => server.httpServer.close(resolve))
    else await server.close()
}
