import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { preview } from 'vite'
import { renderClientareaTemplate } from './helpers/render-clientarea.mjs'

const recoveryOnly = process.argv.includes('--recovery-only')
const playwrightPath = process.env.HEZI_PLAYWRIGHT_MODULE || join(process.env.USERPROFILE || '', '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
process.env.PLAYWRIGHT_BROWSERS_PATH ||= resolve('.tmp/playwright-browsers')
const { webkit, devices } = createRequire(import.meta.url)(playwrightPath)
const outDir = process.env.HEZI_BUILD_DIR || 'HeziPlus'
const server = await preview({ configFile: false, base: '/web/HeziPlus/', build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const origin = new URL(server.resolvedUrls.local[0]).origin
const output = '.tmp/auth-relogin-build'
const common = { website_name: 'Auth recovery fixture', currency_prefix: '¥', currency_code: 'CNY', lang_home_open: 1, lang_list: [{ display_lang: 'en-us' }],
    login_email_password: 1, login_phone_password: 0, first_login_method: 'password', first_password_login_method: 'email', captcha_client_login: 1, captcha_client_login_error: 0 }
const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6z8AAAAASUVORK5CYII='
const account = { id: 42, username: 'Recovery fixture', email: 'fixture@example.test', credit: '0', customfield: { is_sub_account: 0 } }
const calls = [], errors = [], unexpected = []
let browser, holdCaptcha = false, captchaAttempt = 0, loginCount = 0, logoutCount = 0, documentCount = 0
try {
    await mkdir(output, { recursive: true })
    browser = await webkit.launch({ headless: true })
    const context = await browser.newContext({ ...devices['iPhone 13'], reducedMotion: 'reduce' })
    await context.addInitScript(() => {
        if (window !== top) return
        localStorage.setItem('arco-locale', 'en-US')
        Object.fromEntries = undefined
        Promise.allSettled = undefined
    })
    await context.route('**/*', async route => {
        const request = route.request(), url = new URL(request.url())
        if (url.origin !== origin) return route.abort()
        const html = body => route.fulfill({ contentType: 'text/html', body })
        if (url.pathname === '/clientarea.html') {
            documentCount++
            return html(renderClientareaTemplate(readFileSync(join(outDir, 'clientarea.html'), 'utf8')).replace(/addons_js='[^']*'/, "addons_js='[]'"))
        }
        if (url.pathname === '/src/utils/jwtVerifier.js') return route.fulfill({ contentType: 'application/javascript', body: 'export default {install(){}}' })
        if (url.pathname === '/home.htm') return html("<html id='addons_js' addons_js='[]'></html>")
        if (url.pathname === '/captcha/tp_captcha/index/verify') {
            calls.push({ path: url.pathname, method: request.method() })
            return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 200 }) })
        }
        if (url.pathname.startsWith('/console/v1/')) {
            const path = url.pathname.slice('/console/v1'.length)
            calls.push({ path, method: request.method() })
            const send = (data, status = 200) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status, data }) })
            if (path === '/captcha') {
                captchaAttempt++
                // Keep this intercepted read pending until navigation/cancel aborts it.
                if (holdCaptcha) return
                return send({ base64: image, token: 'fixture-captcha-' + captchaAttempt })
            }
            if (path === '/login' && request.method() === 'POST') {
                const data = request.postDataJSON()
                assert.equal(data.captcha, '1234')
                assert.match(data.token, /^fixture-captcha-/)
                loginCount++
                return send({ jwt: 'relogin-fixture-' + loginCount })
            }
            if (path === '/logout' && request.method() === 'POST') { logoutCount++; return send({}) }
            if (request.method() !== 'GET') { unexpected.push({ path, method: request.method() }); return route.abort() }
            if (path === '/common') return send(common)
            if (path === '/country') return send({ list: [{ id: 1, iso: 'CN', name_en: 'China', phone_code: 86 }] })
            if (path === '/account') return request.headers().authorization ? send({ account }) : send({}, 401)
            if (path === '/index') return send({ account })
            if (path === '/menu') return send({ menu: [{ id: 1, name: 'Overview', url: 'home.htm' }] })
            if (path === '/heziplus/account/avatar') return send({ id: 'fixture', animation: { v: '5.7.4', fr: 30, ip: 0, op: 30, w: 20, h: 20, layers: [] } })
            return send({ list: [], count: 0 })
        }
        return route.continue()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    page.setDefaultNavigationTimeout(60000)
    page.on('pageerror', error => errors.push(error.message))
    async function fillLogin() {
        await page.locator('.client-auth__panel input[autocomplete="username"]').fill('fixture@example.test')
        await page.locator('.client-auth__panel input[type="password"]').fill('Fixture!72xy')
        await page.locator('.client-auth__agreement .arco-checkbox').click()
    }
    const submit = () => page.locator('.client-auth__panel form button[type="submit"]').click()
    async function solveCaptcha() {
        await page.locator('.auth-captcha-image img').waitFor({ state: 'visible' })
        await page.locator('.auth-captcha-field input').fill('1234')
        await page.locator('.auth-captcha-actions button[type="submit"]').click()
        await page.locator('.hp-profile').waitFor({ state: 'visible' })
    }
    async function logout() {
        await page.locator('.client-header .hz-account-trigger').click()
        await page.locator('.hz-account-session button').click()
        await page.locator('.arco-modal-footer').getByRole('button', { name: 'Log out', exact: true }).click()
        await page.locator('.client-auth__panel input[autocomplete="username"]').waitFor({ state: 'visible' })
    }
    await page.goto(origin + '/clientarea.html?view=login', { waitUntil: 'domcontentloaded' })
    await fillLogin(); await submit(); await solveCaptcha()
    await logout()
    await fillLogin(); await submit(); await solveCaptcha()
    assert.equal(loginCount, 2)
    assert.equal(logoutCount, 1)
    await logout()
    holdCaptcha = true
    await fillLogin()
    await Promise.all([page.waitForRequest('**/console/v1/captcha'), submit()])
    await page.waitForFunction(() => document.querySelector('.client-auth__panel form button[type="submit"]')?.classList.contains('arco-btn-loading'))
    if (!recoveryOnly) {
        assert.equal(await page.locator('.arco-modal:visible').count(), 0)
        assert.equal(await page.locator('.auth-captcha-recovery').count(), 0)
        await page.keyboard.press('Escape')
        await page.waitForFunction(() => !document.querySelector('.client-auth__panel form button[type="submit"]')?.classList.contains('arco-btn-loading'))
        holdCaptcha = false
        await submit(); await solveCaptcha()
        assert.equal(loginCount, 3, 'Cancelling a pending captcha cannot submit credentials, and retry verifies a fresh challenge')
        await logout(); await fillLogin()
        holdCaptcha = true
        await Promise.all([page.waitForRequest('**/console/v1/captcha'), submit()])
    }
    const previousDocuments = documentCount
    holdCaptcha = false
    // Playwright routing disables normal BFCache; exercise the exact persisted event separately.
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    await page.waitForFunction(() => !document.querySelector('.client-auth__panel form button[type="submit"]')?.classList.contains('arco-btn-loading'), undefined, { timeout: 3000 })
    assert.ok(documentCount > previousDocuments, 'A persisted authentication document reloads instead of keeping a frozen captcha promise')
    await page.locator('.client-auth__panel input[autocomplete="username"]').waitFor({ state: 'visible' })
    await fillLogin(); await submit(); await solveCaptcha()
    assert.equal(loginCount, recoveryOnly ? 3 : 4)
    assert.deepEqual(errors, [])
    assert.deepEqual(unexpected, [])
    await writeFile(output + '/results.json', JSON.stringify({ engine: 'Windows WebKit iPhone profile, not a physical iOS device', production: true, nativeLoginLogoutCycle: true, syntheticPersistedRecovery: true, loginCount, logoutCount, captchaAttempt, calls, errors, unexpected }, null, 2))
    console.log('PASS WebKit login/logout/login with required captcha, pending challenge cancellation and fresh retry, persisted-page recovery, legacy API fallbacks; all requests mocked')
} finally {
    await browser?.close()
    await server.httpServer.close()
}
