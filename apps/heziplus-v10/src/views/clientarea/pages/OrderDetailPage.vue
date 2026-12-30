<script setup>
import { settlePromises } from '@/utils/compat.js'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Card as ACard, Descriptions as ADescriptions, DescriptionsItem as ADescriptionsItem, Empty as AEmpty, Spin as ASpin, Table as ATable, Tag as ATag } from '@arco-design/web-vue'
import PaymentDialog from '@/views/commerce/components/PaymentDialog.vue'
import { useClientareaContext } from '../context.js'
import { clientHref } from '../routes.js'
import { financeOrder, financeTransactions } from '../finance-api.js'
import { financeMoney, financeTime, validFinanceId, orderChargeRows } from '../finance-model.js'
import messages from '../finance-locales.js'

const context = useClientareaContext()
const { t, te, locale } = useI18n({ useScope: 'local', messages })
const ids = new URLSearchParams(location.search).getAll('id')
const id = ids.length === 1 && validFinanceId(ids[0]) ? ids[0] : ''
const loading = ref(false)
const error = ref('')
const transactionError = ref('')
const order = ref(null)
const fields = ref([])
const transactions = ref([])
const paymentVisible = ref(false)
let version = 0
const allowed = computed(() => context.can('OrderController::index') || context.can('OrderController::read'))
const currency = computed(() => context.commonData?.currency_prefix || context.commonData?.currency_code || '')
const columns = computed(() => [{ title: t('description'), slotName: 'description' }, { title: t('amount'), slotName: 'amount', width: 150 }])
const costRows = computed(() => orderChargeRows(order.value?.items))
const transactionColumns = computed(() => [{ title: t('created'), slotName: 'date', width: 170 }, { title: t('product'), dataIndex: 'product_name', width: 170 }, { title: t('host'), dataIndex: 'host_name', width: 150 }, { title: t('recordDetails'), dataIndex: 'description' }, { title: t('amount'), slotName: 'amount', width: 130 }])
const money = value => financeMoney(value, currency.value, locale.value)
const time = value => financeTime(value, locale.value)
const status = value => te(value) ? t(value) : value
async function load() {
    if (!id || !allowed.value) return
    const token = ++version
    loading.value = true; error.value = ''; transactionError.value = ''
    const results = await settlePromises([financeOrder(id), financeTransactions(id)])
    if (token !== version) return
    if (results[0].status === 'fulfilled') { order.value = results[0].value.order; fields.value = results[0].value.self_defined_field || [] } else error.value = results[0].reason.message || t('loadFailed')
    if (results[1].status === 'fulfilled') transactions.value = results[1].value.list || []; else transactionError.value = results[1].reason.message || t('loadFailed')
    loading.value = false
}
function print() { document.body.classList.add('clientarea-print-order'); try { window.print() } finally { document.body.classList.remove('clientarea-print-order') } }
function paymentDone() { paymentVisible.value = false; load() }
watch(allowed, ready => { if (ready) load() }, { immediate: true })
onBeforeUnmount(() => { version++ })
</script>
<template>
    <div class="order-detail-page">
        <header class="detail-heading"><div><a class="order-back-link" :href="clientHref('finance')">← {{ t('back') }}</a><h1>{{ t('orderDetail') }} <span v-if="id">#{{ id }}</span></h1></div><AButton v-if="order" @click="print">{{ t('print') }}</AButton></header>
        <AAlert v-if="!id" type="error">{{ t('invalidId') }}</AAlert><AEmpty v-else-if="!allowed" :description="t('noPermission')" />
        <AAlert v-if="error" type="error">{{ error }}<template #action><AButton @click="load">{{ t('retry') }}</AButton></template></AAlert>
        <ASpin :loading="loading" class="order-spin">
            <ACard v-if="order" class="order-document" :bordered="false">
                <div class="order-summary"><h2>{{ order.client_name || t('client') }}</h2><ATag :color="order.status === 'Paid' ? 'green' : order.status === 'Unpaid' ? 'red' : 'gray'">{{ status(order.status) }}</ATag><AButton v-if="order.status === 'Unpaid'" class="no-print" type="primary" @click="paymentVisible = true">{{ t('pay') }}</AButton></div>
                <ADescriptions :column="{ xs: 1, sm: 2 }"><ADescriptionsItem :label="t('orderId')">{{ order.id }}</ADescriptionsItem><ADescriptionsItem :label="t('created')">{{ time(order.create_time) }}</ADescriptionsItem><ADescriptionsItem v-if="order.pay_time" :label="t('paidAt')">{{ time(order.pay_time) }}</ADescriptionsItem><ADescriptionsItem v-if="order.status !== 'Unpaid' && order.gateway" :label="t('method')">{{ order.gateway_sign === 'credit' ? t('balancePayment') : order.gateway }}<span v-if="Number(order.credit) > 0 && order.gateway_sign !== 'credit'"> + {{ money(order.credit) }}</span></ADescriptionsItem><ADescriptionsItem v-for="field in fields" :key="field.id" :label="field.field_name">{{ field.value || '—' }}</ADescriptionsItem></ADescriptions>
                <h2 class="section-title">{{ t('costDetails') }}</h2>
                <ATable :columns="columns" :data="costRows" :pagination="false" :bordered="{ cell: true }"><template #description="{ record }"><strong v-if="record.product_name && record.product_name !== record.description">{{ record.product_name }} <small>{{ record.host_name }}</small></strong><div class="description">{{ record.description }}</div></template><template #amount="{ record }"><span v-if="!record.split">{{ money(record.amount) }}</span></template></ATable>
                <div class="order-total">{{ t('total') }} <strong>{{ money(order.amount) }}</strong></div>
                <h2 class="section-title">{{ t('recordDetails') }}</h2><AAlert v-if="transactionError" type="error">{{ transactionError }}<template #action><AButton @click="load">{{ t('retry') }}</AButton></template></AAlert>
                <ATable :columns="transactionColumns" :data="transactions" :pagination="false" :scroll="{ x: 760 }"><template #date="{ record }">{{ time(record.create_time) }}</template><template #amount="{ record }">{{ money(record.amount) }}</template></ATable>
            </ACard>
        </ASpin>
        <PaymentDialog v-if="id && order" v-model:visible="paymentVisible" :order-id="id" :amount="order.amount" @success="paymentDone" @cancel="paymentDone" />
    </div>
