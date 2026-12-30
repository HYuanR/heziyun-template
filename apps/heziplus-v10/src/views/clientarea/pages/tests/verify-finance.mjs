import assert from 'node:assert/strict'
import fs from 'node:fs'
import { computed, h, nextTick, reactive, ref, shallowRef, watch } from 'vue'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'
import * as model from '../../finance-model.js'
import { fromEntries, settlePromises } from '../../../../utils/compat.js'

const base = new URL('../', import.meta.url)
const source = fs.readFileSync(new URL('FinancePage.vue', base), 'utf8')
for (const name of ['FinancePage.vue', 'OrderDetailPage.vue', 'WithdrawalPage.vue', 'AgreementPage.vue', 'TransferPage.vue', 'finance/RechargeDialog.vue', 'finance/OrderItems.vue']) {
    const filename = new URL(name, base).pathname
    const { descriptor, errors } = parse(fs.readFileSync(new URL(name, base), 'utf8'), { filename })
    assert.deepEqual(errors, [])
    const script = compileScript(descriptor, { id: name })
    assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename, id: name, compilerOptions: { bindingMetadata: script.bindings } }).errors, [])
}
assert.equal(model.validFinanceId('23'), true)
for (const value of ['0', '-1', '1.0', 'abc', '', null]) assert.equal(model.validFinanceId(value), false)
globalThis.location = { origin: 'https://example.test' }
assert.equal(model.safeFinanceUrl('javascript:alert(1)'), '')
assert.equal(model.safeFinanceUrl('/terms'), 'https://example.test/terms')
assert.deepEqual(model.financeProofFiles(['https://cdn.example.test/proof%20one.png', { url: '/proof-two.jpg', name: 'Bank proof' }, 'javascript:alert(1)', null]), [{ url: 'https://cdn.example.test/proof%20one.png', name: 'proof one.png' }, { url: 'https://example.test/proof-two.jpg', name: 'Bank proof' }])
assert.deepEqual(model.financeProofFiles(null), [])
assert.deepEqual(model.rechargeReward({ type: 'proportion', recharge_min: '100', recharge_proportion: '10' }, 50, 8), { award: 0, gap: 50, nextAward: 8 })
assert.deepEqual(model.rechargeReward({ type: 'proportion', recharge_min: '100', recharge_proportion: '10' }, 200, 8), { award: 8 })
const gradient = { type: 'gradient', return: [{ amount: '200', award: '30' }, { amount: '100', award: '10' }] }
assert.deepEqual(model.rechargeReward(gradient, 150, 20), { award: 10, gap: 50, nextAward: 20 })
assert.deepEqual(model.rechargeReward(gradient, 250, 20), { award: 20 })
assert.deepEqual(model.rechargeReward(gradient, 50, null), { award: 0, gap: 50, nextAward: 10 })
assert.equal(gradient.return[0].amount, '200', 'reward estimation must not reorder server data')
assert.equal(model.rechargeReward(gradient, 0, 20), null)
const tiedSteps = { type: 'gradient', return: [
    { amount: 20, award: 7 }, { amount: 10, award: 2 }, { amount: 'bad', award: 500 },
    { amount: '10', award: 3 }, { amount: '20', award: 9 },
] }
assert.deepEqual(model.rechargeReward(tiedSteps, 10, null), { award: 3, gap: 10, nextAward: 7 })
assert.equal(model.rechargeReward({ type: 'gradient', return: [{ amount: 'bad' }] }, 10, 20), null)
for (const locale of ['zh-CN', 'en-US', 'zh-HK', 'zh-CN']) {
    const date = new Date(1730000000000)
    const day = { year: 'numeric', month: '2-digit', day: '2-digit' }
    assert.equal(model.financeTime(1730000000, locale, true), new Intl.DateTimeFormat(locale, day).format(date))
    assert.equal(model.financeTime(1730000000, locale), new Intl.DateTimeFormat(locale, { ...day, hour: '2-digit', minute: '2-digit' }).format(date))
    assert.equal(model.financeMoney('1234.5', '¥', locale), '¥' + new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(1234.5))
}
assert.equal(model.financeTime(0), '—')
assert.equal(model.financeMoney('', '¥'), '—')
const rule = { method: [{ id: 2, name: '银行卡' }], min: 10, max: 50 }
const form = { method_id: 2, amount: 20, card_number: '123', account: '', name: 'Test' }
assert.equal(model.withdrawalError(form, rule, 80, true), '')
assert.equal(model.withdrawalError({ ...form, amount: 0 }, rule, 80, true), 'amountRequired')
assert.equal(model.withdrawalError({ ...form, amount: 5 }, rule, 80, true), 'belowMinimum')
assert.equal(model.withdrawalError({ ...form, amount: 60 }, rule, 80, true), 'aboveMaximum')
assert.equal(model.withdrawalError({ ...form, amount: 90 }, rule, 80, true), 'insufficientBalance')
assert.equal(model.withdrawalError({ ...form, card_number: '' }, rule, 80, true), 'cardRequired')
assert.equal(model.withdrawalAccountFields({ no_account: true }, 2), false)
assert.equal(model.withdrawalAccountFields({}, 0), false)

