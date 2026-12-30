import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import puppeteer from 'puppeteer'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'
import { arcoOnDemandPlugin } from '../build/arcoOnDemandPlugin.js'

for (const file of ['src/views/clientarea/pages/TicketCreatePage.vue', 'src/views/clientarea/components/TicketMessageInput.vue']) {
    const { descriptor, errors } = parse(readFileSync(file, 'utf8'))
    assert.deepEqual(errors, [])
    const script = compileScript(descriptor, { id: file })
    assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename: file, id: file, compilerOptions: { bindingMetadata: script.bindings } }).errors, [])
}
const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><div id="app" style="padding:20px"></div><script type="module">
import {createApp,reactive} from 'vue';import Page from '/src/views/clientarea/pages/TicketCreatePage.vue';import i18n from '/src/i18n/index.js';import '/src/theme/index.js';
localStorage.setItem('jwt','ticket-create-fixture');i18n.global.locale.value='en-US';window.fixtureContext=reactive({account:{id:42},can:()=>true});createApp(Page,{context:window.fixtureContext}).use(i18n).mount('#app');
</script></body></html>`
const server = await createServer({
    configFile: false, appType: 'custom', cacheDir: '.tmp/ticket-create-vite', plugins: [vue(), arcoOnDemandPlugin()],
    resolve: { alias: { '@': resolve('src') } }, optimizeDeps: { entries: ['src/views/clientarea/pages/TicketCreatePage.vue'] },
    server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
})
server.middlewares.use(async (request, response, next) => {
    if (request.url.startsWith('/__ticket-create')) {
        response.setHeader('Content-Type', 'text/html')
        response.end(await server.transformIndexHtml(request.url, html))
    } else next()
})
await server.listen()
const base = server.resolvedUrls.local[0].replace(/\/$/, '')
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const types = [
    { id: 1, name: 'General', hidden: 0, disabled: 0, host_required: 0, product_ids: [], host_statuses: [] },
    { id: 2, name: 'Disabled', hidden: 0, disabled: 1, disabled_reason: 'Verify identity' },
    { id: 3, name: 'Hidden', hidden: 1, disabled: 0 },
    { id: 4, name: 'Restricted', hidden: 0, disabled: 0, host_required: 1, product_ids: [8], host_statuses: ['Active'] },
]
const host = id => ({ id, product_name: 'Product ' + id, name: 'Host ' + id, status: 'Active' })
const requests = [], submissions = [], errors = []
let browser, failUpload = true, holdUpload = false, holdDepartment = false, uploadNumber = 0
try {
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 1000 })
    page.setDefaultNavigationTimeout(60000)
    page.on('pageerror', error => errors.push(error.message))
    await page.setRequestInterception(true)
    page.on('request', async request => {
        const url = new URL(request.url())
        if (url.origin !== base) return request.abort()
        if (url.pathname === '/clientarea.html') return request.respond({ contentType: 'text/html', body: '<h1 id="created">Created</h1>' })
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const path = url.pathname.slice('/console/v1'.length)
        requests.push({ path, method: request.method() })
        const send = (data, status = 200) => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, data, msg: status === 200 ? 'OK' : 'Upload rejected' }) }).catch(() => {})
        if (path === '/ticket/type') return send({ list: types })
        if (path === '/ticket/config') return send({ ticket_notice_open: 1, ticket_notice_description: '<p>Support notice</p><script>window.ticketXss=true</script>' })
        if (path.startsWith('/ticket/department/')) {
            const id = Number(path.split('/')[3])
            if (id === 4 && holdDepartment) await delay(500)
            const currentPage = Number(url.searchParams.get('page'))
            const list = id === 4 ? [host(20)] : currentPage === 1 ? [host(10), host(11)] : [host(12)]
            return send({ department: { id, host_required: id === 4 }, list, count: id === 4 ? 1 : 3, page: currentPage, limit: 2 })
        }
        if (path === '/upload' && request.method() === 'POST') {
            uploadNumber++
            if (holdUpload) await delay(900)
            if (failUpload) { failUpload = false; return send({}, 400) }
            return send({ save_name: 'file-' + uploadNumber + '^screenshot.png', image_url: '/fixture.png' })
        }
        if (path === '/ticket' && request.method() === 'POST') {
            submissions.push(JSON.parse(request.postData()))
            return send({ id: 91 })
        }
        return send({})
    })
    const select = async (index, label) => {
        await (await page.$$('.arco-select-view'))[index].click()
        await page.waitForFunction(text => [...document.querySelectorAll('.arco-select-option')].some(node => node.getBoundingClientRect().width && node.textContent.includes(text)), {}, label)
        await page.evaluate(text => [...document.querySelectorAll('.arco-select-option')].find(node => node.getBoundingClientRect().width && node.textContent.includes(text)).click(), label)
    }
    const paste = async () => page.$eval('.ticket-message-input textarea', node => {
        const clipboard = new DataTransfer()
        clipboard.items.add(new File([new Uint8Array([137, 80, 78, 71])], 'screen.png', { type: 'image/png' }))
        node.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: clipboard }))
    })
    async function visit() {
        await page.goto(base + '/__ticket-create?host_id=12', { waitUntil: 'networkidle0' })
        await page.waitForSelector('.ticket-create-page input')
    }
    await visit()
    await (await page.$$('.arco-select-view'))[0].click()
    const options = await page.$$eval('.arco-select-option', nodes => nodes.map(node => ({ text: node.textContent, disabled: node.classList.contains('arco-select-option-disabled') })))
    assert.ok(!options.some(item => item.text.includes('Hidden')))
    assert.ok(options.some(item => item.text.includes('Verify identity') && item.disabled))
    await page.keyboard.press('Escape')
    await select(0, 'General')
    await page.waitForFunction(() => document.querySelectorAll('.arco-select-view')[1].textContent.includes('Product 12'))
    assert.equal(requests.filter(item => item.path === '/ticket/department/1/host').length, 2, 'All host pages load')
    assert.equal(await page.evaluate(() => window.ticketXss), undefined)
    await page.type('input[placeholder="Briefly describe the issue"]', 'Network assistance')
    const literal = '<script>literal</script> &amp; exact text\nsecond line'
    await page.type('.ticket-message-input textarea', literal)
    await paste()
    await page.waitForSelector('.arco-upload-icon-upload')
    assert.equal(submissions.length, 0)
    assert.equal(await page.$eval('button[type="submit"]', node => node.disabled), true, 'Failed attachments block submission until retried or removed')
    await page.click('.arco-upload-icon-upload')
    await page.waitForSelector('.arco-upload-icon-success')
    await page.click('.arco-upload-icon-remove')
    await page.waitForFunction(() => document.querySelectorAll('.arco-upload-list-item').length === 0)
    holdUpload = true
    await paste()
    await page.waitForSelector('.arco-upload-icon-cancel')
    assert.equal(await page.$eval('button[type="submit"]', node => node.disabled), true, 'Pending attachments block submission')
    await page.click('.arco-upload-icon-remove')
    await delay(1000)
    assert.equal(await page.$$('.arco-upload-list-item').then(items => items.length), 0, 'Removed upload cannot reappear')
    holdUpload = false
    await paste()
    await page.waitForSelector('.arco-upload-icon-success')
    await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('button[type="submit"]')])
    assert.equal(submissions.length, 1)
    assert.equal(submissions[0].content, literal)
    assert.equal(submissions[0].content_format, 'text')
    assert.deepEqual(submissions[0].host_ids, [12])
    assert.deepEqual(submissions[0].attachment, ['file-4^screenshot.png'])
    assert.equal(new URL(page.url()).searchParams.get('id'), '91')

    await visit()
    holdDepartment = true
    await select(0, 'Restricted')
    await select(0, 'General')
    await page.waitForFunction(() => document.querySelectorAll('.arco-select-view')[1].textContent.includes('Product 12'))
    await delay(600)
    assert.ok(await page.$$eval('.arco-select-view', nodes => nodes[1].textContent.includes('Product 12')), 'Late department response cannot replace current products')
    holdDepartment = false
    await select(0, 'Restricted')
    await page.waitForFunction(() => !document.querySelectorAll('.arco-select-view')[1].classList.contains('arco-select-view-loading'))
    await page.type('input[placeholder="Briefly describe the issue"]', 'Required product')
    await page.type('.ticket-message-input textarea', 'Product selection is mandatory')
    await page.click('button[type="submit"]')
    await page.waitForFunction(() => document.querySelector('.ticket-create-error')?.textContent.includes('requires a related product'))
    await page.waitForFunction(() => document.querySelector('.ticket-create-selects .arco-form-item-error')?.textContent.includes('This department requires a related product.'))
    assert.equal(submissions.length, 1)
    await select(0, 'General')
    await page.waitForFunction(() => document.querySelectorAll('.arco-select-view')[1].textContent.includes('Product 12'))
    await page.waitForFunction(() => !document.querySelector('.ticket-create-error') && !document.querySelector('.ticket-create-selects .arco-form-item-error'))
    await page.keyboard.press('Escape')
    await delay(300)
    for (const width of [1440, 390, 360]) {
        await page.setViewport({ width, height: 900 })
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        const layout = await page.evaluate(() => ({ width: innerWidth, document: document.documentElement.scrollWidth, wide: [...document.querySelectorAll('body *')].filter(node => node.getBoundingClientRect().right > innerWidth + 1).slice(0, 12).map(node => ({ tag: node.tagName, class: node.className, right: node.getBoundingClientRect().right, width: node.getBoundingClientRect().width, text: node.textContent.slice(0, 100) })) }))
        assert.ok(layout.document <= width + 1, 'Create form fits viewport ' + width + ': ' + JSON.stringify(layout))
    }
    await mkdir('.tmp/ticket-create', { recursive: true })
    await page.screenshot({ path: '.tmp/ticket-create/mobile.png', fullPage: true })
    await writeFile('.tmp/ticket-create/results.json', JSON.stringify({ requests, submissions, errors }, null, 2))
    assert.deepEqual(errors, [])
    console.log('PASS Arco ticket creation: department visibility/disabled rules, all host pages, required host and validation reset, stale response isolation, plain text, paste uploads/retry/removal, submit gating and responsive layout')
} finally {
    await browser?.close()
    await server.close()
}
