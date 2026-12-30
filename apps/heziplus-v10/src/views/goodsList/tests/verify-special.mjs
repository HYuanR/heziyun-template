import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

// Every backend request, including mutations, is intercepted by this isolated fixture.
const base = (process.argv[2] || 'http://127.0.0.1:5173').replace(/\/$/, '')
const pageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = resolve(pageRoot, '../../../.tmp/goods-list-check')
await mkdir(output, { recursive: true })
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const groups = [{ id: 101, name: 'Cloud products', type: '' }]
const series = [
    { id: 201, name: 'Domain registration', type: 'domain' },
    { id: 202, name: 'SSL certificates', type: 'ssl' },
    { id: 203, name: 'Cloud servers', type: 'normal' },
]
const prices = [
    { buyyear: 1, buyprice: 12, renewprice: 15 },
    { buyyear: 2, buyprice: 22, renewprice: 25 },
]
const certificate = {
    id: 901, name: 'Fixture SSL', brand_name: 'Fixture CA', brand_id: 11,
    cert_type: 'DV', default_type: 'single', support_standard: 1,
    support_san: 1, support_wildcard: 1, min_san_count: 2,
    max_domain: 10, domain_num: 1,
    prices: [{ years: 1, base_price: 100 }, { years: 2, base_price: 180 }],
}
let browser
let fixtureDirectory
try {
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    const requests = []
    const runtimeErrors = []
    // Keep an ordinary cart item before the domain row to exercise original cart positions.
    let cart = [{ product_id: 999, config_options: {}, qty: 1, customfield: {} }]
    let failCartReads = 0
    let failNextQuote = false
    let delayedQuoteQty = null
    let specialOnly = false
    let includeDomainOnlyGroup = false
    page.on('pageerror', error => runtimeErrors.push(error.message))
    await page.setViewport({ width: 1440, height: 900 })
    await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'no-preference'}])
    await page.setRequestInterception(true)
    page.on('request', async request => {
        const url = new URL(request.url())
        if (['/src/views/header/index.js', '/src/views/footer/index.js'].includes(url.pathname)) {
            return request.respond({ status: 200, contentType: 'application/javascript', body: '' })
        }
        if (url.pathname === '/settlement.html') {
            return request.respond({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Fixture settlement</title>' })
        }
        if (url.pathname === '/cart/goodsList.htm') {
            return request.respond({ status: 200, contentType: 'text/html', body: `<!doctype html><script id="addons_js" addons_js='[{"id":71,"name":"IdcsmartDomain"}]'></script>` })
        }
        if (url.pathname === '/plugin/71/buyDomain.htm') {
            return request.respond({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Fixture domain registration</title>' })
        }
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const record = {
            method: request.method(), path: url.pathname,
            query: Object.fromEntries(url.searchParams),
            body: request.postData() ? JSON.parse(request.postData()) : null,
        }
        requests.push(record)
        const respond = (data, status = 200) => request.respond({
            status: 200, contentType: 'application/json',
            headers: { 'access-control-allow-origin': base },
            body: JSON.stringify({ status, msg: 'Fixture response', data }),
        }).catch(() => {})
        const path = url.pathname.replace('/console/v1', '')
        if (path === '/huixin/shop') return respond({ list: [
            { id: 1, typeid: 10, title: 'Featured cloud', cpu: 2, ram: 4, money: '29.00', url: '/cart/goods.htm?id=999' },
            { id: 2, typeid: 20, title: 'Dedicated server', cpu: 8, ram: 16, money: '149.00', url: '/cart/goods.htm?id=1000' },
        ] })
        if (path === '/common') return respond({
            currency_prefix: '\u00a5', currency_code: 'CNY',
            custom_fields: { before_settle: 0 },
        })
        if (path === '/product/group/first') {
            const list = includeDomainOnlyGroup ? [
                { id: 102, name: 'Domain-only products', type: '' },
                ...groups,
            ] : groups
            return respond({ list, count: list.length })
        }
        if (path === '/product/group/second') {
            const scopedSeries = includeDomainOnlyGroup && record.query.id === '102' ? [
                { id: 204, name: 'Domain-only registration', type: 'domain' },
                { id: 205, name: 'Domain-only SSL', type: 'ssl' },
            ] : series
            const list = specialOnly ? scopedSeries.filter(item => item.type !== 'normal') : scopedSeries
            return respond({ list, count: list.length })
        }
        if (path === '/product') {
            const id = Number(record.query.id)
            return respond({ list: [{
                id: id === 201 || id === 204 ? 777 : id === 202 || id === 205 ? 888 : 999,
                name: id === 201 || id === 204 ? 'Domain base product' : id === 202 || id === 205 ? 'SSL base product' : 'Ordinary server',
                description: '', price: '29.00', cycle: '\u6708',
                event_promotions: [{ id: 7, name: 'Fixture sale', type: 'reduce', full: 50, value: 10 }],
                product_group_id_first: 101, product_group_id_second: id,
            }], count: 1 })
        }
        if (path === '/idcsmart_domain/domain_suffix') return respond([
            { suffix: '.com', allow_zh: 1 }, { suffix: '.net', allow_zh: 0 },
        ])
        if (path === '/idcsmart_domain/config') return respond({
            default_search_domain: '.com', batch_search_domain: 1, number_limit: 5,
        })
        if (path === '/idcsmart_domain/check_domain') return respond([
            { name: `${record.query.domain}${record.query.suffix}`, avail: 1 },
            { name: 'taken.com', avail: 0 },
        ])
        if (path === '/idcsmart_domain/get_price') return respond(prices)
        if (path === '/idcsmart_domain/whois') return respond('Fixture registrar and expiry')
        if (path === '/idcsmart_domain/bulk_check') return respond({
            avail: [{ name: 'bulk.com', avail: 1 }, { name: 'bulk2.net', avail: 1 }], unavail: [{ name: 'taken.com', avail: 0 }], fail: [],
        })
        if (path === '/idcsmart_ssl/brand') return respond({ list: [
            { id: 11, name: 'Fixture CA' }, { id: 12, name: 'Second CA' },
        ] })
        if (path === '/idcsmart_ssl/product') return respond({
            products: [certificate], cert_types: ['DV', 'OV', 'EV'],
            brands: [{ id: 11, name: 'Fixture CA' }, { id: 12, name: 'Second CA' }],
        })
        if (path === '/promo_code/apply') {
            if (record.body.promo_code !== 'SAVE10') return respond({}, 400)
            return setTimeout(() => respond({ discount: 10 }), 250)
        }
        if (path === '/product/888/config_option' && record.method === 'POST') {
            if (failNextQuote) {
                failNextQuote = false
                return respond({}, 500)
            }
            const total = Number(record.body.config_options.years) * 100 * Number(record.body.qty)
            const discount = record.body.config_options.promo_code === 'SAVE10' ? 10 : 0
            const result = { price: total, price_total: total - 5 - discount,
                price_promo_code_discount: discount, price_client_level_discount: 5,
                price_event_promotion_discount: 0,
                preview: [{ name: 'Certificate', value: 'Fixture SSL', price: total }],
            }
            if (Number(record.body.qty) === delayedQuoteQty) return setTimeout(() => respond(result), 800)
            return respond(result)
        }
        if (path === '/cart' && record.method === 'GET') {
            if (failCartReads > 0) {
                failCartReads--
                return respond({}, 500)
            }
            return respond({ list: cart, count: cart.length })
        }
        if (path === '/cart' && record.method === 'POST') {
            cart.push(...(record.body.products || [record.body]))
            return respond({})
        }
        if (/^\/cart\/\d+$/.test(path) && record.method === 'PUT') {
            cart[Number(path.split('/').at(-1))] = record.body
            return respond({})
        }
        if (/^\/cart\/\d+$/.test(path) && record.method === 'DELETE') {
            cart.splice(Number(path.split('/').at(-1)), 1)
            return respond({})
        }
        if (path === '/cart/batch' && record.method === 'DELETE') {
            cart = []
            return respond({})
        }
        return respond({}, 404)
    })

    fixtureDirectory = await mkdtemp(resolve(pageRoot, '.verify-special-'))
    const fixtureUrl = `${base}/src/views/goodsList/${basename(fixtureDirectory)}/index.html`
    await writeFile(resolve(fixtureDirectory, 'index.html'), `<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="app"></div><script type="module">import{createApp}from'vue';import'@arco-design/web-vue/dist/arco.css';import Component from'../index.vue';import i18n from'@/i18n/index.js';createApp(Component).use(i18n).mount('#app')</script></body></html>`)
    await writeFile(resolve(fixtureDirectory, 'embedded.html'), `<!doctype html><html><head><meta charset="UTF-8"></head><body><div id="app"></div>
        <script type="module">
            import { createApp } from 'vue'
            import '@arco-design/web-vue/dist/arco.css'
            import ShopList from '@/components/index/shopList.vue'
            import i18n from '@/i18n/index.js'
            import { intersectDirective } from '@/utils/intersect.js'
            const categoryData = [{ id: 10, title: 'Cloud products' }, { id: 20, title: 'Servers' }]
            createApp(ShopList, { categoryData }).use(i18n).directive('intersect', intersectDirective).mount('#app')
        </script></body></html>`)
    const open = async id => {
        await page.goto(`${fixtureUrl}?fpg_id=101&spg_id=${id}&host_id=45`, { waitUntil: 'networkidle0' })
    }
    const backend = path => requests.filter(item => item.path === `/console/v1${path}`)
    const selectArco = async (selector, value) => {
        await page.click(selector)
        await page.waitForFunction(() => [...document.querySelectorAll('.arco-select-option')].some(node => node.getBoundingClientRect().width > 0))
        await page.$$eval('.arco-select-option', (nodes, desired) => {
            const visible = nodes.filter(node => node.getBoundingClientRect().width > 0)
            const option = visible.find(node => node.textContent.trim() === desired || node.textContent.trim().startsWith(desired + ' '))
            if (!option) throw new Error('Missing select option: ' + desired)
            option.click()
        }, String(value))
    }
    const setNumber = async (selector, value) => page.$eval(selector, (wrapper, next) => {
        const input = wrapper.matches('input') ? wrapper : wrapper.querySelector('input')
        if (!input) throw new Error('Number input is required')
        input.focus()
        input.value = String(next)
        input.dispatchEvent(new Event('input', { bubbles: true }))
        input.dispatchEvent(new Event('change', { bubbles: true }))
        input.blur()
    }, value)
    const clickCheckbox = async selector => page.$eval(selector, input => (input.closest('label') || input).click())
    const assertReducedMotion = async label => {
        const moving = await page.$$eval('.Heziyun-goodsList, .Heziyun-goodsList *', nodes => nodes.flatMap(node => {
            const style = getComputedStyle(node)
            return ['transitionDuration', 'transitionDelay', 'animationDuration', 'animationDelay']
                .some(property => style[property].split(',').some(value => Number.parseFloat(value) !== 0))
                ? [{ tag: node.tagName, class: node.getAttribute('class'), transition: style.transitionDuration, animation: style.animationDuration }]
                : []
        }))
        assert.deepEqual(moving, [], label)
    }

    // Assertions are intentionally against the real shared page integration, not a stand-alone child.
    await open(201)
    await page.waitForSelector('.domain-catalog')
    assert.equal(await page.$('.hz-catalog__state a[href*="goodsList.htm"]'), null,
        'Domain selection renders its shopping interface in the full page')
    assert.ok(backend('/idcsmart_domain/domain_suffix').some(item => item.query.host_id === '45'),
        'Existing host context comes from the URL, not the domain base product ID')
    assert.equal(await page.$('.hz-catalog__cards'), null, 'Domain products do not render as ordinary cards')
    assert.ok(await page.$('.domain-catalog .arco-select-view'), 'Domain suffixes use the maintained Arco Select')
    assert.equal(await page.$('.domain-catalog select'), null, 'Domain selectors no longer depend on browser-native popup styling')

    const searchesBeforeComposition = backend('/idcsmart_domain/check_domain').length
    await page.$eval('[data-testid="domain-search"] input', node => {
        node.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
        node.value = 'intermediate'
        node.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
        node.closest('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    assert.equal(backend('/idcsmart_domain/check_domain').length, searchesBeforeComposition,
        'Submitting an intermediate IME value does not query domains')
    await page.$eval('[data-testid="domain-search"] input', node => {
        node.value = 'committed'
        node.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
    })
    await page.waitForSelector('.domain-clear')
    await page.click('.domain-clear')
    assert.equal(await page.$eval('[data-testid="domain-search"] input', node => node.value === '' && document.activeElement === node), true,
        'Explicit clear resets the domain value and restores focus')
    assert.equal(backend('/idcsmart_domain/check_domain').length, searchesBeforeComposition)

    await page.type('[data-testid="domain-search"] input', 'fixture')
    await page.click('.domain-search-form button[type="submit"]')
    await page.waitForFunction(() => document.querySelectorAll('.domain-result').length === 2 && !document.querySelector('.domain-result button.primary')?.disabled)
    assert.equal(await page.$eval('.domain-result', node => {
        const style = getComputedStyle(node)
        return style.animationName !== 'none' && Number.parseFloat(style.animationDuration) > 0
    }), true, 'New domain results have an entrance animation without keeping obsolete result rows')
    const search = backend('/idcsmart_domain/check_domain').at(-1)
    assert.deepEqual(search.query, { domain: 'fixture', suffix: '.com', host_id: '45' })
    assert.ok(backend('/idcsmart_domain/get_price').some(item => item.query.name === 'fixture.com' && item.query.host_id === '45'))
    await page.click('.domain-prices summary')
    assert.match(await page.$eval('.domain-prices', node => node.textContent), /12[\s\S]*15[\s\S]*22[\s\S]*25/,
        'Original registration and renewal prices remain available for each year')
    await page.click('.domain-result:nth-of-type(2) button')
    await page.waitForSelector('.domain-whois')
    assert.match(await page.$eval('.domain-whois', node => node.textContent), /Fixture registrar/)
    await page.click('.domain-result button.primary')
    await page.waitForSelector('[data-testid="domain-cart-year"]:not(.arco-select-view-disabled)')
    assert.deepEqual(backend('/cart').find(item => item.method === 'POST').body, {
        product_id: 777, config_options: { domain: 'fixture.com', year: 1 }, qty: 1,
        customfield: { is_domain: 1 },
    }, 'Domain cart uses the generic base product, preserving its domain metadata')
    await selectArco('[data-testid="domain-cart-year"]', '2')
    await page.waitForFunction(() => document.querySelector('.domain-cart-item .domain-amount')?.textContent.includes('22'))
    assert.equal(backend('/cart/1').at(-1).method, 'PUT', 'Cart positions are preserved before filtering ordinary items')
    assert.equal(Number(backend('/cart/1').at(-1).body.config_options.year), 2)
    await clickCheckbox('.domain-cart-item input[type="checkbox"]')
    assert.equal(await page.$eval('.domain-checkout', node => node.disabled), false)
    await page.screenshot({ path: resolve(output, 'special-domain-desktop.png'), fullPage: true })
    failCartReads = 1
    await page.click('.domain-cart-item button')
    await page.waitForSelector('.domain-cart .domain-error button:not([disabled])')
    assert.equal(backend('/cart/1').at(-1).method, 'DELETE')
    assert.equal(await page.$eval('.domain-cart-item', node => {
        const controls = [...node.querySelectorAll('button, input[type="checkbox"]')]
        const years = [...node.querySelectorAll('[data-testid="domain-cart-year"]')]
        return controls.length > 0 && controls.every(control => control.disabled)
            && years.every(control => control.classList.contains('arco-select-view-disabled') || control.getAttribute('aria-disabled') === 'true' || control.querySelector('input')?.disabled)
    }), true,
        'After a successful removal and failed cart refresh, stale positions cannot be mutated')
    assert.equal(await page.$eval('.domain-checkout', node => node.disabled), true,
        'A stale cart cannot proceed to checkout')
    assert.equal(await page.$eval('.domain-result button.primary', node => node.disabled), true,
        'Adding another domain waits for a trustworthy cart refresh')
    await page.click('.domain-cart .domain-error button')
    await page.waitForFunction(() => !document.querySelector('.domain-cart-item'))
    await page.waitForFunction(() => !document.querySelector('.domain-cart .domain-error'))
    await page.click('.domain-tabs button:nth-child(2)')
    await page.type('.domain-bulk-form textarea', 'bulk.com\nbulk2.net\ntaken.com')
    await page.click('.domain-bulk-form button[type="submit"]')
    await page.waitForFunction(() => !!document.querySelector('.domain-result input[type="checkbox"]:not([disabled])'))
    assert.equal(backend('/idcsmart_domain/bulk_check').at(-1).query.domains, 'bulk.com,bulk2.net,taken.com')
    await page.waitForFunction(() => document.querySelectorAll('.domain-result input[type="checkbox"]:not([disabled])').length === 2)
    await clickCheckbox('.domain-results .domain-bulk-actions input[type="checkbox"]')
    await page.waitForFunction(() => !document.querySelector('.domain-results .domain-bulk-actions button')?.disabled)
    failCartReads = 1
    await page.click('.domain-results .domain-bulk-actions button')
    await page.waitForSelector('.domain-cart .domain-error button:not([disabled])').catch(async error => {
        console.log(JSON.stringify({ recent: requests.slice(-8), state: await page.$eval('.domain-layout', node => node.innerText) }))
        await page.screenshot({ path: resolve(output, 'special-failure.png'), fullPage: true })
        throw error
    })
    assert.equal(await page.$eval('.domain-results .domain-bulk-actions button', node => node.disabled), true,
        'A successful batch add with a failed refresh also blocks repeated additions')
    assert.equal(await page.$eval('.domain-checkout', node => node.disabled), true)
    await page.click('.domain-cart .domain-error button')
    await page.waitForSelector('.domain-cart-item')
    const batch = backend('/cart').filter(item => item.method === 'POST').at(-1).body
    assert.equal(batch.products[0].config_options.domain, 'bulk.com')
    assert.equal(Number(batch.products[0].product_id), 777)
    await page.click('[data-testid="domain-cart-clear"]')
    await page.waitForSelector('[role="dialog"] [data-testid="domain-clear-cancel"]', { visible: true })
    const clearDialogRadii = await page.$eval('.Heziyun-goodsList [role="dialog"] [data-testid="domain-clear-cancel"]', cancel => {
        const dialog = cancel.closest('.arco-modal')
        const confirm = dialog.querySelector('[data-testid="domain-clear-confirm"]')
        return [dialog, cancel, confirm].map(node => getComputedStyle(node).borderRadius)
    })
    assert.deepEqual(clearDialogRadii, ['0px', '0px', '0px'], 'The catalog confirmation dialog and its actions have square corners')
    assert.equal(await page.$eval('[data-testid="domain-clear-confirm"]', node => node.disabled), false,
        'Arco confirmation exposes a deliberate clear action')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-testid="domain-clear-cancel"]', { hidden: true })
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'domain-cart-clear')
    assert.equal(backend('/cart/batch').length, 0, 'Dismissing the cart modal performs no mutation')


    await open(202)
    await page.waitForSelector('.hz-ssl')
    await page.waitForFunction(() => document.querySelector('.hz-ssl')?.textContent.includes('Fixture SSL'))
    await page.waitForSelector('.hz-ssl__total strong')
    assert.equal(await page.$eval('.hz-ssl__quote-state.is-ready', node => {
        const style = getComputedStyle(node)
        return style.animationName !== 'none' && Number.parseFloat(style.animationDuration) > 0
    }), true, 'A resolved SSL quote enters as exact server text rather than a synthetic number animation')
    assert.equal(await page.$$eval('[data-testid="ssl-domain-type"] .arco-radio-button', nodes =>
        Math.max(...nodes.map(node => node.getBoundingClientRect().top)) - Math.min(...nodes.map(node => node.getBoundingClientRect().top)) < 2), true,
        'Desktop SSL domain types share one row when there is room')
    assert.equal(await page.$('.hz-catalog__cards'), null, 'SSL uses its configuration interface instead of ordinary cards')
    assert.ok(await page.$('.hz-ssl .arco-table'), 'SSL products use the project Arco Table')
    assert.ok(await page.$('.hz-ssl .arco-input-number'), 'SSL domain and quantity configuration use Arco InputNumber')
    assert.equal(await page.$('.hz-ssl select'), null, 'SSL terms use the maintained Arco Select')
    assert.ok(backend('/product/888/config_option').length > 0, 'SSL price calculation uses the base product ID')
    const quote = backend('/product/888/config_option').at(-1).body
    assert.equal(Number(quote.id), 888)
    assert.equal(Number(quote.config_options.ssl_product_id), 901)
    assert.equal(Number(quote.config_options.san_count) + Number(quote.config_options.wildcard_count), 2)
    assert.equal(Number(quote.qty), 1)
    assert.ok(backend('/idcsmart_ssl/product').some(item => item.query.domain_type === '' && item.query.cert_type === ''))
    await selectArco('[data-testid="ssl-years"]', '2')
    await setNumber('[data-testid="ssl-qty"]', 3)
    await page.waitForFunction(() => document.querySelector('.hz-ssl__total strong')?.textContent.includes('595'))
    const changed = backend('/product/888/config_option').at(-1).body
    assert.equal(Number(changed.config_options.years), 2)
    assert.equal(Number(changed.qty), 3)
    assert.equal(Number(changed.config_options.ssl_product_id), 901)
    failNextQuote = true
    await setNumber('[data-testid="ssl-qty"]', 4)
    assert.equal(await page.$eval('.hz-ssl__buy', node => node.disabled), true,
        'A changed configuration disables checkout before its new quote resolves')
    assert.equal(await page.$('.hz-ssl__total strong'), null,
        'The previous quote is removed immediately instead of lingering through a visual leave animation')
    await page.waitForSelector('[data-testid="ssl-quote-retry"]')
    assert.equal(await page.$eval('.hz-ssl__buy', node => node.disabled), true,
        'A failed quote blocks purchasing a stale price')
    await page.click('[data-testid="ssl-quote-retry"]')
    await page.waitForFunction(() => document.querySelector('.hz-ssl__total strong')?.textContent.includes('795') && !document.querySelector('.hz-ssl__buy').disabled)
    delayedQuoteQty = 5
    const buyTopBeforeQuote = await page.$eval('.hz-ssl__buy', node => node.getBoundingClientRect().top + scrollY)
    const delayedRequest = page.waitForRequest(request => request.url().includes('/product/888/config_option') && Number(JSON.parse(request.postData() || '{}').qty) === 5)
    await setNumber('[data-testid="ssl-qty"]', 5)
    await delayedRequest
    assert.equal(await page.$eval('.hz-ssl__buy', node => node.disabled), true)
    assert.ok(Math.abs((await page.$eval('.hz-ssl__buy', node => node.getBoundingClientRect().top + scrollY)) - buyTopBeforeQuote) <= 2,
        'Pending quote feedback preserves the purchase-button position instead of collapsing the price section')
    await setNumber('[data-testid="ssl-qty"]', 6)
    await page.waitForFunction(() => document.querySelector('.hz-ssl__total strong')?.textContent.includes('1195'))
    await new Promise(resolve => setTimeout(resolve, 900))
    assert.match(await page.$eval('.hz-ssl__total strong', node => node.textContent), /1195/,
        'A delayed obsolete quote cannot overwrite a newer configuration')
    await clickCheckbox('[data-testid="ssl-cert-type"] input[value="OV"]')
    await page.waitForFunction(() => document.querySelector('[data-testid="ssl-cert-type"] input[value="OV"]')?.checked === true && !!document.querySelector('.hz-ssl__total strong'))
    assert.equal(backend('/idcsmart_ssl/product').at(-1).query.cert_type, 'OV')
    await clickCheckbox('[data-testid="ssl-cert-type"] input[value=""]')
    await page.waitForSelector('.hz-ssl__total strong')
    assert.equal(backend('/idcsmart_ssl/product').at(-1).query.cert_type, '')
    await page.type('#ssl-promo', 'SAVE10')
    await page.click('.hz-ssl__promo-entry button')
    assert.equal(await page.$eval('.hz-ssl__buy', node => node.disabled), true)
    await setNumber('[data-testid="ssl-qty"]', 2)
    await page.waitForFunction(() => document.querySelector('.hz-ssl__total strong')?.textContent.includes('195'))
    assert.equal(await page.$('.hz-ssl__remove-promo'), null, 'Changing the quote discards pending promo validation')
    await page.click('.hz-ssl__promo-entry button')
    await page.waitForFunction(() => document.querySelector('.hz-ssl__total strong')?.textContent.includes('185'))
    assert.equal(backend('/promo_code/apply').at(-1).body.amount, 200)
    assert.equal(backend('/promo_code/apply').at(-1).body.billing_cycle_time, 365 * 86400)
    await page.click('.hz-ssl__remove-promo')
    await page.waitForFunction(() => document.querySelector('.hz-ssl__total strong')?.textContent.includes('195'))
    await page.type('#ssl-promo', 'INVALID')
    await page.click('.hz-ssl__promo-entry button')
    await page.waitForSelector('.hz-ssl__purchase-error')
    assert.equal(await page.$('.hz-ssl__remove-promo'), null, 'A rejected code is never included in checkout')
    await page.screenshot({ path: resolve(output, 'special-ssl-desktop.png'), fullPage: true })

    await page.setViewport({ width: 390, height: 844 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true,
        'SSL configuration is contained at phone width')
    await page.screenshot({ path: resolve(output, 'special-ssl-mobile.png'), fullPage: true })
    const beforeBuy = backend('/product/888/config_option').at(-1).body
    await page.evaluate(() => {
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
            if (this === sessionStorage && key.startsWith('heziplus.checkout.')) return
            return set.call(this, key, value)
        }
    })
    await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
        page.click('.hz-ssl__buy'),
    ])
    assert.match(page.url(), /\/settlement\.html#checkout=/)
    const purchase = await page.evaluate(async () => {
        const { readCheckout, checkoutReference } = await import('/src/views/commerce/checkout-storage.js')
        return readCheckout(checkoutReference()).product_information
    })
    assert.equal(Number(purchase.id), 888)
    assert.equal(Number(purchase.config_options.ssl_product_id), 901)
    assert.equal(Number(purchase.qty), Number(beforeBuy.qty))

    await open(201)
    await page.waitForSelector('.domain-search-form')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true,
        'Domain search and cart remain contained at phone width')
    await page.screenshot({ path: resolve(output, 'special-domain-mobile.png'), fullPage: true })
    await clickCheckbox('.domain-cart-item input[type="checkbox"]')
    await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
        page.click('.domain-checkout'),
    ])
    assert.match(page.url(), /\/plugin\/71\/buyDomain\.htm\?host_id=45$/,
        'Domain registration resolves the original theme metadata rather than guessing a plugin ID')
    assert.deepEqual(await page.evaluate(() => JSON.parse(sessionStorage.getItem('buyDomainPosition'))), [1],
        'Domain registration preserves selected original cart positions')

    await page.evaluate(() => localStorage.setItem('arco-locale', 'en-US'))
    specialOnly = true
    await page.goto(`${fixtureUrl}?fpg_id=101&host_id=45`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.domain-search-form')
    assert.equal(await page.$('.hz-catalog__series-list .hz-catalog__series[aria-pressed="true"]').then(node => node.evaluate(item => item.textContent.trim())), 'Domain registration',
        'A first group containing only special products defaults to its first real subtype')
    assert.match(await page.$eval('.domain-search-form button[type="submit"]', node => node.textContent), /Search domains/)
    assert.equal(await page.$('.hz-catalog__utilities'), null, 'Special subtypes do not expose the ordinary product search')
    await page.$$eval('.hz-catalog__series', nodes => nodes.find(node => node.textContent.trim() === 'SSL certificates').click())
    await page.waitForSelector('.hz-ssl__total strong')
    assert.match(await page.$eval('.hz-ssl__buy', node => node.textContent), /Buy/)
    specialOnly = false
    await open(203)
    await page.waitForFunction(() => document.querySelector('.hz-catalog__card')?.textContent.includes('Fixture sale'))
    assert.match(await page.$eval('.hz-catalog__card', node => node.textContent), /Spend 50, save 10/)
    assert.equal(requests.some(item => item.path.includes('/event_promotion/')), false)
    await page.waitForSelector('.hz-catalog__search input')
    await page.focus('.hz-catalog__search input')
    const focusStyle = await page.$eval('.hz-catalog__search input', input => {
        const field = getComputedStyle(input)
        const surface = getComputedStyle(input.closest('.arco-input-wrapper'))
        return {
            outline: field.outlineStyle,
            shadow: field.boxShadow,
            surfaceShadow: surface.boxShadow,
            borderWidth: Math.max(...[surface.borderTopWidth, surface.borderRightWidth, surface.borderBottomWidth, surface.borderLeftWidth].map(Number.parseFloat)),
        }
    })
    assert.equal(focusStyle.outline, 'none', 'Focused catalog search has no inherited large outline')
    assert.equal(focusStyle.shadow, 'none', 'Focused catalog search has no inherited outer shadow')
    assert.ok(focusStyle.surfaceShadow === 'none' || [...focusStyle.surfaceShadow.matchAll(/(-?[\d.]+)px/g)].every(match => Number(match[1]) === 0), 'Arco field wrapper does not draw a second focus halo')
    assert.ok(focusStyle.borderWidth <= 1, 'Focused field keeps a single thin component border')

    await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'reduce'}])
    await open(202)
    await page.waitForSelector('.hz-ssl__total strong')
    await assertReducedMotion('Reduced motion disables SSL panel, quote and Arco control transitions')
    await setNumber('[data-testid="ssl-qty"]', 4)
    await page.waitForFunction(() => document.querySelector('.hz-ssl__total strong')?.textContent.includes('395') && !document.querySelector('.hz-ssl__buy').disabled)
    await assertReducedMotion('A reduced-motion quote update still reaches its exact server price without an animated count-up')
    await open(201)
    await page.waitForSelector('.domain-search-form input')
    await page.type('.domain-search-form input', 'quiet')
    await page.click('.domain-search-form button[type="submit"]')
    await page.waitForFunction(() => !!document.querySelector('.domain-prices'))
    await selectArco('[data-testid="domain-suffix"]', '.net')
    await assertReducedMotion('Reduced motion covers domain search results, cart and authored select popups')
    await page.waitForFunction(() => !document.querySelector('[data-testid="domain-cart-clear"]')?.disabled)
    await page.click('[data-testid="domain-cart-clear"]')
    await page.waitForSelector('[role="dialog"] [data-testid="domain-clear-cancel"]', { visible: true })
    await assertReducedMotion('Reduced motion also covers the portaled cart confirmation dialog')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-testid="domain-clear-cancel"]', { hidden: true })
    await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'no-preference'}])

    const homeRequestStart = requests.length
    await page.setViewport({ width: 1440, height: 900 })
    await page.goto(fixtureUrl.replace(/index\.html$/, 'embedded.html'), { waitUntil: 'networkidle0' })
    const homeCard = '.Heziyun-commodity .Heziyun-itemServer'
    await page.waitForSelector(homeCard)
    assert.deepEqual(await page.$$eval('.Heziyun-itemButton', nodes => nodes.map(node => node.textContent.trim())), ['Cloud products', 'Servers'])
    assert.deepEqual(await page.$$eval(`${homeCard} .Heziyun-title`, nodes => nodes.map(node => node.textContent.trim())), ['Featured cloud'])
    assert.match(await page.$eval(homeCard, node => node.textContent), /29\.00/)
    assert.equal(await page.$eval(`${homeCard} a`, node => node.getAttribute('href')), '/goods.html?id=999')
    assert.equal(await page.$eval('.Heziyun-whole', node => node.getAttribute('href')), '/goodsList.html')
    await page.click('.Heziyun-itemButton:nth-child(2)')
    await page.waitForFunction(() => document.querySelector('.Heziyun-itemServer .Heziyun-title')?.textContent === 'Dedicated server')
    assert.equal(await page.$eval('.Heziyun-itemButton.Heziyun-select', node => node.textContent.trim()), 'Servers')
    assert.equal(await page.$('.domain-catalog, .hz-ssl, .hz-catalog__cards'), null)
    assert.deepEqual(requests.slice(homeRequestStart), [{
        method: 'GET', path: '/console/v1/huixin/shop', query: { limit: '1000', orderby: 'id', sort: 'asc' }, body: null,
    }], 'The homepage switches its curated cards locally and never requests cart or catalog data')

    includeDomainOnlyGroup = true
    await page.goto(`${fixtureUrl}?fpg_id=102&spg_id=204&host_id=45`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.domain-search-form')
    assert.ok((await page.$$eval('.hz-catalog__regions .hz-catalog__region', nodes => nodes.map(node => node.textContent.trim()))).includes('Domain-only products'),
        'View-all catalog retains first groups containing only special products')
    assert.ok((await page.$$eval('.hz-catalog__series', nodes => nodes.map(node => node.textContent.trim()))).includes('Domain-only SSL'),
        'View-all catalog retains the special secondary groups hidden on the homepage')

    assert.ok(backend('/product').every(item => Number(item.query.page || 1) === 1),
        'Special product interfaces never paginate their base product list')
    assert.deepEqual(runtimeErrors, [])
    console.log('PASS: domain search/WHOIS/cart, SSL filters/quotes/purchase, promo validation and stale responses, catalog promotions, responsive layouts, homepage cards/category switches/links, special-only catalog groups and reduced motion. All backend traffic mocked.')
} finally {
    if (browser) await browser.close()
    if (fixtureDirectory) await rm(fixtureDirectory, { recursive: true, force: true })
}
