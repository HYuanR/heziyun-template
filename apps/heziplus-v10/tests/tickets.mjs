import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import puppeteer from 'puppeteer'
import { preview } from 'vite'
import { renderClientareaTemplate } from './helpers/render-clientarea.mjs'

// Exercise the shipped chunks and shell; every API response and legacy document is local.
const server = await preview({ configFile: false, base: '/web/HeziPlus/', build: { outDir: 'HeziPlus' }, preview: { host: '127.0.0.1', port: 0 } })
const origin = new URL(server.resolvedUrls.local[0]).origin
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const output = '.tmp/tickets'
const plugins = [{ id: 19, name: 'IdcsmartTicket' }, { id: 6, name: 'OtherPlugin' }]
const types = [
    { id: 1, name: 'General', hidden: 0, disabled: 0, host_required: 0 },
    { id: 2, name: 'Disabled', disabled: 1, disabled_reason: 'Verify identity' },
    { id: 3, name: 'Hidden', hidden: 1 },
    { id: 4, name: 'Restricted', host_required: 1 },
]
const statuses = [{ id: 1, name: 'Pending', status: 0 }, { id: 3, name: 'Replied', status: 1 }, { id: 4, name: 'Closed', status: 1 }, { id: 5, name: 'Processing', status: 0 }, { id: 8, name: 'Resolved', status: 1 }]
const host = id => ({ id, product_name: 'Cloud product ' + id, name: 'server-' + id, status: 'Active' })
const literal = '<script>literal</script> &amp; exact text\n  second line'
const initialTicket = () => ({
    id: 91, ticket_num: 'T91', title: 'Production ticket fixture', ticket_type_id: 1, status_id: 3, status: 'Replied', color: '#1677ff',
    content: literal, content_format: 'text', create_time: 1800000000, can_operate: 1, can_reply: 1, username: 'Customer', host_ids: [12],
    attachment: ['/plugins/addon/idcsmart_ticket/upload/91^notes.txt'], replies: [
        { id: 1, content: '<literal>&lt;entity&gt;', content_format: 'text', type: 'Admin', admin_name: 'Support', create_time: 1800000001 },
        { id: 2, content: '<p class="arco-modal-mask" style="position:fixed;background-image:url(https://blocked.invalid/x);color:red"><strong>Legacy body</strong><script>window.__ticketXss=1</script><a href="javascript:window.__ticketXss=1">unsafe</a></p>', content_format: 'html', type: 'Admin', admin_name: 'Support', create_time: 1800000002 },
    ],
})
const rows = [
    { id: 91, ticket_num: 'T91', title: 'Production ticket fixture', status_id: 3, status: 'Replied', name: 'General', post_time: 1800000000 },
    { id: 92, title: 'Terminal custom status', status_id: 8, status: 'Resolved', name: 'General' },
    { id: 93, title: 'Cooldown ticket', status_id: 1, status: 'Pending', name: 'General', last_urge_time: Math.floor(Date.now() / 1000) },
]
const requests = [], writes = [], errors = [], unexpected = [], screenshots = []
let browser, ticket = initialTicket(), addons = plugins, subaccount = false, readOnly = false
let holdMetadata = false, releaseMetadata, holdPermissions = false, releasePermissions, holdDepartment = false, releaseStale
let failUpload = true, uploadNumber = 0

