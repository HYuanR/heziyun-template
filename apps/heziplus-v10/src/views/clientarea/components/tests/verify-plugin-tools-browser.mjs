import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

const base = new URL(process.argv[2] || 'http://127.0.0.1:5175')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(path.join(root, '.verify-tools-'))
await writeFile(path.join(fixture, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}:root{--primary-6:0,82,217}#app{padding:16px}</style></head><body><div id="app"></div><script type="module">import{createApp}from'vue';import'@arco-design/web-vue/dist/arco.css';import Tools from'../ClientPluginTools.vue';import{useClientareaContext}from'../../context.js';import i18n from'@/i18n/index.js';const ctx=useClientareaContext();Object.assign(ctx,{authenticated:false,addonsLoaded:false,addons:[],account:{id:1}});i18n.global.locale.value='en-US';window.toolsContext=ctx;createApp(Tools).use(i18n).mount('#app')</script></body></html>`)
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
let browser
try {
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    const errors = [], requests = []
    let homeShow = 0, failCoin = false, failRules = false
    page.on('pageerror', cause => errors.push(cause.message))
    await page.setViewport({ width: 1440, height: 900 })
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.origin !== base.origin) return request.abort()
        if (['/src/views/header/index.js', '/src/views/footer/index.js'].includes(url.pathname)) return request.respond({ status: 200, contentType: 'application/javascript', body: '' })
        if (url.pathname === '/fixture-qr.svg') return request.respond({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#e5e8ef"/></svg>' })
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        requests.push({ path: url.pathname, method: request.method(), query: Object.fromEntries(url.searchParams) })
        const respond = (data, status = 200) => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, msg: 'Fixture failure', data }) })
        if (url.pathname.endsWith('/presale_consult/config')) return respond({ status: 1, contact: 'Fixture sales contact', qrcode: { name: 'Fixture QR', url: '/fixture-qr.svg' } })
        if (url.pathname.endsWith('/coin/client/coupon')) return failCoin ? respond({}, 500) : respond({ name: 'Credits', home_show_coin_activity: homeShow })
        if (url.pathname.endsWith('/coin/rules')) return failRules ? respond({}, 500) : respond({ list: [{ id: 1, name: 'Public gift', type: 'default', begin_time: 0, end_time: 0, effective_start_time: 0, effective_end_time: 0, product_ids_arr: [{ id: 5, name: 'Fixture Cloud' }], certification_can_use: 1, with_promo_code_use: 0 }, { id: 2, name: 'Recharge reward', type: 'recharge', recharge_type: 'gradient', recharge_return: [{ amount: 100, award: 20 }], immediately_effective: 1, unlimit_efficient: 1 }] })
        return respond({}, 404)
    })
    await page.goto(new URL(`/src/views/clientarea/components/${path.basename(fixture)}/index.html?view=productdetail&id=42`, base).href, { waitUntil: 'networkidle0' })
    assert.equal(requests.length, 0)
    await page.evaluate(() => { window.toolsContext.addons = [{ id: 1, name: 'PresaleConsult' }, { id: 2, name: 'Coin' }]; window.toolsContext.addonsLoaded = true })
    await page.waitForSelector('.client-presales-trigger')
    assert.equal(requests.some(item => item.path.endsWith('/coin/client/coupon')), false, 'Guests must not request user coin configuration')
    await page.click('.client-presales-trigger')
    await page.waitForSelector('.client-presales-contact', { visible: true })
    assert.equal(await page.$eval('.client-presales-contact', node => node.textContent.trim()), 'Fixture sales contact')
    assert.equal(await page.$eval('.client-presales-content img', node => node.alt), 'Fixture QR')
    await page.evaluate(() => { window.toolsContext.authenticated = true })
    await page.waitForFunction(() => !document.querySelector('.client-presales-contact')?.getBoundingClientRect().width)
    await new Promise(resolve => setTimeout(resolve, 100))
    assert.equal(await page.$('.client-activity-trigger'), null, 'Disabled activity flag stays hidden')
    homeShow = 1
    await page.evaluate(() => { window.toolsContext.addons = [{ id: 1, name: 'PresaleConsult' }, { id: 3, name: 'Coin' }] })
    await page.waitForSelector('.client-activity-trigger')
    await page.click('.client-activity-trigger')
    await page.waitForSelector('.client-activity-content', { visible: true })
    await page.waitForFunction(() => document.querySelector('.client-activity-content')?.textContent.includes('Public gift'))
    assert.deepEqual(requests.filter(item => item.path.endsWith('/coin/rules')).at(-1).query, { host_id: '42' })
    await page.$$eval('.arco-collapse-item-header', nodes => nodes.find(node => node.textContent.includes('Public gift'))?.click())
    await page.waitForSelector('.client-activity-description a[href="/goods.html?id=5"]', { visible: true })
    assert.ok((await page.$eval('.client-activity-description', node => node.textContent)).includes('Identity verification'))
    failRules = true
    await page.$$eval('[role="tab"]', nodes => nodes.find(node => node.textContent.trim() === 'All activities')?.click())
    await page.waitForSelector('.client-activity-error')
    assert.deepEqual(requests.filter(item => item.path.endsWith('/coin/rules')).at(-1).query, {})
    failRules = false
    await page.waitForFunction(() => { const button = document.querySelector('.client-activity-error .arco-alert-action button'); const bounds = button?.getBoundingClientRect(); return bounds && bounds.width > 0 && bounds.left >= 0 && bounds.right <= innerWidth })
    await page.click('.client-activity-error .arco-alert-action button')
    await page.waitForFunction(() => document.querySelector('.client-activity-content')?.textContent.includes('Recharge reward'))
    await page.setViewport({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    assert.ok(await page.$eval('.arco-drawer', node => node.getBoundingClientRect().width <= 390))
    await page.evaluate(() => { window.toolsContext.addons = [{ id: 1, name: 'PresaleConsult' }] })
    await page.waitForFunction(() => !document.querySelector('.client-activity-trigger'))
    failCoin = true
    await page.evaluate(() => { window.toolsContext.addons = [{ id: 1, name: 'PresaleConsult' }, { id: 4, name: 'Coin' }] })
    await page.waitForSelector('[aria-label="Retry support and activity settings"]')
    assert.equal(await page.$('.client-activity-trigger'), null)
    failCoin = false
    await page.click('[aria-label="Retry support and activity settings"]')
    await page.waitForSelector('.client-activity-trigger')
    assert.deepEqual(errors, [])
    assert.ok(requests.every(item => item.method === 'GET'))
    console.log('PASS plugin tools browser: unknown/guest/config gates; presales contact/QR; metadata/config retries; current/all rule parameters; readable constraints/product links; rules failure/retry; 390px drawer; no page errors. GET fixtures only.')
} finally {
    await browser?.close()
    const target = path.resolve(fixture)
    if (target.startsWith(root + path.sep)) await rm(target, { recursive: true, force: true })
}
