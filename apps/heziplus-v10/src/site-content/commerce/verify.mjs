import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { availableSuffixes, resultGroup, uniqueDomains } from './model.js'

const schema = JSON.parse(readFileSync(new URL('../schema/commerce.json', import.meta.url)))
assert.deepEqual(schema.map(section => section.key), ['domainIntro', 'domainCatalog'])
assert.deepEqual(availableSuffixes([{ suffix: 'COM' }, { suffix: '.com' }, { suffix: '.sold' }], [{ suffix: '.com' }, { suffix: '.net' }]), [{ suffix: '.com' }])
assert.deepEqual(uniqueDomains('Foo.com\n foo.com,bar.net'), ['foo.com', 'bar.net'])
assert.equal(resultGroup({ avail: 1, prices: [] }, false), 'failed')
assert.equal(resultGroup({ avail: 1, prices: [] }, true), 'inCart')
assert.equal(resultGroup({ avail: 0 }, false), 'taken')
console.log('PASS domain-only schema, live suffix filtering and bulk result state.')
if (!process.argv.includes('--browser')) process.exit(0)

// No requests leave this local test server. The fixture also mounts the real catalog in an iframe.
const { createServer } = await import('vite')
const { default: vue } = await import('@vitejs/plugin-vue')
const { default: puppeteer } = await import('puppeteer')
const server = await createServer({
    configFile: false, appType: 'custom', plugins: [vue()], cacheDir: resolve('.tmp/web-controls-1219/commerce-cache'),
    resolve: { alias: { '@': resolve('src') } }, server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
})
server.middlewares.use(async (req, res, next) => {
    const name = req.url.split('?')[0]
    if (!['/domain.html', '/goodsList.html', '/frame.html'].includes(name)) return next()
    res.setHeader('Content-Type', 'text/html')
    if (name === '/frame.html') return res.end('<iframe src="/goodsList.html?fpg_id=3&spg_id=7"></iframe>')
    const component = name === '/domain.html' ? 'domain' : 'goodsList'
    res.end(await server.transformIndexHtml(req.url, `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
        <script type="application/json" id="Heziyun-data">{"global":{"webname":"Demo"}}</script>
        <div id="app"></div><script type="module">
        import { createApp } from 'vue'
        import App from '/src/views/${component}/index.vue'
        import i18n from '/src/i18n/index.js'
        import '@arco-design/web-vue/dist/arco.css'
        window.open = value => { window.requested = value }
        createApp(App).use(i18n).mount('#app')
        </script>`))
})
await server.listen()
const base = new URL(server.resolvedUrls.local[0]).origin
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
let browser
try {
    browser = await puppeteer.launch({ executablePath, headless: true })
    const page = await browser.newPage()
    page.setDefaultTimeout(12000)
    let showGuide = true
    const errors = [], bulk = [], requests = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.protocol === 'data:') return request.continue()
        if (url.origin !== base) return request.abort()
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const route = url.pathname.slice('/console/v1'.length)
        const reply = data => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 200, data }) })
        requests.push(route)
        if (route === '/huixin/siteContent') return reply(!showGuide ? {} : {
            domainIntro: { defaultSuffix: '.net', items: [{ suffix: 'com', reason: 'Sites' }, { suffix: 'removed' }] },
            domainCatalog: { sample: 'demo.com', register: 'Annual registration', items: [{ suffix: '.com', description: 'Example help' }] },
        })
        if (route === '/common') return reply({ currency_prefix: '$', currency_code: 'USD', custom_fields: {} })
        if (route === '/product/group/first') return reply({ list: [{ id: 3, name: 'Cloud' }] })
        if (route === '/product/group/second') return reply({ list: [{ id: 7, name: 'Server', type: 'normal' }, { id: 8, name: 'Domains', type: 'domain' }, { id: 9, name: 'SSL', type: 'ssl' }] })
        if (route === '/product') {
            const group = url.searchParams.get('id')
            const ids = group === '7' ? [21, 22] : group === '8' ? [23] : [24]
            return reply({ list: ids.map(id => ({ id, name: 'Plan ' + id, product_group_id_second: group, description: JSON.stringify([{ toConfigure: [{ title: 'CPU', value: String(id) }] }]) })), count: ids.length })
        }
        if (route === '/cart') return reply({ list: [] })
        if (route === '/idcsmart_domain/domain_suffix') return reply([{ suffix: '.com', allow_zh: 1 }, { suffix: '.net', allow_zh: 1 }])
        if (route === '/idcsmart_domain/config') return reply({ default_search_domain: '.com', batch_search_domain: 1, number_limit: 10, domain_url: '/goodsList.html?fpg_id=3&spg_id=8' })
        if (route === '/idcsmart_domain/bulk_check') {
            bulk.push(url.searchParams.get('domains'))
            return reply(bulk.length === 1 ? { avail: [{ name: 'ok.com' }], fail: [{ name: 'retry.net' }] } : { avail: [{ name: 'retry.net' }] })
        }
        if (route === '/idcsmart_domain/get_price') return reply([{ buyyear: 1, buyprice: 15, renewprice: 17 }])
        if (route === '/idcsmart_ssl/brand') return reply({ list: [] })
        if (route === '/idcsmart_ssl/product') return reply({ products: [{ id: 901, name: 'SSL', default_type: 'wildcard', domain_num: 1, prices: [{ years: 1, base_price: 18 }] }] })
        if (route === '/product/24/config_option') return reply({ price: 18, price_total: 18 })
        return reply({})
    })
    async function open(path) { await page.goto(base + path, { waitUntil: 'networkidle0' }) }
    await open('/domain.html')
    await page.waitForSelector('.swiper-slide button')
    assert.equal(await page.$$eval('.swiper-slide', cards => cards.length), 1)
    assert.equal(await page.$eval('.Heziyun-itemSelect span', el => el.textContent.trim()), '.net')
    await page.click('.swiper-slide button')
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'INPUT')
    await page.type('.Heziyun-search input', 'demo.net')
    await page.click('.swiper-slide button')
    const next = new URL(await page.evaluate(() => window.requested))
    assert.equal(next.searchParams.get('domain'), 'demo')
    assert.equal(next.searchParams.get('suffix'), '.com')
    const afterIntro = requests.filter(route => route === '/huixin/siteContent').length
    await open('/goodsList.html?fpg_id=3&spg_id=7')
    await page.waitForSelector('.hz-catalog__card a.hz-catalog__primary-button')
    assert.equal(await page.$('.catalog-card-guide, .catalog-compare, .catalog-uses'), null)
    assert.doesNotMatch(await page.$eval('.hz-catalog__card a.hz-catalog__primary-button', link => link.href), /from=catalog/)
    assert.equal(requests.filter(route => route === '/huixin/siteContent').length, afterIntro)
    await open('/goodsList.html?fpg_id=3&spg_id=8')
    await page.waitForSelector('.domain-guidance')
    await page.click('.domain-tabs button:last-child')
    await page.waitForSelector('.domain-bulk-form textarea')
    await page.type('.domain-bulk-form textarea', 'ok.com\nOK.COM\nretry.net')
    await page.click('.domain-bulk-form button[type=submit]')
    await page.waitForSelector('.domain-results .domain-guidance button:nth-child(6):not([disabled])')
    await page.click('.domain-result .arco-checkbox-icon')
    await page.click('.domain-results .domain-guidance button:nth-child(6)')
    await page.waitForFunction(() => document.querySelectorAll('.domain-result .domain-prices').length === 2)
    assert.deepEqual(bulk, ['ok.com,retry.net', 'retry.net'])
    assert.equal(await page.$eval('.domain-result input[type=checkbox]', input => input.checked), true)
    const afterDomains = requests.filter(route => route === '/huixin/siteContent').length
    assert.ok(afterDomains > afterIntro)
    await open('/goodsList.html?fpg_id=3&spg_id=9')
    await page.waitForSelector('.hz-ssl__total strong')
    assert.match(await page.$eval('.hz-ssl__total strong', node => node.textContent), /18/)
    assert.equal(await page.$('.ssl-check, .purchase-guide'), null)
    assert.equal(requests.filter(route => route === '/huixin/siteContent').length, afterDomains)
    showGuide = false
    await open('/goodsList.html?fpg_id=3&spg_id=8')
    await page.click('.domain-tabs button:last-child')
    await page.waitForSelector('.domain-bulk-form textarea')
    assert.equal(await page.$('.domain-guidance'), null)
    const count = requests.filter(path => path === '/huixin/siteContent').length
    await open('/frame.html')
    const frame = page.frames().find(value => value.url().includes('goodsList.html'))
    await frame.waitForSelector('.hz-catalog__card')
    assert.equal(await frame.$('.catalog-uses, .catalog-card-guide, .catalog-compare'), null)
    assert.equal(requests.filter(path => path === '/huixin/siteContent').length, count)
    assert.deepEqual(errors, [])
    console.log('PASS browser: live suffix, direct query, retry failed domains only, unmodified catalog, live SSL quote and embedded catalog.')
} finally {
    await browser?.close()
    await server.close()
}
