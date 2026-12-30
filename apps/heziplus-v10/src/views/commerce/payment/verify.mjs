import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'
import QRCode from 'qrcode'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const output = path.join(root, '.tmp/recharge-payment-layout')
fs.mkdirSync(output, { recursive: true })
const pixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
function gatewayIcon(relative) {
    const source = path.join('D:/wwwroot/cloud.divcloud.cn/10.7.0/public/plugins/gateway', relative)
    return `data:image/png;base64,${fs.existsSync(source) ? fs.readFileSync(source).toString('base64') : pixel}`
}
// The backend returns its installed gateway PNGs as data URLs, rather than public image paths.
const gatewayFixtures = [{ name: 'WxPay', title: '微信支付', url: gatewayIcon('wx_pay/WxPay.png') }, { name: 'UserCustom', title: '银行转账', url: gatewayIcon('user_custom/UserCustom.png') }]
const paymentQr = await QRCode.toDataURL('fixture-payment-123-not-real', { width: 200, margin: 2 })
const filename = path.join(root, 'src/views/commerce/components/PaymentDialog.vue')
const { descriptor, errors } = parse(fs.readFileSync(filename, 'utf8'))
assert.deepEqual(errors, [])
const script = compileScript(descriptor, { id: 'payment-verify' })
const template = compileTemplate({ source: descriptor.template.content, filename, id: 'payment-verify', compilerOptions: { bindingMetadata: script.bindings } })
assert.deepEqual(template.errors, [])