try {
    await mkdir(output, { recursive: true })
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    page.setDefaultTimeout(20000)
    page.setDefaultNavigationTimeout(60000)
    await page.setViewport({ width: 1440, height: 1000 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    page.on('pageerror', error => errors.push(error.message))
    await page.evaluateOnNewDocument(() => {
        if (window !== top) return
        localStorage.clear()
        localStorage.setItem('jwt', 'first')
        localStorage.setItem('arco-locale', 'en-US')
        localStorage.setItem('hezi.theme.mode', sessionStorage.getItem('ticketTheme') || 'light')
        // Speed up only the detail page's one-minute refresh, preserving other timeouts.
        const original = window.setTimeout
        window.setTimeout = (callback, ms, ...args) => original(callback, ms === 60000 ? 1000 : ms, ...args)
    })
    await page.setRequestInterception(true)
    page.on('request', async request => {
        const url = new URL(request.url())
        if (url.origin !== origin) return request.abort()
        const html = body => request.respond({ status: 200, contentType: 'text/html', body }).catch(() => {})
        if (url.pathname === '/clientarea.html') return html(renderClientareaTemplate(readFileSync('HeziPlus/clientarea.html', 'utf8')).replace(/addons_js='[^']*'/, () => `addons_js='${holdMetadata ? '' : JSON.stringify(addons)}'`))
        if (url.pathname === '/home.htm') {
            const send = () => html(`<html><div id="addons_js" addons_js='${JSON.stringify(addons)}'></div></html>`)
            if (holdMetadata) { releaseMetadata = send; return }
            return send()
        }
        if (/^\/plugin\/\d+\//.test(url.pathname)) return html('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main class="main-card legacy-fixture">Other plugin ticket screen</main></body></html>')
        if (!url.pathname.startsWith('/console/v1/')) {
            if (request.method() !== 'GET') { unexpected.push({ method: request.method(), path: url.pathname }); return request.abort() }
            return request.continue()
        }
        const path = url.pathname.slice('/console/v1'.length), method = request.method(), token = request.headers().authorization
        const entry = { path, method, token, params: [...url.searchParams] }
        requests.push(entry)
        const send = (data, status = 200) => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, data, msg: status === 200 ? 'OK' : 'Fixture upload failed' }) }).catch(() => {})
        if (method !== 'GET') {
            entry.payload = path === '/upload' ? '(multipart)' : request.postData() ? JSON.parse(request.postData()) : null
            writes.push(entry)
            if (path === '/upload' && method === 'POST') {
                uploadNumber++
                if (failUpload) { failUpload = false; return send({}, 400) }
                return send({ save_name: 'upload-' + uploadNumber + '^screen.png' })
            }
            if (path === '/ticket' && method === 'POST') return send({ id: 91 })
            if (path === '/ticket/91/reply' && method === 'POST') {
                ticket.replies.push({ id: 5, ...entry.payload, type: 'Client', client_name: 'Customer', create_time: 1800000005 })
                return send({})
            }
            if (path === '/ticket/91/urge' && method === 'PUT') { ticket.last_urge_time = Math.floor(Date.now() / 1000); return send({}) }
            if (path === '/ticket/91/close' && method === 'PUT') { ticket = { ...ticket, status_id: 4, status: 'Closed', can_reply: 0, reply_unavailable_reason: 'Closed fixture' }; return send({}) }
            if (path === '/ticket/download' && method === 'POST') return request.respond({ status: 200, contentType: 'text/plain', body: 'Local fixture attachment' })
            unexpected.push(entry)
            return send({}, 404)
        }
        const account = { id: token === 'Bearer second' ? 84 : 42, username: 'Fixture Customer', email: 'customer@example.test', credit: '20.00', customfield: { is_sub_account: Number(subaccount) } }
        if (path === '/account' || path === '/index') return send({ account })
        if (path === '/common') return send({ website_name: 'Ticket fixture cloud', currency_prefix: '$', currency_code: 'USD', lang_home_open: 0, recharge_open: 1 })
        if (path === '/huixin/getGroup') return send({ login_tit: '<h1>Ticket fixture cloud</h1>', login_tips: '<h2>Support</h2>' })
        if (path === '/menu') return send({ menu: [{ id: 1, name: 'Overview', url: '/home.htm' }, { id: 2, name: 'Support tickets', url: '/plugin/19/ticket.htm' }, { id: 3, name: 'Other plugin', url: '/plugin/6/ticket.htm' }] })
        if (/^\/sub_account\/\d+\/auth$/.test(path)) {
            const sendRules = () => send({ rule: ['ticketList', 'index', 'download', ...(readOnly ? [] : ['create', 'reply', 'urge', 'close'])].map(name => 'TicketController::' + name) })
            if (holdPermissions) { releasePermissions = sendRules; return }
            return sendRules()
        }
        if (path === '/cart' || path === '/host') return send({ list: path === '/host' ? [host(12)] : [], count: path === '/host' ? 1 : 0 })
        if (path === '/ticket/status') return send({ list: statuses })
        if (path === '/ticket/type') return send({ list: types })
        if (path === '/ticket/config') return send({ ticket_notice_open: 1, ticket_notice_description: '<p>Support notice</p><script>window.__ticketXss=1</script>' })
        if (path.startsWith('/ticket/department/')) {
            const id = Number(path.split('/')[3])
            if (id === 4 && holdDepartment) await delay(600)
            return send({ department: { id, host_required: Number(id === 4) }, list: id === 4 ? [host(20)] : [host(12)], count: 1, page: 1, limit: 20 })
        }
        if (path === '/ticket') {
            if (url.searchParams.get('keywords') === 'stale' && token === 'Bearer first') { releaseStale = () => send({ list: [{ ...rows[0], title: 'Stale first-account result' }], count: 1 }); return }
            return send({ list: token === 'Bearer second' ? [{ ...rows[0], title: 'Second account ticket' }] : rows, count: 42 })
        }
        if (path === '/ticket/91') return send({ ticket })
        if (path === '/heziplus/account/avatar') return send({})
        unexpected.push(entry)
        return send({}, 404)
    })

    const ticketReads = () => requests.filter(item => item.path.startsWith('/ticket')).length
    const listRequests = () => requests.filter(item => item.path === '/ticket' && item.method === 'GET')
    const waitFor = async (test, message) => {
        const deadline = Date.now() + 20000
        while (!test()) { assert.ok(Date.now() < deadline, message); await delay(40) }
    }
    const visit = async (view, query = '') => page.goto(origin + '/clientarea.html?view=' + view + query, { waitUntil: 'domcontentloaded' })
    const navigate = async (view, query = '') => page.evaluate(href => {
        const link = document.createElement('a'); link.href = href; document.body.append(link); link.click(); link.remove()
    }, '/clientarea.html?view=' + view + query)
    const select = async (index, label, container = '') => {
        await (await page.$$(container + ' .arco-select-view'))[index].click()
        await page.waitForFunction(text => [...document.querySelectorAll('.arco-select-option')].some(node => node.getBoundingClientRect().width && node.textContent.includes(text)), {}, label)
        await page.evaluate(text => [...document.querySelectorAll('.arco-select-option')].find(node => node.getBoundingClientRect().width && node.textContent.includes(text)).click(), label)
        await page.keyboard.press('Escape')
    }
    const clickText = async (selector, label) => page.evaluate(({ selector, label }) => {
        const button = [...document.querySelectorAll(selector)].find(node => node.textContent.trim() === label)
        if (!button) throw new Error('Missing button: ' + label)
        button.click()
    }, { selector, label })
    async function layout(name) {
        for (const width of [1440, 390, 360]) {
            await page.setViewport({ width, height: 900 })
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ' fits viewport ' + width)
            if (width !== 390) { const path = `${output}/${name}-${width}.png`; await page.screenshot({ path, fullPage: true }); screenshots.push(path) }
        }
        await page.setViewport({ width: 1440, height: 1000 })
    }

    // Neither ticket metadata nor business reads may start before both prerequisites resolve.
    subaccount = true; holdMetadata = true; holdPermissions = true
    await visit('ticket')
    await waitFor(() => releaseMetadata && releasePermissions, 'Metadata and permission fixtures requested')
    assert.equal(ticketReads(), 0)
    holdPermissions = false; await releasePermissions()
    await page.waitForSelector('.ticket-native-loading')
    assert.equal(await page.$('.ticket-list-page'), null)
    assert.equal(ticketReads(), 0)
    holdMetadata = false; await releaseMetadata()
    await page.waitForSelector('.ticket-subject[href*="id=91"]')
    assert.deepEqual(listRequests()[0].params.filter(([key]) => key === 'status[]').map(([, value]) => value), ['3', '1', '5'])
    assert.equal(await page.evaluate(() => window.__ticketXss), undefined)
    assert.equal(await page.$eval('.ticket-subject[href*="id=92"]', node => node.closest('tr').querySelectorAll('button').length), 0)
    assert.equal(await page.$eval('.ticket-subject[href*="id=93"]', node => node.closest('tr').querySelector('button').disabled), true)
    await page.type('.ticket-list-filters input', 'network')
    await page.keyboard.press('Enter')
    await waitFor(() => listRequests().at(-1).params.some(([key, value]) => key === 'keywords' && value === 'network'), 'Keyword submitted')
    await select(0, 'General', '.ticket-list-filters')
    await select(1, 'Closed', '.ticket-list-filters')
    await waitFor(() => listRequests().at(-1).params.some(([key, value]) => key === 'status[]' && value === '4'), 'Multiple statuses submitted')
    assert.ok(listRequests().at(-1).params.some(([key, value]) => key === 'ticket_type_id' && value === '1'))
    await page.click('.ticket-list-page .arco-pagination-item-next')
    await waitFor(() => listRequests().at(-1).params.some(([key, value]) => key === 'page' && value === '2'), 'Pagination submitted')
    await layout('list')

    // A response started by the old token must never become the new account's list.
    await page.$eval('.ticket-list-filters input', node => { node.value = ''; node.dispatchEvent(new Event('input', { bubbles: true })) })
    await page.type('.ticket-list-filters input', 'stale')
    await page.keyboard.press('Enter')
    await waitFor(() => Boolean(releaseStale), 'Old-account request held')
    await page.evaluate(() => { localStorage.setItem('jwt', 'second'); dispatchEvent(new StorageEvent('storage', { key: 'jwt', newValue: 'second', storageArea: localStorage })) })
    await page.waitForFunction(() => document.querySelector('.ticket-list-page')?.textContent.includes('Second account ticket'))
    await releaseStale(); await delay(150)
    assert.equal(await page.evaluate(() => document.body.innerText.includes('Stale first-account result')), false)

    // Old bookmarks normalize using the actual enabled addon id; other plugins retain their iframe.
    subaccount = false
    await visit('plugin', '&page=' + encodeURIComponent('/plugin/19/ticket.htm'))
    await page.waitForSelector('.ticket-list-page')
    assert.equal(new URL(page.url()).searchParams.get('view'), 'ticket')
    await visit('plugin', '&page=' + encodeURIComponent('/plugin/6/ticket.htm'))
    await page.waitForSelector('iframe')
    assert.equal(new URL(page.url()).searchParams.get('view'), 'plugin')
    assert.ok(page.frames().some(frame => frame.url().includes('/plugin/6/ticket.htm')))

    await visit('ticketCreate', '&host_id=12')
    await page.waitForSelector('.ticket-create-page input')
    await (await page.$$('.ticket-create-page .arco-select-view'))[0].click()
    const departmentOptions = await page.$$eval('.arco-select-option', nodes => nodes.map(node => ({ text: node.textContent, disabled: node.classList.contains('arco-select-option-disabled') })))
    assert.ok(!departmentOptions.some(item => item.text.includes('Hidden')))
    assert.ok(departmentOptions.some(item => item.text.includes('Verify identity') && item.disabled))
    await page.keyboard.press('Escape')
    await select(0, 'Restricted', '.ticket-create-page')
    await page.type('input[placeholder="Briefly describe the issue"]', 'Network assistance')
    await page.type('.ticket-message-input textarea', literal)
    await page.click('button[type="submit"]')
    await page.waitForFunction(() => document.querySelector('.ticket-create-error')?.textContent.includes('requires a related product'))
    assert.equal(writes.filter(item => item.path === '/ticket').length, 0)
    holdDepartment = true
    await select(0, 'General', '.ticket-create-page')
    await select(0, 'Restricted', '.ticket-create-page')
    await select(0, 'General', '.ticket-create-page')
    await page.waitForFunction(() => document.querySelectorAll('.ticket-create-page .arco-select-view')[1]?.textContent.includes('Cloud product 12'))
    await delay(650)
    assert.ok(await page.$eval('.ticket-create-selects', node => node.textContent.includes('Cloud product 12')))
    assert.equal(await page.$('.ticket-create-error'), null, 'Changing department clears the previous product validation error')
    assert.equal(await page.$('.ticket-create-selects .arco-form-item-error'), null, 'Restored valid product is not marked invalid')
    holdDepartment = false
    await page.$eval('.ticket-message-input textarea', node => {
        const clipboardData = new DataTransfer(); clipboardData.items.add(new File([new Uint8Array([137, 80, 78, 71])], 'screen.png', { type: 'image/png' }))
        node.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }))
    })
    await page.waitForSelector('.arco-upload-icon-upload')
    assert.equal(await page.$eval('button[type="submit"]', node => node.disabled), true)
    await page.click('.arco-upload-icon-upload')
    await page.waitForSelector('.arco-upload-icon-success')
    await layout('create')
    await page.click('button[type="submit"]')
    await page.waitForSelector('.ticket-detail-page')
    assert.equal(new URL(page.url()).searchParams.get('view'), 'ticketDetail')
    assert.equal(new URL(page.url()).searchParams.get('id'), '91')
    const created = writes.find(item => item.path === '/ticket').payload
    assert.deepEqual(Object.keys(created).sort(), ['attachment', 'content', 'content_format', 'host_ids', 'ticket_type_id', 'title'])
    assert.equal(created.content, literal)
    assert.equal(created.content_format, 'text')
    assert.deepEqual(created.host_ids, [12])
    assert.deepEqual(created.attachment, ['upload-2^screen.png'])

    await page.waitForSelector('.ticket-message-input textarea')
    assert.equal(await page.$eval('[data-reply-id="0"] .ticket-message-text', node => node.textContent), literal)
    const legacy = await page.$eval('[data-reply-id="2"] .ticket-message-content', node => node.innerHTML)
    assert.match(legacy, /<strong>Legacy body<\/strong>/)
    assert.doesNotMatch(legacy, /<script|javascript:|position:|background-image|arco-modal-mask/)
    assert.equal(await page.evaluate(() => window.__ticketXss), undefined)
    await page.click('[data-reply-id="1"] .ticket-quote-action')
    await page.type('.ticket-message-input textarea', 'Quoted reply <exact> &lt;entity&gt;')
    await page.$eval('.ticket-message-input textarea', node => {
        const clipboardData = new DataTransfer(); clipboardData.items.add(new File([new Uint8Array([137, 80, 78, 71])], 'reply.png', { type: 'image/png' }))
        node.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }))
    })
    await page.waitForSelector('.arco-upload-icon-success')
    await page.click('.ticket-reply-actions button')
    await page.waitForFunction(() => document.querySelector('.ticket-message-input textarea')?.value === '')
    assert.deepEqual(writes.find(item => item.path === '/ticket/91/reply').payload, { content: 'Quoted reply <exact> &lt;entity&gt;', content_format: 'text', attachment: ['upload-3^screen.png'], quote_reply_id: 1 })
    await page.type('.ticket-message-input textarea', 'Draft survives automatic polling')
    const beforePoll = requests.filter(item => item.path === '/ticket/91').length
    await waitFor(() => requests.filter(item => item.path === '/ticket/91').length > beforePoll, 'Automatic detail refresh')
    assert.equal(await page.$eval('.ticket-message-input textarea', node => node.value), 'Draft survives automatic polling')
    await page.click('.ticket-attachments button[aria-label^="Download"]')
    await waitFor(() => writes.some(item => item.path === '/ticket/download'), 'Local attachment downloaded through API')
    assert.deepEqual(writes.find(item => item.path === '/ticket/download').payload, { name: '91^notes.txt' })
    await clickText('.ticket-summary-actions button', 'Send reminder')
    await waitFor(() => writes.some(item => item.path === '/ticket/91/urge'), 'Urge action')
    await layout('detail')
    await clickText('.ticket-summary-actions button', 'Close ticket')
    await page.waitForSelector('.ticket-close-actions')
    await page.click('.ticket-close-actions button:last-child')
    await page.waitForSelector('.ticket-reply-unavailable')
    assert.equal(await page.$('.ticket-message-input'), null)

    // Theme and permission changes go through the real shell, with no real writes.
    await page.evaluate(() => sessionStorage.setItem('ticketTheme', 'dark'))
    ticket = initialTicket()
    await visit('ticketDetail', '&id=91')
    await page.waitForSelector('.ticket-summary')
    assert.equal(await page.$eval('body', node => node.getAttribute('arco-theme')), 'dark')
    await page.setViewport({ width: 390, height: 900 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    await page.screenshot({ path: `${output}/detail-dark-390.png`, fullPage: true })
    subaccount = true; readOnly = true
    const beforeReadOnly = writes.length
    await visit('ticketDetail', '&id=91')
    await page.waitForSelector('.ticket-summary')
    assert.equal(await page.$('.ticket-summary-actions button'), null)
    assert.equal(await page.$('.ticket-message-input'), null)
    await navigate('ticket')
    await page.waitForSelector('.ticket-list-page')
    assert.equal(await page.$('.ticket-heading-actions a'), null)
    assert.equal(await page.$('.ticket-row-actions button'), null)
    await navigate('ticketCreate')
    await page.waitForSelector('.ticket-native-page .arco-result')
    assert.equal(await page.$('.ticket-create-page'), null, 'Read-only accounts cannot mount the create form by visiting its URL')
    assert.equal(writes.length, beforeReadOnly)
    addons = [{ id: 6, name: 'OtherPlugin' }]
    const beforeDisabled = ticketReads()
    await visit('ticket')
    await page.waitForSelector('.ticket-native-page .arco-result')
    assert.equal(await page.$('.ticket-list-page'), null)
    assert.equal(ticketReads(), beforeDisabled)
    assert.deepEqual(unexpected, [])
    assert.deepEqual(errors, [])
    await writeFile(`${output}/results.json`, JSON.stringify({ requests, writes, screenshots, errors }, null, 2))
    console.log('PASS production Arco tickets: metadata/permissions, native/legacy routes, filters/pagination, account isolation, department rules, upload retry/paste, text/legacy safety, quote/download/polling/actions, responsive/dark and read-only/disabled states')
} catch (error) {
    const page = (await browser?.pages())?.at(-1)
    if (page) {
        await page.screenshot({ path: `${output}/failure.png`, fullPage: true }).catch(() => {})
        console.error(JSON.stringify({ url: page.url(), body: await page.evaluate(() => document.body.innerText.slice(-5000)).catch(() => ''), errors, unexpected, requests: requests.slice(-15) }, null, 2))
    }
    throw error
} finally {
    await browser?.close()
    await new Promise(resolve => server.httpServer.close(resolve))
}
