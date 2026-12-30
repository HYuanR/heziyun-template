<script setup>
import { fromEntries, settlePromises } from '@/utils/compat.js'
import { computed, h, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    Alert as AAlert, Button as AButton, Card as ACard, Descriptions as ADescriptions, DescriptionsItem as ADescriptionsItem,
    Empty as AEmpty, Form as AForm, FormItem as AFormItem, Image as AImage, Input as AInput, InputNumber as AInputNumber,
    InputSearch as AInputSearch, Message, Modal as AModal, RadioGroup as ARadioGroup, RangePicker as ARangePicker,
    Select as ASelect, Spin as ASpin, Table as ATable, TableColumn as ATableColumn, Tag as ATag, Upload as AUpload,
} from '@arco-design/web-vue'
import { IconCopy } from '@arco-design/web-vue/es/icon'
import { copyText } from '../product-api.js'
import SlidingTabs from '../components/SlidingTabs.vue'
import PaymentDialog from '@/views/commerce/components/PaymentDialog.vue'
import RechargeDialog from './finance/RechargeDialog.vue'
import OrderItems from './finance/OrderItems.vue'
import { useClientareaContext } from '../context.js'
import { clientHref, migratedHref, navigateClient } from '../routes.js'
import * as api from '../finance-api.js'
import { financeMoney, financeProofFiles, financeTime, orderNames, safeFinanceUrl, validFinanceId, voucherDetails, withdrawalAccountFields, withdrawalError } from '../finance-model.js'
import messages from '../finance-locales.js'