</template>
<style scoped lang="less">
.order-detail-page{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;min-width:0}.detail-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;overflow-wrap:anywhere}.detail-heading>div{min-width:0}.detail-heading h1{font-size:24px;margin:12px 0 0}.detail-heading h1 span{font-weight:400;color:var(--color-text-3)}a{color:rgb(var(--primary-6));text-decoration:none}a:hover,a:focus-visible{text-decoration:none}.order-spin{display:block;min-height:240px;min-width:0}.order-document{border-radius:16px;min-width:0}.order-document :deep(.arco-card-body){padding:24px}.order-document :deep(.arco-table-cell),.order-document :deep(.arco-descriptions-item-value){overflow-wrap:anywhere}.order-summary{display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin-bottom:20px}.order-summary h2{font-size:20px;margin:0;margin-right:auto;min-width:0;max-width:100%;overflow-wrap:anywhere}.section-title{font-size:17px;margin:24px 0 16px}.description{white-space:pre-wrap;overflow-wrap:anywhere}.order-document small{font-weight:400;color:var(--color-text-3)}.order-total{text-align:right;padding:18px 12px;border-bottom:1px solid var(--color-border-2);overflow-wrap:anywhere}.order-total strong{font-size:24px;color:rgb(var(--primary-6));margin-left:28px;font-variant-numeric:tabular-nums}
@media(max-width:640px){.detail-heading{align-items:flex-start;flex-direction:column}.order-document :deep(.arco-card-body){padding:18px}.order-summary h2{font-size:18px}.detail-heading h1{font-size:22px}}
.order-back-link{background-color:transparent}.order-back-link:hover,.order-back-link:focus-visible{background-color:var(--client-hover-bg,#f8f9fc);filter:none}.order-document :deep(.arco-table-td){transition:background-color 160ms ease}.order-document :deep(.arco-table-hover:not(.arco-table-dragging) .arco-table-tr:not(.arco-table-tr-empty):not(.arco-table-tr-summary):hover .arco-table-td:not(.arco-table-col-fixed-left):not(.arco-table-col-fixed-right)){background-color:#f8faff}
@media print{:global(body.clientarea-print-order *){visibility:hidden}.order-document,.order-document :deep(*){visibility:visible}.order-document{position:absolute;left:0;top:0;width:100%;box-shadow:none}.no-print{display:none}.order-document :deep(.arco-table-container){overflow:visible!important}.order-document :deep(.arco-table){font-size:10px}.order-document :deep(.arco-card-body){padding:0}}
</style>
