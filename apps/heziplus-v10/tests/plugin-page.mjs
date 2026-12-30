import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import puppeteer from 'puppeteer'
import { createServer, preview } from 'vite'
import { renderClientareaTemplate } from './helpers/render-clientarea.mjs'

const built = process.argv.includes('--build')
const devUrl = process.argv[2]?.startsWith('http://127.0.0.1:') ? process.argv[2] : ''
const server = devUrl ? null : built
    ? await preview({ configFile: false, base: '/web/HeziPlus/', build: { outDir: 'HeziPlus' }, preview: { host: '127.0.0.1', port: 0 } })
    : await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, hmr: false } })
if (!built && server) await server.listen()
const base = new URL(devUrl || server.resolvedUrls.local[0]).origin
const account = { id: 7, username: 'Plugin fixture', customfield: { is_sub_account: 0 } }
const external = 'https://plugin-fixture.example.test/support?lang=en&category=cloud#open'
const remotePlugin = 'https://plugin-fixture.example.test/client/support?locale=en#ticket'
const remotePluginRoute = 'https://plugin-fixture.example.test/plugin/5/portal.htm'
const ordinary = 'https://example.test/docs'
const menu = [
    { id: 1, name: 'Account', url: 'account.htm' },
    { id: 2, name: 'Tickets', url: '/plugin/6/ticket.htm' },
    { id: 3, name: 'Help', url: '/custom_iframe.htm?iframe_url=' + external },
    { id: 5, name: 'Support partner', menu_type: 'plugin', url: remotePlugin, second_reminder: 1 },
    { id: 6, name: 'Remote portal', url: remotePluginRoute },
    { id: 7, name: 'Documentation', url: ordinary },
    { id: 8, name: 'Documentation with reminder', url: ordinary, second_reminder: 1 },
    { id: 9, name: 'Disabled partner', plugin: 'DisabledPlugin', url: 'https://plugin-fixture.example.test/disabled' },
]
const addons = [{ id: 4, name: 'IdcsmartCertification' }]
const plugin = pathname => '/clientarea.html?' + new URLSearchParams({ view: 'plugin', page: pathname })
const legacyApiPath = '/clientarea/template/pc/Hezi/api/common.js'
const legacyApi = `
    const Axios = { get: (path, { params } = {}) => fetch('/console/v1' + path + (params ? '?' + new URLSearchParams(params) : ''))
        .then(response => { if (!response.ok) throw new Error('Legacy GET failed'); return response.json() })
        .then(data => ({ data })) }
    function getCommon(params) { return Axios.get("/common", { params }); }
    function getMenu() { return Axios.get("/menu"); }
    function accountDetail() { return Axios.get("/account"); }
`
const legacyStartup = `<script src="${legacyApiPath}"></script><script>
    addEventListener('load', async () => {
        const results = await Promise.allSettled([
            getCommon(), getCommon(), getMenu(), getMenu(), accountDetail(), accountDetail(),
            getCommon({ special: '1' }), getCommon({ special: '2' }),
        ])
        window.legacyResults = {
            statuses: results.map(result => result.status),
            independentBodies: results[0].value.data !== results[1].value.data,
        }
    })
</script>`
const fixture = `<!doctype html><html><head><style>.template .el-main{padding:12px 24px;box-sizing:border-box}</style></head><body><div class="template"><section class="el-container">
    <aside class="el-aside Heziyun-aside-menu">Original sidebar</aside><section class="el-container">
    <header class="el-header">Original header</header><main class="el-main"><section class="main-card">
    <a id="detail" href="ticketDetails.htm?id=20">Ticket details</a><a id="account" href="/account.htm">Account</a>
    <button id="history" onclick="location.href='replies.htm?id=20'">Replies</button>
    </section></main></section></section></div></body></html>`
const elementFixture = `<!doctype html><html><head><style>.el-container{display:flex}.el-main{flex:1;min-width:0}.el-aside{width:100px}</style></head>
    <body><div id="app"><section class="el-container" id="plugin-layout">
    <aside class="el-aside" id="plugin-sidebar">Plugin sidebar</aside>
    <main class="el-main"><section class="el-container"><aside class="el-aside" id="content-sidebar">
    <button id="plugin-action">Plugin action</button></aside></section></main>
    </section></div></body></html>`
