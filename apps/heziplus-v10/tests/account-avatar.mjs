import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import puppeteer from 'puppeteer'
import { createServer } from 'vite'

const server = process.argv[2] ? null : await createServer({
    cacheDir: '.tmp/account-avatar-vite',
    optimizeDeps: { include: ['lottie-web/build/player/lottie_light.min.js'] },
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
if (server) await server.listen()
const origin = new URL(process.argv[2] || server.resolvedUrls.local[0]).origin
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const accounts = {
    first: { id: 42, username: 'Avatar Alice', email: 'alice@example.test' },
    second: { id: 73, username: 'Avatar Bob', email: ' 87654321@QQ.COM ' },
}
const menu = [{ id: 1, name: '首页', url: 'home.htm' }, { id: 2, name: '账户', url: 'account.htm' }]
const header = '.hz-account-trigger .arco-avatar'
const home = '.hp-profile .arco-avatar'
const profile = '.account-person .arco-avatar'
const animationSelector = '.account-avatar-animation[data-avatar]'
const sourceFrameCounts = [51, 51, 31, 61, 61, 41, 61, 61, 61, 61, 61, 61, 90, 61, 46]
const qqRequests = []
const animationRequests = []
const errors = []
const picture = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#057"/></svg>'
let qqWorks = true
let browser

async function loadAnimations() {
    const directory = new URL('../controller/avatars/', import.meta.url)
    const files = (await readdir(directory)).filter(name => /^\d\d-husky-[a-z]+\.php$/.test(name)).sort()
    assert.equal(files.length, sourceFrameCounts.length, 'All fifteen original Lottie files are present')
    return Promise.all(files.map(async (file, index) => {
        const php = await readFile(new URL(file, directory), 'utf8')
        const match = php.match(/<<<'LOTTIE'\r?\n([\s\S]*?)\r?\nLOTTIE;/)
        assert.ok(match, file + ' contains the server animation')
        const animation = JSON.parse(match[1])
        assert.deepEqual([animation.fr, animation.op - animation.ip, animation.w, animation.h], [30, sourceFrameCounts[index], 500, 500], file)
        return { id: file.slice(0, -4), animation }
    }))
}

async function verifyDisplayedMotion(page, selector, duration) {
    const image = await page.waitForSelector(selector, { visible: true })
    await image.evaluate(async node => {
        await document.fonts.ready
        const entrance = document.getAnimations().filter(animation => animation.effect?.target?.contains(node) &&
            Number.isFinite(animation.effect.getComputedTiming().endTime))
        await Promise.all(entrance.map(animation => animation.finished.catch(() => {})))
    })
    const pictures = new Set()
    const started = Date.now()
    let samples = 0
    do {
        pictures.add(await image.screenshot({ encoding: 'base64' }))
        samples++
        if (samples >= 3 && pictures.size > 1) return
        // Unequal intervals avoid repeatedly sampling the same phase of a short loop.
        await delay([71, 113, 167][samples % 3])
    } while (Date.now() - started < duration * 2 + 1500)
    assert.fail('The rendered account avatar did not change in ' + samples + ' screenshots across two loops')
}

try {
    const animations = await loadAnimations()
    // These authenticated IDs cover all fifteen assignments returned by the server.
    const memberIds = [15, 2, 3, 20, 1, 6, 7, 4, 5, 13, 8, 9, 10, 17, 16]
    const assigned = new Map([[42, animations[11]], [73, animations[9]]])
    for (const [index, id] of memberIds.entries()) {
        accounts['user-' + id] = { id, username: 'Avatar ' + id, email: id + '@example.test' }
        assigned.set(id, animations[index])
    }
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    const peer = await browser.newPage()
    await page.bringToFront()
    await page.setViewport({ width: 1440, height: 900 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await page.setCacheEnabled(false)
    await page.setRequestInterception(true)
    const themeHtml = await (await fetch(origin + '/header.html')).text()
    const themeSetting = /(['"]head['"]\s*:\s*['"])1(['"])/
    assert.match(themeHtml, themeSetting, 'Development header fixture includes the theme switch')

    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => {
        const url = new URL(request.url())
        const respond = (data, status = 200) => request.respond({
            status: 200, contentType: 'application/json', body: JSON.stringify({ status, data }),
        })
        if (url.hostname === 'q1.qlogo.cn') {
            qqRequests.push(url)
            return request.respond({ status: qqWorks ? 200 : 404, contentType: 'image/svg+xml', body: qqWorks ? picture : '' })
        }
        if (url.origin !== origin) return request.abort()
        if (url.pathname === '/fixture/profile.svg' || url.pathname === '/fixture/missing.svg') {
            const ok = url.pathname === '/fixture/profile.svg'
            return request.respond({ status: ok ? 200 : 404, contentType: 'image/svg+xml', body: ok ? picture : '' })
        }
        if (url.pathname === '/header.html' && url.searchParams.get('theme') === '2') {
            return request.respond({ status: 200, contentType: 'text/html', body: themeHtml.replace(themeSetting, (_, before, after) => before + '2' + after) })
        }
        if (url.pathname.startsWith('/src/utils/jwtVerifier')) {
            return request.respond({ status: 200, contentType: 'application/javascript', body: 'export default { install() {} }' })
        }
        if (url.pathname === '/home.htm') return request.respond({ status: 200, contentType: 'text/html', body: '<html id="addons_js" addons_js="[]"></html>' })
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const path = url.pathname.slice('/console/v1'.length)
        const token = request.headers().authorization?.replace(/^Bearer /, '')
        if (path === '/heziplus/account/avatar') {
            animationRequests.push({ token, method: request.method(), search: url.search })
            return accounts[token] ? respond(assigned.get(accounts[token].id)) : respond({}, 401)
        }
        if (path === '/account' || path === '/index') return accounts[token] ? respond({ account: accounts[token] }) : respond({}, 401)
        if (path === '/menu') return respond({ menu })
        if (path === '/common') return respond({ website_name: 'Avatar fixture', currency_prefix: '¥', currency_code: 'CNY' })
        return respond({ list: [], count: 0 })
    })

    // A second tab changes the same-origin login, so the member shell receives a real storage event.
    await peer.setRequestInterception(true)
    peer.on('request', request => request.respond({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Fixture session</title>' }))
    await peer.goto(origin + '/fixture/session')
    async function signIn(token) { await peer.evaluate(value => localStorage.setItem('jwt', value), token) }
    async function visit(view) { await page.goto(origin + '/clientarea.html?view=' + view) }
    async function waitForName(name) {
        await page.waitForFunction(expected => document.querySelector('.client-profile-name')?.textContent.trim() === expected, {}, name)
    }
    async function matchingImages(selectors, expected) {
        await page.waitForFunction((selectors, expected) => {
            const images = selectors.map(selector => document.querySelector(selector + ' img'))
            return images.every(image => image?.complete && image.naturalWidth > 0 &&
                image.currentSrc.includes(expected) && image.currentSrc === images[0].currentSrc)
        }, { timeout: 12000 }, selectors, expected)
        return page.$eval(selectors[0] + ' img', image => image.currentSrc)
    }
    async function matchingAnimations(selectors, id) {
        await page.waitForFunction((selectors, animationSelector, id) => selectors.every(selector => {
            const avatar = document.querySelector(selector + ' ' + animationSelector)
            return avatar?.dataset.avatar === id && avatar.querySelector('svg path[d]') &&
                (avatar.getAttribute('role') === 'img' || avatar.getAttribute('aria-hidden') === 'true')
        }), { timeout: 12000 }, selectors, animationSelector, id)
    }
    async function avatarSizes(selectors) {
        return page.evaluate((selectors, animationSelector) => selectors.map(selector => {
            const root = document.querySelector(selector)
            const content = root.querySelector(animationSelector + ' svg, img')
            const box = content.getBoundingClientRect()
            return [Math.round(box.width), Math.round(box.height)]
        }), selectors, animationSelector)
    }
    async function verifySvgFrames(id, animation) {
        const result = await page.$eval(home + ' ' + animationSelector, async (avatar, { id, duration }) => {
            const svg = avatar.querySelector('svg')
            const first = svg.innerHTML
            const started = performance.now()
            let changes = false
            let samples = 1
            do {
                await new Promise(resolve => setTimeout(resolve, [67, 113, 173][samples % 3]))
                if (!svg.isConnected || avatar.dataset.avatar !== id) return false
                changes ||= svg.innerHTML !== first
                if (++samples >= 3 && changes) return true
            } while (performance.now() - started < duration * 2 + 500)
            return false
        }, { id, duration: (animation.op - animation.ip) * 1000 / animation.fr })
        assert.ok(result, id + ' advances native SVG frames on the member page')
    }

    await signIn('first')
    await visit('home')
    await waitForName(accounts.first.username)
    const aliceDefault = assigned.get(accounts.first.id).id
    const bobDefault = assigned.get(accounts.second.id).id
    await matchingAnimations([header, home], aliceDefault)
    const homeSizes = await avatarSizes([header, home])
    assert.ok(homeSizes.every(([width, height]) => width >= 24 && width === height), 'Visible native avatars fill square slots')
    await verifyDisplayedMotion(page, home + ' ' + animationSelector, 1000 * sourceFrameCounts[11] / 30)
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const stopped = await page.$eval(home + ' ' + animationSelector + ' svg', svg => svg.innerHTML)
    await delay(300)
    assert.equal(await page.$eval(home + ' ' + animationSelector + ' svg', (svg, previous) => svg.innerHTML === previous, stopped), true, 'Reduced motion shows a still avatar')
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await page.reload()
    await matchingAnimations([header, home], aliceDefault)
    await visit('account')
    await matchingAnimations([header, profile], aliceDefault)
    const profileSizes = await avatarSizes([header, profile])
    assert.equal(qqRequests.length, 0, 'Ordinary email never goes to QQ')

    await signIn('second')
    await waitForName(accounts.second.username)
    await matchingImages([header, profile], 'q1.qlogo.cn/')
    assert.deepEqual(await avatarSizes([header, profile]), profileSizes, 'QQ and native SVG occupy the same member header and account slots')
    assert.ok(qqRequests.length > 0)
    assert.ok(qqRequests.every(url => url.searchParams.get('nk') === '87654321'))
    await visit('home')
    await matchingImages([header, home], 'q1.qlogo.cn/')
    assert.deepEqual(await avatarSizes([header, home]), homeSizes, 'QQ and native SVG have the same home avatar size')

    accounts.second.avatar = '/fixture/profile.svg'
    const beforeOverride = qqRequests.length
    await page.reload()
    await matchingImages([header, home], '/fixture/profile.svg')
    assert.deepEqual(await avatarSizes([header, home]), homeSizes)
    assert.equal(qqRequests.length, beforeOverride, 'A working profile image takes precedence over QQ')
    accounts.second.avatar = '/fixture/missing.svg'
    await visit('account')
    await matchingImages([header, profile], 'q1.qlogo.cn/')
    assert.ok(qqRequests.length > beforeOverride, 'An unavailable profile image falls back to QQ')
    qqWorks = false
    await page.reload()
    await matchingAnimations([header, profile], bobDefault)
    await visit('home')
    await matchingAnimations([header, home], bobDefault)
    for (const id of memberIds) {
        const token = 'user-' + id
        const clip = assigned.get(id)
        await signIn(token)
        await waitForName(accounts[token].username)
        await matchingAnimations([header, home], clip.id)
        await verifySvgFrames(clip.id, clip.animation)
    }
    assert.ok(memberIds.every(id => animationRequests.some(request => request.token === 'user-' + id)), 'Every member loads their assigned animation')
    assert.ok(animationRequests.every(request => request.method === 'GET' && !request.search && accounts[request.token]), 'Avatar selection only uses the signed-in account')
    await signIn('first')
    await waitForName(accounts.first.username)
    await matchingAnimations([header, home], aliceDefault)

    const beforeThemes = qqRequests.length
    for (const [theme, mobile] of [['1', '.Heziyun-defaultAvatar'], ['2', '.hy-mobile-user']]) {
        await page.setViewport({ width: 1440, height: 900 })
        await page.goto(origin + '/header.html?theme=' + theme)
        await matchingAnimations([header], aliceDefault)
        assert.ok((await avatarSizes([header]))[0][0] > 0)
        await page.setViewport({ width: 390, height: 844 })
        await matchingAnimations([mobile], aliceDefault)
        assert.ok((await avatarSizes([mobile]))[0][0] > 0)
    }
    assert.equal(qqRequests.length, beforeThemes, 'Both theme headers keep ordinary email local')
    assert.deepEqual(errors, [])
    console.log('PASS all 15 native Lottie SVGs on authenticated member pages, live motion and sizes, theme headers, QQ priority and failures, refresh and cross-tab account changes')
} finally {
    await browser?.close()
    await server?.close()
}
