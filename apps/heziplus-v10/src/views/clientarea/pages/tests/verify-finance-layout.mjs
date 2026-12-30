import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parse, compileScript, compileTemplate, compileStyleAsync } from 'vue/compiler-sfc'
import puppeteer from 'puppeteer'

// Offline style regression: use the real SFC styles and Arco CSS without a Vite fixture.
const pageRoot = new URL('../', import.meta.url)
let css = fs.readFileSync('node_modules/@arco-design/web-vue/dist/arco.css', 'utf8')
const commonStylesUrl = new URL('../../styles.less', import.meta.url)
const commonStyles = await compileStyleAsync({ source: fs.readFileSync(commonStylesUrl, 'utf8'), filename: fileURLToPath(commonStylesUrl), id: 'clientarea', preprocessLang: 'less' })
assert.deepEqual(commonStyles.errors, [])
css += commonStyles.code
for (const name of ['FinancePage.vue', 'OrderDetailPage.vue', 'WithdrawalPage.vue', 'TransferPage.vue']) {
    const filename = new URL(name, pageRoot).pathname
    const { descriptor, errors } = parse(fs.readFileSync(new URL(name, pageRoot), 'utf8'), { filename })
    assert.deepEqual(errors, [])
    const script = compileScript(descriptor, { id: name })
    assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename, id: name, compilerOptions: { bindingMetadata: script.bindings } }).errors, [])
    for (const style of descriptor.styles) {
        const result = await compileStyleAsync({ source: style.content, filename, id: 'finance-layout', scoped: style.scoped, preprocessLang: style.lang })
        assert.deepEqual(result.errors, [])
        css += result.code
    }
}
const amount = 'USD123456789012345678901234567890.00'
const name = 'ExampleClientNameWithoutAnySpaces123456789012345678901234567890'
const markup = `
<div class="stage">
    <div class="finance-page">
        <header class="finance-heading"><div><h1>Account balance</h1><p>Available balance</p><strong class="balance-amount">${amount}</strong><span class="balance-total">Total ${amount}</span></div><div class="finance-actions"><button class="arco-btn">Recharge</button><button class="arco-btn">Withdrawal records</button></div></header>
        <div class="finance-panel arco-card"><div class="arco-card-body"><div class="finance-metrics"><span>Frozen balance ${amount}</span><span>Pending refunds ${amount}</span></div><div class="credit-summary"><div><small>Credit limit</small><strong>${amount}</strong></div><div><small>Available credit</small><strong>${amount}</strong></div></div></div></div>
    </div>
    <div class="order-detail-page">
        <header class="detail-heading"><div><a>Back</a><h1>Order details <span>#12345</span></h1></div><button class="arco-btn">Print</button></header>
        <div class="order-spin"><div class="order-document arco-card"><div class="arco-card-body"><div class="order-summary"><h2>${name}</h2><span class="arco-tag">Outstanding</span><button class="arco-btn">Pay now</button></div><div class="order-total">Total<strong>${amount}</strong></div></div></div></div>
    </div>
    <section class="withdrawal-page"><h1>Withdrawal records</h1><div class="arco-card"><div class="arco-card-body">No withdrawals</div></div></section>
    <div class="transfer-page arco-card"><div class="arco-card-body"><h1>You are leaving this site</h1><p>This link opens an external website.</p><p class="destination">https://example.test/${name.repeat(2)}</p><button class="arco-btn">Continue</button></div></div>
</div>`
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
try {
    const page = await browser.newPage()
    const requests = []
    await page.setRequestInterception(true)
    page.on('request', request => { requests.push(request.url()); request.abort() })
    const viewports = [{ width: 1440, height: 900 }, { width: 1024, height: 768 }, { width: 768, height: 667 }, { width: 390, height: 844 }, { width: 360, height: 667 }, { width: 390, height: 568 }, { width: 360, height: 568 }]
    for (const { width, height } of viewports) {
        await page.setViewport({ width, height })
        await page.setContent(`<meta charset="utf-8"><style>${css}body{margin:0;font:14px/1.5 Arial,'Microsoft YaHei',sans-serif}*{box-sizing:border-box}.stage{margin-left:${width > 768 ? 190 : 0}px;padding:${width > 768 ? 20 : 15}px}</style><body class="hezi-clientarea">${markup}</body>`)
        await page.$$eval('.stage,.stage *', nodes => nodes.forEach(node => node.setAttribute('data-v-finance-layout', '')))
        const layout = await page.evaluate(() => ({
            document: document.documentElement.scrollWidth,
            amountSize: getComputedStyle(document.querySelector('.balance-amount')).fontSize,
            headings: [...document.querySelectorAll('h1')].map(node => parseFloat(getComputedStyle(node).fontSize)),
            overflow: [...document.querySelectorAll('.finance-heading,.finance-heading>div,.finance-metrics,.credit-summary,.credit-summary>div,.order-summary,.order-summary h2,.order-total,.transfer-page,.destination')].filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.className),
        }))
        assert.ok(layout.document <= width, `${width}px document overflow: ${layout.document}`)
        assert.deepEqual(layout.overflow, [], `${width}px content overflow`)
        assert.equal(layout.amountSize, '28px')
        assert.ok(layout.headings.every(size => size <= 24))
    }
    await page.setContent(`<meta charset="utf-8"><style>${css}body{font:14px/1.5 Arial,'Microsoft YaHei',sans-serif}*{box-sizing:border-box}</style><body class="hezi-clientarea"><div id="modal-root"></div></body>`)
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.addScriptTag({ content: fs.readFileSync('node_modules/vue/dist/vue.global.prod.js', 'utf8') })
    await page.addScriptTag({ content: fs.readFileSync('node_modules/@arco-design/web-vue/dist/arco-vue.min.js', 'utf8') })
    await page.evaluate(() => {
        const state = { width: Vue.ref(520), mode: Vue.ref('confirm'), clicks: Vue.ref(0) }
        window.financeLayoutState = state
        Vue.createApp({
            __scopeId: 'data-v-finance-layout',
            components: { AModal: ArcoVue.Modal, ASpin: ArcoVue.Spin, AForm: ArcoVue.Form, AFormItem: ArcoVue.FormItem, AInput: ArcoVue.Input, AButton: ArcoVue.Button, ATable: ArcoVue.Table },
            setup: () => ({ ...state, rows: Array.from({ length: 18 }, (_, id) => ({ id, name: `Server ${id}`, amount: 'USD100.00' })), columns: [{ title: 'ID', dataIndex: 'id' }, { title: 'Product', dataIndex: 'name' }, { title: 'Amount', dataIndex: 'amount' }] }),
            template: `<AModal visible :width="width" :title="'Layout '+mode" modal-class="finance-action-dialog" :footer="false"><ASpin class="dialog-spin"><AForm v-if="mode==='form'" layout="vertical"><AFormItem v-for="id in 9" :key="id" :label="'Account field '+id"><AInput :default-value="'Fixture value '+id" /></AFormItem></AForm><ATable v-else-if="mode==='table'" :data="rows" :columns="columns" :scroll="{x:650}" :pagination="false"/><p v-else>Confirm this action?</p></ASpin><div class="modal-actions"><AButton @click="clicks++">Cancel</AButton><AButton type="primary" @click="clicks++">Confirm</AButton></div></AModal>`,
        }).mount('#modal-root')
    })
    await page.waitForSelector('.finance-action-dialog')
    for (const { width, height } of viewports) {
        await page.setViewport({ width, height })
        for (const [mode, cap] of [['confirm', 520], ['form', 640], ['table', 860]]) {
            await page.evaluate(async ({ mode, cap }) => {
                window.financeLayoutState.mode.value = mode
                window.financeLayoutState.width.value = cap
                await Vue.nextTick()
            }, { mode, cap })
            const dimensions = await page.$eval('.finance-action-dialog', node => {
                const rect = node.getBoundingClientRect()
                return { width: rect.width, height: rect.height, top: rect.top, bottom: rect.bottom, viewportWidth: innerWidth, viewportHeight: innerHeight }
            })
            assert.ok(dimensions.width <= Math.min(cap, width - 32) + 1, `${width}x${height} ${mode} width`)
            assert.ok(dimensions.height <= height - 24 + 1, `${width}x${height} ${mode} height`)
            assert.ok(dimensions.top >= -1 && dimensions.bottom <= height + 1, `${width}x${height} ${mode} fits viewport`)
            if (height <= 667 && mode !== 'confirm') {
                assert.ok(await page.$eval('.finance-action-dialog .arco-modal-body', node => node.scrollHeight > node.clientHeight), `${width}x${height} ${mode} long content scrolls inside modal`)
            }
            const confirm = await page.$('.finance-action-dialog .modal-actions button:last-child')
            const beforeClick = await page.evaluate(() => window.financeLayoutState.clicks.value)
            await confirm.scrollIntoView()
            await confirm.click()
            const button = await confirm.evaluate(node => { const rect = node.getBoundingClientRect(); return { top: rect.top, bottom: rect.bottom, viewport: innerHeight } })
            assert.ok(button.top >= 0 && button.bottom <= button.viewport, `${width}x${height} ${mode} button reachable`)
            assert.equal(await page.evaluate(() => window.financeLayoutState.clicks.value), beforeClick + 1)
            assert.ok(button.bottom - button.top >= 28 && button.bottom - button.top <= 36, 'Normal-sized modal actions remain readable')
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}x${height} ${mode} document width`)
        }
    }
    assert.deepEqual(requests, [])
    console.log('PASS finance layout: four SFCs; 1440/1024/768/390/360px; 568/667px short screens; long text; amount 28px, titles <=24px; real Arco modal widths 520/640/860, viewport height and reachable actions; no HTTP requests or Vite fixture.')
} finally { await browser.close() }
