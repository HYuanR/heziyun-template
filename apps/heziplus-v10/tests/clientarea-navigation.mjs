import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer, preview } from 'vite'
import puppeteer from 'puppeteer'
import { renderClientareaTemplate } from './helpers/render-clientarea.mjs'

const built = process.argv.includes('--build')
const server = built
    ? await preview({ configFile: false, base: '/web/HeziPlus/', build: { outDir: 'HeziPlus' }, preview: { host: '127.0.0.1', port: 0 } })
    : await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, hmr: false } })
if (!built) await server.listen()
const base = new URL(server.resolvedUrls.local[0]).origin
const menu = [['home','Overview'],['account','Account'],['productList','Products'],['security','Security']].map(([view,name], index) => ({ id:index+1,name,url:view+'.htm' }))
menu.push({ id:menu.length+1,name:'Order products',url:'cart/goodsList.htm' })
const accounts = ['First member','Second member','Restored member'].map((username, index) => ({ id:index+1,username,email:`member-${index}@example.test`,customfield:{ is_sub_account:0 } }))
accounts[1].customfield.is_sub_account = 1
const common = { website_name:'Navigation fixture', currency_prefix:'¥', lang_home:'en-us', lang_home_open:1, lang_list:[{display_lang:'en-us'}] }
const requests = [], errors = []
let browser, denied = false, heldAccount, heldMenu, holdAccountChunk = false, heldAccountChunk
try {
    browser = await puppeteer.launch({ headless:true, executablePath:process.env.PUPPETEER_EXECUTABLE_PATH || [
        'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ].find(existsSync) })
    const page = await browser.newPage()
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewport({ width:1280,height:900 })
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}])
    await page.evaluateOnNewDocument(() => {
        if (window !== top) return
        Promise.allSettled = undefined
        Object.fromEntries = undefined
        localStorage.setItem('arco-locale','en-US')
        if (!localStorage.getItem('__member_fixture_initialized')) {
            localStorage.setItem('jwt','navigation-member-0')
            localStorage.setItem('__member_fixture_initialized','1')
        }
    })
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.origin !== base) return request.abort()
        const path = url.pathname.replace('/console/v1','')
        const html = body => request.respond({ contentType:'text/html',body })
        if (path === '/home.htm') { requests.push(path);return html("<html><div id='addons_js' addons_js='[]'></div></html>") }
        if (path === '/goodsList.html') return html('<main class="catalog-fixture">Product catalog</main>')
        if (holdAccountChunk && path === '/src/views/clientarea/pages/AccountPage.vue' && !url.searchParams.has('vue')) {
            holdAccountChunk = false
            heldAccountChunk = () => request.continue()
            return
        }
        if (built && path === '/clientarea.html') {
            const rendered = renderClientareaTemplate(readFileSync('HeziPlus/clientarea.html','utf8'))
                .replace(/addons_js='[^']*'/,"addons_js='[]'")
                .replace(/(<script\s+[^>]*?src="[^"]+\.js)(")/gi,'$1?v=10.7.4$2')
            return html(rendered)
        }
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const reply = (data, status = 200) => request.respond({ contentType:'application/json',body:JSON.stringify({ status,data }) })
        const index = Number(request.headers().authorization?.at(-1) || 0)
        const account = accounts[index]
        if (path === '/account' && request.method() === 'PUT' && index === 0) {
            account.username = JSON.parse(request.postData()).username
            return reply({})
        }
        requests.push(path)
        assert.equal(request.method(),'GET')
        if (path === '/account' && index === 1) { heldAccount = () => reply({ account });return }
        if (path === '/menu' && index === 1) { heldMenu = () => reply({ menu });return }
        if (path === '/sub_account/2/auth') return reply({ rule: [] })
        if (denied && path === '/client/host') return reply({}, 401)
        const fixtures = { '/account':{ account },'/index':{ account },'/common':common,'/menu':{ menu } }
        return reply(fixtures[path] || { list:[],count:0 })
    })
    const accountReadCount = () => requests.filter(path => path === '/account').length
    const contextReads = () => requests.filter(path => ['/account','/menu','/home.htm','/common'].includes(path))
    const nameSelector = '.client-profile-name'
    const waitForName = name => page.waitForFunction((selector, name) => document.querySelector(selector)?.textContent === name,{},nameSelector,name)
    async function clickView(view) {
        await page.click(`.client-sidebar a[href*="view=${view}"]`)
        await page.waitForFunction(view => new URLSearchParams(location.search).get('view') === view,{},view)
    }
    async function navigateAfterFade(selector) {
        const exit = page.waitForFunction(() => {
            const exiting = document.querySelector('.client-page-view.client-page-exiting')
            return exiting && Number(getComputedStyle(exiting).opacity) < 1 && exiting.hasAttribute('inert')
        }, { timeout:3000 })
        const navigation = page.waitForNavigation({ waitUntil:'domcontentloaded' })
        await page.click(selector)
        await Promise.all([exit, navigation])
    }
    const settledView = selector => page.waitForSelector(`.client-page-view:not(.client-page-enter-active):not(.client-page-leave-active) ${selector}`, { visible:true,timeout:12000 }).catch(async cause => {
        const content = await page.$eval('.client-content', node => node.innerHTML.slice(0,800))
        console.error({ url:page.url(), selector, content, errors })
        throw cause
    })
    // A cold Vite server may still be optimizing dependencies on the first visit.
    await page.goto(base + '/clientarea.html?view=home', { timeout: 90000 })
    await waitForName(accounts[0].username)
    const homeProfile = ':is(.hezi-home-profile, .hp-profile)'
    await settledView(homeProfile)
    const shellReads = contextReads()
    assert.equal(accountReadCount(),1)
    await page.evaluate(() => {
        window.originalProfile = document.querySelector('.client-profile')
        window.originalSidebar = document.querySelector('.client-sidebar')
        window.profileWasMissing = false
        window.pageMotion = []
        document.addEventListener('transitionstart', event => {
            const node = event.target
            if (event.propertyName !== 'opacity' || !node.classList.contains('client-page-view')) return
            const phase = node.classList.contains('client-page-leave-active') ? 'leave' : 'enter'
            const accountForm = Boolean(node.querySelector('.account-form'))
            const animation = node.getAnimations().find(item => item.transitionProperty === 'opacity')
            if (!animation) return
            function sample() {
                const progress = animation.effect.getComputedTiming().progress
                if (progress > .1 && progress < .9) {
                    const style = getComputedStyle(node)
                    const translateY = new DOMMatrixReadOnly(style.transform).m42
                    window.pageMotion.push({ phase, opacity:Number(style.opacity), pointerEvents:style.pointerEvents, accountForm, translateY })
                } else if (animation.playState === 'running') requestAnimationFrame(sample)
            }
            requestAnimationFrame(sample)
        })
        new MutationObserver(() => {
            if (!window.originalProfile.isConnected || !window.originalSidebar.isConnected ||
                document.querySelector('.client-loading[role="status"]:not(.client-route-loading)')) window.profileWasMissing = true
        }).observe(document.querySelector('.clientarea-app'), { subtree:true,childList:true })
    })
    const hoverLink = '.client-sidebar a[href*="view=productList"]'
    await page.$eval(hoverLink, link => {
        const item = link.closest('.arco-menu-item')
        window.menuHoverMotion = []
        item.addEventListener('transitionend', event => {
            if (event.target === item && event.propertyName === 'background-color') window.menuHoverMotion.push(item.matches(':hover'))
        })
    })
    await page.hover(hoverLink)
    await page.waitForFunction(() => window.menuHoverMotion.length === 1)
    await page.mouse.move(2,2)
    await page.waitForFunction(() => window.menuHoverMotion.length === 2)
    assert.deepEqual(await page.evaluate(() => window.menuHoverMotion),[true,false],'Sidebar items animate on hover and pointer exit')
    holdAccountChunk = !built
    await clickView('account')
    if (!built) {
        await page.waitForSelector('.client-route-loading[role="status"]', { visible:true })
        assert.ok(heldAccountChunk,'The first sidebar account navigation waits for its page chunk')
        assert.equal(await page.$('.client-page-view, .account-form'),null,'The loading indicator has no entering page surface')
        await heldAccountChunk()
    }
    await settledView('.account-form')
    const firstMotion = await page.evaluate(() => window.pageMotion)
    assert.deepEqual(firstMotion.map(({phase}) => phase), ['leave','enter'])
    assert.ok(firstMotion.every(({opacity}) => opacity > 0 && opacity < 1), 'Leaving and entering show intermediate opacity')
    assert.ok(firstMotion[0].translateY < 0 && firstMotion[1].translateY > 0, 'The departing and entering pages visibly move')
    assert.equal(firstMotion[1].accountForm,true,'The account form is mounted when the page entrance starts')
    assert.equal(firstMotion[0].pointerEvents,'none','A disappearing page cannot receive a second click')
    await clickView('security')
    await settledView('.security-page')
    await page.goBack()
    await settledView('.account-form')
    assert.equal(new URL(page.url()).searchParams.get('type'),'1')
    await page.goForward()
    await settledView('.security-page')
    assert.equal(await page.evaluate(() => window.pageMotion.length),8,'Back and Forward each animate both route phases')

    await page.evaluate(() => {
        document.querySelector('.client-sidebar a[href*="view=account"]').click()
        requestAnimationFrame(() => document.querySelector('.client-sidebar a[href*="view=productList"]').click())
    })
    await settledView('.products-page')
    assert.equal(new URL(page.url()).searchParams.get('view'),'productList','A rapid second navigation reaches the latest view')
    assert.equal(await page.$$('.client-page-view').then(nodes => nodes.length),1,'An interrupted transition leaves only one view')

    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
    await page.evaluate(() => {window.pageMotion.length = 0})
    await clickView('security')
    await settledView('.security-page')
    assert.deepEqual(await page.evaluate(() => window.pageMotion),[],'Reduced motion skips the page fade')
    assert.deepEqual(await page.$eval('.client-page-view', node => {
        const {opacity, transform} = getComputedStyle(node)
        return {opacity, transform}
    }), {opacity:'1', transform:'none'})
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}])
    assert.equal(await page.evaluate(() => window.profileWasMissing),false,'The mounted header and sidebar must survive navigation')
    assert.deepEqual(contextReads(),shellReads,'Navigation (including Account and Back) must not repeat member bootstrap requests')

    await clickView('account')
    await page.waitForSelector('.account-form input[autocomplete="name"]')
    await page.$eval('.account-form input[autocomplete="name"]', node => {
        node.value = 'Updated first member'
        node.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await page.click('.account-form-actions button[type="submit"]')
    await waitForName('Updated first member')
    await page.waitForFunction(() => document.querySelector('.account-summary')?.textContent.includes('Updated first member'))
    assert.equal(accountReadCount(),2,'Saving a profile refreshes the shared account once for both views')

    await page.evaluate(() => {
        localStorage.setItem('jwt','navigation-member-1')
        dispatchEvent(new StorageEvent('storage',{key:'jwt',storageArea:localStorage}))
    })
    await page.waitForSelector(nameSelector,{ hidden:true })
    assert.equal(await page.$('.client-sidebar'),null,'Unverified accounts never display the previous sidebar')
    await page.waitForFunction(() => document.querySelector('.client-loading[role="status"]'))
    assert.ok(heldAccount,'Changing the token triggers one authoritative account request')
    const permissions = page.waitForRequest(request => new URL(request.url()).pathname === '/console/v1/sub_account/2/auth')
    await heldAccount()
    await permissions
    assert.ok(heldMenu,'Subaccount permissions start while the independent menu request is still pending')
    await heldMenu()
    await waitForName(accounts[1].username)
    assert.equal(accountReadCount(),3)

    await page.evaluate(() => {
        localStorage.setItem('jwt','navigation-member-2')
        dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
    })
    await waitForName(accounts[2].username)
    assert.equal(accountReadCount(),4,'Restoring a cached document verifies the new login')
    denied = true
    await clickView('productList')
    await page.waitForSelector('.client-loading a[href*="view=login"]')
    assert.equal(await page.$(nameSelector),null)
    assert.equal(await page.evaluate(() => localStorage.getItem('jwt')),null,'A server 401 ends the retained session')
    assert.equal(accountReadCount(),4)

    await page.evaluateOnNewDocument(() => {
        window.authFrameEntered = false
        document.addEventListener('transitionstart', event => {
            if (event.propertyName === 'opacity' && event.target.classList.contains('client-page-enter-active')) window.authFrameEntered = true
        })
    })
    await page.goto(base + '/clientarea.html?view=login')
    await settledView('.client-auth__forgot')
    assert.equal(await page.evaluate(() => window.authFrameEntered),true,'An initial auth document fades in')
    await page.evaluate(() => {window.authDocumentMarker = true})
    await navigateAfterFade('.client-auth__forgot')
    await settledView('.client-auth__heading')
    assert.equal(new URL(page.url()).searchParams.get('view'),'forget')
    assert.equal(await page.evaluate(() => window.authDocumentMarker),undefined,'Auth keeps its full-document navigation')
    assert.equal(await page.evaluate(() => window.authFrameEntered),true,'The destination auth document fades in')
    assert.equal(await page.$('.client-sidebar'),null,'Auth never renders the private member shell')

    denied = false
    await page.evaluate(() => localStorage.setItem('jwt','navigation-member-0'))
    await page.goto(base + '/clientarea.html?view=home')
    await settledView(homeProfile)
    await navigateAfterFade('.client-sidebar a[href="/goodsList.html"]')
    assert.equal(new URL(page.url()).pathname,'/goodsList.html','The catalog keeps its full-document URL')
    assert.ok(await page.$('.catalog-fixture'))
    assert.deepEqual(errors,[])
    console.log(`PASS persistent member navigation (${built?'production':'source'}): page entrance with content, catalog and auth exits, hover exit, rapid navigation and reduced motion; stable shell; bootstrap reuse; one account refresh after a profile save; parallel subaccount permissions; history; token change; restored page; server expiry.`)
} finally {
    await browser?.close()
    if (built) await new Promise(resolve => server.httpServer.close(resolve))
    else await server.close()
}