const context = useClientareaContext()
const { t, te, locale } = useI18n({ useScope: 'local', messages })
const query = new URLSearchParams(location.search)
const tabMap = { 1: 'orders', 2: 'transactions', 3: 'balance', 4: 'vouchers', 5: 'contracts', 6: 'credit', 7: 'coin' }
const tab = ref(tabMap[query.get('tab')] || query.get('tab') || 'orders')
const rows = ref([])
const count = ref(0)
const loading = ref(false)
const error = ref('')
const summaryError = ref('')
const summaryReady = ref(false)
const notice = ref('')
const voucherKeywords = ref('')
const account = ref({})
const refund = ref(0)
const coin = ref({})
const credit = ref({})
const certification = ref(null)
const withdrawRule = ref(null)
const selected = ref([])
const coinType = ref('active')
const waitCoinTotal = ref(0)
const dates = ref([])
const rechargeVisible = ref(false)
const mutating = ref(false)
const uploadBusy = ref(false)
const formRef = ref()
const filters = reactive(fromEntries(Object.values(tabMap).map(name => [name, { page: 1, limit: 20, keywords: '', status: '', type: '', orderby: 'id', sort: 'desc' }])))
if (filters[tab.value]) Object.assign(filters[tab.value], { page: Math.max(1, Number(query.get('page')) || 1), keywords: query.get('keywords') || '', status: query.get('order_status') || query.get('status') || '', type: query.get('type') || '' })
const dialog = reactive({ visible: false, kind: '', title: '', row: null, rows: [], count: 0, page: 1, limit: 20, loading: false, error: '', invalidField: '' })
const dialogWidth = computed(() => ['freeze', 'availableVouchers', 'creditOrders', 'coinUsage'].includes(dialog.kind) ? 860 : ['withdraw', 'part', 'mail'].includes(dialog.kind) ? 640 : 520)
const form = reactive({})
const payment = reactive({ visible: false, id: '', amount: '', allowCredit: true })
let requestVersion = 0
let dialogVersion = 0
let controller
let disposed = false
const common = computed(() => context.commonData || {})
const currency = computed(() => common.value.currency_prefix || common.value.currency_code || '')
const proofFiles = computed(() => financeProofFiles(dialog.row?.voucher))
const orderExpandable = computed(() => ({ width: 40, expandedRowRender: record => Number(record.order_item_count) > 1 ? h(OrderItems, { orderId: record.id, currency: currency.value }) : null }))
const availableBalance = computed(() => Math.max(0, Number(account.value.credit || 0) - Number(account.value.customfield?.pending_amount || 0)))
const waitingForSummary = computed(() => {
    const plugin = { coin: 'Coin', credit: 'CreditLimit' }[tab.value]
    return Boolean(plugin && (!context.addonsLoaded && !context.addonsError || !summaryReady.value && context.hasAddon(plugin)))
})
const tabs = computed(() => [
    { value: 'orders', label: t('orders'), enabled: context.can('OrderController::index') },
    { value: 'transactions', label: t('transactions'), enabled: context.can('TransactionController::list') },
    { value: 'balance', label: t('balance'), enabled: context.can('AccountController::creditList') },
    { value: 'vouchers', label: t('vouchers'), enabled: context.hasAddon('IdcsmartVoucher') },
    { value: 'contracts', label: t('contracts'), enabled: context.hasAddon('EContract') },
    { value: 'credit', label: t('credit'), enabled: context.hasAddon('CreditLimit') && Object.keys(credit.value).length > 0 },
    { value: 'coin', label: coin.value.name || t('coin'), enabled: context.hasAddon('Coin') && Boolean(coin.value.name) },
].filter(option => option.enabled))
const listTab = computed(() => tabs.value.some(option => option.value === tab.value) ? tab.value : '')
const activeFilters = computed(() => filters[tab.value] || filters.orders)
const pagination = computed(() => ({ current: activeFilters.value.page, pageSize: activeFilters.value.limit, total: count.value, showTotal: true, showPageSize: true, pageSizeOptions: [20, 50, 100] }))
const statusOptions = computed(() => ['', 'Unpaid', 'Paid', 'Refunded', 'WaitUpload', 'WaitReview', 'ReviewFail'].map(value => ({ value, label: value ? label(value) : t('all') })))
const orderTypes = computed(() => ['', 'new', 'renew', 'on_demand', 'upgrade', 'artificial', 'recharge', 'change_billing_cycle'].map(value => ({ value, label: value ? label(value === 'recharge' ? 'rechargeType' : value) : t('all') })))
const orderLegend = computed(() => orderTypes.value.filter(option => option.value))
const coinStatuses = computed(() => ['active', 'wait', 'used_up', 'expired'].map(value => ({ value, label: `${t(value)}${value === 'wait' && waitCoinTotal.value > 0 ? ` (${waitCoinTotal.value})` : ''}` })))
const balanceTypes = computed(() => ['', 'Recharge', 'Applied', 'Refund', 'Withdraw', 'Artificial', 'Freeze', 'Unfreeze', 'DeveloperWithdraw'].map(value => ({ value, label: value ? label(value) : t('all') })))
const method = computed(() => withdrawRule.value?.method?.find(item => String(item.id) === String(form.method_id)))
const isBank = computed(() => method.value?.name === '银行卡')
const showAccountFields = computed(() => withdrawalAccountFields(method.value, form.method_id))
const firstPartyFields = ['name', 'id_number', 'contact_phone', 'contact_email', 'contact_address']
const fieldLabels = { name: 'name', id_number: 'idNumber', contact_phone: 'phone', contact_email: 'email', contact_address: 'contactAddress', rec_person: 'recipient', rec_phone: 'phone', rec_address: 'address' }
const requiredRules = computed(() => fromEntries([...firstPartyFields, 'rec_person', 'rec_phone', 'rec_address'].map(field => [field, [{ required: true, message: t('required') }]])))
const columns = computed(() => {
    const col = (key, slotName, width) => ({ title: t(key), dataIndex: key, slotName, ...(width ? { width } : {}) })
    if (tab.value === 'orders') return [{ title: 'ID', slotName: 'order', width: 95 }, col('product', 'products', 240), col('amount', 'amount', 140), col('created', 'time', 170), col('status', 'status', 140), col('method', 'gateway', 160), col('actions', 'actions', 200)]
    if (tab.value === 'transactions') return [{ title: 'ID', dataIndex: 'id', width: 85 }, col('orderId', 'order', 100), col('type', 'type', 120), col('amount', 'amount', 130), col('created', 'time', 170), col('method', 'gateway', 140), col('number', 'number', 220)]
    if (tab.value === 'balance') return [{ title: 'ID', dataIndex: 'id', width: 85 }, col('type', 'type', 130), col('amount', 'amount', 140), col('created', 'time', 170), { title: t('note'), dataIndex: 'notes' }]
    if (tab.value === 'vouchers') return [{ title: 'ID', dataIndex: 'id', width: 85 }, col('vouchers', 'voucherCode', 180), col('amount', 'voucherAmount', 140), { title: t('minSpend'), slotName: 'minimum', width: 130 }, col('validFrom', 'validity', 230), col('status', 'status', 120), col('actions', 'actions', 140)]
    if (tab.value === 'contracts') return [{ title: t('contractNumber'), dataIndex: 'id', width: 130 }, col('product', 'contractProducts', 300), col('status', 'status', 140), { title: t('reason'), dataIndex: 'reason', width: 180 }, col('actions', 'actions', 280)]
    if (tab.value === 'credit') return [col('period', 'period', 240), col('amount', 'amount', 140), col('status', 'status', 130), col('actions', 'actions', 240)]
    return [{ title: 'ID', dataIndex: 'id', width: 85 }, { title: coin.value.name || t('coin'), dataIndex: 'name', width: 200 }, col('remaining', 'coinAmount', 140), col('validFrom', 'validity', 230), col('actions', 'actions', 200)]
})
function label(value) { return value === 'combine' ? t('combineType') : value === 'recharge' ? t('rechargeType') : te(value) ? t(value) : value || '—' }
function money(value) { return financeMoney(value, currency.value, locale.value) }
function time(value, dateOnly = false) { return financeTime(value, locale.value, dateOnly) }
function validityTime(value) { return value === 0 || value === '0' ? t('longTerm') : time(value, true) }
function pluginHref(name, page, params = {}) {
    const plugin = context.addons?.find(item => item.name === name)
    if (!plugin?.id) return ''
    const search = new URLSearchParams(params).toString()
    return migratedHref(`/plugin/${encodeURIComponent(plugin.id)}/${page}.htm${search ? `?${search}` : ''}`)
}
function openPayment(row, allowCredit = true) { payment.id = row.id || row.order_id; payment.amount = row.amount ?? ''; payment.allowCredit = allowCredit; payment.visible = Boolean(payment.id) }
async function paymentDone() { payment.visible = false; await settlePromises([loadSummary(), loadList()]) }
function syncUrl() {
    const url = new URL(location.href)
    Object.entries({ tab: tab.value, page: activeFilters.value.page, keywords: activeFilters.value.keywords, status: activeFilters.value.status, type: activeFilters.value.type }).forEach(([key, value]) => value ? url.searchParams.set(key, value) : url.searchParams.delete(key))
    history.replaceState(history.state, '', url)
}
async function loadSummary() {
    summaryReady.value = false; summaryError.value = ''
    const tasks = [api.financeAccount().then(data => { if (!disposed) account.value = data.account || {} })]
    if (context.hasAddon('IdcsmartRefund')) tasks.push(api.refundPending().then(data => { refund.value = data.amount }))
    if (context.hasAddon('IdcsmartWithdraw')) tasks.push(api.withdrawalRule().then(data => { withdrawRule.value = data }))
    if (context.hasAddon('Coin')) {
        tasks.push(api.coinSummary().then(data => { coin.value = data }))
        tasks.push(api.financeList('waitCoin', { page: 1, limit: 1 }).then(data => { waitCoinTotal.value = Number(data.count) || 0 }))
    }
    if (context.hasAddon('CreditLimit')) tasks.push(api.creditDetail().then(data => { credit.value = data.credit_limit || {} }))
    if (context.hasAddon('IdcsmartCertification')) tasks.push(api.financeCertification().then(data => { certification.value = data }))
    const results = await settlePromises(tasks)
    const failed = results.find(result => result.status === 'rejected')
    if (!disposed) { summaryError.value = failed ? failed.reason.message || t('loadFailed') : ''; summaryReady.value = true }
}
async function loadList() {
    const name = listTab.value
    if (!name) return
    const version = ++requestVersion
    controller?.abort(); controller = new AbortController()
    loading.value = true; error.value = ''; syncUrl()
    const params = { ...activeFilters.value }
    if (name === 'balance') { params.start_time = dates.value?.[0] ? Math.floor(Number(dates.value[0]) / 1000) : ''; params.end_time = dates.value?.[1] ? Math.floor(Number(dates.value[1]) / 1000) : '' }
    if (name === 'coin') params.status = coinType.value
    try {
        const result = await api.financeList(name === 'coin' && coinType.value === 'wait' ? 'waitCoin' : name, params, { signal: controller.signal })
        if (disposed || version !== requestVersion || listTab.value !== name) return
        rows.value = (result.list || []).map(row => ({ ...row, disabled: name === 'orders' && ['Paid', 'Refunded'].includes(row.status) }))
        count.value = Number(result.count) || 0
        if (name === 'vouchers') voucherKeywords.value = params.keywords
        if (name === 'coin' && coinType.value === 'wait') waitCoinTotal.value = count.value
        if (!rows.value.length && activeFilters.value.page > 1 && count.value) { activeFilters.value.page = Math.ceil(count.value / activeFilters.value.limit); return loadList() }
    } catch (failure) { if (!disposed && version === requestVersion && !controller.signal.aborted) error.value = failure.message || t('loadFailed') }
    finally { if (!disposed && version === requestVersion) loading.value = false }
}
function search() {
    if (tab.value === 'vouchers') activeFilters.value.keywords = activeFilters.value.keywords.trim()
    activeFilters.value.page = 1; selected.value = []; loadList()
}
async function copyVoucher(code) {
    try { await copyText(code); Message.success(t('voucherCopied')) }
    catch { Message.error(t('voucherCopyFailed')) }
}
function changePage(page) { activeFilters.value.page = page; loadList() }
function changePageSize(size) { activeFilters.value.limit = size; activeFilters.value.page = 1; loadList() }
async function openDialog(kind, row = null, page = 1) {
    const version = ++dialogVersion
    const limit = kind === dialog.kind ? dialog.limit : 20
    Object.assign(dialog, { visible: true, kind, row, rows: [], page, limit, loading: false, error: '', invalidField: '', title: t({ delete: 'deleteTitle', withdraw: 'withdraw', freeze: 'freeze', availableVouchers: 'availableVouchers', voucher: 'rules', coin: 'rules', coinUsage: 'usage', part: 'firstParty', mail: 'mail', cancelContract: 'cancelContract', prepay: 'prepay', creditOrders: 'creditOrders', logistics: 'logistics', proof: 'proof' }[kind] || 'details') })
    Object.keys(form).forEach(key => delete form[key])
    if (kind === 'withdraw') Object.assign(form, { source: 'credit', method_id: withdrawRule.value?.method?.[0]?.id ?? '', amount: undefined, card_number: '', name: '', account: '', notes: '' })
    if (kind === 'mail') Object.assign(form, { id: row.id, rec_person: '', rec_address: '', rec_phone: '' })
    if (!['freeze', 'availableVouchers', 'part', 'creditOrders', 'coinUsage', 'proof'].includes(kind)) return
    dialog.loading = true
    try {
        if (kind === 'part') { const result = await api.contractPartInfo(); if (version === dialogVersion) Object.assign(form, result) }
        else if (kind === 'proof') { const result = await api.financeOrder(row.id); if (version === dialogVersion) dialog.row = result.order }
        else {
            const result = kind === 'creditOrders' ? await api.creditOrders(row.id, { page: dialog.page, limit: dialog.limit }) : kind === 'coinUsage' ? await api.coinUseDetail(row.id) : await api.financeList(kind, { page: dialog.page, limit: dialog.limit })
            if (version !== dialogVersion) return
            dialog.rows = result.list || []; dialog.count = Number(result.count) || 0
        }
    } catch (failure) { if (version === dialogVersion) dialog.error = failure.message || t('loadFailed') } finally { if (version === dialogVersion) dialog.loading = false }
}
function closeDialog() { if (!mutating.value && !uploadBusy.value) { dialogVersion++; dialog.visible = false } }
function openPrepay(row) { return openDialog('prepay', row || rows.value.find(item => item.status === 'Outstanding') || credit.value.account) }
async function submitDialog() {
    if (mutating.value || uploadBusy.value) return
    dialog.error = ''; dialog.invalidField = ''
    if (dialog.kind === 'withdraw') {
        const invalid = withdrawalError(form, withdrawRule.value || {}, availableBalance.value, isBank.value, showAccountFields.value)
        if (invalid) { dialog.error = t(invalid); dialog.invalidField = invalid === 'methodRequired' ? 'method_id' : invalid === 'cardRequired' ? 'card_number' : 'amount'; await nextTick(); document.querySelector('.finance-action-dialog .arco-form-item-error input')?.focus(); return }
    }
    if (['part', 'mail'].includes(dialog.kind) && await formRef.value?.validate()) return
    if (dialog.kind === 'part' && form.company_seal_required && !form.company_seal) { dialog.error = t('required'); return }
    mutating.value = true
    try {
        if (dialog.kind === 'delete') { if (dialog.row) await api.removeFinanceOrder(dialog.row.id); else await api.removeFinanceOrders(selected.value); selected.value = [] }
        if (dialog.kind === 'withdraw') await api.applyWithdrawal({ ...form })
        if (dialog.kind === 'part') await api.saveContractPartInfo({ ...form })
        if (dialog.kind === 'cancelContract') await api.contractCancel(dialog.row.id)
        if (dialog.kind === 'mail') { const result = await api.contractMail({ ...form }); openPayment({ id: result.data?.id || result.id || result.order_id }) }
        if (dialog.kind === 'prepay') { const result = await api.prepayCredit(); openPayment({ id: result.order_id }, false) }
        dialog.visible = false; notice.value = t('success'); await settlePromises([loadSummary(), loadList()])
    } catch (failure) { dialog.error = failure.message || t('operationFailed') } finally { mutating.value = false }
}
async function combine() {
    if (!selected.value.length) { error.value = t('selectRows'); return }
    if (mutating.value) return
    mutating.value = true; error.value = ''
    try { const result = await api.combineFinanceOrders(selected.value); selected.value = []; openPayment({ id: result.id || result.order_id }) } catch (failure) { error.value = failure.message || t('operationFailed') } finally { mutating.value = false }
}
async function claim(row, isCoin = false) {
    if (row.claiming || row.is_get) return
    row.claiming = true
    try { await (isCoin ? api.claimCoin(row.id) : api.claimVoucher(row.id)); notice.value = t('success'); await loadList(); if (dialog.kind === 'availableVouchers') await openDialog('availableVouchers'); if (isCoin) await loadSummary() } catch (failure) { error.value = failure.message || t('operationFailed') } finally { row.claiming = false }
}
async function exportOrders() {
    if (mutating.value) return
    mutating.value = true; error.value = ''
    try { const blob = await api.exportFinanceOrders({ ...filters.orders }); if (!(blob instanceof Blob)) throw new Error(t('operationFailed')); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'orders.xlsx'; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000) } catch (failure) { error.value = failure.message || t('operationFailed') } finally { mutating.value = false }
}
async function openContractFile(row, download = false) {
    const target = window.open('about:blank', '_blank')
    if (target) target.opener = null
    try { const result = await (download ? api.contractDownload(row.id) : api.contractPreview(row.id)); const url = safeFinanceUrl(result.url); if (!url) throw new Error(t('loadFailed')); if (target) target.location.href = url; else location.href = url } catch (failure) { target?.close(); error.value = failure.message || t('operationFailed') }
}
function applyContract() {
    if (context.hasAddon('IdcsmartCertification') && Number(certification.value?.is_certification) !== 1) { error.value = t('verifyFirst'); return }
    const url = pluginHref('EContract', 'applyContract')
    if (url) navigateClient(url)
}
async function uploadSeal(options) {
    const file = options.fileItem.file
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file?.type) || file.size >= 3 * 1024 * 1024) { dialog.error = t('invalidSeal'); options.onError(); return }
    uploadBusy.value = true
    try { const result = await api.uploadContractSeal(file); form.company_seal = result.save_name; form.company_seal_url = result.image_url; options.onSuccess(result) } catch (failure) { dialog.error = failure.message || t('operationFailed'); options.onError() } finally { uploadBusy.value = false }
}
function removeSeal() {
    if (mutating.value || uploadBusy.value) return
    form.company_seal = ''
    form.company_seal_url = ''
}
function contractProducts(row) { return Number(row.base_contract) === 1 ? t('baseContract') : (row.host || []).map(host => [host.product_name, host.name, label(host.status)].filter(Boolean).join(' · ')).join('、') }
function restrictionRows(row) {
    const data = voucherDetails(row)
    const result = Object.entries({ ...(dialog.kind === 'coin' ? {} : { products: data.products, host: data.hosts }), requiredProducts: data.requiredProducts, billingCycles: data.cycles }).filter(([, value]) => value).map(([key, value]) => ({ key, value }))
    if (dialog.kind === 'coin') {
        if (row.host_ids?.length) result.unshift({ key: 'host', links: row.host_ids.filter(validFinanceId).map(id => ({ text: `ID:${id}`, href: clientHref('productdetail', { id }) })) })
        else if (row.product?.length) result.unshift({ key: 'products', links: row.product.filter(product => validFinanceId(product.id)).map(product => ({ text: product.name || `ID:${product.id}`, href: `/goods.html?id=${encodeURIComponent(product.id)}` })) })
        else result.unshift({ key: 'products', value: t('allProducts') })
    }
    for (const [flag, key] of [['certification_can_use', 'certificationRequired'], ['product_only_defence', 'defenceOnly']]) if (Number(row[flag]) === 1) result.push({ key, value: t(key) })
    for (const [flag, key] of [['with_event_promotion_use', 'withEventDenied'], ['with_promo_code_use', 'withPromoDenied'], ['with_client_level_use', 'withLevelDenied'], ['with_voucher_use', 'withVoucherDenied']]) if (row[flag] !== undefined && Number(row[flag]) === 0) result.push({ key, value: t(key) })
    if (row.user_type && te(row.user_type)) result.push({ key: row.user_type, value: t(row.user_type) })
    if (row.onetime) result.push({ key: 'once', value: t('once') })
    const applicable = [['order_available', 'new'], ['renew_available', 'renew'], ['upgrade_available', 'upgrade'], ['demand_available', 'on_demand']].filter(([flag]) => Number(row[flag]) === 1).map(([, key]) => t(key))
    if (applicable.length) result.push({ key: 'availableFor', value: applicable.join('、') })
    if (tab.value === 'vouchers' || dialog.kind === 'voucher') for (const kind of ['renew', 'upgrade']) result.push({ key: kind, value: t(`${kind}${row[`${kind}_use`] ? 'Allowed' : 'Denied'}`) })
    return result
}
function reconcileTab() {
    if (!waitingForSummary.value && !listTab.value) tab.value = tabs.value[0]?.value || ''
}
watch([waitingForSummary, listTab, tabs], reconcileTab, { immediate: true })
watch(listTab, value => {
    selected.value = []
    rows.value = []
    count.value = 0
    if (value) loadList()
    else {
        requestVersion++
        controller?.abort()
        loading.value = false
    }
}, { immediate: true })
watch(coinType, search)
watch(() => dialog.visible, visible => { if (!visible) dialogVersion++ })
watch(() => context.addonsLoaded, ready => { if (ready) loadSummary() })
onMounted(loadSummary)
onBeforeUnmount(() => { disposed = true; requestVersion++; dialogVersion++; controller?.abort() })
</script>