const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body class="hezi-clientarea"><div id="app" class="clientarea-app"></div><script type="module">
import {createApp,h,ref} from 'vue';
import PaymentDialog from '/src/views/commerce/components/PaymentDialog.vue';
import i18n from '/src/i18n/index.js';
import {commonConfig} from '/api/product.js';
import '/node_modules/@arco-design/web-vue/dist/arco.css';
import '/src/views/clientarea/styles.less';
import '/src/views/clientarea/dark.less';
import {setTheme} from '/src/theme/index.js';
const params=new URLSearchParams(location.search);if(params.get('locale'))i18n.global.locale.value=params.get('locale');setTheme(params.get('theme')||'light');
commonConfig.value={currency_prefix:'$',currency_code:'USD'};
window.paymentEvents=[];
createApp({setup(){const visible=ref(true);return ()=>h(PaymentDialog,{visible:visible.value,'onUpdate:visible':value=>visible.value=value,orderId:123,onSuccess:id=>window.paymentEvents.push(['success',id]),onCancel:id=>window.paymentEvents.push(['cancel',id])})}}).use(i18n).mount('#app');
</script></body></html>`
const server = await createServer({ root, configFile: false, appType: 'custom', cacheDir: path.join(output, 'vite'), plugins: [vue()], resolve: { alias: { '@': path.join(root, 'src') } }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
server.middlewares.use(async (req, res, next) => { if (req.url.startsWith('/__payment_verify')) { res.setHeader('Content-Type', 'text/html'); res.end(await server.transformIndexHtml(req.url, html)) } else next() })
await server.listen()
const url = server.resolvedUrls.local[0]
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(filename => fs.existsSync(filename))
const browser = await puppeteer.launch({ headless: true, executablePath })
const checks = []
const layouts = [], allCalls = [], externalRequests = []
const browserErrors = []
const page = await browser.newPage()
await page.evaluateOnNewDocument(() => { Promise.allSettled = undefined })
page.on('pageerror', error => { browserErrors.push(error.message); console.error(error.message) })
await page.setRequestInterception(true)
let state
page.on('request', async req => {
    const requested = new URL(req.url())
    if (requested.pathname.startsWith('/console/v1/')) {
        const endpoint = requested.pathname.slice('/console/v1'.length)
        state.calls.push([req.method(), endpoint, req.postData()])
        allCalls.push({ method: req.method(), endpoint })
        let data = {}
        if (endpoint === '/order/123') data = { order: state.order, customfields: {} }
        else if (endpoint === '/gateway') data = { list: gatewayFixtures }
        else if (endpoint === '/account') data = { account: { credit: state.balance } }
        else if (endpoint === '/credit_limit') data = { credit_limit: { status: 'Active', remaining_amount: state.credit } }
        else if (endpoint === '/credit') {
            const use = JSON.parse(req.postData()).use
            state.order.credit = use ? Math.min(state.balance, Number(state.order.amount)) : 0
            state.order.amount_unpaid = Number(state.order.amount) - state.order.credit
        } else if (endpoint === '/pay' || endpoint === '/credit_limit/pay') {
            if (state.payReject) return req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 400, msg: 'Payment method unavailable' }) })
            if (state.payUnknown) return req.abort('failed')
            const gateway = JSON.parse(req.postData()).gateway
            if (state.complete) state.order.status = 'Paid'
            data = { html: gateway === 'UserCustom' ? '<p>收款户名：测试银行</p><script>window.unsafeExecuted=true</script>' : `<img src="${paymentQr}">` }
        } else if (endpoint === '/pay/123/status') {
            if (state.statusError) return req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 400, msg: 'Payment check unavailable' }) })
            return req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 200, code: state.order.status === 'Paid' ? 'Paid' : 'Unpaid' }) })
        } else if (endpoint === '/order/123/submit_application') state.order.status = 'WaitUpload'
        else if (endpoint === '/upload') data = state.upload || { save_name: 'receipt.pdf', image_url: '/receipt.pdf' }
        else if (endpoint === '/order/123/voucher') { state.order.status = 'WaitReview'; state.order.voucher = [{ name: state.upload?.save_name || 'receipt.pdf', save_name: state.upload?.save_name || 'receipt.pdf', url: state.upload?.image_url || '/receipt.pdf' }] }
        else if (endpoint === '/order/123/gateway') state.order.status = 'Unpaid'
        else return req.respond({ status: 404, body: 'Unmocked endpoint' })
        return req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 200, data }) })
    }
    if (requested.origin !== new URL(url).origin && !req.url().startsWith('data:')) { externalRequests.push(req.url()); return req.abort() }
    if (requested.pathname === '/receipt.png') return req.respond({ status: 200, contentType: 'image/png', body: Buffer.from(pixel, 'base64') })
    return req.continue()
})
function fixture(overrides = {}) {
    state = { order: { id: 123, amount: '10.00', amount_unpaid: '10.00', credit: 0, status: 'Unpaid', type: 'new', voucher: [] }, balance: 0, credit: 0, complete: false, calls: [], ...overrides }
}
async function open(options = {}) {
    const query = new URLSearchParams(options)
    await page.goto(`${url}__payment_verify?${query}`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.payment-method', { timeout: 10000 }).catch(async error => { console.error(await page.evaluate(() => document.body.textContent)); throw error })
}
async function click(label) {
    const clicked = await page.evaluate(text => {
        const button = [...document.querySelectorAll('button')].find(node => node.textContent.trim() === text && !node.disabled)
        if (!button) return false
        button.click(); return true
    }, label)
    assert.equal(clicked, true, `Button ${label} is available`)
}
async function localizedClick(key, locale) {
    const label = await page.evaluate(async ({ key, locale }) => { const { default: messages } = await import('/src/views/commerce/payment-locales.js'); return messages[locale].payment[key] }, { key, locale })
    await click(label)
}
async function rechargeGeometry(width, prepared = false) {
    const geometry = await page.evaluate(() => {
        const dialog = document.querySelector('.payment-dialog.is-recharge'), modal = dialog.closest('.arco-modal'), body = dialog.closest('.arco-modal-body')
        const box = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom } }
        const card = dialog.querySelector('.payment-method.selected'), mark = card.querySelector('.payment-method-selected-mark'), markStyle = getComputedStyle(mark), markBefore = getComputedStyle(mark, '::before')
        return {
            viewport: innerWidth, modal: box(modal), body: { ...box(body), scrollWidth: body.scrollWidth, clientWidth: body.clientWidth, scrollHeight: body.scrollHeight, clientHeight: body.clientHeight, overflowY: getComputedStyle(body).overflowY },
            choices: box(dialog.querySelector('.payment-choices')), content: box(dialog.querySelector('.payment-content')),
            cards: [...dialog.querySelectorAll('.payment-method')].map(node => ({ ...box(node), radius: getComputedStyle(node).borderRadius, image: { isDataPng: node.querySelector('img')?.src.startsWith('data:image/png;base64,'), width: node.querySelector('img')?.naturalWidth, rendered: node.querySelector('img')?.getBoundingClientRect().width } })),
            selected: { ...box(card), border: getComputedStyle(card).borderColor, mark: box(mark), markColor: markStyle.color, markBackground: markStyle.backgroundColor, markBorder: markStyle.borderBottomColor, markBeforeBorder: markBefore.borderBottomColor, markSvgColor: getComputedStyle(mark.querySelector('svg')).color },
            selectedCount: dialog.querySelectorAll('.payment-method.selected').length, markCount: dialog.querySelectorAll('.payment-method-selected-mark').length,
            qr: dialog.querySelector('.payment-qr img') && box(dialog.querySelector('.payment-qr img')),
            documentFits: document.documentElement.scrollWidth <= innerWidth + 1,
        }
    })
    assert.equal(geometry.cards.length, 2)
    assert.equal(geometry.selectedCount, 1); assert.equal(geometry.markCount, 1)
    assert.ok(geometry.cards.every(card => card.radius === '0px' && card.image.width > 0 && card.image.rendered >= 20 && card.image.isDataPng), 'Original gateway PNG data URLs render on square method cards')
    assert.equal(geometry.selected.markSvgColor, 'rgb(255, 255, 255)', 'The selected card has a white check')
    assert.ok(['rgb(0, 82, 217)', 'rgb(120, 166, 255)'].includes(geometry.selected.markBeforeBorder), 'The selected card keeps its blue triangle')
    assert.ok(geometry.selected.mark.x >= geometry.selected.x + geometry.selected.width / 2 && geometry.selected.mark.bottom <= geometry.selected.bottom + 2, 'The selection mark stays at the card lower right')
    assert.ok(geometry.documentFits && geometry.modal.width <= width && geometry.body.scrollWidth <= geometry.body.clientWidth + 1, 'The modal and its scrollable body fit the viewport')
    if (width > 768) {
        assert.ok(geometry.choices.width >= 225 && geometry.choices.width <= 255, 'Desktop payment methods use the original narrow left column')
        assert.ok(geometry.content.x >= geometry.choices.right + 10, 'Payment content appears beside the choices')
        assert.ok(Math.abs(geometry.cards[0].x - geometry.cards[1].x) <= 1 && geometry.cards[1].y >= geometry.cards[0].bottom, 'Desktop methods form a vertical list')
    } else {
        assert.ok(geometry.content.y >= geometry.choices.bottom, 'Phone payment content follows the method choices')
        if (width <= 360) assert.ok(Math.abs(geometry.cards[0].x - geometry.cards[1].x) <= 1 && geometry.cards[1].y >= geometry.cards[0].bottom, '360px uses one payment-method column')
        else assert.ok(Math.abs(geometry.cards[0].y - geometry.cards[1].y) <= 1 && geometry.cards[1].x >= geometry.cards[0].right, '390px uses two payment-method columns')
    }
    if (prepared && geometry.qr) assert.ok(geometry.qr.x >= geometry.content.x - 1 && geometry.qr.right <= geometry.content.right + 1, 'The payment QR stays inside the result column')
    return geometry
}
async function controlsReachable(keys, locale) {
    const controls = await page.evaluate(async ({ keys, locale }) => {
        const { default: messages } = await import('/src/views/commerce/payment-locales.js'), body = document.querySelector('.commerce-payment-dialog .arco-modal-body')
        const results = keys.map(key => {
            const label = messages[locale].payment[key], button = [...body.querySelectorAll('button')].find(node => node.innerText.trim() === label)
            if (!button) return { key, present: false }
            button.scrollIntoView({ block: 'nearest' })
            const box = button.getBoundingClientRect(), clip = body.getBoundingClientRect()
            return { key, present: true, enabled: !button.disabled, reachable: box.top >= Math.max(0, clip.top) - 1 && box.bottom <= Math.min(innerHeight, clip.bottom) + 1, scrollTop: body.scrollTop }
        })
        body.scrollTop = 0
        return results
    }, { keys, locale })
    assert.ok(controls.every(control => control.present && control.enabled && control.reachable), 'Short-screen payment actions remain reachable through the modal body scroll')
    return controls
}
try {
    fixture()
    await open()
    const parserChecks = await page.evaluate(async () => {
        const { paymentUrl, readPaymentResponse } = await import('/src/views/commerce/payment/response.js')
        const base = location.origin
        const unsafe = readPaymentResponse({ html: '<p onclick="evil()">Bank <a href="javascript:evil()">link</a></p><script>evil()</script><svg onload="evil()"></svg><img src="data:image/svg+xml,evil" onerror="evil()"><form action="https://bank.example/pay" method="post"><input type="hidden" name="token" value="abc&amp;123"><input name="not-hidden" value="secret"></form>' }, base)
        const redirect = readPaymentResponse({ html: '<script>window.location.href="https://bank.example/pay"</script>' }, base)
        return {
            unsafe: unsafe.instructions, form: unsafe.form,
            badUrl: paymentUrl('javascript:alert(1)', base), credentials: paymentUrl('https://a:b@example.com', base),
            image: paymentUrl('data:image/png;base64,abc=', base, true), redirect: redirect.link,
        }
    })
    assert.equal(parserChecks.badUrl, '')
    assert.equal(parserChecks.credentials, '')
    assert.match(parserChecks.image, /^data:image\/png/)
    assert.doesNotMatch(parserChecks.unsafe, /script|onclick|onerror|javascript|svg|form|secret/)
    assert.deepEqual(parserChecks.form.fields, [{ name: 'token', value: 'abc&123' }])
    assert.equal(parserChecks.redirect, 'https://bank.example/pay')
    checks.push('safe gateway response parsing, hidden payment fields and redirect extraction')

    await page.evaluate(() => {
        const button = [...document.querySelectorAll('button')].find(node => node.textContent.trim() === '确认支付')
        button.click(); button.click()
    })
    await page.waitForSelector('.payment-qr img')
    assert.equal(state.calls.filter(([method, route]) => method === 'POST' && route === '/pay').length, 1)
    assert.deepEqual(await page.evaluate(() => window.paymentEvents), [])
    await click('稍后支付')
    checks.push('QR payment waits for server confirmation and submits once')

    fixture({ statusError: true })
    await open()
    await click('确认支付')
    await page.waitForFunction(() => document.body.textContent.includes('Payment check unavailable'))
    const failedPolls = state.calls.filter(([, route]) => route === '/pay/123/status').length
    await new Promise(resolve => setTimeout(resolve, 2300))
    assert.equal(state.calls.filter(([, route]) => route === '/pay/123/status').length, failedPolls)
    assert.equal(state.calls.filter(([method, route]) => method === 'POST' && route === '/pay').length, 1)
    checks.push('status 400 stops polling without retrying the payment mutation')

    fixture({ payReject: true })
    await open()
    await click('确认支付')
    await page.waitForFunction(() => document.body.textContent.includes('Payment method unavailable'))
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('button')].some(node => node.textContent.trim() === '确认支付' && !node.disabled)), true)
    checks.push('explicit payment rejection shows the backend reason and allows correction')

    fixture({ payUnknown: true })
    await open()
    await click('确认支付')
    await page.waitForFunction(() => document.body.textContent.includes('支付请求未能确认'))
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('button')].some(node => node.textContent.trim() === '确认支付')), false)
    assert.equal(state.calls.filter(([method, route]) => method === 'POST' && route === '/pay').length, 1)
    checks.push('uncertain network result blocks repeat payment and offers a status check')

    fixture({ balance: 4 })
    await open()
    await click('确认支付')
    await page.waitForSelector('.payment-qr img')
    assert.equal(state.order.amount_unpaid, 6)
    await click('稍后支付')
    await page.waitForFunction(() => window.paymentEvents.some(event => event[0] === 'cancel'))
    assert.equal(state.order.credit, 0)
    checks.push('partial balance deduction and cancellation')

    fixture({ balance: 12, complete: true })
    await open()
    await click('确认支付')
    await page.waitForFunction(() => window.paymentEvents.some(event => event[0] === 'success'))
    assert.equal(state.calls.find(([method, route]) => method === 'POST' && route === '/pay')[2], JSON.stringify({ id: 123, gateway: 'credit' }))
    checks.push('full balance payment emits success only after Paid status')

    fixture({ credit: 20, complete: true })
    await open()
    await click('确认支付')
    await page.waitForFunction(() => window.paymentEvents.some(event => event[0] === 'success'))
    assert.equal(state.calls.filter(([method, route]) => method === 'POST' && route === '/credit_limit/pay').length, 1)
    checks.push('credit-limit payment uses the original credit endpoint')

    fixture({ order: { id: 123, amount: 0, amount_unpaid: 0, credit: 0, status: 'Unpaid', type: 'new', voucher: [] } })
    await open()
    await click('确认支付')
    await page.waitForFunction(() => document.querySelector('.payment-actions')?.textContent.includes('查询结果'))
    assert.deepEqual(await page.evaluate(() => window.paymentEvents), [])
    checks.push('zero-value order does not imply payment success')

    fixture()
    await open()
    await page.evaluate(() => [...document.querySelectorAll('.payment-method')].find(node => node.textContent.includes('银行转账')).click())
    await click('确认支付')
    await page.waitForSelector('.payment-instructions')
    assert.equal(await page.evaluate(() => window.unsafeExecuted), undefined)
    await click('我已转账，上传凭证')
    await page.waitForSelector('input[type=file]')
    const fileInput = await page.$('input[type=file]')
    const testFile = path.join(output, 'receipt-test.pdf')
    fs.writeFileSync(testFile, '%PDF-1.4\n%%EOF')
    try { await fileInput.uploadFile(testFile) } finally { fs.unlinkSync(testFile) }
    await page.waitForFunction(() => [...document.querySelectorAll('.arco-upload-list-item')].some(node => node.textContent.includes('receipt-test.pdf') && node.className.includes('done')))
    await click('提交凭证')
    await page.waitForFunction(() => document.body.textContent.includes('凭证已提交，等待审核'))
    assert.equal(state.order.status, 'WaitReview')
    assert.deepEqual(await page.evaluate(() => window.paymentEvents), [])
    await click('更换支付方式')
    await click('确认更换')
    await page.waitForSelector('.payment-method')
    assert.equal(state.order.status, 'Unpaid')
    checks.push('offline transfer application, proof upload/review, and payment-method change')

    fixture({ order: { id: 123, amount: 10, amount_unpaid: 10, status: 'ReviewFail', type: 'new', voucher: [{ url: '/console/v1/resource?fid=fixture&expires=fixture', name: 'original.pdf', save_name: 'old^original.pdf' }] } })
    await page.goto(`${url}__payment_verify`, { waitUntil: 'networkidle0' })
    await page.waitForFunction(() => document.querySelector('.arco-upload-list')?.textContent.includes('original.pdf'))
    const extraProof = path.join(output, 'receipt-extra.pdf')
    fs.writeFileSync(extraProof, '%PDF-1.4\n%%EOF')
    try { await (await page.$('input[type=file]')).uploadFile(extraProof) } finally { fs.unlinkSync(extraProof) }
    await page.waitForFunction(() => [...document.querySelectorAll('.arco-upload-list-item')].some(node => node.textContent.includes('receipt-extra.pdf') && node.className.includes('done')))
    await click('重新提交凭证')
    await page.waitForFunction(() => document.body.textContent.includes('凭证已提交，等待审核'))
    assert.deepEqual(JSON.parse(state.calls.find(([method, endpoint]) => method === 'PUT' && endpoint === '/order/123/voucher')[2]).voucher, ['old^original.pdf', 'receipt.pdf'], 'Resubmission keeps the original stored filename alongside a newly uploaded proof')
    checks.push('signed LocalOss vouchers retain the server save_name when adding and resubmitting proof')

    await page.setViewport({ width: 390, height: 844 })
    await page.evaluate(() => { localStorage.setItem('arco-locale', 'en-US') })
    fixture()
    await open()
    assert.ok(await page.evaluate(() => document.body.textContent.includes('Confirm payment')))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
    assert.deepEqual(browserErrors, [])
    checks.push('English, phone viewport and browser runtime without errors')
    assert.equal(checks.length, 12, 'The original payment behavior cases remain covered')

    const matrix = [
        { width: 1440, locale: 'zh-CN', theme: 'light' }, { width: 1280, locale: 'en-US', theme: 'dark' },
        { width: 390, locale: 'zh-CN', theme: 'light' }, { width: 360, height: 568, locale: 'en-US', theme: 'dark' },
        { width: 390, locale: 'zh-HK', theme: 'dark', proof: 'picker' }, { width: 360, locale: 'zh-HK', theme: 'light', proof: 'drop' },
    ]
    for (const sample of matrix) {
        await page.setViewport({ width: sample.width, height: sample.height || 844 })
        fixture({ order: { id: 123, amount: '150.00', amount_unpaid: '150.00', credit: 0, status: 'Unpaid', type: 'recharge', voucher: [] }, balance: 999, credit: 999, upload: { save_name: 'receipt.png', image_url: '/receipt.png' } })
        await open({ locale: sample.locale, theme: sample.theme })
        await page.waitForSelector('.payment-dialog.is-recharge .payment-method-selected-mark')
        await page.waitForFunction(() => [...document.querySelectorAll('.payment-method img')].every(image => image.complete && image.naturalWidth > 0))
        assert.equal(await page.$('input[type=radio][value=credit],input[type=radio][value=CreditLimit],.payment-balance'), null, 'Recharge never offers balance or credit-limit payment')
        const confirm = await page.evaluate(async locale => { const { default: messages } = await import('/src/views/commerce/payment-locales.js'); return messages[locale].payment.confirm }, sample.locale)
        assert.equal(await page.$$eval('button', (nodes, label) => nodes.filter(node => node.innerText.trim() === label).length, confirm), 1, 'There is one clear confirm-payment action')
        let keyboard = false
        if (sample.width === 1440) {
            await page.focus('.payment-methods input[type=radio]'); await page.keyboard.press('Tab'); await page.keyboard.press('Space')
            await page.waitForFunction(() => document.querySelector('input[value=UserCustom]').checked)
            assert.deepEqual(await page.$$eval('.payment-method.selected', nodes => nodes.map(node => node.textContent.trim())), ['银行转账'])
            assert.equal(state.calls.some(([method]) => method !== 'GET'), false, 'Keyboard selection does not initiate payment')
            await page.focus('input[value=WxPay]'); await page.keyboard.press('Space'); await page.waitForFunction(() => document.querySelector('input[value=WxPay]').checked); keyboard = true
        }
        if (sample.proof) await page.$eval('input[value=UserCustom]', node => node.click())
        const initial = await rechargeGeometry(sample.width)
        if (sample.height) {
            assert.ok(initial.body.scrollHeight > initial.body.clientHeight && initial.body.overflowY === 'auto', 'A 568px screen uses natural internal scrolling')
            initial.controls = await controlsReachable(['confirm', 'cancel'], sample.locale)
        }
        const name = `${sample.width}-${sample.locale}-${sample.theme}`
        await page.screenshot({ path: path.join(output, `${name}-selection.png`), fullPage: true })
        await localizedClick('confirm', sample.locale)
        await page.waitForSelector(sample.proof ? '.payment-instructions' : '.payment-qr img')
        await page.waitForFunction(() => document.querySelector('.payment-dialog')?.getAttribute('aria-busy') === 'false')
        const prepared = await rechargeGeometry(sample.width, true)
        if (sample.height) prepared.controls = await controlsReachable(['check', 'changeMethod', 'cancel'], sample.locale)
        assert.equal(state.calls.filter(([method, endpoint]) => method === 'POST' && endpoint === '/pay').length, 1)
        assert.equal(state.calls.some(([, endpoint]) => endpoint === '/credit' || endpoint === '/credit_limit/pay'), false)
        assert.deepEqual(await page.evaluate(() => window.paymentEvents), [], 'Preparing recharge payment never implies Paid')
        assert.equal(await page.evaluate(() => window.unsafeExecuted), undefined)
        await page.screenshot({ path: path.join(output, `${name}-response.png`), fullPage: true })
        if (sample.proof) {
            await localizedClick('apply', sample.locale); await page.waitForSelector('.arco-upload-draggable .arco-upload-drag', { visible: true })
            assert.match(await page.$eval('input[type=file]', node => node.accept), /image\/png/)
            const imageName = `receipt-${sample.proof}.png`
            if (sample.proof === 'picker') {
                const imageFile = path.join(output, imageName); fs.writeFileSync(imageFile, Buffer.from(pixel, 'base64'))
                const selecting = page.waitForFileChooser(); await page.click('.arco-upload-drag'); const chooser = await selecting; await chooser.accept([imageFile])
            } else await page.$eval('.arco-upload-draggable', (node, { imageName, pixel }) => {
                const transfer = new DataTransfer(); transfer.items.add(new File([Uint8Array.from(atob(pixel), char => char.charCodeAt(0))], imageName, { type: 'image/png' }))
                node.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: transfer })); node.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }))
            }, { imageName, pixel })
            await page.waitForFunction(imageName => [...document.querySelectorAll('.arco-upload-list-item')].some(node => node.textContent.includes(imageName) && node.classList.contains('arco-upload-list-item-done')), {}, imageName)
            await page.waitForFunction(() => document.querySelector('.payment-dialog')?.getAttribute('aria-busy') === 'false')
            assert.equal(state.calls.filter(([method, endpoint]) => method === 'POST' && endpoint === '/upload').length, 1)
            await page.screenshot({ path: path.join(output, `${name}-image-selected.png`), fullPage: true })
            await page.click('.arco-upload-list-item-name-text')
            await page.waitForSelector('.arco-image-preview', { visible: true })
            assert.equal(await page.$eval('.arco-image-preview-img', image => new URL(image.src).pathname), '/receipt.png', 'New PNG previews use the validated server upload URL instead of the temporary blob URL')
            await page.keyboard.press('Escape'); await page.waitForSelector('.arco-image-preview-wrapper', { hidden: true, timeout: 10000 })
            assert.ok(await page.$eval('.commerce-payment-dialog', node => node.getClientRects().length > 0), 'Escape closes only the image preview and leaves the payment dialog open')
            assert.deepEqual(await page.evaluate(() => window.paymentEvents), [], 'Closing an image preview never cancels payment')
            await localizedClick('submitProof', sample.locale); await page.waitForFunction(() => document.querySelector('.arco-alert-info'))
            assert.equal(state.order.status, 'WaitReview'); assert.deepEqual(await page.evaluate(() => window.paymentEvents), [])
            assert.deepEqual(JSON.parse(state.calls.find(([method, endpoint]) => method === 'PUT' && endpoint === '/order/123/voucher')[2]).voucher, ['receipt.png'])
        }
        layouts.push({ ...sample, keyboard, initial, prepared, mockCalls: state.calls.map(([method, endpoint]) => ({ method, endpoint })) })
    }
    assert.deepEqual(browserErrors, []); assert.deepEqual(externalRequests, [])
    const result = { passed: checks.length + layouts.length, functionalCases: checks.length, rechargeLayouts: layouts.length, checks, layouts, browserErrors, externalRequests, mockRequests: allCalls }
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(result, null, 2))
    console.log(JSON.stringify({ passed: result.passed, functionalCases: checks.length, rechargeLayouts: layouts.length, checks, browserErrors, externalRequests, mockRequests: allCalls.length, output }, null, 2))
} catch (failure) {
    await page.screenshot({ path: path.join(output, 'failure.png'), fullPage: true }).catch(() => {})
    const evidence = { failure: failure.stack, checks, layouts, browserErrors, externalRequests, mockRequests: allCalls, body: await page.$eval('body', node => node.innerText).catch(() => '') }
    fs.writeFileSync(path.join(output, 'failure-results.json'), JSON.stringify(evidence, null, 2)); console.error(JSON.stringify({ failure: failure.message, functionalCases: checks.length, rechargeLayouts: layouts.length, browserErrors, externalRequests, mockRequests: allCalls.length, output }, null, 2)); throw failure
} finally {
    await browser.close()
    await server.close()
}
