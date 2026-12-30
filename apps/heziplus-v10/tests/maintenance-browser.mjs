import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { setTimeout as delay } from 'node:timers/promises'
import puppeteer from 'puppeteer'

const monitor = readFileSync(new URL('../public/maintenance.js', import.meta.url))
const statusPath = '/heziplus/maintenance-status'
const monitorTag = '<script defer src="/maintenance.js"></script>'
const notice = '<h1>网站维护中，请稍后访问</h1><p>维护公告 &amp; 进度</p>'
let mode = 'off'
let probes = 0

const server = createServer((request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname
    if (path === '/maintenance.js') {
        response.writeHead(200, { 'Content-Type': 'application/javascript' }).end(monitor)
        return
    }
    if (path === statusPath) {
        probes++
        if (mode === 'off') response.writeHead(204, { 'X-HeziPlus-Maintenance': '0' }).end()
        else if (mode === 'on') response.writeHead(503, { 'X-HeziPlus-Maintenance': '1' }).end(notice)
        else if (mode === 'error') response.writeHead(503).end('Unrelated service failure')
        else response.writeHead(204).end()
        return
    }
    const headers = { 'Content-Type': 'text/html; charset=utf-8' }
    if (mode === 'on' && path !== '/framed.html') {
        response.writeHead(503, headers).end(`<!doctype html><html data-hezi-maintenance-page><head>${monitorTag}</head><body>${notice}</body></html>`)
        return
    }
    const child = path === '/framed.html' ? '' : '<iframe src="/framed.html" title="业务窗口"></iframe>'
    response.writeHead(200, headers).end(`<!doctype html><html><head>${monitorTag}${monitorTag}</head><body><main id="content"><button id="old-action">继续操作</button>${child}</main></body></html>`)
})

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
let browser
try {
    browser = await puppeteer.launch({ executablePath, headless: true })
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const waitForProbe = () => page.waitForResponse(response => new URL(response.url()).pathname === statusPath)
    const navigate = url => Promise.all([page.goto(url, { waitUntil: 'networkidle0' }), waitForProbe()])
    const requestCheck = async () => {
        await Promise.all([
            waitForProbe(),
            page.evaluate(() => window.dispatchEvent(new Event('heziplus:maintenance-check'))),
        ])
        await delay(100)
    }
    const website = base + '/company.html?from=home'
    await navigate(website)
    assert.equal(probes, 1, 'The normal page checks once, even with repeated scripts and a child frame')
    assert.equal(await page.$eval('#content', element => getComputedStyle(element).display), 'block')

    mode = 'error'
    await requestCheck()
    assert.equal(await page.$('#hezi-maintenance-frame'), null)

    mode = 'on'
    const handle = await page.waitForSelector('#hezi-maintenance-frame', { timeout: 20000 })
    assert.equal(await handle.evaluate(frame => frame.getAttribute('sandbox')), '')
    const frame = await handle.contentFrame()
    assert.equal(await frame.$eval('p', element => element.textContent), '维护公告 & 进度')
    assert.equal(await page.$eval('#content', element => getComputedStyle(element).display), 'none')
    assert.equal(await page.$eval('#old-action', element => {
        element.focus()
        return document.activeElement === element
    }), false)
    assert.equal(await page.$eval('html', element => getComputedStyle(element).overflow), 'hidden')
    assert.equal(page.url(), website)

    mode = 'unmarked-off'
    await requestCheck()
    assert.ok(await page.$('#hezi-maintenance-frame'), 'An unmarked response cannot clear the notice')

    mode = 'off'
    await Promise.all([page.waitForNavigation(), requestCheck()])
    assert.equal(page.url(), website)
    assert.ok(await page.$('#old-action'))
    assert.equal(await page.$('#hezi-maintenance-frame'), null)

    mode = 'on'
    const member = base + '/clientarea.html?view=home'
    const [documentResponse] = await navigate(member)
    assert.equal(documentResponse.status(), 503)
    assert.ok(await page.$('html[data-hezi-maintenance-page]'))
    assert.equal(await page.$('#hezi-maintenance-frame'), null)
    assert.equal(await page.$('#content'), null)
    mode = 'off'
    await Promise.all([page.waitForNavigation(), requestCheck()])
    assert.equal(page.url(), member)
    assert.ok(await page.$('#content'))

    const idlePage = await browser.newPage()
    await idlePage.bringToFront()
    await idlePage.evaluateOnNewDocument(() => {
        const setIntervalOriginal = window.setInterval
        window.setInterval = (callback, ms, ...args) => setIntervalOriginal(callback, ms === 15000 ? 200 : ms, ...args)
    })
    await Promise.all([
        idlePage.waitForResponse(response => new URL(response.url()).pathname === statusPath && response.status() === 204),
        idlePage.goto(website, { waitUntil: 'domcontentloaded' }),
    ])
    mode = 'on'
    await idlePage.waitForSelector('#hezi-maintenance-frame')

    assert.deepEqual(errors, [])
    console.log('PASS maintenance on open pages, polling without user interaction, server-rendered maintenance, and recovery.')
} finally {
    await browser?.close()
    await new Promise(resolve => server.close(resolve))
}
