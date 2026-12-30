import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc'
import puppeteer from 'puppeteer'

const root = resolve('.')
const filename = resolve('src/views/clientarea/pages/TicketDetailPage.vue')
const { descriptor, errors: parseErrors } = parse(readFileSync(filename, 'utf8'))
assert.deepEqual(parseErrors, [])
const script = compileScript(descriptor, { id: 'ticket-detail-check' })
assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename, id: 'ticket-detail-check', compilerOptions: { bindingMetadata: script.bindings } }).errors, [])

const fixture = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#f2f4f8;font-family:Arial,sans-serif}#app{padding:20px;box-sizing:border-box}</style></head><body><div id="app"></div><script type="module">
import {createApp,reactive} from 'vue';import Detail from '/src/views/clientarea/pages/TicketDetailPage.vue';import i18n from '/src/i18n/index.js';import '@arco-design/web-vue/dist/arco.css';
const params=new URLSearchParams(location.search);localStorage.setItem('jwt','ticket-detail-fixture');i18n.global.locale.value='en-US';window.detailContext=reactive({account:{id:42,username:'Customer'},authenticated:true,permissionsLoaded:true,permissions:params.get('sub')?'subset':'all',can:rule=>params.get('deny')!=='1'&&(params.get('readOnly')!=='1'||rule==='TicketController::index'||rule==='TicketController::download')});window.detailApp=createApp(Detail,{context:window.detailContext}).use(i18n).mount('#app');
</script></body></html>`
const server = await createServer({ root, configFile: false, appType: 'custom', cacheDir: '.tmp/ticket-detail-vite', plugins: [vue()],
    resolve: { alias: { '@': resolve('src') } }, optimizeDeps: { entries: [], include: ['vue', 'vue-i18n', '@arco-design/web-vue', '@arco-design/web-vue/es/icon'] },
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
server.middlewares.use(async (request, response, next) => {
    if (!request.url.startsWith('/__ticket_detail')) return next()
    response.setHeader('Content-Type', 'text/html')
    response.end(await server.transformIndexHtml(request.url, fixture))
})
await server.listen()
const origin = server.resolvedUrls.local[0].replace(/\/$/, '')
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
let browser
let data = { id: 22, ticket_num: 'T22', title: 'Ticket detail fixture', content_format: 'text', content: '<p>literal &lt;html&gt;</p>\n  spacing',
    ticket_type_id: 2, status_id: 3, status: 'Replied', color: '#1677ff', create_time: 100, can_reply: 1, can_operate: 1, username: 'Customer', host_ids: [9], replies: [
        { id: 3, content_format: 'html', content: '<p class="arco-modal-mask" style="position:fixed;background-image:url(https://blocked.invalid/x);color:red"><strong>Legacy body</strong><script>window.__ticketXss=1</script><a href="javascript:window.__ticketXss=1">unsafe</a></p>', type: 'Admin', admin_name: 'Support', create_time: 400 },
        { id: 2, content_format: 'text', content: 'Quoted response', type: 'Client', client_name: 'Customer', create_time: 300, quote_reply_id: 1, quote_info: { id: 1, content_format: 'text', content: '<literal>&lt;entity&gt;', sender_name: 'Support', create_time: 200 } },
        { id: 1, content_format: 'text', content: '<literal>&lt;entity&gt;', type: 'Admin', admin_name: 'Support', create_time: 200 },
    ] }
const requests = [], writes = [], errors = []
let failReply = false
try {
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    page.setDefaultNavigationTimeout(90000)
    await page.setViewport({ width: 1200, height: 900 })
    await page.setRequestInterception(true)
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.origin !== origin) return request.abort()
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        const path = url.pathname.slice('/console/v1'.length)
        requests.push(path)
        const send = (data, status = 200) => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, data, ...(status !== 200 ? { msg: 'Fixture reply failure' } : {}) }) })
        if (path === '/ticket/22' && request.method() === 'GET') return send({ ticket: data })
        if (path === '/ticket/type') return send({ list: [{ id: 2, name: 'Technical support' }] })
        if (path === '/host') return send({ list: [{ id: 9, name: 'server-9', product_name: 'Cloud' }] })
        if (request.method() !== 'GET') {
            const payload = request.postData() ? JSON.parse(request.postData()) : null
            writes.push({ path, payload })
            if (path === '/ticket/22/reply') {
                if (failReply) return send({}, 400)
                data.replies.push({ id: 4, ...payload, type: 'Client', client_name: 'Customer', create_time: 500 })
            }
            if (path === '/ticket/22/close') data = { ...data, status_id: 4, status: 'Closed', can_reply: 0, reply_unavailable_reason: 'Closed fixture' }
            return send({})
        }
        return send({})
    })
    await page.goto(origin + '/__ticket_detail?id=22', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.ticket-message-input textarea', { timeout: 30000 })
    assert.equal(await page.$eval('[data-reply-id="0"] .ticket-message-text', node => node.textContent), data.content)
    assert.equal(await page.$$eval('.ticket-messages > li', nodes => nodes.map(node => node.dataset.replyId).join(',')), '0,1,2,3')
    assert.equal(await page.$eval('[data-reply-id="2"] .ticket-quoted-message p', node => node.textContent), '<literal>&lt;entity&gt;')
    const sanitized = await page.$eval('[data-reply-id="3"] .ticket-message-content', node => node.innerHTML)
    assert.match(sanitized, /<strong>Legacy body<\/strong>/)
    assert.doesNotMatch(sanitized, /<script|javascript:|position:|background-image|arco-modal-mask/)
    assert.equal(await page.evaluate(() => window.__ticketXss), undefined)
    assert.equal(await page.$$('[data-reply-id="0"] .ticket-quote-action').then(nodes => nodes.length), 0)
    await page.click('[data-reply-id="1"] .ticket-quote-action')
    await page.waitForSelector('.ticket-selected-quote')
    await page.type('.ticket-message-input textarea', 'Reply <exact> &lt;entity&gt;\n  spaces')
    failReply = true
    await page.click('.ticket-reply-actions button')
    await page.waitForSelector('.ticket-action-error')
    assert.equal(await page.$eval('.ticket-message-input textarea', node => node.value), 'Reply <exact> &lt;entity&gt;\n  spaces')
    failReply = false
    await page.click('.ticket-reply-actions button')
    await page.waitForFunction(() => document.querySelector('.ticket-message-input textarea')?.value === '')
    assert.equal(writes.at(-1).payload.quote_reply_id, 1)
    assert.equal(writes.at(-1).payload.content_format, 'text')
    assert.equal(writes.at(-1).payload.content, 'Reply <exact> &lt;entity&gt;\n  spaces')
    const longText = 'UnbrokenSupportTrace'.repeat(16)
    const longFilename = 'archive-'.repeat(24) + '.txt'
    data.replies.push(
        { id: 6, content_format: 'text', content: longText, type: 'Client', client_name: 'Customer', create_time: 600,
            attachment: [origin + '/plugins/addon/idcsmart_ticket/upload/fixture^' + longFilename] },
        { id: 7, content_format: 'html', content: '<pre>' + longText + '</pre>', type: 'Admin', admin_name: 'Support', create_time: 700 },
    )
    await page.type('.ticket-message-input textarea', 'Draft survives refresh')
    await page.click('.ticket-detail-heading > button')
    await page.waitForFunction(() => !document.querySelector('.ticket-detail-heading > button').classList.contains('arco-btn-loading'))
    assert.equal(await page.$eval('.ticket-message-input textarea', node => node.value), 'Draft survives refresh')
    await page.waitForSelector('[data-reply-id="7"]')
    await mkdir('.tmp/ticket-chat', { recursive: true })
    for (const width of [1200, 390, 360]) {
        await page.setViewport({ width, height: 900 })
        for (const theme of ['light', 'dark']) {
            await page.evaluate(theme => {
                document.body.setAttribute('arco-theme', theme)
                document.body.style.background = 'var(--color-bg-1)'
            }, theme)
            const layout = await page.evaluate(() => {
                const rect = node => {
                    const { left, right, width } = node.getBoundingClientRect()
                    return { left, right, width }
                }
                const message = id => {
                    const row = document.querySelector('[data-reply-id="' + id + '"]')
                    return { avatar: rect(row.querySelector('.ticket-message-avatar')), bubble: rect(row.querySelector('.ticket-message-bubble')) }
                }
                const conversation = document.querySelector('.ticket-conversation')
                const quoteHeading = document.querySelector('[data-reply-id="2"] .ticket-quoted-heading')
                return { viewport: innerWidth, document: document.documentElement.scrollWidth, conversation: rect(conversation), support: message(7), customer: message(6), quoteHeading: rect(quoteHeading), quoteLabel: rect(quoteHeading.querySelector('strong')),
                    overflows: [...conversation.querySelectorAll('*')].filter(node => node.getBoundingClientRect().right > innerWidth + 1).map(node => node.className) }
            })
            assert.ok(layout.support.avatar.width > 0 && layout.customer.avatar.width > 0, 'Both senders display avatars')
            assert.ok(layout.support.avatar.right <= layout.support.bubble.left + 1, 'Support avatar sits to the left of its bubble')
            assert.ok(layout.customer.avatar.left >= layout.customer.bubble.right - 1, 'Customer avatar sits to the right of its bubble')
            assert.ok(layout.support.bubble.width <= layout.conversation.width * 0.9 && layout.customer.bubble.width <= layout.conversation.width * 0.9, 'Chat bubbles leave space for avatars')
            assert.ok(layout.quoteLabel.width >= Math.min(120, layout.quoteHeading.width) - 1, 'Quoted sender stays readable beside the original-message action ' + width + '/' + theme + ': ' + JSON.stringify(layout))
            assert.ok(layout.document <= width + 1, 'Chat fits viewport ' + width + '/' + theme + ': ' + JSON.stringify(layout))
            assert.deepEqual(layout.overflows, [], 'Long chat text and filenames stay inside viewport ' + width + '/' + theme)
            assert.equal(await page.$eval('[data-reply-id="6"] .ticket-message-content', node => node.textContent), longText)
            assert.ok(await page.$eval('[data-reply-id="6"] .ticket-attachments', (node, name) => node.textContent.includes(name), longFilename))
            if ((width === 1200 && theme === 'light') || width === 360) await page.screenshot({ path: `.tmp/ticket-chat/detail-${width}-${theme}.png`, fullPage: true })
        }
    }
    await page.evaluate(() => document.body.setAttribute('arco-theme', 'light'))
    await page.setViewport({ width: 360, height: 720 })
    await page.click('.ticket-summary-actions button:last-child')
    await page.waitForSelector('.ticket-close-actions')
    await page.click('.ticket-close-actions button:last-child')
    await page.waitForSelector('.ticket-reply-unavailable')
    assert.equal(await page.$('.ticket-message-input'), null)
    data = { ...data, status_id: 3, status: 'Replied', can_reply: 1, can_operate: 1 }
    const beforeReadOnly = writes.length
    await page.goto(origin + '/__ticket_detail?id=22&readOnly=1&sub=1', { waitUntil: 'networkidle0' })
    await page.waitForSelector('.ticket-summary')
    assert.equal(await page.$('.ticket-summary-actions button'), null)
    assert.equal(await page.$('.ticket-message-input'), null)
    assert.equal(writes.length, beforeReadOnly)
    const beforeDenied = requests.length
    await page.goto(origin + '/__ticket_detail?id=22&deny=1', { waitUntil: 'networkidle0' })
    await page.waitForSelector('.arco-alert')
    assert.equal(requests.length, beforeDenied, 'Denied views issue no ticket or metadata reads')
    assert.deepEqual(errors, [])
    console.log('PASS native ticket detail text/legacy safety, quotes, exact reply payload, failed-send draft, refresh draft, chat avatars and left/right bubbles, long messages/files at desktop/390/360 light/dark, close flow and read-only access')
} finally {
    await browser?.close()
    await server.close()
}