// Hold the actual dialog's import so a slow chunk cannot create or duplicate an order.
const rechargeSource = fs.readFileSync(new URL('finance/RechargeDialog.vue', base), 'utf8')
const rechargeSetup = compileScript(parse(rechargeSource).descriptor, { id: 'recharge-test' }).content
    .replace(/^import[\s\S]*?from ['"][^'"]+['"];?\r?\n/gm, '').replace('export default', 'return')
    .replace("import('@/views/commerce/components/PaymentDialog.vue')", 'loadPayment()')
let resolveChunk, rejectChunk, unmount, imports = 0
const orders = []
const rechargeDeps = {
    ...model, computed, ref, shallowRef, watch, onBeforeUnmount: fn => { unmount = fn },
    useI18n: () => ({ t: key => key, locale: ref('en-US') }), messages: {},
    useClientareaContext: () => ({ commonData: { recharge_open: 1 }, hasAddon: () => false }),
    readClientToken: () => 'fixture',
    loadPayment: () => { imports++; return new Promise((resolve, reject) => { resolveChunk = resolve; rejectChunk = reject }) },
    rechargeBalance: amount => { orders.push(amount); return { id: 72 } },
}
const dialog = new Function(...Object.keys(rechargeDeps), rechargeSetup)(...Object.values(rechargeDeps))
const props = reactive({ visible: false })
const recharge = dialog.setup(props, { expose() {}, emit() {} })
assert.equal(imports, 0)
props.visible = true
await nextTick()
assert.equal(imports, 1)
recharge.amount.value = 30
const slow = recharge.submit()
await recharge.submit()
assert.equal(imports, 1)
assert.deepEqual(orders, [])
rejectChunk(new Error('Payment chunk unavailable'))
await slow
assert.deepEqual(orders, [])
assert.equal(recharge.error.value, 'loadFailed')
const retry = recharge.submit()
assert.equal(imports, 2)
resolveChunk({ default: {} })
await retry
assert.deepEqual(orders, [30])
assert.equal(recharge.orderId.value, 72)
assert.equal(recharge.paymentVisible.value, true)
const leaving = dialog.setup(props, { expose() {}, emit() {} })
leaving.amount.value = 40
const abandoned = leaving.submit()
unmount()
resolveChunk({ default: {} })
await abandoned
assert.deepEqual(orders, [30], 'Leaving the page while loading must not create an order')

const { descriptor } = parse(source)
const compiled = compileScript(descriptor, { id: 'finance-test' }).content
    .replace(/^import[\s\S]*?from ['"][^'"]+['"];?\r?\n/gm, '').replace('export default', 'return')
