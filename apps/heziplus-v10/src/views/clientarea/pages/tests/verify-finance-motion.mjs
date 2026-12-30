import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parse, compileStyleAsync } from 'vue/compiler-sfc'
import puppeteer from 'puppeteer'
import { transitionFrame } from './motion.mjs'

// Actual source markup, Arco components, and styles; all HTTP requests are blocked.
const pageRoot = new URL('../', import.meta.url)
const finance = fs.readFileSync(new URL('FinancePage.vue', pageRoot), 'utf8')
const order = fs.readFileSync(new URL('OrderDetailPage.vue', pageRoot), 'utf8')
const sealTemplate = finance.match(/<AFormItem v-if="dialog\.kind === 'part'"[\s\S]*?<\/AFormItem>/)?.[0]
const backTemplate = order.match(/<a class="order-back-link"[\s\S]*?<\/a>/)?.[0]
const removeFunction = finance.match(/function removeSeal\(\) {[\s\S]*?\n}/)?.[0]
assert.ok(sealTemplate && backTemplate && removeFunction)
let css = fs.readFileSync('node_modules/@arco-design/web-vue/dist/arco.css', 'utf8')
const commonUrl = new URL('../../styles.less', import.meta.url)
const common = await compileStyleAsync({ source: fs.readFileSync(commonUrl, 'utf8'), filename: fileURLToPath(commonUrl), id: 'common', preprocessLang: 'less' })
assert.deepEqual(common.errors, [])
css += common.code
for (const [name, source] of [['FinancePage.vue', finance], ['OrderDetailPage.vue', order]]) {
    for (const style of parse(source).descriptor.styles) {
        const result = await compileStyleAsync({ source: style.content, filename: fileURLToPath(new URL(name, pageRoot)), id: 'motion', scoped: style.scoped, preprocessLang: style.lang })
        assert.deepEqual(result.errors, [])
        css += result.code
    }
}
const imageUrl = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#eef3ff"/><circle cx="60" cy="60" r="35" fill="none" stroke="#0052d9" stroke-width="4"/></svg>').toString('base64')
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const http = [], errors = []
async function mount(page, { touch = false, reduced = false } = {}) {
    page.setDefaultTimeout(5000)
    await page.setViewport({ width: touch ? 390 : 1024, height: touch ? 568 : 768, isMobile: touch, hasTouch: touch })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }])
    page.on('pageerror', error => errors.push(error.message))
    await page.setRequestInterception(true)
    page.on('request', request => { if (/^https?:/.test(request.url())) { http.push(request.url()); request.abort() } else request.continue() })
    await page.setContent(`<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}body{font:14px/1.5 Arial}*{box-sizing:border-box}#fixture{padding:20px}.order-document{max-width:600px}</style><body class="hezi-clientarea"><div class="clientarea-app"><div id="fixture" class="client-content"></div></div></body>`)
    await page.addScriptTag({ content: fs.readFileSync('node_modules/vue/dist/vue.global.prod.js', 'utf8') })
    await page.addScriptTag({ content: fs.readFileSync('node_modules/@arco-design/web-vue/dist/arco-vue.min.js', 'utf8') })
    await page.evaluate(({ sealTemplate, backTemplate, removeFunction, imageUrl }) => {
        const state = { form: Vue.reactive({ company_seal: 'fixture.svg', company_seal_url: imageUrl }), mutating: Vue.ref(false), uploadBusy: Vue.ref(false), sealDialog: Vue.ref(false), longForm: Vue.ref(false) }
        window.motionFixture = state
        Vue.createApp({
            __scopeId: 'data-v-motion',
            components: { AImage: ArcoVue.Image, AUpload: ArcoVue.Upload, AButton: ArcoVue.Button, ATable: ArcoVue.Table, AModal: ArcoVue.Modal, AForm: ArcoVue.Form, AFormItem: ArcoVue.FormItem, AInput: ArcoVue.Input },
            setup: () => ({ ...state, dialog: { kind: 'part' }, columns: [{ title: 'Product', dataIndex: 'name' }, { title: 'Amount', dataIndex: 'amount' }], rows: [{ id: 1, name: 'Fixture server', amount: 'USD100.00' }], clientHref: () => '#finance', t: key => ({ preview: 'Preview', seal: 'Company seal', removeSeal: 'Remove seal', upload: 'Upload', back: 'Back', sealHint: 'JPG or PNG under 3MB' }[key] || key), safeFinanceUrl: value => value, uploadSeal: () => { throw new Error('Uploads must not run in this offline test') }, removeSeal: new Function('form', 'mutating', 'uploadBusy', `return (${removeFunction})`)(state.form, state.mutating, state.uploadBusy) }),
            template: `<section class="order-detail-page"><header class="detail-heading"><div>${backTemplate}</div></header><div class="order-document"><ATable :data="rows" :columns="columns" :pagination="false" /></div></section><AModal v-model:visible="sealDialog" title="First-party details" :width="640" modal-class="finance-action-dialog" :footer="false" :esc-to-close="false"><AForm layout="vertical"><template v-if="longForm"><AFormItem v-for="id in 8" :key="id" :label="'Account field '+id"><AInput default-value="Fixture value" /></AFormItem></template>${sealTemplate}</AForm></AModal>`,
        }).mount('#fixture')
    }, { sealTemplate, backTemplate, removeFunction, imageUrl })
    await page.waitForSelector('.order-back-link')
}
const opacity = (page, selector) => page.$eval(selector, node => Number(getComputedStyle(node).opacity))
const waitOpacity = (page, selector, value) => page.waitForFunction(({ selector, value }) => Number(getComputedStyle(document.querySelector(selector)).opacity) === value, { timeout: 1500 }, { selector, value })
async function openSeal(page, longForm = false) {
    await page.evaluate(async longForm => { window.motionFixture.longForm.value = longForm; window.motionFixture.sealDialog.value = true; await Vue.nextTick() }, longForm)
    await page.waitForSelector('.finance-seal-mask')
    await page.waitForFunction(() => document.querySelector('.finance-action-dialog').getAnimations().length === 0)
    await page.$eval('.finance-seal-image img', node => node.scrollIntoView({ block: 'center' }))
}
async function closePreview(page) {
    await page.waitForSelector('.arco-image-preview-close-btn', { visible: true })
    await page.click('.arco-image-preview-close-btn')
    await page.waitForSelector('.arco-image-preview-close-btn', { hidden: true })
    await page.waitForSelector('.arco-image-preview-mask', { hidden: true })
}
try {
    const page = await browser.newPage()
    await mount(page)
    await page.mouse.move(0, 0)
    const backLink = '.order-back-link'
    const restingColor = await page.$eval(backLink, node => getComputedStyle(node).backgroundColor)
    const hoverColor = 'rgb(248, 249, 252)'
    const waitColor = color => page.waitForFunction((selector, expected) => getComputedStyle(document.querySelector(selector)).backgroundColor === expected, {}, backLink, color)
    await page.hover(backLink)
    const enterColor = await transitionFrame(page, backLink, 180, 'background-color')
    assert.ok(![restingColor, hoverColor].includes(enterColor.background))
    await waitColor(hoverColor)
    await page.mouse.move(0, 0)
    const leaveColor = await transitionFrame(page, backLink, 180, 'background-color')
    assert.ok(![restingColor, hoverColor].includes(leaveColor.background))
    await waitColor(restingColor)
    await page.hover('.order-document .arco-table-td')
    await page.waitForFunction(() => { const value = getComputedStyle(document.querySelector('.order-document .arco-table-td')).backgroundColor; return value !== 'rgb(255, 255, 255)' && value !== 'rgb(248, 250, 255)' }, { timeout: 1000 })
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.order-document .arco-table-td')).backgroundColor === 'rgb(248, 250, 255)')
    await openSeal(page)
    await page.mouse.move(0, 0)
    await waitOpacity(page, '.finance-seal-mask', 0)
    const before = await page.$eval('.finance-seal-image', node => ({ width: node.offsetWidth, height: node.offsetHeight }))
    await page.hover('.finance-seal-image')
    await page.waitForFunction(() => { const value = Number(getComputedStyle(document.querySelector('.finance-seal-mask')).opacity); return value > 0 && value < 1 }, { timeout: 1000 })
    await waitOpacity(page, '.finance-seal-mask', 1)
    assert.deepEqual(await page.$eval('.finance-seal-image', node => ({ width: node.offsetWidth, height: node.offsetHeight })), before)
    assert.equal(before.width, 120)
    assert.equal(await page.$eval('.finance-seal-mask', node => getComputedStyle(node).pointerEvents), 'none')
    await page.click('.finance-seal-image img')
    await closePreview(page)
    for (const key of ['Enter', 'Space']) {
        await page.focus('.finance-seal-image img')
        await page.keyboard.press(key)
        await closePreview(page)
    }
    for (const busy of ['mutating', 'uploadBusy']) {
        await page.evaluate(async busy => { window.motionFixture[busy].value = true; await Vue.nextTick() }, busy)
        assert.equal(await page.$eval('.finance-seal-image img', node => node.tabIndex), -1)
        assert.equal(await page.$eval('.finance-seal-image img', node => node.getAttribute('aria-disabled')), 'true')
        assert.ok(await page.$$eval('.finance-action-dialog button', nodes => nodes.filter(node => ['Upload', 'Remove seal'].includes(node.textContent.trim())).every(node => node.disabled)))
        await page.$eval('.finance-seal-image img', node => node.click())
        assert.equal(await page.$('.arco-image-preview-close-btn'), null)
        await page.evaluate(async busy => { window.motionFixture[busy].value = false; await Vue.nextTick() }, busy)
    }
    const touch = await browser.newPage()
    await mount(touch, { touch: true })
    await openSeal(touch, true)
    assert.ok(await touch.evaluate(() => matchMedia('(hover:none)').matches))
    await waitOpacity(touch, '.finance-seal-mask', 1)
    assert.ok(await touch.$eval('.finance-action-dialog .arco-modal-body', node => node.scrollHeight > node.clientHeight))
    await touch.tap('.finance-seal-image img')
    await closePreview(touch)
    const remove = (await touch.evaluateHandle(() => [...document.querySelectorAll('.finance-action-dialog button')].find(node => node.textContent.trim() === 'Remove seal'))).asElement()
    assert.ok(remove)
    await remove.scrollIntoView()
    await remove.tap()
    assert.equal(await touch.evaluate(() => window.motionFixture.form.company_seal_url), '')
    await touch.waitForSelector('.finance-seal-image', { hidden: true })
    assert.ok(await touch.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const reduced = await browser.newPage()
    await mount(reduced, { reduced: true })
    for (const selector of ['.order-back-link', '.order-document .arco-table-td']) assert.equal(await reduced.$eval(selector, node => getComputedStyle(node).transitionDuration), '0s')
    await openSeal(reduced)
    assert.equal(await reduced.$eval('.finance-seal-mask', node => getComputedStyle(node).transitionDuration), '0s')
    await reduced.hover('.finance-seal-image')
    await waitOpacity(reduced, '.finance-seal-mask', 1)
    assert.deepEqual(http, [])
    assert.deepEqual(errors, [])
    console.log('PASS finance motion: hover intermediate frames/back/rows/seal 300ms; unchanged image bounds; native preview pointer/Enter/Space/touch; busy guards; 390x568 internal scroll/actions; reduced motion; no HTTP requests.')
} finally { await browser.close() }
