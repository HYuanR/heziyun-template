import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

// All backend requests, including the order submission, are intercepted locally.
const base = new URL(process.argv[2] || 'http://127.0.0.1:5175')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(path.join(root, '.verify-browser-'))
const artifacts = path.resolve(root, '../../../.tmp/commerce-check/settlement')
const fixturePath = '/src/views/settlement/' + path.basename(fixture)
await mkdir(artifacts, { recursive: true })
await writeFile(path.join(fixture, 'cart.js'), `import { createApp } from 'vue'; import CartPage from '/src/views/clientarea/pages/CartPage.vue'; import i18n from '/src/i18n/index.js'; createApp(CartPage).use(i18n).mount('#app')`)
await writeFile(path.join(fixture, 'settle.js'), `import { createApp } from 'vue'; import App from '../index.vue'; import i18n from '/src/i18n/index.js'; import '@arco-design/web-vue/dist/arco.css'; createApp(App).use(i18n).mount('#app')`)
await writeFile(path.join(fixture, 'index.html'), `<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="app"></div><script type="module">import{createApp}from'vue';import'@arco-design/web-vue/dist/arco.css';import App from'../index.vue';import i18n from'@/i18n/index.js';createApp(App).use(i18n).mount('#app')</script></body></html>`)
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
let browser
try {
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    const errors = []
    const orders = []
    let failQuote = false
    let memberCheckout = false
    let unauthorized = 0
    const memberHtml = `<!doctype html><meta charset="utf-8"><div id="header">Header</div><div id="app"></div><div id="footer">Footer</div>
        <script type="module" src="${fixturePath}/cart.js"></script>`
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewport({ width: 1440, height: 1000 })
    await page.setRequestInterception(true)
    page.on('request', async request => {
        const url = new URL(request.url())
        if (url.origin !== base.origin) return request.abort()
        if (memberCheckout) {
            const html = body => request.respond({ status: 200, contentType: 'text/html', body })
            if (url.pathname === '/clientarea.html') return html(url.searchParams.get('view') === 'cart' ? memberHtml : '<div>Fixture login</div>')
            if (url.pathname === '/settlement.html') return html(memberHtml.replace('/cart.js', '/settle.js'))
            if (['/goodsList.html', '/shoppingCar.html'].includes(url.pathname)) {
                return html('<div id="header">Header</div><a href="/cart/shoppingCar.htm">Open cart</a><div id="footer">Footer</div>')
            }
        }
        if (['/src/views/header/index.js', '/src/views/footer/index.js'].includes(url.pathname)) {
            return request.respond({ status: 200, contentType: 'application/javascript', body: '' })
        }
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const respond = (data, status = 200) => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, msg: status === 200 ? 'Fixture response' : 'Fixture quote failed', data }) })
        const api = url.pathname.replace('/console/v1', '')
        if (api === '/menu') return respond({ menu: [] })
        if (api === '/cart') return respond({ list: [{ product_id: 12, qty: 1, config_options: {} }] })
        if (api === '/common') return respond({ currency_prefix: '¥', currency_code: 'CNY', custom_fields: { before_settle: 0 }, terms_service_url: '/terms.html', terms_privacy_url: '/privacy.html' })
        if (api === '/product/12') return respond({ product: { id: 12, name: '香港云服务器 · 标准型' } })
        if (api === '/product/12/config_option') return failQuote ? respond({}, 500) : respond({ price: '100.00', price_total: '80.00', billing_cycle: '月', price_client_level_discount: 5, price_promo_code_discount: 10, price_event_promotion_discount: 5, preview: [{ name: '地域', value: '中国香港' }, { name: 'CPU', value: '2 核' }, { name: '内存', value: '4 GB' }, { name: '系统', value: 'Ubuntu 24.04 LTS' }] })
        if (api === '/product/settle') {
            if (memberCheckout && !request.headers().authorization) {
                unauthorized++
                if (unauthorized === 2) return request.respond({ status: 401, contentType: 'application/json', body: JSON.stringify({ status: 401 }) })
                return respond({}, 401)
            }
            orders.push(JSON.parse(request.postData()))
            return respond({ order_id: 7, amount: '80.00' })
        }
        if (api === '/order/7') return respond({ order: { id: 7, amount: '80.00', status: 'Unpaid', type: 'new' }, customfields: {} })
        if (api === '/gateway') return respond({ list: [{ id: 1, name: 'alipay', title: 'Alipay' }] })
        if (api === '/account') return respond({ account: { credit: '0' } })
        if (api === '/credit_limit') return respond({ status: 'Disabled', remaining_amount: '0' })
        if (api === '/pay/7/status') return respond({ status: 'Unpaid' })
        return respond({}, 404)
    })
    const url = new URL(`/src/views/settlement/${path.basename(fixture)}/index.html`, base).href
    await page.goto(url, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.empty-panel')
    assert.equal(await page.$eval('.browse-link', node => node.getAttribute('href')), '/goodsList.html')
    await page.evaluate(() => sessionStorage.setItem('product_information', JSON.stringify({ id: 12, qty: 2, config_options: { cpu: 2 }, customfield: { promo_code: 'SAVE' }, self_defined_field: {} })))
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.submit-button:not([disabled])')
    assert.match(await page.$eval('.grand-total dd', node => node.textContent), /80\.00/)
    await page.screenshot({ path: path.join(artifacts, 'desktop.png'), fullPage: true })
    await page.click('.submit-button')
    await page.waitForSelector('#settlement-agreement-error')
    assert.equal(orders.length, 0)
    await page.screenshot({ path: path.join(artifacts, 'desktop.png'), fullPage: true })
    await page.setViewport({ width: 390, height: 844 })
    await page.screenshot({ path: path.join(artifacts, 'mobile.png'), fullPage: true })
    const overflow = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, nodes: [...document.querySelectorAll('body *')].filter(node => node.getBoundingClientRect().right > innerWidth + 1).slice(0, 12).map(node => ({ tag: node.tagName, class: node.className, right: node.getBoundingClientRect().right, width: getComputedStyle(node).width })) }))
    assert.ok(overflow.scroll <= overflow.width + 1, `mobile document should not overflow: ${JSON.stringify(overflow)}`)
    failQuote = true
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.quote-alert')
    assert.equal(await page.$eval('.submit-button', node => node.disabled), true)
    failQuote = false
    await page.click('.quote-alert button')
    await page.waitForSelector('.submit-button:not([disabled])')
    await page.evaluate(() => localStorage.setItem('arco-locale', 'en-US'))
    await page.reload({ waitUntil: 'networkidle0' })
    assert.equal(await page.$eval('.commerce-heading h1', node => node.textContent.trim()), 'Confirm order')
    await page.waitForSelector('.submit-button:not([disabled])')
    await page.click('.agreement-region .arco-checkbox')
    await page.click('.submit-button')
    await page.waitForSelector('.arco-modal')
    await page.waitForFunction(() => document.querySelector('.arco-modal')?.textContent.includes('80.00'))
    assert.equal(orders.length, 1)
    assert.deepEqual(orders[0], { product_id: 12, config_options: { cpu: 2 }, customfield: { promo_code: 'SAVE' }, self_defined_field: {}, qty: 2, expected_amount: '80.00' })
    assert.equal(await page.evaluate(() => sessionStorage.getItem('settleItem')), null)

    const hash = await page.evaluate(async () => {
        const { saveCheckout, readCheckout, checkoutReference } = await import('/src/views/commerce/checkout-storage.js')
        localStorage.setItem('jwt', 'fixture-account-A')
        const values = { product_information: { id: 12, qty: 3, config_options: { password: 'checkout-private-fixture' } } }
        const set = Storage.prototype.setItem
        let blockBoth = false
        Storage.prototype.setItem = function (key, value) {
            if (key.startsWith('heziplus.checkout.') && (blockBoth || this === sessionStorage)) return
            return set.call(this, key, value)
        }
        try {
            const saved = saveCheckout(values)
            if (!saved || Object.values(localStorage).some(value => value.includes('checkout-private-fixture') || value.includes(saved.slice(10)))) throw new Error('Persistent backup exposes checkout data')
            blockBoth = true
            if (saveCheckout(values)) throw new Error('Silent writes must fail the handoff')
            blockBoth = false
            const expired = saveCheckout(values)
            const now = Date.now
            try {
                Date.now = () => now() + 25 * 60 * 60 * 1000
                if (readCheckout(checkoutReference(expired))) throw new Error('Expired checkout restored')
            } finally { Date.now = now }
            return saved
        } finally { Storage.prototype.setItem = set }
    })
    await page.goto(url + '?id=12' + hash, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.submit-button:not([disabled])')
    await page.evaluate(() => localStorage.setItem('jwt', 'fixture-account-B'))
    await page.click('.agreement-region .arco-checkbox')
    await page.click('.submit-button')
    await page.waitForSelector('.checkout-alert.arco-alert-error')
    assert.equal(orders.length, 1, 'Account B cannot submit account A’s pending order')
    await page.reload({ waitUntil: 'networkidle0' })
    assert.equal(await page.$('.submit-button:not([disabled])'), null)
    await page.evaluate(() => {
        localStorage.setItem('jwt', 'fixture-account-A')
        sessionStorage.setItem('product_information', JSON.stringify({ id: 12, qty: 97, config_options: {} }))
    })
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.submit-button:not([disabled])')
    await page.click('.agreement-region .arco-checkbox')
    await page.click('.submit-button')
    await page.waitForSelector('.arco-modal')
    assert.deepEqual(orders[1], { product_id: '12', config_options: { password: 'checkout-private-fixture' }, qty: 3, customfield: {}, self_defined_field: {} })
    assert.equal(await page.evaluate(async () => {
        const { readCheckout, checkoutReference } = await import('/src/views/commerce/checkout-storage.js')
        return readCheckout(checkoutReference())
    }), null, 'An accepted order consumes the matching handoff')
    assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem('product_information')).qty), 97, 'Finishing a checkout preserves unrelated configuration')
    memberCheckout = true
    await page.evaluate(() => localStorage.removeItem('jwt'))
    await page.evaluateOnNewDocument(() => {
        Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('Fixture unavailable') } })
    })
    await page.goto(base.origin + '/clientarea.html?view=cart', { waitUntil: 'networkidle0' })
    const catalog = page.frames().find(frame => new URL(frame.url()).pathname === '/goodsList.html')
    assert.ok(catalog, 'A member with disabled session storage uses the existing recoverable catalog')
    assert.equal(await catalog.$eval('#header', node => getComputedStyle(node).display), 'none')
    assert.equal(await catalog.$eval('#footer', node => getComputedStyle(node).display), 'none')
    await Promise.all([catalog.waitForNavigation(), catalog.click('a')])
    assert.equal(new URL(catalog.url()).pathname, '/shoppingCar.html')
    await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle0' }),
        catalog.evaluate(async () => {
            const { saveCheckout } = await import('/src/views/commerce/checkout-storage.js')
            const checkout = saveCheckout({ shoppingCartList: [0], shoppingCartSnapshot: [{ position: 0, product_id: 12, qty: 1 }] })
            parent.postMessage({ type: 'hezi-cart-login', checkout }, location.origin)
        }),
    ])
    const login = new URL(page.url())
    assert.equal(login.searchParams.get('view'), 'login')
    assert.equal(login.searchParams.get('returnUrl'), '/clientarea.html?view=cart&checkout=cart')
    assert.match(login.hash, /^#checkout=/)
    await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle0' }),
        page.evaluate(async () => {
            const { finishAuthentication } = await import('/src/views/clientarea/pages/auth-api.js')
            await finishAuthentication({ jwt: 'fixture-member' })
        }),
    ])
    const resumed = page.frames().find(frame => new URL(frame.url()).pathname === '/settlement.html')
    assert.ok(resumed, 'The authenticated member returns to the selected cart in the member shell')
    assert.equal(new URL(resumed.url()).search, '?cart=1')
    assert.notEqual(new URL(resumed.url()).hash, login.hash, 'Guest handoff was rebound after login')
    assert.deepEqual(await resumed.evaluate(async () => {
        const { readCheckout, checkoutReference } = await import('/src/views/commerce/checkout-storage.js')
        return readCheckout(checkoutReference()).shoppingCartList
    }), [0])
    for (const embedded of [false, true]) {
        const directHash = await page.evaluate(async () => {
            localStorage.removeItem('jwt')
            const { saveCheckout } = await import('/src/views/commerce/checkout-storage.js')
            return saveCheckout({ product_information: { id: 12, qty: 2, config_options: { plan: 'SSL' } } })
        })
        let frame
        if (embedded) {
            await page.goto(base.origin + '/clientarea.html?view=cart', { waitUntil: 'networkidle0' })
            frame = page.frames().find(candidate => candidate.name() === 'hezi-member-cart')
            await frame.goto(base.origin + '/settlement.html' + directHash, { waitUntil: 'networkidle0' })
        } else {
            await page.goto(base.origin + '/settlement.html?id=12' + directHash, { waitUntil: 'networkidle0' })
            frame = page.mainFrame()
        }
        await frame.waitForSelector('.submit-button:not([disabled])')
        await frame.click('.agreement-region .arco-checkbox')
        await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), frame.click('.submit-button')])
        const auth = new URL(page.url())
        assert.equal(auth.searchParams.get('view'), 'login')
        assert.equal(auth.searchParams.get('returnUrl'), embedded ? '/clientarea.html?view=cart&checkout=direct' : '/settlement.html?id=12')
        assert.equal(auth.hash, directHash)
        if (!embedded) {
            const failed = await page.evaluate(async () => {
                const { finishAuthentication } = await import('/src/views/clientarea/pages/auth-api.js')
                const { readCheckout, checkoutReference } = await import('/src/views/commerce/checkout-storage.js')
                const set = Storage.prototype.setItem
                Storage.prototype.setItem = function (key, value) {
                    if (!key.startsWith('heziplus.checkout.')) return set.call(this, key, value)
                }
                try {
                    await finishAuthentication({ jwt: 'signed-in-buyer' })
                    return false
                } catch (error) {
                    return Boolean(error.message && !localStorage.getItem('jwt') && readCheckout(checkoutReference())?.product_information?.qty === 2)
                } finally { Storage.prototype.setItem = set }
            })
            assert.equal(failed, true, 'Failed guest rebinding preserves the original draft for login retry')
            assert.equal(page.url(), auth.href)
        }
        await Promise.all([
            page.waitForNavigation({ waitUntil: 'networkidle0' }),
            page.evaluate(async () => {
                const { finishAuthentication } = await import('/src/views/clientarea/pages/auth-api.js')
                await finishAuthentication({ jwt: 'signed-in-buyer' })
            }),
        ])
        frame = embedded ? page.frames().find(candidate => candidate.name() === 'hezi-member-cart') : page.mainFrame()
        assert.equal(new URL(frame.url()).pathname, '/settlement.html')
        assert.notEqual(new URL(frame.url()).hash, directHash)
        await frame.waitForSelector('.submit-button:not([disabled])')
        await frame.click('.agreement-region .arco-checkbox')
        await frame.click('.submit-button')
        await frame.waitForSelector('.arco-modal')
        assert.deepEqual(orders.at(-1).config_options, { plan: 'SSL' })
    }
    assert.equal(unauthorized, 2)
    assert.equal(orders.length, 4, 'Each guest direct order is submitted exactly once after authentication')
    assert.deepEqual(errors, [])
    console.log('PASS browser: empty/configured checkout; quote failure/retry; terms validation; mobile overflow; Chinese/English; mocked order/payment integration; no page errors.')
    console.log(`Screenshots: ${artifacts}`)
} finally {
    await browser?.close()
    const target = path.resolve(fixture)
    if (target.startsWith(root + path.sep)) await rm(target, { recursive: true, force: true })
}