<template>
    <div class="finance-page">
        <header class="finance-heading"><div><h1>{{ t('finance') }}</h1><p>{{ t('availableBalance') }}</p><strong class="balance-amount">{{ money(availableBalance) }}</strong><span class="balance-total">{{ t('balanceTotal') }} {{ money(account.credit) }}</span></div>
            <div class="finance-actions"><AButton v-if="Number(common.recharge_open) === 1" type="primary" @click="rechargeVisible = true">{{ t('recharge') }}</AButton><AButton v-if="context.hasAddon('IdcsmartWithdraw') && Number(withdrawRule?.status) === 1" @click="openDialog('withdraw')">{{ t('withdraw') }}</AButton><AButton v-if="context.hasAddon('IdcsmartWithdraw')" :href="clientHref('withdrawal')">{{ t('withdrawals') }}</AButton></div>
        </header>
        <div class="finance-metrics"><span v-if="Number(account.customfield?.pending_amount)">{{ t('pending') }} {{ money(account.customfield.pending_amount) }}</span><span v-if="Number(refund)">{{ t('pendingRefund') }} {{ money(refund) }}</span><AButton v-if="Number(account.freeze_credit)" type="text" @click="openDialog('freeze')">{{ t('frozen') }} {{ money(account.freeze_credit) }}</AButton><span v-if="coin.name">{{ coin.name }} {{ money(coin.amount ?? coin.leave_amount) }}</span></div>
        <AAlert v-if="error || summaryError" type="error"><span>{{ error || summaryError }}</span><a v-if="error === t('verifyFirst')" :href="pluginHref('IdcsmartCertification', 'authentication_select')">{{ t('attestation') }}</a><template #action><AButton size="small" @click="loadSummary(); loadList()">{{ t('retry') }}</AButton></template></AAlert>
        <AAlert v-if="notice" type="success" closable @close="notice = ''">{{ notice }}</AAlert>
        <ACard :bordered="false" class="finance-panel">
            <SlidingTabs v-if="tabs.length" v-model="tab" :options="tabs" />
            <AEmpty v-else :description="t('noPermission')" />
            <template v-if="tabs.length">
                <section v-if="tab === 'credit'" class="credit-summary">
                    <div><span>{{ t('limit') }}</span><strong>{{ money(credit.credit_limit) }}</strong><ATag>{{ label(credit.status) }}</ATag><small v-if="['Active', 'Suspended'].includes(credit.status) && credit.end_time">{{ t('creditValidUntil') }} {{ time(credit.end_time, true) }}</small></div>
                    <div><span>{{ t('remainingLimit') }}</span><strong>{{ money(credit.remaining_amount) }}</strong></div>
                    <div><span>{{ t('usedAmount') }}</span><strong>{{ money(credit.used) }}</strong></div>
                    <div><span>{{ t('currentDue') }}</span><strong>{{ money(credit.account?.status === 'Repaid' ? 0 : credit.account?.amount) }}</strong><small v-if="credit.account?.repayment_time">{{ t('repaymentTime') }} {{ time(credit.account.repayment_time, true) }}</small></div>
                    <AButton v-if="credit.account?.status === 'Outstanding' && Number(credit.account?.amount) > 0" :disabled="loading" @click="openPrepay()">{{ t('prepay') }}</AButton><AButton v-if="['Disbursed', 'Overdue'].includes(credit.account?.status)" type="primary" @click="openPayment({ id: credit.account.order_id }, false)">{{ t('repay') }}</AButton>
                </section>
                <div class="finance-toolbar">
                    <div class="finance-actions" v-if="tab === 'orders'"><AButton v-if="context.hasAddon('IdcsmartOrderCombine')" :disabled="!selected.length" :loading="mutating" @click="combine">{{ t('combine') }}</AButton><AButton status="danger" :disabled="!selected.length" @click="openDialog('delete')">{{ t('deleteSelected') }}</AButton><AButton v-if="context.hasAddon('ExportExcel')" :loading="mutating" @click="exportOrders">{{ t('export') }}</AButton></div>
                    <div class="finance-actions" v-if="tab === 'contracts'"><AButton @click="openDialog('part')">{{ t('firstParty') }}</AButton><AButton type="primary" @click="applyContract">{{ t('applyContract') }}</AButton></div>
                    <AButton v-if="tab === 'vouchers'" type="primary" @click="openDialog('availableVouchers')">{{ t('availableVouchers') }}</AButton>
                    <ARadioGroup v-if="tab === 'coin'" v-model="coinType" type="button" :options="coinStatuses" />
                    <ASelect v-if="tab === 'orders'" v-model="activeFilters.status" :options="statusOptions" :aria-label="t('status')" @change="search" />
                    <ASelect v-if="tab === 'orders' || tab === 'balance'" v-model="activeFilters.type" :options="tab === 'orders' ? orderTypes : balanceTypes" :aria-label="t('type')" @change="search" />
                    <ARangePicker v-if="tab === 'balance'" v-model="dates" value-format="timestamp" @change="search" />
                    <AInputSearch v-if="tab !== 'coin'" v-model="activeFilters.keywords" allow-clear :placeholder="t(tab === 'vouchers' ? 'voucherSearch' : 'keywords')" :aria-label="t('search')" @press-enter="!$event.isComposing && search()" @search="search" @clear="search" />
                </div>
                <div v-if="tab === 'orders'" class="order-type-legend" :aria-label="t('orderTypeLegend')"><span v-for="type in orderLegend" :key="type.value"><i class="order-type-dot" :class="`order-type-${type.value}`" />{{ type.label }}</span></div>
                <ATable v-model:selected-keys="selected" row-key="id" :data="rows" :columns="columns" :loading="loading || waitingForSummary" :pagination="pagination" :row-selection="tab === 'orders' ? { type: 'checkbox', onlyCurrent: false } : undefined" :expandable="tab === 'orders' ? orderExpandable : undefined" :hide-expand-button-on-empty="true" :scroll="{ x: 900 }" @page-change="changePage" @page-size-change="changePageSize">
                    <template v-if="tab === 'vouchers'" #empty><AEmpty v-if="!loading && !error" :description="t(voucherKeywords ? 'noMatchingVouchers' : 'noVouchers')" /></template>
                    <template #voucherCode="{ record }">{{ record.code }} <AButton v-if="record.code" type="text" size="mini" :title="t('copyVoucher')" :aria-label="t('copyVoucher')" @click="copyVoucher(record.code)"><template #icon><IconCopy /></template></AButton></template>
                    <template #order="{ record }"><a v-if="tab === 'orders' || Number(record.order_id) > 0" :href="clientHref('orderDetail', { id: tab === 'orders' ? record.id : record.order_id })">#{{ tab === 'orders' ? record.id : record.order_id }}</a><span v-else>—</span></template>
                    <template #products="{ record }"><i class="order-type-dot" :class="`order-type-${record.type}`" :title="label(record.type)" /><a :href="clientHref('orderDetail', { id: record.id })">{{ orderNames(record) }}</a></template>
                    <template #amount="{ record }">{{ money(record.amount) }}<small v-if="record.billing_cycle"> / {{ record.billing_cycle }}</small></template>
                    <template #time="{ record }">{{ time(record.create_time) }}</template><template #type="{ record }">{{ label(record.type) }}</template>
                    <template #status="{ record }"><ATag :color="['Paid', 'complete', 'Repaid', 'active'].includes(record.status) ? 'green' : ['Unpaid', 'ReviewFail', 'Overdue', 'reject'].includes(record.status) ? 'red' : 'gray'">{{ label(record.status === 'cancel' ? 'contractCancel' : record.status) }}</ATag></template>
                    <template #gateway="{ record }">{{ record.gateway_sign === 'credit' ? t('balancePayment') : record.gateway || '—' }}<small v-if="Number(record.credit) > 0 && record.gateway_sign !== 'credit'"> + {{ money(record.credit) }}</small></template>
                    <template #number="{ record }">{{ record.transaction_number || '—' }}</template><template #voucherAmount="{ record }">{{ money(record.price) }}</template><template #minimum="{ record }">{{ money(record.min_price) }}</template>
                    <template #validity="{ record }">{{ validityTime(record.start_time ?? record.begin_time ?? record.effective_start_time) }} — {{ validityTime(record.end_time ?? record.effective_end_time) }}</template>
                    <template #coinAmount="{ record }">{{ money(coinType === 'wait' ? record.amount : record.leave_amount) }}</template><template #contractProducts="{ record }">{{ contractProducts(record) }}</template><template #period="{ record }">{{ time(record.start_time, true) }} — {{ time(record.end_time, true) }}</template>
                    <template #actions="{ record }"><div class="row-actions">
                        <template v-if="tab === 'orders'"><AButton v-if="record.status === 'Unpaid'" size="small" type="text" @click="openPayment(record)">{{ t('pay') }}</AButton><AButton v-if="['WaitUpload', 'WaitReview', 'ReviewFail'].includes(record.status)" size="small" type="text" @click="openPayment(record)">{{ t('proof') }}</AButton><AButton v-if="record.status === 'Paid' && record.voucher?.length" size="small" type="text" @click="openDialog('proof', record)">{{ t('proof') }}</AButton><AButton v-if="!['Paid', 'Refunded'].includes(record.status)" size="small" type="text" status="danger" @click="openDialog('delete', record)">{{ t('remove') }}</AButton></template>
                        <AButton v-if="tab === 'vouchers'" type="text" size="small" @click="openDialog('voucher', record)">{{ t('rules') }}</AButton>
                        <template v-if="tab === 'coin'"><AButton type="text" size="small" @click="openDialog('coin', record)">{{ t('rules') }}</AButton><AButton v-if="coinType === 'wait'" type="text" size="small" :loading="record.claiming" @click="claim(record, true)">{{ t('receive') }}</AButton><AButton v-else type="text" size="small" @click="openDialog('coinUsage', record)">{{ t('usage') }}</AButton></template>
                        <template v-if="tab === 'contracts'"><AButton v-if="record.status === 'no_sign'" type="text" size="small" :href="pluginHref('EContract', 'signContract', { id: record.order_id })">{{ t('sign') }}</AButton><AButton v-if="record.status === 'review'" type="text" size="small" :href="pluginHref('EContract', 'contractDetail', { id: record.id })">{{ t('details') }}</AButton><AButton v-if="record.status === 'review'" type="text" size="small" status="danger" @click="openDialog('cancelContract', record)">{{ t('cancelContract') }}</AButton><template v-if="['complete', 'wait_mail'].includes(record.status)"><AButton type="text" size="small" @click="openContractFile(record)">{{ t('preview') }}</AButton><AButton type="text" size="small" @click="openContractFile(record, true)">{{ t('download') }}</AButton></template><AButton v-if="record.status === 'complete' && !record.post_number" type="text" size="small" @click="openDialog('mail', record)">{{ t('mail') }}</AButton><AButton v-if="record.post_number" type="text" size="small" @click="openDialog('logistics', record)">{{ t('logistics') }}</AButton></template>
                        <template v-if="tab === 'credit'"><AButton type="text" size="small" @click="openDialog('creditOrders', record)">{{ t('details') }}</AButton><AButton v-if="record.status === 'Outstanding' && Number(record.amount) > 0" type="text" size="small" @click="openPrepay(record)">{{ t('prepay') }}</AButton><AButton v-if="['Disbursed', 'Overdue'].includes(record.status)" type="text" size="small" @click="openPayment({ id: record.order_id }, false)">{{ t('repay') }}</AButton></template>
                    </div></template>
                </ATable>
            </template>
        </ACard>
        <RechargeDialog v-model:visible="rechargeVisible" @success="paymentDone" />
        <PaymentDialog v-if="payment.id" v-model:visible="payment.visible" :order-id="payment.id" :amount="payment.amount" :allow-credit="payment.allowCredit" @success="paymentDone" @cancel="paymentDone" />
        <AModal v-model:visible="dialog.visible" modal-class="finance-action-dialog" :title="dialog.title" :footer="false" :mask-closable="!mutating && !uploadBusy" :width="dialogWidth" @before-cancel="() => !mutating && !uploadBusy">
            <ASpin :loading="dialog.loading" class="dialog-spin">
                <AAlert v-if="dialog.error && !dialog.invalidField" type="error">{{ dialog.error }}</AAlert>
                <p v-if="dialog.kind === 'delete'">{{ t('deleteHint', { count: dialog.row ? 1 : selected.length }) }}</p><p v-if="dialog.kind === 'cancelContract'">{{ t('cancelContractHint') }}</p>
                <template v-if="dialog.kind === 'prepay'"><p>{{ t('prepayHint') }}</p><ADescriptions :column="1"><ADescriptionsItem :label="t('period')">{{ time(dialog.row?.start_time, true) }} — {{ time(dialog.row?.end_time, true) }}</ADescriptionsItem><ADescriptionsItem :label="t('amount')">{{ money(dialog.row?.amount) }}</ADescriptionsItem></ADescriptions><p>{{ t('prepayExpiry') }}</p></template>
                <p v-if="dialog.kind === 'part'">{{ t('firstPartyHint') }}</p>
                <AForm v-if="['withdraw', 'part', 'mail'].includes(dialog.kind)" ref="formRef" :model="form" :rules="requiredRules" layout="vertical" novalidate>
                    <template v-if="dialog.kind === 'withdraw'">
                        <AFormItem field="method_id" :label="t('withdrawMethod')" :validate-status="dialog.invalidField === 'method_id' ? 'error' : undefined" :help="dialog.invalidField === 'method_id' ? dialog.error : undefined">
                            <ASelect v-model="form.method_id" :options="(withdrawRule?.method || []).map(item => ({ value: item.id, label: item.name }))" />
                        </AFormItem>
                        <template v-if="showAccountFields">
                            <AFormItem :field="isBank ? 'card_number' : 'account'" :label="t(isBank ? 'cardNumber' : 'accountNumber')" :validate-status="dialog.invalidField === 'card_number' ? 'error' : undefined" :help="dialog.invalidField === 'card_number' ? dialog.error : undefined">
                                <AInput v-if="isBank" v-model="form.card_number" /><AInput v-else v-model="form.account" />
                            </AFormItem>
                            <AFormItem field="name" :label="t('accountName')"><AInput v-model="form.name" /></AFormItem>
                        </template>
                        <AFormItem field="amount" :label="t('withdrawAmount')" :validate-status="dialog.invalidField === 'amount' ? 'error' : undefined" :help="dialog.invalidField === 'amount' ? dialog.error : undefined">
                            <AInputNumber v-model="form.amount" :min="0" :precision="2" hide-button />
                            <AButton @click="form.amount = availableBalance">{{ t('withdrawAll') }}</AButton>
                        </AFormItem>
                        <ADescriptions :column="1" :title="t('withdrawRules')">
                            <ADescriptionsItem :label="t('availableBalance')">{{ money(availableBalance) }}</ADescriptionsItem>
                            <ADescriptionsItem :label="t('minAmount')">{{ money(withdrawRule?.min) }}</ADescriptionsItem>
                            <ADescriptionsItem :label="t('maxAmount')">{{ money(withdrawRule?.max) }}</ADescriptionsItem>
                            <ADescriptionsItem :label="t('fee')">{{ withdrawRule?.withdraw_fee_type === 'fixed' ? money(withdrawRule.withdraw_fee) : `${withdrawRule?.percent || 0}%` }}</ADescriptionsItem>
                            <ADescriptionsItem :label="t('minFee')">{{ money(withdrawRule?.percent_min) }}</ADescriptionsItem>
                        </ADescriptions>
                        <p>{{ t('withdrawFeeNotice') }}</p><p>{{ t('withdrawSchedule') }}</p><p>{{ t('withdrawVerification') }}</p>
                    </template>
                    <template v-else><AFormItem v-for="field in dialog.kind === 'part' ? firstPartyFields : ['rec_person', 'rec_address', 'rec_phone']" :key="field" :field="field" :label="t(fieldLabels[field])"><AInput v-model="form[field]" :disabled="mutating" /></AFormItem><AFormItem v-if="dialog.kind === 'part'" :label="t('seal')" :required="Boolean(form.company_seal_required)"><AImage v-if="safeFinanceUrl(form.company_seal_url)" :class="['finance-seal-image', { 'is-busy': mutating || uploadBusy }]" :src="safeFinanceUrl(form.company_seal_url)" width="120" :title="t('preview')" :alt="t('seal')" footer-position="inner" footer-class="finance-seal-mask" :preview="!mutating && !uploadBusy" role="button" :tabindex="mutating || uploadBusy ? -1 : 0" :aria-label="t('preview')" :aria-disabled="mutating || uploadBusy" @keydown.enter.prevent="$event.currentTarget.click()" @keydown.space.prevent="$event.currentTarget.click()" /><AUpload :custom-request="uploadSeal" :show-file-list="false" accept="image/jpeg,image/png" :disabled="uploadBusy || mutating"><template #upload-button><AButton :loading="uploadBusy" :disabled="mutating || uploadBusy">{{ t('upload') }}</AButton></template></AUpload><AButton v-if="form.company_seal" type="text" :disabled="mutating || uploadBusy" @click="removeSeal">{{ t('removeSeal') }}</AButton><small>{{ t('sealHint') }}</small></AFormItem></template>
                </AForm>
                <p v-if="dialog.kind === 'part' && !dialog.loading && !form.is_save">{{ t('firstPartyInitial') }}</p>
                <ADescriptions v-if="['voucher', 'coin'].includes(dialog.kind)" :column="1"><ADescriptionsItem v-for="row in restrictionRows(dialog.row || {})" :key="row.key" :label="label(row.key)"><template v-if="row.links"><template v-for="(link, index) in row.links" :key="link.href"><span v-if="index">、</span><a :href="link.href" target="_blank" rel="noopener">{{ link.text }}</a></template></template><template v-else>{{ row.value }}</template></ADescriptionsItem></ADescriptions>
                <ADescriptions v-if="dialog.kind === 'logistics'" :column="1"><ADescriptionsItem v-for="field in ['rec_person', 'rec_address', 'rec_phone', 'post_number', 'courier_company']" :key="field" :label="t(fieldLabels[field] || (field === 'post_number' ? 'postalCode' : 'courier'))">{{ dialog.row?.[field] || '—' }}</ADescriptionsItem></ADescriptions>
                <div v-if="dialog.kind === 'proof'" class="proof-files"><a v-for="file in proofFiles" :key="file.url" :href="file.url" target="_blank" rel="noopener">{{ file.name }}</a><AEmpty v-if="!dialog.loading && !proofFiles.length && !dialog.error" /></div>
                <div v-if="dialog.kind === 'creditOrders'" class="order-type-legend" :aria-label="t('orderTypeLegend')"><span v-for="type in orderLegend" :key="type.value"><i class="order-type-dot" :class="`order-type-${type.value}`" />{{ type.label }}</span></div>
                <ATable v-if="['freeze', 'availableVouchers', 'creditOrders', 'coinUsage'].includes(dialog.kind)" row-key="id" :data="dialog.rows" :expandable="dialog.kind === 'creditOrders' ? orderExpandable : undefined" :hide-expand-button-on-empty="true" :pagination="['freeze', 'coinUsage'].includes(dialog.kind) ? false : { current: dialog.page, total: dialog.count, showPageSize: dialog.kind === 'creditOrders', pageSize: dialog.limit, pageSizeOptions: [20, 50, 100] }" :scroll="{ x: dialog.kind === 'creditOrders' ? 900 : 650 }" @page-change="page => openDialog(dialog.kind, dialog.row, page)" @page-size-change="size => { dialog.limit = size; openDialog(dialog.kind, dialog.row) }">
                    <template #columns>
                        <ATableColumn title="ID" data-index="id" />
                        <ATableColumn v-if="dialog.kind === 'coinUsage'" :title="t('orderId')">
                            <template #cell="{ record }"><a v-if="Number(record.order_id) > 0" :href="clientHref('orderDetail', { id: record.order_id })">#{{ record.order_id }}</a><span v-else>—</span></template>
                        </ATableColumn>
                        <ATableColumn v-else :title="t(dialog.kind === 'availableVouchers' ? 'vouchers' : 'product')">
                            <template #cell="{ record }"><template v-if="dialog.kind === 'creditOrders'"><i class="order-type-dot" :class="`order-type-${record.type}`" :title="label(record.type)" /><a :href="clientHref('orderDetail', { id: record.id })" :title="record.description">{{ orderNames(record) }}</a></template><span v-else>{{ record.code || record.product_name || record.host_name || '—' }}</span></template>
                        </ATableColumn>
                        <ATableColumn :title="t('amount')"><template #cell="{ record }">{{ money(record.price ?? record.amount) }}</template></ATableColumn>
                        <ATableColumn v-if="dialog.kind === 'coinUsage'" :title="t('remaining')"><template #cell="{ record }">{{ money(record.leave_amount) }}</template></ATableColumn>
                        <ATableColumn :title="t(dialog.kind === 'creditOrders' ? 'paidAt' : 'created')"><template #cell="{ record }">{{ time(dialog.kind === 'creditOrders' ? record.pay_time : record.create_time) }}</template></ATableColumn>
                        <ATableColumn v-if="dialog.kind === 'creditOrders'" :title="t('status')"><template #cell="{ record }">{{ label(record.status || record.host_status) }}</template></ATableColumn>
                        <ATableColumn v-if="dialog.kind === 'creditOrders'" :title="t('method')"><template #cell="{ record }">{{ record.gateway_sign === 'credit' ? t('balancePayment') : record.gateway || '—' }}<small v-if="Number(record.credit) > 0 && record.gateway_sign !== 'credit'"> + {{ money(record.credit) }}</small></template></ATableColumn>
                        <ATableColumn v-if="dialog.kind === 'freeze'" :title="t('note')" data-index="client_notes" />
                        <ATableColumn v-if="dialog.kind === 'availableVouchers'" :title="t('actions')"><template #cell="{ record }"><AButton type="text" :disabled="Boolean(record.is_get)" :loading="record.claiming" @click="claim(record)">{{ record.is_get ? t('received') : t('receive') }}</AButton><AButton type="text" @click="openDialog('voucher', record)">{{ t('rules') }}</AButton></template></ATableColumn>
                    </template>
                </ATable>
            </ASpin>
            <div class="modal-actions"><AButton :disabled="mutating || uploadBusy" @click="closeDialog">{{ t('cancel') }}</AButton><AButton v-if="['withdraw', 'part', 'mail', 'delete', 'cancelContract', 'prepay'].includes(dialog.kind)" type="primary" :status="['delete', 'cancelContract'].includes(dialog.kind) ? 'danger' : undefined" :loading="mutating" :disabled="dialog.loading || uploadBusy" @click="submitDialog">{{ t(dialog.kind === 'delete' ? 'remove' : 'confirm') }}</AButton></div>
        </AModal>
    </div>
