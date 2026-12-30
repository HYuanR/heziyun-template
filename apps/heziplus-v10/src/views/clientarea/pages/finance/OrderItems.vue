<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Table as ATable } from '@arco-design/web-vue'
import { financeOrder } from '../../finance-api.js'
import { financeMoney, orderChargeRows } from '../../finance-model.js'
import messages from '../../finance-locales.js'

const props = defineProps({ orderId: [String, Number], currency: String })
const { t, te, locale } = useI18n({ useScope: 'local', messages })
const items = ref([])
const loading = ref(false)
const error = ref('')
let version = 0
let controller
const columns = computed(() => [{ title: t('description'), slotName: 'description' }, { title: t('amount'), slotName: 'amount', width: 160 }, { title: t('status'), slotName: 'status', width: 120 }])
async function load() {
    const token = ++version
    controller?.abort(); controller = new AbortController()
    loading.value = true; error.value = ''; items.value = []
    try {
        const result = await financeOrder(props.orderId, { signal: controller.signal })
        if (token === version) items.value = orderChargeRows(result.order?.items)
    } catch (failure) { if (token === version && !controller.signal.aborted) error.value = failure.message || t('loadFailed') }
    finally { if (token === version) loading.value = false }
}
watch(() => props.orderId, load, { immediate: true })
onBeforeUnmount(() => { version++; controller?.abort() })
</script>
<template>
    <section class="finance-order-items" :aria-label="t('costDetails')">
        <AAlert v-if="error" type="error">{{ error }}<template #action><AButton size="small" @click="load">{{ t('retry') }}</AButton></template></AAlert>
        <ATable :data="items" :columns="columns" :loading="loading" :pagination="false" :scroll="{ x: 500 }" size="small">
            <template #description="{ record }"><strong v-if="record.product_name">{{ record.product_name }} <small>{{ record.host_name }}</small></strong><div class="item-description">{{ record.description }}</div></template>
            <template #amount="{ record }"><span v-if="!record.split">{{ financeMoney(record.amount, currency, locale) }}</span><small v-if="record.billing_cycle && !record.split"> / {{ record.billing_cycle }}</small></template>
            <template #status="{ record }">{{ record.host_status ? te(record.host_status) ? t(record.host_status) : record.host_status : '—' }}</template>
        </ATable>
    </section>
</template>
<style scoped>
.finance-order-items{min-width:0;padding:8px 0}.finance-order-items :deep(.arco-table-cell){overflow-wrap:anywhere}.item-description{white-space:pre-wrap;overflow-wrap:anywhere}.finance-order-items small{color:var(--color-text-3);font-weight:400}
</style>