let browser
try {
    browser = await puppeteer.launch({ headless: true, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || [
        'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ].find(existsSync) })
    const page = await browser.newPage()
    let guest = false
    const errors = [], reads = [], writes = [], childRequests = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(12000)
    await page.setViewport({ width: 1280, height: 900 })
    await page.evaluateOnNewDocument(() => { if (window === window.top && !sessionStorage.getItem('guest')) localStorage.setItem('jwt', 'plugin-page-fixture') })
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        const html = body => request.respond({ contentType: 'text/html', body })
        if (url.origin === new URL(external).origin) {
            reads.push(url.pathname)
            return html('<title>External help</title><main id="external-content">Configured help page</main>')
        }
        if (url.origin !== base) return request.abort()
        if (!['GET','HEAD','OPTIONS'].includes(request.method())) writes.push([request.method(), url.pathname])
        if (url.pathname === legacyApiPath) {
            return new Promise(resolve => setTimeout(resolve, 80))
                .then(() => request.respond({ contentType: 'application/javascript', body: legacyApi }))
        }
        if (url.pathname.startsWith('/plugin/')) {
            reads.push(url.pathname)
            if (url.pathname === '/plugin/4/authentication_select.htm') return html(elementFixture)
            return html(url.pathname === '/plugin/6/ticket.htm' ? fixture.replace('</body>', legacyStartup + '</body>') : fixture)
        }
        const metadata = "addons_js='" + JSON.stringify(addons) + "'"
        if (url.pathname === '/home.htm') return html('<html id="addons_js" ' + metadata + '></html>')
        if ((built || guest) && url.pathname === '/clientarea.html') {
            const rules = JSON.stringify(['[', '/plugin/4/public.htm'])
            const template = built ? renderClientareaTemplate(readFileSync('HeziPlus/clientarea.html', 'utf8')) : readFileSync('clientarea.html', 'utf8').replace('<body>', '<body><div id="addons_js" addons_js=\'[]\' data-guest-pages=\'[]\'></div>')
            return html(template.replace(/addons_js='[^']*'/, metadata).replace(/data-guest-pages='[^']*'/, `data-guest-pages='${rules}'`))
        }
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        if (guest && ['/console/v1/menu', '/console/v1/account'].includes(url.pathname)) {
            return request.respond({ contentType: 'application/json', body: JSON.stringify({ status: 401, data: {} }) })
        }
        if (request.frame()?.parentFrame()) {
            childRequests.push(url.pathname.slice(11) + url.search)
            if (url.pathname === '/console/v1/menu') return request.respond({ status: 500, contentType: 'application/json', body: '{}' })
        }
        const endpoints = { '/account': { account }, '/menu': { menu }, '/common': { website_name: 'Test', currency_code: 'CNY' }, '/index': { account } }
        return request.respond({ contentType: 'application/json', body: JSON.stringify({ status: 200, data: endpoints[url.pathname.slice(11)] || { list: [], count: 0 } }) })
    })
    async function ready() {
        const selector = '.client-page-view:not(.client-page-leave-active):not(.client-page-enter-active) .client-plugin-page iframe'
        await page.waitForFunction(selector => {
            const sidebar = document.querySelector('.client-sidebar')
            const frame = document.querySelector(selector)
            if (!frame || !sidebar) return false
            const style = getComputedStyle(frame)
            if (style.visibility !== 'visible' || style.opacity !== '1') return false
            const requested = new URLSearchParams(location.search).get('page')
            if (requested && frame.contentDocument?.URL !== new URL(requested, location.origin).href) return false
            return frame.getBoundingClientRect().left >= sidebar.getBoundingClientRect().right
                && !document.querySelector('.client-stage').getAnimations().some(animation => animation.playState === 'running')
        }, {}, selector)
        const element = await page.$(selector)
        return element.contentFrame()
    }
    function query() { return Object.fromEntries(new URL(page.url()).searchParams) }
    await page.goto(base + '/clientarea.html?view=account')
    const sidebarTicket = await page.waitForSelector('.client-sidebar a[href*="ticket.htm"]').catch(async cause => {
        console.error({ errors, url: page.url(), body: await page.evaluate(() => document.body.innerText.slice(0, 500)) })
        throw cause
    })
    assert.equal(await sidebarTicket.evaluate(node => node.getAttribute('href')), plugin(menu[1].url))
    await sidebarTicket.click()
    let child = await ready()
    await child.waitForFunction(() => window.legacyResults)
    assert.deepEqual(await child.evaluate(() => window.legacyResults), {
        statuses: ['fulfilled', 'fulfilled', 'rejected', 'rejected', 'fulfilled', 'fulfilled', 'fulfilled', 'fulfilled'],
        independentBodies: true,
    })
    assert.deepEqual([...childRequests].sort(), ['/account', '/common', '/common?special=1', '/common?special=2', '/menu'])
    await child.evaluate(() => Promise.all([getCommon(), getCommon()]))
    assert.equal(childRequests.filter(path => path === '/common').length, 3, 'Reads made after startup keep their independent requests')
    assert.equal(await child.$eval('aside', node => getComputedStyle(node).display), 'none')
    assert.equal(await child.$eval('header', node => getComputedStyle(node).display), 'none')
    assert.equal(await child.$eval('main', node => getComputedStyle(node).padding), '12px 24px')
    assert.equal(await child.$eval('main', node => node.getBoundingClientRect().width > 100), true)
    assert.equal(await page.$eval('.client-sidebar .arco-menu-selected a', node => node.textContent), 'Tickets')
    await page.evaluate(() => window.dispatchEvent(new StorageEvent('storage', { key: 'hezi.theme.mode', newValue: 'dark' })))
    await child.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
    assert.equal(await child.$eval('a', node => getComputedStyle(node).textDecorationLine), 'none')
    await Promise.all([page.waitForNavigation(), child.click('#detail')])
    child = await ready()
    assert.deepEqual(query(), { view: 'plugin', page: '/plugin/6/ticketDetails.htm?id=20' })
    await child.click('#history')
    await page.waitForFunction(() => new URLSearchParams(location.search).get('page') === '/plugin/6/replies.htm?id=20')
    await page.goBack()
    await page.waitForFunction(() => new URLSearchParams(location.search).get('page') === '/plugin/6/ticketDetails.htm?id=20')
    child = await ready()
    await Promise.all([page.waitForNavigation(), child.click('#account')])
    assert.equal(query().view, 'account')
    await page.goto(base + plugin('/plugin/4/authentication_select.htm'))
    child = await ready()
    assert.equal(new URL(child.url()).pathname, '/plugin/4/authentication_select.htm')
    for (const width of [1280, 390]) {
        await page.setViewport({ width, height: 900 })
        assert.equal(await child.$eval('#plugin-sidebar', node => getComputedStyle(node).display), 'none')
        assert.equal(await child.$eval('#content-sidebar', node => getComputedStyle(node).display), 'block')
        assert.equal(await child.$eval('#plugin-layout', node => node.querySelector('.el-main').clientWidth === node.clientWidth), true)
    }
    await child.focus('#plugin-action')
    assert.equal(await child.evaluate(() => document.activeElement.id), 'plugin-action')
    await page.setViewport({ width: 1280, height: 900 })
    await page.goto(base + plugin('/plugin/99/private.htm'))
    await page.waitForSelector('.client-plugin-page .arco-alert-warning')
    assert.equal(await page.$('.client-plugin-page iframe'), null)
    assert.ok(!reads.includes('/plugin/99/private.htm'))
    await page.click('.client-sidebar a[href*="menu=3"]')
    const thirdParty = await ready()
    assert.equal(thirdParty.url(), external)
    assert.equal(await thirdParty.$eval('main', node => node.textContent), 'Configured help page')
    assert.equal(await page.$eval('.plugin-original a', node => node.href), external)
    assert.equal(await thirdParty.evaluate(() => document.documentElement.classList.contains('hezi-plugin-frame')), false)
    assert.equal(await page.$eval('.client-sidebar a[href*="menu=6"]',node=>node.getAttribute('href')),'/clientarea.html?view=plugin&menu=6')
    await page.click('.client-sidebar a[href*="menu=5"]')
    await page.waitForSelector('.transfer-page .destination')
    assert.deepEqual(query(), { view: 'transfer', target: remotePlugin, menu: '5' })
    assert.equal(await page.$eval('.transfer-page .destination',node=>node.textContent),remotePlugin)
    assert.ok(!reads.includes('/client/support'))
    await page.click('.transfer-page a')
    const partner = await ready()
    assert.deepEqual(query(), { view: 'plugin', menu: '5' })
    assert.equal(partner.url(),remotePlugin)
    assert.equal(await page.$eval('.client-sidebar .arco-menu-selected a',node=>node.textContent),'Support partner')
    const links = await page.$$eval('.client-sidebar a', nodes=>nodes.map(node=>({ label:node.textContent, href:node.getAttribute('href'), target:node.target })))
    const direct = links.find(link=>link.label==='Documentation'), warned = links.find(link=>link.label==='Documentation with reminder')
    assert.equal(direct.href,ordinary); assert.equal(direct.target,'_blank')
    assert.deepEqual(Object.fromEntries(new URL(warned.href,base).searchParams), { view:'transfer',target:ordinary })
    assert.equal(warned.target,'_blank')
    await page.goto(base + '/clientarea.html?view=plugin&menu=999')
    await page.waitForSelector('.client-plugin-page .arco-alert-warning')
    assert.equal(await page.$('iframe'), null)
    assert.equal(await page.$('.client-sidebar a[href*="menu=9"]'), null)
    await page.goto(base + '/clientarea.html?view=plugin&menu=9')
    await page.waitForSelector('.client-plugin-page .arco-alert-warning')
    assert.equal(await page.$('iframe'), null)
    assert.ok(!reads.includes('/disabled'))
    guest = true
    await page.evaluate(() => { sessionStorage.setItem('guest', '1'); localStorage.setItem('jwt', 'expired') })
    await page.goto(base + plugin('/plugin/4/public.htm?topic=2'))
    await page.waitForSelector('.client-plugin-page iframe.is-loaded')
    assert.equal(await page.$('.client-page-alert'), null)
    assert.equal(await page.evaluate(() => localStorage.getItem('jwt')), null)
    await page.goto(base + plugin('/plugin/4/private.htm'))
    await page.waitForSelector('.client-loading a[href*="view=login"]')
    assert.ok(!reads.includes('/plugin/4/private.htm'))
    assert.deepEqual(errors, [])
    assert.deepEqual(writes, [])
    console.log('Plugin shell passed (' + (built ? 'production' : 'source') + '): shared legacy startup reads, unaffected parameterized and later reads, menu and addon access, embedded chrome, theme, detail and history, native routes, cross-origin plugin confirmation and selection, ordinary external links, unavailable destinations.')
} finally {
    await browser?.close()
    if (built) await new Promise(resolve => server.httpServer.close(resolve))
    else await server?.close()
}