</template>

<style scoped lang="less">
.order-type-legend{display:flex;flex-wrap:wrap;gap:8px 18px;margin:0 0 14px;color:var(--color-text-2);font-size:13.5px}.order-type-legend>span{display:inline-flex;align-items:center}.order-type-dot{display:inline-block;flex:none;width:7px;height:7px;margin-right:7px;background:var(--color-text-4);vertical-align:middle}.order-type-new{background:#0058ff}.order-type-renew,.order-type-on_demand{background:#3dd598}.order-type-upgrade,.order-type-change_billing_cycle{background:#f0142f}.order-type-artificial{background:#f99600}.order-type-recharge{background:#9c27b0}
.finance-page{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;min-width:0}.finance-heading{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:24px;background:#fff;border-radius:16px;min-width:0;overflow-wrap:anywhere}.finance-heading>div{min-width:0}.finance-heading h1{margin:0 0 14px;font-size:24px}.finance-heading p{margin:0;color:var(--color-text-3)}.balance-amount{display:inline-block;max-width:100%;margin-top:6px;color:rgb(var(--primary-6));font-size:28px;font-variant-numeric:tabular-nums}.balance-total{margin-left:20px;color:var(--color-text-3)}.finance-actions,.finance-toolbar,.row-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.finance-metrics{display:flex;gap:24px;flex-wrap:wrap;color:var(--color-text-2);overflow-wrap:anywhere}.finance-toolbar{margin:16px 0;justify-content:flex-end}.finance-toolbar>.finance-actions{margin-right:auto}.finance-toolbar :deep(.arco-select-view){width:150px;flex:0 0 150px;max-width:100%}.finance-toolbar>.arco-input-search{width:240px}.finance-toolbar>.arco-picker{max-width:100%}.finance-panel{min-width:0;border-radius:16px}.finance-panel :deep(.arco-card-body){padding:24px}.finance-page :deep(.arco-table-cell){overflow-wrap:anywhere}.row-actions{gap:2px}.row-actions button{padding-inline:6px}.finance-page a:not(.arco-btn){color:rgb(var(--primary-6));text-decoration:none}.credit-summary{display:flex;flex-wrap:wrap;gap:28px;margin-top:24px;padding:22px;background:var(--color-fill-1);border-radius:12px;overflow-wrap:anywhere}.credit-summary>div{display:grid;gap:7px;min-width:0;max-width:100%}.credit-summary strong{font-size:22px;font-variant-numeric:tabular-nums}.credit-summary small{color:var(--color-text-3)}.dialog-spin{display:block;min-height:80px}.modal-actions{display:flex;justify-content:flex-end;gap:12px;margin-top:24px}.proof-files{display:grid;gap:12px}.arco-form-item .arco-btn{margin-left:10px}.arco-form small{display:block;margin-top:10px;color:var(--color-text-3)}
@media(max-width:768px){.finance-heading{align-items:flex-start;flex-direction:column;gap:16px;padding:16px}.balance-total{display:block;margin:8px 0 0}.finance-toolbar{justify-content:flex-start}.finance-toolbar>.arco-input-search{width:100%}.finance-panel :deep(.arco-card-body){padding:16px}.finance-actions{gap:8px}.balance-amount{font-size:28px}.finance-metrics{gap:12px;font-size:13.5px}}
.finance-seal-image :deep(.finance-seal-mask){inset:0;height:100%;padding:0;display:flex;align-items:center;justify-content:center;text-align:center;background:rgba(0,0,0,.5);opacity:0;pointer-events:none;transition:opacity 300ms ease}.finance-seal-image :deep(.arco-image-footer-caption-title){font-size:14.5px}.finance-seal-image:not(.is-busy):hover :deep(.finance-seal-mask),.finance-seal-image:not(.is-busy):focus-within :deep(.finance-seal-mask){opacity:1}@media(hover:none){.finance-seal-image:not(.is-busy) :deep(.finance-seal-mask){opacity:1}}
</style>
