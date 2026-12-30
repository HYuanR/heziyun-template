import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import puppeteer from 'puppeteer'
import { createServer } from 'vite'

const baseline = process.argv.includes('--baseline')
const arcoStyles = readdirSync('node_modules/@arco-design/web-vue/es').filter(name => existsSync(`node_modules/@arco-design/web-vue/es/${name}/style/css.js`)).map(name => `@arco-design/web-vue/es/${name}/style/css.js`)
const server = await createServer({
    cacheDir: '.tmp/clientarea-startup-vite', optimizeDeps: { entries: ['clientarea.html'], include: arcoStyles },
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
await server.listen()
const base = server.resolvedUrls.local[0].replace(/\/$/, '')
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const errors = []
const results = []
const account = { id: 42, username: 'Startup account', email: 'startup@example.test', credit: '20', customfield: { is_sub_account: 0 } }
const common = { currency_prefix: '¥', currency_code: 'CNY', website_name: 'Startup fixture' }
const addons = [{ id: 8, name: 'IdcsmartNews' }]
let current

try {
    const page = await browser.newPage()
    await page.bringToFront()
    await page.setViewport({ width: 1440, height: 900 })
    page.on('pageerror', error => errors.push(error.message))
    await page.evaluateOnNewDocument(() => localStorage.setItem('jwt', 'startup-first'))
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.origin !== base) return request.abort()
        if (url.pathname.startsWith('/src/utils/jwtVerifier')) return request.respond({ status: 200, contentType: 'application/javascript', body: 'export default {install(){}}' })
        if (url.pathname === '/src/views/clientarea/pages/HomePage.vue') current.pageRequestAt ??= Date.now() - current.started
        const respond = (data, status = 200) => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, data }) }).catch(() => {})
        if (url.pathname === '/home.htm') {
            const release = () => request.respond({ status: 200, contentType: 'text/html', body: `<html id="addons_js" addons_js='${JSON.stringify(addons)}'></html>` }).catch(() => {})
            if (current.holdAddons) { current.releaseAddons = release; return }
            return release()
        }
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const path = url.pathname.slice('/console/v1'.length)
        const token = request.headers().authorization?.replace(/^Bearer /, '')
        current.requests.push({ path, token })
        if (path === '/common') {
            if (current.holdCommon) { current.releaseCommon = () => respond(common); return }
            return respond(common)
        }
        if (path === '/account') {
            current.accountAt ??= Date.now() - current.started
            const value = token === 'startup-second' ? { ...account, id: 73, username: 'Second account' } : account
            return respond({ account: { ...value, customfield: { is_sub_account: current.subAccount ? 1 : 0 } } })
        }
        if (path.startsWith('/sub_account/')) { current.releasePermissions = () => respond({ rule: ['LogController::list'] }); return }
        if (path === '/menu') {
            const name = current.languageLabels ? request.headers().language === 'en-us' ? 'English menu' : 'Chinese menu' : token === 'startup-second' ? 'Second menu' : 'First menu'
            const menu = { menu: [{ id: 1, name, url: 'home.htm' }] }
            if (current.holdMenu) { current.releaseMenu = () => respond(menu); return }
            return respond(menu)
        }
        if (path === '/index') return respond({ account: token === 'startup-second' ? { ...account, id: 73, username: 'Second account' } : account })
        if (path === '/huixin/getMy') return respond({ introduce: 'Support' })
        return respond({ list: [], count: 0 })
    })
    async function waitFor(test, description) {
        const limit = Date.now() + 12000
        while (!test() && Date.now() < limit) await delay(25)
        assert.ok(test(), description)
    }
    // Hold both optional metadata sources. Their latency should not delay the member page.
    current = { started: Date.now(), requests: [], holdAddons: true, holdMenu: true }
    await page.goto(base + '/clientarea.html?view=home', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(error => {
        console.error(JSON.stringify({ errors, requests: current.requests, moduleAt: current.pageRequestAt }))
        throw error
    })
    await waitFor(() => current.releaseAddons && current.releaseMenu && current.accountAt !== undefined, 'Core and metadata requests started')
    if (baseline) {
        await delay(1800)
        results.push({ case: 'optional-metadata-held', moduleBeforeRelease: current.pageRequestAt !== undefined, profileBeforeRelease: Boolean(await page.$('.hp-profile')) })
    } else {
        await page.waitForSelector('.hp-profile', { timeout: 20000 }).catch(async error => {
            console.error(JSON.stringify({ errors, requests: current.requests, moduleAt: current.pageRequestAt, body: await page.evaluate(() => document.body.innerText.slice(0, 1700)) }))
            throw error
        })
        results.push({ case: 'optional-metadata-held', accountAt: current.accountAt, pageRequestAt: current.pageRequestAt, profileAt: Date.now() - current.started })
        assert.ok(current.pageRequestAt <= current.accountAt, 'Current route starts downloading before account validation completes')
        assert.equal(await page.evaluate(async () => (await import('/src/views/clientarea/context.js')).useClientareaContext().addonsLoaded), false)
        assert.equal(await page.$('.client-sidebar .arco-menu-item'), null, 'Pending backend menus never flash fallback entries')
    }
    current.releaseAddons()
    current.releaseMenu()
    await page.waitForSelector('.hp-profile')
    await waitFor(() => current.requests.some(item => item.path === '/news/index'), 'Late plugin metadata activates its widget')

    if (!baseline) {
        // Common configuration remains a business prerequisite, despite code being prefetched.
        current = { started: Date.now(), requests: [], holdCommon: true }
        await page.goto(base + '/clientarea.html?view=home', { waitUntil: 'domcontentloaded' })
        await waitFor(() => current.releaseCommon && current.pageRequestAt !== undefined, 'Common request is held while route code downloads')
        await delay(150)
        assert.equal(await page.$('.hp-profile'), null, 'Required common configuration still gates page mounting')
        current.releaseCommon()
        await page.waitForSelector('.hp-profile')

        current = { started: Date.now(), requests: [], subAccount: true }
        await page.goto(base + '/clientarea.html?view=home', { waitUntil: 'domcontentloaded' })
        await waitFor(() => current.releasePermissions && current.pageRequestAt !== undefined, 'Sub-account permissions requested while code downloads')
        await delay(150)
        assert.equal(await page.$('.hp-profile'), null, 'Sub-account page waits for permissions')
        assert.equal(current.requests.some(item => item.path === '/log'), false, 'Protected log requests wait for permissions')
        assert.equal(await page.evaluate(async () => (await import('/src/views/clientarea/context.js')).useClientareaContext().can('LogController::list')), false)
        current.releasePermissions()
        await page.waitForSelector('.hp-profile')
        await waitFor(() => current.requests.some(item => item.path === '/log'), 'Granted permission enables protected data')

        current = { started: Date.now(), requests: [], holdMenu: true, languageLabels: true }
        await page.goto(base + '/clientarea.html?view=home', { waitUntil: 'domcontentloaded' })
        await page.waitForSelector('.hp-profile')
        const releaseOldLanguageMenu = current.releaseMenu
        current.holdMenu = false
        await page.evaluate(async () => {
            const i18n = (await import('/src/i18n/index.js')).default
            i18n.global.locale.value = 'en-US'
            const context = (await import('/src/views/clientarea/context.js')).useClientareaContext()
            const { clientRequest } = await import('/api/clientarea.js')
            const { menu } = await clientRequest('/menu', { params: { fixture: 'language-choice' } })
            context.menu = menu; context.menuLoaded = true
        })
        await releaseOldLanguageMenu()
        await delay(100)
        assert.equal(await page.evaluate(async () => (await import('/src/views/clientarea/context.js')).useClientareaContext().menu[0]?.name), 'English menu', 'Late bootstrap menus cannot replace a newer language choice')

        current = { started: Date.now(), requests: [], holdMenu: true }
        await page.goto(base + '/clientarea.html?view=home', { waitUntil: 'domcontentloaded' })
        await waitFor(() => current.releaseMenu, 'First account menu is in flight')
        const releaseOldMenu = current.releaseMenu
        current.holdMenu = false
        await page.evaluate(async () => {
            localStorage.setItem('jwt', 'startup-second')
            await (await import('/src/views/clientarea/context.js')).useClientareaContext().refresh({ force: true })
        })
        await releaseOldMenu()
        await page.waitForFunction(async () => (await import('/src/views/clientarea/context.js')).useClientareaContext().account.id === 73)
        await delay(100)
        assert.equal(await page.evaluate(async () => (await import('/src/views/clientarea/context.js')).useClientareaContext().account.id), 73, 'Late first-account responses cannot replace the new identity')
        assert.equal(await page.evaluate(async () => (await import('/src/views/clientarea/context.js')).useClientareaContext().menu[0]?.name), 'Second menu', 'Late menu responses cannot replace the next account menu')
    }
    assert.deepEqual(errors, [])
    await mkdir('.tmp/clientarea-startup', { recursive: true })
    await writeFile('.tmp/clientarea-startup/' + (baseline ? 'before' : 'after') + '.json', JSON.stringify(results, null, 2))
    console.log(JSON.stringify(results))
    console.log(baseline ? 'Recorded startup baseline with held optional metadata' : 'PASS current-route prefetch, optional metadata isolation, required configuration and sub-account permission gates, late plugin widgets and account-switch isolation')
} finally {
    await browser.close()
    await server.close()
}
