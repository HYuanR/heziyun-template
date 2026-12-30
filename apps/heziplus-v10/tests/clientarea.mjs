import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import puppeteer from 'puppeteer'
import { createServer } from 'vite'

let base = process.argv[2]
let server
if (!base) {
    server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
    await server.listen()
    base = server.resolvedUrls.local[0].replace(/\/$/, '')
}
const output = '.tmp/clientarea-shell'
await mkdir(output, { recursive: true })
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const errors = [], requests = []
let addons = []
let guest = false
let languageFails = false
let metadataFails = false
let menusHidden = false
let unreadCount = 7
let holdNotices = false
let pendingNotice
let cartQuantity = 2
const common = { website_name: 'Fixture Cloud', currency_prefix: '¥', currency_code: 'CNY', recharge_open: 1, lang_home_open: 1, lang_list: [{display_lang:'zh-cn'},{display_lang:'en-us'},{display_lang:'zh-hk'}] }
const account = { id: 42, username: '测试用户', email: 'demo@example.com', credit: '128.50', consume: '500', this_month_consume: '120', host_active_num: 2, host_num: 3, unpaid_order: 1, customfield: { is_sub_account: 0 } }
try {
    const page = await browser.newPage()
    await page.bringToFront()
    async function selectOption(label) {
        await page.waitForFunction(text => [...document.querySelectorAll('.arco-dropdown-option')].some(node => node.getBoundingClientRect().width > 0 && node.textContent.includes(text)), {}, label).catch(async cause => { console.error(JSON.stringify({label, errors, requests:requests.slice(-12), body:await page.evaluate(() => document.body.innerText.slice(-3000))},null,2)); await page.screenshot({path:`${output}/dropdown-failure.png`,fullPage:true});throw cause })
        await page.evaluate(text => [...document.querySelectorAll('.arco-dropdown-option')].find(node => node.getBoundingClientRect().width > 0 && node.textContent.includes(text))?.click(), label)
    }
    async function sampleTransition(selector, property) {
        await page.waitForFunction((target, name) => document.querySelector(target)?.getAnimations().some(animation => animation.transitionProperty === name), { timeout: 3000 }, selector, property)
        return page.$eval(selector, (node, name) => {
            const animation = node.getAnimations().find(item => item.transitionProperty === name)
            animation.pause()
            animation.currentTime = animation.effect.getTiming().duration / 2
            const middle = getComputedStyle(node).getPropertyValue(name)
            animation.finish()
            return { middle, end: getComputedStyle(node).getPropertyValue(name) }
        }, property)
    }
    async function finishTransitions() {
        await page.evaluate(() => document.getAnimations().filter(animation => 'transitionProperty' in animation).forEach(animation => animation.finish()))
    }
    async function checkCartBadge(text) {
        const badge = await page.$eval('.client-cart-trigger .arco-badge', root => {
            const icon = root.querySelector('svg').getBoundingClientRect()
            const node = root.querySelector('.arco-badge-number')
            const { left, top, width, height, bottom, right } = node.getBoundingClientRect()
            return { text:node.textContent, width, height, above:icon.top - top, overlap:bottom - icon.top, ahead:left + width / 2 - icon.right, radius:getComputedStyle(node).borderRadius, right }
        })
        assert.equal(badge.text, text, 'Cart count continues to exclude domain items')
        assert.equal(badge.height, 12)
        assert.equal(badge.radius, '999px')
        assert.ok(badge.above >= 11 && badge.overlap <= 0.5 && badge.ahead > 3, 'The cart badge sits above and right of the icon')
        if (text.length === 1) assert.equal(badge.width, badge.height, 'A single digit uses a circle')
        else assert.ok(badge.width > badge.height && badge.right < await page.evaluate(() => innerWidth), 'The capped count fits as a compact pill')
    }
    page.on('pageerror', error => errors.push(error.message))
    await page.evaluateOnNewDocument(() => { if (!localStorage.getItem('__fixture_guest')) localStorage.setItem('jwt', 'fixture-jwt') })
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.origin !== new URL(base).origin) return request.abort()
        if (url.pathname.startsWith('/src/utils/jwtVerifier')) return request.respond({ status: 200, contentType: 'application/javascript', body: 'export default {install(){}}' })
        if (['/src/views/header/index.js', '/src/views/footer/index.js'].includes(url.pathname)) return request.respond({ status: 200, contentType: 'application/javascript', body: '' })
        if (url.pathname === '/home.htm') return request.respond({ status: metadataFails ? 503 : 200, contentType: 'text/html', body: `<html id="addons_js" addons_js='${JSON.stringify(addons)}'></html>` })
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const path = url.pathname.replace('/console/v1', '')
        requests.push({ path, method: request.method(), data: request.postData() })
        const respond = (data, status = 200) => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, data }) })
        if (path === '/fixture/maintenance') return request.respond({
            status: Number(url.searchParams.get('httpStatus')),
            contentType: 'application/json',
            body: JSON.stringify({ status: 401, msg: url.searchParams.get('message') }),
        })
        if (path === '/common') return respond(common)
        if (path === '/account') return guest ? respond({}, 401) : respond({ account })
        if (path === '/language') return respond({}, languageFails ? 400 : 200)
        if (path === '/menu') return respond({ menu: menusHidden ? [] : [{ id: 1, name: '首页', url: 'home.htm', icon: 'icon-a-ziyuan124' }, { id: 2, name: '产品', url: 'productList.htm' }, { name: '分隔符' }, { id: 3, name: '财务', url: 'finance.htm' }, { id: 4, name: '账户', url: 'account.htm' }] })
        if (path === '/index') return respond({ account })
        if (path === '/client/host') return respond({ list: [{ id: 5, name: 'cloud-01', product_name: '香港云服务器', ip: '192.0.2.1', due_time: 1900000000, status: 'Active' }], count: 1 })
        if (path === '/announcement') return respond({ list: [{ id: 1, title: '服务升级公告' }] })
        if (path === '/log') return respond({ list: [] })
        if (path === '/client_care/mail') {
            const data = { credit_limit: { list: [{ id: 1, title: 'Fixture message', read: 0 }, { id: 2, title: 'Read message', read: 1 }], count: unreadCount } }
            if (holdNotices) { pendingNotice = () => respond(data); return }
            return respond(data)
        }
        if (path === '/client_level') return respond({ level_name: 'Gold', cycle_consume_amount: '500', next_level_need_amount: '200', levels:[{id:1,name:'Silver',discount_list:[{product_name:'Fixture cloud',discount_percent:95}]},{id:2,name:'Gold',discount_list:[{product_name:'Fixture cloud',discount_percent:90}]}] })
        if (path === '/coin/client/coupon') return respond({ name: 'Fixture Coins', leave_amount: '12', home_show_coin_activity: 1 })
        if (path === '/presale_consult/config') return respond({ status: 1, contact: 'Fixture presales contact' })
        if (path === '/cart') return respond({ list: [...Array.from({length:cartQuantity}, (_,id) => ({id})), {id:-1,customfield:{is_domain:1}}] })
        if (path === '/huixin/getMy') return respond({introduce:'Fixture support',tips1:'Support every day',commitment:'Fixture service promise'})
        if (path === '/huixin/getGroup') return respond({logo1:'',login_tit:'Fixture sign in',login_tips:'Fixture sign in description'})
        if (path === '/country') return respond({ list: [] })
        return respond({ list: [], count: 0 })
    })
    await page.setViewport({ width: 1440, height: 1000 })
    await page.goto(`${base}/clientarea.html?view=home`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.hp-profile', { timeout: 10000 }).catch(async cause => { console.error(JSON.stringify({ errors, requests, body: await page.evaluate(() => document.body.innerText.slice(0, 1500)) }, null, 2)); throw cause })
    assert.ok(await page.$('.client-sidebar'))
    const beforeAccountReads = requests.filter(item => item.path === '/account').length
    const readResults = await page.evaluate(async () => {
        const { clientRequest } = await import('/api/clientarea.js')
        const controller = new AbortController()
        const canceled = clientRequest('/account', { signal: controller.signal }).catch(error => error.code)
        const readers = Promise.all([clientRequest('/account'), clientRequest('/account')])
        controller.abort()
        const [first, second] = await readers
        first.account.username = 'local edit'
        return [await canceled, second.account.username]
    })
    assert.deepEqual(readResults, ['ERR_CANCELED', account.username])
    assert.equal(requests.filter(item => item.path === '/account').length, beforeAccountReads + 1)
    const maintenanceErrors = await page.evaluate(async () => {
        const { clientRequest, clientSessionExpiredEvent, readClientToken } = await import('/api/clientarea.js')
        const cases = [
            [200, '维护中...'],
            [401, '維護中...'],
            [401, 'under maintenance...'],
        ]
        let checks = 0, expired = 0
        const onCheck = () => checks++
        const onExpiry = () => expired++
        window.addEventListener('heziplus:maintenance-check', onCheck)
        window.addEventListener(clientSessionExpiredEvent, onExpiry)
        try {
            const statuses = await Promise.all(cases.map(([httpStatus, message]) =>
                clientRequest('/fixture/maintenance', { params: { httpStatus, message } }).catch(error => error.status)))
            return { statuses, checks, expired, token: readClientToken() }
        } finally {
            window.removeEventListener('heziplus:maintenance-check', onCheck)
            window.removeEventListener(clientSessionExpiredEvent, onExpiry)
        }
    })
    assert.deepEqual(maintenanceErrors, { statuses: [503, 503, 503], checks: 3, expired: 0, token: 'fixture-jwt' })
    assert.equal(await page.$('#header'), null, 'Client pages do not mount the marketing header')
    assert.equal(await page.$('[aria-label="站内消息"]'), null, 'Unverified plugins remain hidden')
    assert.equal(requests.some(item => item.path === '/client_care/mail'), false)
    assert.ok((await page.$eval('.client-home', node => node.innerText)).includes('香港云服务器'))
    assert.deepEqual(await page.evaluate(() => ({header:[document.querySelector('.client-header').getBoundingClientRect().left,document.querySelector('.client-header').getBoundingClientRect().height],sidebar:[document.querySelector('.client-sidebar').getBoundingClientRect().top,document.querySelector('.client-sidebar').getBoundingClientRect().width],logo:document.querySelector('.client-header-logo').getBoundingClientRect().width})), {header:[0,50],sidebar:[50,190],logo:190}, 'Original full-width header and sidebar geometry')
    assert.ok(await page.$eval('.arco-menu-selected', node => getComputedStyle(node).backgroundColor === 'rgb(0, 82, 217)'), 'Original solid blue active menu')
    assert.equal(await page.$$eval('.clientarea-app > .client-sidebar .client-sidebar-groups > .arco-menu', nodes => nodes.length), 2, 'Backend separator retains both original menu groups')
    assert.ok(await page.$eval('.client-nav-icon', node => getComputedStyle(node).fontFamily.includes('HeziConsoleIcons') && getComputedStyle(node, '::before').content !== 'none'), 'Configured backend icon uses the original local font glyph')
    assert.ok(await page.$$eval('.clientarea-app *', nodes => nodes.every(node => getComputedStyle(node).borderTopLeftRadius === (node.matches('.client-cart-trigger .arco-badge-number') ? '999px' : '0px'))), 'Only the cart badge uses rounded corners')
    await checkCartBadge('2')
    assert.equal(await page.$eval('.client-mobile-menu', node => node.getClientRects().length), 0, 'The desktop fold button belongs only to the sidebar')
    assert.ok(await page.$$eval('.client-header-actions .arco-btn svg', nodes => nodes.length > 0 && nodes.every(node => getComputedStyle(node).color === 'rgb(51, 51, 51)')), 'Default header icons use neutral ink')
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}])
    await page.hover('.client-settings-trigger')
    const gear = await sampleTransition('.client-settings-trigger .arco-icon', 'transform')
    assert.notEqual(gear.middle, gear.end, 'Settings gear rotates through an intermediate frame')
    await finishTransitions()
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.client-settings-trigger svg')).color === 'rgb(0, 82, 217)')
    assert.deepEqual(await page.$eval('.client-settings-trigger', node => {
        const style = getComputedStyle(node)
        return [style.backgroundColor, style.filter]
    }), ['rgb(248, 249, 252)', 'none'], 'Header hover displays the unfiltered neutral color')
    await page.hover('.clientarea-app > .client-sidebar a[href*="productList"]')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.clientarea-app > .client-sidebar a[href*="productList"]').closest('.arco-menu-item')).backgroundColor === 'rgb(248, 249, 252)')
    await page.click('.client-sidebar-toggle')
    const sidebarMotion = await sampleTransition('.clientarea-app > .client-sidebar', 'width')
    assert.ok(parseFloat(sidebarMotion.middle) > 64 && parseFloat(sidebarMotion.middle) < 190, 'Sidebar animates between original widths')
    const stageMotion = await sampleTransition('.client-stage', 'margin-left')
    assert.ok(parseFloat(stageMotion.middle) > 64 && parseFloat(stageMotion.middle) < 190, 'Content follows the collapsing sidebar')
    await page.click('.client-sidebar-toggle')
    await finishTransitions()
    await page.waitForFunction(() => document.querySelector('.clientarea-app > .client-sidebar').getBoundingClientRect().width === 190)
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
    assert.equal(await page.$eval('.client-settings-trigger .arco-icon', node => getComputedStyle(node).transitionDuration), '0s', 'Reduced motion disables decorative transitions')
    await page.screenshot({ path: `${output}/home-desktop.png`, fullPage: true })
    await page.click('[aria-label="界面设置"]')
    await page.waitForSelector('.client-settings')
    assert.ok(await page.$eval('.appearance-density', node => node.getBoundingClientRect().width < 190 && node.getBoundingClientRect().height <= 30), 'Density options occupy a compact segment')
    await page.click('[data-color-preset="dark-aside"]')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.clientarea-app > .client-sidebar')).backgroundColor === 'rgb(32, 32, 32)')
    await page.click('[data-color-key="headerColor"]')
    await page.waitForSelector('.appearance-color-popup')
    await page.click('.appearance-color-presets button[aria-label*="#0052d9"]')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.client-header')).backgroundColor === 'rgb(0, 82, 217)')
    await page.click('.appearance-color-done')
    await page.waitForSelector('.appearance-color-popup', { hidden:true })
    await page.keyboard.press('Escape')
    await page.waitForSelector('.arco-drawer', { hidden: true })
    await page.hover('.clientarea-app > .client-sidebar a[href*="productList"]')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.clientarea-app > .client-sidebar a[href*="productList"]').closest('.arco-menu-item')).backgroundColor.startsWith('rgba(255, 255, 255,'))
    await page.click('[aria-label="语言"]')
    await page.waitForSelector('.arco-dropdown')
    await selectOption('繁體中文')
    await page.waitForFunction(() => document.documentElement.lang === 'zh-HK')
    await page.waitForFunction(() => !document.querySelector('[aria-label="語言"] .arco-icon-loading'))
    assert.ok(requests.some(item => item.path === '/language' && item.method === 'PUT' && JSON.parse(item.data).language === 'zh-hk'), 'Explicit language choice persists to the server')
    assert.ok((await page.$eval('.client-home', node => node.innerText)).includes('賬戶餘額'))
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.hp-profile')
    assert.equal(await page.evaluate(() => localStorage.getItem('lang')), 'zh-hk')
    assert.equal(await page.$eval('.client-header', node => getComputedStyle(node).backgroundColor), 'rgb(0, 82, 217)')
    await page.setViewport({ width: 390, height: 844 })
    await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.client-stage')).marginLeft) === 0)
    assert.ok(await page.$eval('.hp-balance-row .arco-btn-primary', node => getComputedStyle(node).color !== getComputedStyle(node).backgroundColor), 'Primary link buttons retain readable library contrast')
    await page.screenshot({ path: `${output}/home-mobile-hk.png`, fullPage: true })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Phone layout remains inside viewport')
    await page.click('.client-mobile-menu')
    await page.waitForSelector('.client-sidebar.is-mobile')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.body.style.width && document.body.style.overflow !== 'hidden', {timeout:5000})
    addons = [{ id: 9, name: 'ClientCare' }, { id: 10, name: 'IdcsmartClientLevel' }, { id: 11, name: 'Coin' }, { id: 12, name: 'PresaleConsult' }]
    cartQuantity = 1000
    await page.evaluate(() => { localStorage.setItem('arco-locale', 'en-US') })
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.hp-profile')
    assert.ok(await page.$('[aria-label="Messages"]'), 'Installed plugin action is present')
    await page.waitForSelector('.client-presales-trigger')
    await page.waitForSelector('.client-activity-trigger')
    await checkCartBadge('999+')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'All enabled header tools fit on phones')
    await page.screenshot({ path: `${output}/home-mobile-plugins.png`, fullPage: true })
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}])
    await page.hover('.client-presales-trigger')
    const pluginMotion = await sampleTransition('.client-presales-trigger', 'transform')
    assert.notEqual(pluginMotion.middle, pluginMotion.end, 'Original plugin hover scale interpolates')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Floating hover does not enlarge the phone document')
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
    assert.equal(await page.$eval('.client-presales-trigger', node => getComputedStyle(node).transform), 'none', 'Reduced motion omits plugin scale')
    await page.waitForFunction(() => document.querySelector('[aria-label="Messages"]')?.textContent.includes('7'))
    await page.click('[aria-label="Messages"]')
    await page.waitForFunction(() => document.querySelector('.client-notices')?.innerText.includes('Fixture message'))
    assert.equal(await page.$eval('.client-notices > a', node => new URL(node.href).searchParams.get('page')), '/plugin/9/msgDetail.htm?id=1')
    await page.keyboard.press('Escape')
    holdNotices = true
    const noticeReads = requests.filter(item => item.path === '/client_care/mail').length
    await page.evaluate(() => window.dispatchEvent(new Event('clientarea:messages-updated')))
    await page.waitForFunction(() => document.querySelector('[aria-label="Messages"]')?.textContent.includes('7'))
    const noticeDeadline = Date.now() + 5000
    while (!pendingNotice && Date.now() < noticeDeadline) await new Promise(resolve => setTimeout(resolve, 10))
    assert.ok(pendingNotice, 'Header notice refresh reached the intercepted endpoint')
    unreadCount = 2
    await page.evaluate(() => window.dispatchEvent(new Event('clientarea:messages-updated')))
    holdNotices = false
    await pendingNotice()
    await page.waitForFunction(() => document.querySelector('[aria-label="Messages"]')?.textContent.includes('2'))
    assert.equal(requests.filter(item => item.path === '/client_care/mail').length, noticeReads + 2, 'A message update during a pending header read triggers one fresh badge read')
    await page.click('.client-profile')
    await page.waitForSelector('.hz-account-panel', { visible: true })
    assert.ok(await page.$eval('.hz-account-panel', node => {
        const { left, right, bottom } = node.getBoundingClientRect()
        return left >= 0 && right <= innerWidth && bottom <= innerHeight
    }), 'The mobile account dropdown fits inside the viewport')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.hz-account-panel', { hidden: true })
    await page.setViewport({ width: 1440, height: 1000 })
    await page.click('.client-profile')
    await page.waitForSelector('.hz-account-panel', { visible: true })
    assert.match(await page.$eval('.hz-account-id', node => node.textContent), /42/)
    assert.match(await page.$eval('.hz-account-amount', node => node.textContent), /128\.50/)
    assert.equal(await page.$eval('.hz-account-recharge', node => node.getAttribute('href')), '/clientarea.html?view=finance&tab=balance')
    await page.click('.hz-account-balance-label button')
    assert.doesNotMatch(await page.$eval('.hz-account-amount', node => node.textContent), /128\.50/)
    await page.evaluate(() => [...document.querySelectorAll('.hz-account-links button')].find(node => node.textContent.includes('Member level'))?.click())
    await page.waitForFunction(() => [...document.querySelectorAll('.arco-modal')].some(node => node.innerText.includes('95%') && node.innerText.includes('90%'))).catch(async cause => { console.error(JSON.stringify({ errors, requests:requests.slice(-12), body:await page.evaluate(() => document.body.innerText.slice(-3000)) }, null, 2)); await page.screenshot({path: `${output}/level-failure.png`,fullPage:true}); throw cause })
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => [...document.querySelectorAll('.arco-modal-wrapper')].every(node => !node.getClientRects().length))
    languageFails = true
    await page.click('[aria-label="Language"]')
    await selectOption('中国站')
    await page.waitForSelector('.client-language-error')
    languageFails = false
    await page.click('.client-language-error .arco-btn')
    await page.waitForSelector('.client-language-error', { hidden: true })
    common.lang_home_open = 0
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.hp-profile')
    assert.ok(await page.$eval('[aria-label="语言"]', node => node.disabled), 'Backend language switch setting is honored')
    metadataFails = true
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.hp-profile')
    assert.equal(await page.$('[aria-label="站内消息"]'), null, 'Failed plugin metadata does not enable plugin actions')
    assert.ok(await page.$('.client-page-alert'), 'Metadata failure has an explicit recovery action')
    metadataFails = false
    await page.click('.client-page-alert .arco-btn')
    await page.waitForSelector('[aria-label="站内消息"]')
    await page.waitForSelector('.client-page-alert', { hidden: true })
    menusHidden = true
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.hp-profile')
    assert.equal(await page.$('.client-sidebar .arco-menu-item'), null, 'All menus hidden by the server stay hidden')
    guest = true
    await page.evaluate(() => { localStorage.setItem('__fixture_guest', '1'); localStorage.setItem('jwt', 'expired-fixture-jwt') })
    await page.goto(`${base}/clientarea.html?view=login`, { waitUntil: 'networkidle0' })
    assert.equal(await page.$('.clientarea-app > .client-sidebar'), null, 'Auth pages omit sidebar')
    assert.equal(await page.$('.client-header'), null, 'Original full-screen authentication omits the console header')
    assert.equal(await page.evaluate(() => localStorage.getItem('jwt')), null, 'Expired token is cleared before auth flow redirect')
    assert.ok(page.url().includes('view=login'), 'Expired-token login remains reachable')
    await page.goto(`${base}/goodsList.html`, { waitUntil: 'domcontentloaded' })
    assert.equal(await page.$('.client-sidebar'), null, 'Catalog does not mount migrated sidebar')
    assert.equal(await page.$('.client-header'), null, 'Catalog retains its own header')
    assert.ok(requests.filter(item => !['GET', 'HEAD'].includes(item.method)).every(item => item.path === '/language' && item.method === 'PUT'), 'Only intercepted language preference fixture writes are allowed')
    assert.deepEqual(errors, [])
    console.log(JSON.stringify({ passed: ['valid home source / native overview', 'strict sidebar scope', 'user header', 'plugin disabled/enabled', 'appearance persistence', 'Chinese/English/Traditional', 'mobile menu/Escape/no overflow', 'original gear/sidebar/plugin transition intermediate frames', 'reduced motion'], screenshots: output, runtimeErrors: errors }, null, 2))
} finally { await browser.close(); await server?.close() }