const copy = value => JSON.parse(JSON.stringify(value))
function scenario({ permissions = 'all', addons = [], requests = {}, search = '' } = {}) {
    const calls = []
    const context = reactive({ commonData: { currency_prefix: '$' }, addons, permissionsLoaded: true, addonsLoaded: true, can: rule => permissions === 'all' || permissions.includes(rule), hasAddon: name => addons.some(addon => addon.name === name) })
    const api = new Proxy({}, { get: (_, name) => async (...args) => { calls.push({ name, args: copy(args) }); if (requests[name]) return requests[name](...args); if (name === 'financeAccount') return { account: { credit: '100', customfield: { pending_amount: '20' } } }; if (name === 'withdrawalRule') return { ...rule, status: 1 }; if (name === 'financeList') return { list: [], count: 0 }; if (name === 'creditDetail') return { credit_limit: { status: 'Active' } }; if (name === 'prepayCredit') return { order_id: 91 }; return {} } })
    const deps = { ...model, computed, h, nextTick, reactive, ref, onBeforeUnmount() {}, onMounted() {}, watch() {}, useI18n: () => ({ t: key => key, te: () => true, locale: ref('en-US') }), useClientareaContext: () => context, clientHref: (view, params) => view + JSON.stringify(params || {}), api, messages: {}, SlidingTabs: {}, PaymentDialog: {}, RechargeDialog: {}, OrderItems: {}, location: { search, href: `http://127.0.0.1/clientarea.html${search || '?view=finance'}` }, history: { state: null, replaceState() {} }, document: { querySelector: () => null }, AbortController, URL, URLSearchParams, Blob }
    for (const name of ['AAlert', 'AButton', 'ACard', 'ADescriptions', 'ADescriptionsItem', 'AEmpty', 'AForm', 'AFormItem', 'AImage', 'AInput', 'AInputNumber', 'AInputSearch', 'AModal', 'ARadioGroup', 'ARangePicker', 'ASelect', 'ASpin', 'ATable', 'ATableColumn', 'ATag', 'AUpload']) deps[name] = {}
    const component = new Function('fromEntries', 'settlePromises', ...Object.keys(deps), compiled)(fromEntries, settlePromises, ...Object.values(deps))
    return { state: component.setup({}, { expose() {} }), calls, context }
}
const limited = scenario({ permissions: ['TransactionController::list'] })
assert.deepEqual(limited.state.tabs.value.map(tab => tab.value), ['transactions'])
await limited.state.loadList()
assert.equal(limited.calls.length, 0, 'disallowed initial tab must not issue an order request')
limited.state.tab.value = 'transactions'
await limited.state.loadList()
assert.equal(limited.calls[0].args[0], 'transactions')
const finance = scenario({ addons: [{ name: 'IdcsmartWithdraw' }] })
const seal = scenario()
Object.assign(seal.state.form, { company_seal: 'fixture.png', company_seal_url: '/fixture.png' })
seal.state.mutating.value = true; seal.state.removeSeal()
assert.equal(seal.state.form.company_seal, 'fixture.png')
seal.state.mutating.value = false; seal.state.uploadBusy.value = true; seal.state.removeSeal()
assert.equal(seal.state.form.company_seal, 'fixture.png')
seal.state.uploadBusy.value = false; seal.state.removeSeal()
assert.equal(seal.state.form.company_seal, '')
assert.equal(seal.state.form.company_seal_url, '')
for (const [kind, width] of [['delete', 520], ['logistics', 520], ['withdraw', 640], ['part', 640], ['coinUsage', 860], ['availableVouchers', 860]]) {
    finance.state.dialog.kind = kind
    assert.equal(finance.state.dialogWidth.value, width)
}
await finance.state.loadSummary()
assert.equal(finance.state.availableBalance.value, 80)
await finance.state.openDialog('withdraw')
Object.assign(finance.state.form, form)
await finance.state.submitDialog()
assert.equal(finance.calls.filter(call => call.name === 'applyWithdrawal').length, 1)
assert.deepEqual(finance.calls.find(call => call.name === 'applyWithdrawal').args[0], { source: 'credit', notes: '', ...form })
await finance.state.openDialog('withdraw')
Object.assign(finance.state.form, { ...form, amount: 5 })
await finance.state.submitDialog()
assert.equal(finance.state.dialog.error, 'belowMinimum')
assert.equal(finance.calls.filter(call => call.name === 'applyWithdrawal').length, 1)
await finance.state.openDialog('prepay', { amount: 20 })
await finance.state.submitDialog()
assert.equal(finance.state.payment.id, 91)
assert.equal(finance.state.payment.allowCredit, false)
await finance.state.openDialog('creditOrders', { id: 4 }, 2)
assert.equal(finance.calls.findLast(call => call.name === 'creditOrders').args[1].page, 2)
finance.state.dialog.limit = 50
await finance.state.openDialog('creditOrders', { id: 4 })
assert.equal(finance.calls.findLast(call => call.name === 'creditOrders').args[1].limit, 50)
finance.state.rows.value = [{ id: 71, status: 'Outstanding', start_time: 1730000000, end_time: 1740000000, amount: 50 }]
await finance.state.openPrepay()
assert.equal(finance.state.dialog.row.start_time, 1730000000, 'summary prepayment confirmation uses the current billing period')
assert.equal(finance.state.orderLegend.value.length, 7)
assert.equal(finance.state.orderExpandable.value.expandedRowRender({ id: 123, order_item_count: 1 }), null)
assert.equal(finance.state.orderExpandable.value.expandedRowRender({ id: 123, order_item_count: 2 }).props.orderId, 123)
finance.state.dialog.kind = 'coin'
assert.match(finance.state.restrictionRows({ host_ids: [20, 'javascript:bad'], product: [] })[0].links[0].href, /productdetail/)
assert.equal(finance.state.restrictionRows({ host_ids: [], product: [{ id: 30, name: 'Cloud' }] })[0].links[0].href, '/goods.html?id=30')
assert.equal(finance.state.restrictionRows({ host_ids: [], product: [] })[0].value, 'allProducts')
const pendingCoins = scenario({ addons: [{ name: 'Coin' }], requests: { financeList: () => ({ list: [], count: 9 }) } })
await pendingCoins.state.loadSummary()
assert.equal(pendingCoins.state.waitCoinTotal.value, 9)
assert.equal(pendingCoins.state.coinStatuses.value.find(option => option.value === 'wait').label, 'wait (9)')
assert.deepEqual(pendingCoins.calls.find(call => call.name === 'financeList').args, ['waitCoin', { page: 1, limit: 1 }])
const actions = scenario({ addons: [{ name: 'EContract', id: 5 }, { name: 'IdcsmartVoucher' }, { name: 'Coin' }], requests: { contractMail: () => ({ data: { id: 101 } }), financeOrder: () => ({ order: { voucher: ['https://cdn.example.test/proof.pdf'] } }), coinSummary: () => ({ name: 'Coins' }) } })
await actions.state.openDialog('delete', { id: 7 }); await actions.state.submitDialog()
assert.deepEqual(actions.calls.find(call => call.name === 'removeFinanceOrder').args, [7])
actions.state.selected.value = [8, 9]
await actions.state.openDialog('delete'); await actions.state.submitDialog()
assert.deepEqual(actions.calls.find(call => call.name === 'removeFinanceOrders').args, [[8, 9]])
await actions.state.openDialog('cancelContract', { id: 10 }); await actions.state.submitDialog()
assert.deepEqual(actions.calls.find(call => call.name === 'contractCancel').args, [10])
await actions.state.openDialog('mail', { id: 11 }); Object.assign(actions.state.form, { rec_person: 'Test', rec_phone: '123', rec_address: 'Address' }); await actions.state.submitDialog()
assert.deepEqual(actions.calls.find(call => call.name === 'contractMail').args, [{ id: 11, rec_person: 'Test', rec_phone: '123', rec_address: 'Address' }])
assert.equal(actions.state.payment.id, 101, 'contract mailing uses the backend-created payment order')
await actions.state.openDialog('proof', { id: 12 })
assert.equal(actions.state.proofFiles.value[0].name, 'proof.pdf')
actions.state.tab.value = 'transactions'; actions.state.filters.transactions.keywords = 'bank'; actions.state.filters.transactions.page = 3
await actions.state.loadList()
assert.equal(actions.calls.findLast(call => call.name === 'financeList').args[1].page, 3)
assert.equal(actions.calls.findLast(call => call.name === 'financeList').args[1].keywords, 'bank')
actions.state.tab.value = 'balance'; actions.state.dates.value = [1730000000000, 1740000000000]
await actions.state.loadList()
assert.equal(actions.calls.findLast(call => call.name === 'financeList').args[1].start_time, 1730000000)
assert.equal(actions.calls.findLast(call => call.name === 'financeList').args[1].end_time, 1740000000)
let resolveCombine
const duplicate = scenario({ requests: { combineFinanceOrders: () => new Promise(resolve => { resolveCombine = resolve }) } })
duplicate.state.selected.value = [2, 3]
const first = duplicate.state.combine()
await duplicate.state.combine()
assert.equal(duplicate.calls.filter(call => call.name === 'combineFinanceOrders').length, 1)
resolveCombine({ id: 52 }); await first
assert.equal(duplicate.state.payment.id, 52)
let resolvePart
const staleDialog = scenario({ requests: { contractPartInfo: () => new Promise(resolve => { resolvePart = resolve }) } })
const staleRequest = staleDialog.state.openDialog('part')
await staleDialog.state.openDialog('withdraw')
resolvePart({ name: 'Stale contract data' }); await staleRequest
assert.equal(staleDialog.state.form.source, 'credit')
assert.notEqual(staleDialog.state.form.name, 'Stale contract data')
for (const [tab, addon, method, response] of [['coin', 'Coin', 'coinSummary', { name: 'Fixture Coins' }], ['credit', 'CreditLimit', 'creditDetail', { credit_limit: { status: 'Active' } }]]) {
    let resolveSummary
    const deepLink = scenario({ search: `?tab=${tab}`, addons: [{ name: addon }], requests: { [method]: () => new Promise(resolve => { resolveSummary = resolve }) } })
    deepLink.state.reconcileTab()
    assert.equal(deepLink.state.tab.value, tab, 'requested plugin tab is preserved before summary loads')
    const pending = deepLink.state.loadSummary()
    deepLink.state.reconcileTab()
    assert.equal(deepLink.state.tab.value, tab, 'requested plugin tab remains selected during summary load')
    resolveSummary(response); await pending
    deepLink.state.reconcileTab()
    assert.equal(deepLink.state.tab.value, tab)
    assert.equal(deepLink.state.waitingForSummary.value, false)
}
const failedSummary = scenario({ search: '?tab=coin', addons: [{ name: 'Coin' }], requests: { coinSummary: () => { throw new Error('Coin summary unavailable') } } })
await failedSummary.state.loadSummary(); failedSummary.state.reconcileTab()
assert.equal(failedSummary.state.tab.value, 'orders')
assert.equal(failedSummary.state.summaryError.value, 'Coin summary unavailable')
console.log('PASS finance: seven SFCs; permissions; withdrawal rules/payload; duplicate guards; credit repayment and billing period; lazy multi-item expansion; order legend; paid proof URL arrays; Coin count/product links; capped recharge reward estimates; paging/stale requests; plugin deep links; safe links/IDs.')
