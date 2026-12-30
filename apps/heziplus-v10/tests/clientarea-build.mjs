import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import puppeteer from 'puppeteer'
import { renderClientareaTemplate } from './helpers/render-clientarea.mjs'

const root = resolve(process.env.HEZI_BUILD_DIR || 'HeziPlus')
const avatarId = '12-husky-gamer'
const avatar = JSON.parse(readFileSync(resolve(root, 'controller/avatars', avatarId + '.php'), 'utf8').split("<<<'LOTTIE'")[1].split('\nLOTTIE;')[0])
const html = renderClientareaTemplate(readFileSync(resolve(root, 'clientarea.html'), 'utf8'))
assert.equal((html.match(/<script\b[^>]*type="module"/g) || []).length, 1, 'Console has its own production entry')
const entry = html.match(/<script type="module">import "(\/web\/HeziPlus\/assets\/js\/[^"?]+)";<\/script>/)?.[1]
assert.ok(entry && existsSync(resolve(root, entry.replace('/web/HeziPlus/', ''))), 'Installed PHP serves the canonical entry without a script src override')
assert.doesNotMatch(html, /\{include\s+file=["'](?:header|footer)/, 'Console does not include marketing layout')
for (const match of html.matchAll(/(?:src|href)="(\/web\/HeziPlus\/assets\/[^"?]+)(?:\?[^" ]*)?"/g)) {
    assert.ok(existsSync(resolve(root, match[1].replace('/web/HeziPlus/', ''))), `Generated asset exists: ${match[1]}`)
}

const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }
let renderAddons = true
let renderHomeTheme = '1'
const server = createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    if ((file !== resolve('abc.js') && !file.startsWith(root + sep)) || !existsSync(file)) { response.writeHead(404).end(); return }
    response.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream')
    // The deployment template receives the enabled addon list from ThinkPHP.
    const source = file === resolve(root, 'clientarea.html') ? renderClientareaTemplate(readFileSync(file, 'utf8'), { homeTheme: renderHomeTheme }) : readFileSync(file)
    response.end(file === resolve(root, 'clientarea.html') && renderAddons ? source.replace(/addons_js='[^']*'/, "addons_js='[]'") : source)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
let browser
try {
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    if (process.argv.includes('--legacy-runtime')) {
        await page.evaluateOnNewDocument(() => {
            delete Object.fromEntries
            delete Promise.allSettled
        })
    }
    await page.bringToFront()
    const errors = [], failedAssets = [], writes = [], unexpectedApi = []
    let commonHomeTheme
    const homeRequests = []
    let guest = false
    const account = { id: 42, username: 'Build fixture ' + 'LongAccountName'.repeat(5), email: 'very.long.fixture.account@example.test', credit: '1234567890123.45', host_num: 1, host_active_num: 1, unpaid_order: 1, customfield: { is_sub_account: 0 } }
    const product = { id: 5, name: 'build-cloud', product_name: 'Production fixture cloud ' + 'LongProductNameWithoutSpaces'.repeat(4), status: 'Active', billing_cycle: 'month', active_time: 1800000000, due_time: 1900000000, first_payment_amount: '20.00', renew_amount: '20.00' }
    const viewports = [1440, 1280, 1024, 768, 390, 360].map(width => ({ width, height: width > 768 ? 1000 : 844 })).concat([
        { width: 1440, height: 568 }, { width: 1024, height: 667 }, { width: 768, height: 568 }, { width: 360, height: 568 },
    ])
    const layoutResults = []
    async function checkLayout(view, locale, layouts = viewports) {
        for (const { width, height } of layouts) {
            await page.setViewport({ width, height })
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
            const layout = await page.evaluate(() => {
                const rect = selector => {
                    const node = document.querySelector(selector)
                    if (!node || !node.getClientRects().length) return null
                    const { width, height, top, bottom } = node.getBoundingClientRect()
                    return { width, height, top, bottom }
                }
                const header = document.querySelector('.client-header')
                const menuButton = header?.querySelector('.client-mobile-menu')
                const idleIcons = header ? [...header.querySelectorAll('.client-header-actions .arco-btn:not(:hover):not(:focus-visible) svg')] : []
                return {
                mobileMenu:menuButton ? menuButton.getClientRects().length > 0 : null,
                idleIconsMatchHeader:idleIcons.every(icon => getComputedStyle(icon).color === getComputedStyle(header).color),
                width: innerWidth, documentWidth: document.documentElement.scrollWidth,
                wide: [...document.querySelectorAll('.clientarea-app *')].filter(node => node.getBoundingClientRect().right > innerWidth + 2).slice(0, 12).map(node => ({tag:node.tagName, class:node.className?.baseVal ?? node.className, right:Math.round(node.getBoundingClientRect().right)})),
                headings: [...document.querySelectorAll('h1,h2')].filter(node => node.getClientRects().length).map(node => ({text:node.textContent.slice(0,60), size:parseFloat(getComputedStyle(node).fontSize)})),
                controls: [...document.querySelectorAll('.client-content input,.client-content button,.client-content label,.client-content th,.client-content td')].filter(node => node.getClientRects().length).map(node => parseFloat(getComputedStyle(node).fontSize)),
                panel: rect('.client-auth__panel'), logo: rect('.client-auth__logo'), footer: rect('.client-auth__footer'),
                submit: rect('.client-auth__panel button[type="submit"]'), input: rect('.client-auth__panel .arco-input-wrapper'),
                recharge: rect('.hp-balance-row .arco-btn-primary'), accountInput: rect('.account-form .arco-input-wrapper'),
            }})
            const label = `${view}/${locale}/${width}x${height}`
            if (layout.mobileMenu !== null) assert.equal(layout.mobileMenu, width <= 768, `${label}: only phones and tablets use the header drawer button`)
            assert.ok(layout.idleIconsMatchHeader, `${label}: header icons inherit the chosen neutral foreground`)
            assert.ok(layout.documentWidth <= layout.width + 1, `${label}: document overflow ${layout.documentWidth} ${JSON.stringify(layout.wide)}`)
            assert.ok(layout.headings.every(item => item.size <= 28), `${label}: oversized heading ${JSON.stringify(layout.headings)}`)
            assert.ok(layout.controls.every(size => size <= 18), `${label}: oversized form or table text`)
            if (layout.panel) {
                assert.ok(layout.panel.width <= 481, `${label}: compact auth panel`)
                if (layout.submit) assert.ok(layout.submit.height <= 41, `${label}: compact auth submit`)
                if (layout.input) assert.ok(layout.input.height <= 41, `${label}: compact auth input`)
                if (layout.footer) assert.ok(layout.footer.top >= layout.panel.bottom - 1, `${label}: footer clears form`)
                if (layout.logo) assert.ok(layout.logo.bottom <= layout.panel.top + 1, `${label}: logo clears form`)
            }
            if (layout.recharge) assert.ok(layout.recharge.height <= 33, `${label}: compact recharge`)
            if (layout.accountInput) assert.ok(layout.accountInput.height <= (width <= 768 ? 41 : 37), `${label}: compact account input`)
            layoutResults.push({ view, locale, width, height, ...layout, wide: undefined, controls: undefined })
        }
    }
    page.on('pageerror', cause => errors.push(cause.message))
    page.on('response', response => { if (response.url().includes('/assets/') && response.status() >= 400) failedAssets.push(response.url()) })
    page.on('requestfailed', request => { if (request.url().startsWith(`${base}/web/HeziPlus/assets/`)) failedAssets.push(request.url()) })
    await page.setViewport({ width: 1440, height: 1000 })
    await page.evaluateOnNewDocument(() => { if (!localStorage.getItem('__guest')) localStorage.setItem('jwt', 'build-fixture-jwt') })
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        // No external services, auth codes or real backend writes leave this fixture.
        if (url.origin !== base) return request.abort()
        if (request.method() === 'GET' && url.pathname === '/heziplus/maintenance-status') return request.respond({ status: 204, headers: { 'X-HeziPlus-Maintenance': '0' } })
        if (url.pathname === '/home.htm') return request.respond({ status: 200, contentType: 'text/html', body: `<html id="addons_js" addons_js='[]'></html>` })
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const path = url.pathname.replace('/console/v1', '')
        if (request.method() !== 'GET') writes.push(path)
        const respond = (data, status = 200) => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, data }) })
        if (['/common', '/index/host', '/client/host'].includes(path)) homeRequests.push(path)
        if (path === '/common') return respond({ home_theme: commonHomeTheme, website_name: 'Build fixture cloud', currency_prefix: '¥', recharge_open: 1, login_email_password: 1, login_phone_password: 1, first_login_method: 'password', first_password_login_method: 'email' })
        if (path === '/account') return respond(guest ? {} : { account }, guest ? 401 : 200)
        if (path === '/heziplus/account/avatar') return respond(guest ? {} : { id: avatarId, animation: avatar }, guest ? 401 : 200)
        if (path === '/menu') return respond({ menu: [{ id: 1, name: 'Overview', url: '/home.htm' }] })
        if (path === '/index') return respond({ account })
        if (path === '/index/host' || path === '/client/host') return respond({ list: [product], count: 1 })
        if (path === '/heziplus/productdetail') return request.respond({ contentType: 'text/html', body: `<main class="product_detail">${product.product_name} #${url.searchParams.get('id')}</main>` })
        if (path === '/help/5') return respond({ help: { title: 'Build fixture agreement ' + 'LongTitle'.repeat(12), keywords: 'LongKeyword'.repeat(10), create_time: 1800000000, content: '<p>Build fixture agreement content</p>', attachment: [{ name: 'LongAttachmentName'.repeat(12), url: '/fixture.pdf' }] } })
        if (path === '/order') return respond({ list: [{ id: 123, product_names: ['Build fixture order'], amount: '20', status: 'Unpaid', type: 'new', create_time: 1800000000 }], count: 1 })
        if (path === '/huixin/getMy') return respond({introduce:'Build fixture support',tips1:'Support',commitment:'Service promise'})
        if (path === '/huixin/siteContent' && request.method() === 'GET' && url.searchParams.get('scope') === 'auth') return respond({})
        if (path === '/huixin/getVipLevel') return respond({ list: [] })
        if (path === '/huixin/getGroup') return respond({login_tit:'<h1>Build fixture sign in</h1>',login_tips:'<h2>Build fixture description</h2>'})
        if (path === '/cart') return respond({list:[]})
        if (path === '/country' || path === '/log' || path === '/register/custom_field') return respond({ list: [], count: 0 })
        if (path === '/oauth/token') return respond({ token: 'build-fixture-oauth-token' })
        unexpectedApi.push(path)
        return respond({}, 404)
    })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await mkdir('.tmp/clientarea-build', { recursive: true })
    for (const [api, legacy, theme, width] of [
        ['Hezi', '1', 1, 1440], ['HeziPlus', '0', 2, 1440],
        ['Hezi', '1', 1, 390], ['HeziPlus', '0', 2, 390],
        ['unknown', '0', 1, 1440], [undefined, '1', 2, 1440],
    ]) {
        commonHomeTheme = api
        renderHomeTheme = legacy
        await page.setViewport({ width, height: width === 390 ? 844 : 1000 })
        homeRequests.length = 0
        await page.goto(`${base}/clientarea.html?view=home`, { waitUntil: 'networkidle0' })
        assert.ok(await page.$(theme === 1 ? '.hezi-home-layout' : '.hp-profile'), `home_theme=${api} should select theme ${theme}`)
        assert.equal(await page.$(theme === 1 ? '.hp-profile' : '.hezi-home-layout'), null)
        assert.deepEqual(homeRequests, ['/common', theme === 1 ? '/index/host' : '/client/host'])
    }
    console.log('PASS home_theme priority, legacy fallback, one common request and correct home product requests')
    commonHomeTheme = undefined
    renderHomeTheme = '0'
    await page.goto(`${base}/clientarea.html?view=home&homeTheme=1`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.hezi-home-layout .hezi-home-products tbody a')
    assert.equal(await page.$('.hp-profile'), null)
    assert.equal(await page.$eval('.hezi-home-products tbody a', link => new URL(link.href).searchParams.get('id')), '5')
    assert.ok(await page.$('.hezi-home-profile'))
    assert.ok(await page.$('.hezi-home-contact'))
    assert.ok(await page.$('.clientarea-app > .client-sidebar'))
    renderHomeTheme = '1'
    for (const locale of ['zh-CN', 'en-US', 'zh-HK']) for (const [view, marker, content] of [['home', '.hp-profile', 'Production fixture cloud'], ['finance', '.finance-page', 'Build fixture order'], ['productList', '.products-page', 'Production fixture cloud'], ['productdetail&id=5', '.original-product-detail', 'Production fixture cloud'], ['account', '.account-page', 'Build fixture']]) {
        if (page.url().startsWith(base)) await page.evaluate(value => localStorage.setItem('arco-locale', value), locale)
        await page.setViewport({ width: 1440, height: 1000 })
        await page.goto(`${base}/clientarea.html?view=${view}`, { waitUntil: 'networkidle0' })
        await page.waitForSelector(marker, { timeout: 15000 })
        if (view === 'home') await page.waitForSelector(`.hp-profile [data-avatar="${avatarId}"] svg > g path`)
        const surface = marker === '.original-product-detail' ? await (await page.$(marker)).contentFrame() : page
        await surface.waitForFunction(text => document.querySelector('main')?.innerText.includes(text), {}, content)
        assert.ok(await page.$('.clientarea-app > .client-sidebar'), `${view}: member sidebar`)
        assert.equal(await page.$('#header'), null)
        assert.ok(await page.$$eval('a.arco-btn-primary', nodes => nodes.every(node => getComputedStyle(node).color !== getComputedStyle(node).backgroundColor)), `${view}: primary links remain readable`)
        if (view === 'home' && locale === 'zh-CN') {
            const activeLink = '.client-sidebar .arco-menu-item.arco-menu-selected a'
            await page.hover(activeLink)
            const selectedRow = await page.$eval(activeLink, link => {
                const row = link.closest('.arco-menu-item')
                const bounds = row.getBoundingClientRect(), menu = row.closest('.client-sidebar-content').getBoundingClientRect()
                return { left:bounds.left-menu.left, right:menu.right-bounds.right, link:getComputedStyle(link).color, row:getComputedStyle(row).color, fill:getComputedStyle(row).backgroundColor, desktopDrawer:getComputedStyle(document.querySelector('.client-mobile-menu')).display, gear:getComputedStyle(document.querySelector('.client-settings-trigger')).color }
            })
            assert.deepEqual(selectedRow,{left:0,right:0,link:'rgba(255, 255, 255, 0.9)',row:'rgba(255, 255, 255, 0.9)',fill:'rgb(0, 82, 217)',desktopDrawer:'none',gear:'rgb(51, 51, 51)'},'Production selected row and neutral desktop header')
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
            await page.hover('.client-settings-trigger')
            await page.waitForFunction(() => document.querySelector('.client-settings-trigger .arco-icon').getAnimations().some(animation => animation.transitionProperty === 'transform'))
            const motion = await page.$eval('.client-settings-trigger .arco-icon', node => {
                const animation = node.getAnimations().find(item => item.transitionProperty === 'transform')
                animation.pause(); animation.currentTime = animation.effect.getTiming().duration / 2
                const middle = getComputedStyle(node).transform
                animation.finish()
                return { middle, end: getComputedStyle(node).transform }
            })
            assert.notEqual(motion.middle, motion.end, 'Production CSS retains the original settings rotation')
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
            assert.equal(await page.$eval('.client-settings-trigger .arco-icon', node => getComputedStyle(node).transform), 'none', 'Production CSS honors reduced motion')
        }
        await checkLayout(view, locale)
        if (view === 'home' && locale === 'zh-CN') {
            for (const viewport of [{ width: 1440, height: 1000 }, { width: 360, height: 568 }]) {
                await page.setViewport(viewport)
                await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
                await page.screenshot({ path: `.tmp/clientarea-build/home-${viewport.width}x${viewport.height}.png`, fullPage: true })
            }
        }
    }
    // Capture a settled reduced-motion frame rather than a sidebar entrance frame.
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await page.setViewport({ width: 1440, height: 1000 })
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert.ok(await page.$eval('.account-page', node => node.getBoundingClientRect().left >= 190), 'Account content clears the desktop sidebar')
    await page.screenshot({ path: '.tmp/clientarea-build/account-desktop.png', fullPage: true })
    for (const locale of ['zh-CN', 'en-US', 'zh-HK']) for (const [view, marker] of [['agreement&id=5', '.agreement-page h1'], ['newsView', '.client-news-preview h1'], ['NotFound', '.client-status']]) {
        await page.evaluate(value => {
            localStorage.setItem('arco-locale', value)
            sessionStorage.setItem('viewNewObjData', JSON.stringify({ title: 'Build fixture news ' + 'LongTitle'.repeat(12), keywords: 'LongKeyword'.repeat(10), create_time: 1800000000, content: '<p>Build fixture news content</p>', attachment: [{ name: 'LongAttachmentName'.repeat(12), url: '/fixture.pdf' }] }))
        }, locale)
        await page.goto(`${base}/clientarea.html?view=${view}`, { waitUntil: 'networkidle0' })
        await page.waitForSelector(marker)
        assert.equal(await page.$('.clientarea-app > .client-sidebar'), null, `${view}: public view omits sidebar`)
        await checkLayout(view, locale)
    }
    guest = true
    await page.evaluate(() => { localStorage.setItem('__guest', '1'); localStorage.removeItem('jwt') })
    for (const locale of ['zh-CN', 'en-US', 'zh-HK']) for (const view of ['login', 'regist', 'forget', 'oauth']) {
        await page.evaluate(value => localStorage.setItem('arco-locale', value), locale)
        await page.setViewport({ width: 1440, height: 1000 })
        await page.goto(`${base}/clientarea.html?view=${view}`, { waitUntil: 'networkidle0' })
        await page.waitForSelector('.client-auth__panel')
        assert.equal(await page.$('.clientarea-app > .client-sidebar'), null, `${view}: auth is sidebar-free`)
        assert.equal(await page.$('.client-header'), null, `${view}: original full-screen auth has no member header`)
        assert.ok(await page.$$eval('.client-auth__panel *', nodes => nodes.every(node => getComputedStyle(node).borderTopLeftRadius === '0px')), `${view}: zero corners`)
        await checkLayout(view, locale)
        await page.setViewport({ width: 1440, height: 1000 })
        await page.screenshot({ path: `.tmp/clientarea-build/${view}-desktop.png`, fullPage: true })
    }
    guest = false
    await page.evaluate(() => { localStorage.removeItem('__guest'); localStorage.setItem('jwt','build-fixture-jwt'); localStorage.setItem('hezi.theme.mode','dark') })
    const darkViewports = [{width:1440,height:900},{width:768,height:568},{width:360,height:568}]
    for (const [view, marker] of [['home','.hp-profile'],['account','.account-page'],['finance','.finance-page'],['productList','.products-page'],['productdetail&id=5','.original-product-detail']]) {
        await page.goto(`${base}/clientarea.html?view=${view}`,{waitUntil:'networkidle0'})
        await page.waitForSelector(marker)
        assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark',`${view}: saved dark theme before mount`)
        assert.equal(await page.evaluate(()=>document.body.getAttribute('arco-theme')),'dark',`${view}: Arco theme`)
        assert.ok(await page.$$eval('.hp-card,.account-section,.account-summary,.arco-card,.arco-table-td',nodes=>nodes.every(node=>!node.getClientRects().length||getComputedStyle(node).backgroundColor!=='rgb(255, 255, 255)')),`${view}: no white business surfaces`)
        await checkLayout(view,'zh-HK/dark',darkViewports)
    }
    renderAddons = false
    await page.goto(`${base}/clientarea.html?view=productdetail&id=20`,{waitUntil:'networkidle0'})
    const detail = await (await page.waitForSelector('.original-product-detail', {visible:true})).contentFrame()
    await detail.waitForSelector('.hezi-plugin-frame .product_detail')
    assert.match(await detail.$eval('.product_detail', node => node.innerText), /#20$/)
    assert.equal(await detail.evaluate(() => document.documentElement.dataset.theme), 'dark')
    assert.equal(await page.$('.detail-state'), null)
    renderAddons = true
    await page.setViewport({width:1440,height:900})
    await page.click('.client-settings-trigger');await page.waitForSelector('.appearance-settings')
    assert.equal(await page.$eval('.appearance-settings',node=>getComputedStyle(node).backgroundColor),'rgb(25, 28, 36)','Production settings uses dark tokens')
    assert.ok(await page.$eval('.appearance-settings__footer',node=>node.getBoundingClientRect().bottom<=innerHeight+1),'Settings footer remains reachable')
    await page.screenshot({path:'.tmp/clientarea-build/settings-dark.png',fullPage:true})
    guest = true
    await page.evaluate(()=>{localStorage.setItem('__guest','1');localStorage.removeItem('jwt')})
    await page.goto(`${base}/clientarea.html?view=login`,{waitUntil:'networkidle0'});await page.waitForSelector('.client-auth__panel')
    await checkLayout('login','zh-HK/dark',darkViewports)
    assert.notEqual(await page.$eval('.client-auth__panel',node=>getComputedStyle(node).backgroundColor),'rgb(255, 255, 255)','Production auth panel is dark')
    assert.deepEqual(errors, [])
    assert.deepEqual(failedAssets, [])
    assert.deepEqual(writes, [])
    assert.deepEqual(unexpectedApi, [])
    await writeFile('.tmp/clientarea-build/layout-results.json', JSON.stringify(layoutResults, null, 2))
    console.log(`PASS production console: five business views, four original auth views, agreement/news/status; Chinese/English/Traditional at six widths (1440/1280/1024/768/390/360) and short screens (568/667px); ${layoutResults.length} light/dark layouts; direct default product detail ID 20; persistent theme/Arco portals/settings; original motion intermediate frame/reduced motion; long names/balances; compact fonts/controls; no logo/form/footer overlap; zero-radius/sidebar scope; assets; no runtime errors or backend writes.`)
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)) }
