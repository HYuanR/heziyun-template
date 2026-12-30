<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Empty as AEmpty, Input as AInput, Message, Modal as AModal, Select as ASelect, Table as ATable } from '@arco-design/web-vue'
import { clientHref, navigateClient } from '@/views/clientarea/routes.js'
import { fromEntries } from '@/utils/compat.js'
import { clientRequest, hasAddon } from '../product-api.js'
import messages from '../product-locales.js'
const props = defineProps({ visible: Boolean, ids: { type: Array, default: () => [] }, addons: { type: Array, default: () => [] }, currency: { type: String, default: '' } })
const emit = defineEmits(['update:visible','success'])
const { t } = useI18n({ useScope: 'local', messages })
const rows = ref([]), loading = ref(false), busy = ref(false), error = ref(''), promo = ref(''), appliedPromo = ref(''), selectedCycles = ref({})
const selectionKey = computed(() => JSON.stringify(props.ids)), quotedSelection = ref('')
let controller, generation = 0
const currentCycle = row => row.billing_cycles?.[selectedCycles.value[row.id] ?? 0]
const cycleCodes = ref({})
function discounts(row) {
    const cycle = currentCycle(row)
    return [
        ['levelOff', cycle?.client_level_discount],
        ['activityOff', cycle?.price_event_promotion_discount],
        ['codeOff', cycle?.promo_code_discount],
    ].filter(([, amount]) => Number(amount) > 0)
}
function changeCycle(row, index) {
    if (busy.value || loading.value || !row.billing_cycles?.[index]?.billing_cycle) return
    cycleCodes.value[row.id] = row.billing_cycles[index].billing_cycle
    quote()
}
const valid = computed(() => quotedSelection.value === selectionKey.value && rows.value.length > 0 && rows.value.every(row => {
    const cycle = currentCycle(row)
    return cycle?.billing_cycle && cycle.price != null && cycle.price !== '' && Number.isFinite(Number(cycle.price)) && Number(cycle.price) >= 0
}))
const total = computed(() => valid.value ? rows.value.reduce((sum,row) => sum + Number(currentCycle(row).price), 0).toFixed(2) : '—')
const columns = computed(() => [{ title: 'ID', dataIndex: 'id', width: 85 }, { title: t('product'), dataIndex: 'product_name' }, { title: t('cycle'), slotName: 'cycle', width: 250 }, { title: t('total'), slotName: 'price', width: 130 }])
async function quote(code = appliedPromo.value) {
    if (!props.visible || busy.value) return
    const own = ++generation
    const requestedSelection = selectionKey.value, ids = [...props.ids]
    controller?.abort(); controller = new AbortController()
    loading.value = true; error.value = ''; rows.value = []; quotedSelection.value = ''
    try {
        const data = await clientRequest('/host/renew/batch', {
            params: { ids, 'customfield[promo_code]': code, billing_cycles: { ...cycleCodes.value } },
            signal: controller.signal,
        })
        if (own !== generation || selectionKey.value !== requestedSelection) return
        const requestedIds = new Set(ids.map(String))
        if (!Array.isArray(data.list) || !data.list.every(row => row && requestedIds.delete(String(row.id)))) throw new Error(t('failed'))
        rows.value = data.list
        for (const row of rows.value) {
            const cycleCode = cycleCodes.value[row.id]
            const index = cycleCode ? row.billing_cycles?.findIndex(cycle => cycle.billing_cycle === cycleCode) : row.select_cycles ?? 0
            if (cycleCode && !row.billing_cycles?.[index]) {
                delete cycleCodes.value[row.id]
                throw new Error(t('renewUnavailable'))
            }
            selectedCycles.value[row.id] = row.billing_cycles?.[index] ? Number(index) : 0
        }
        quotedSelection.value = requestedSelection
        if (!valid.value) throw new Error(t('renewUnavailable'))
        cycleCodes.value = fromEntries(rows.value.map(row => [row.id, currentCycle(row).billing_cycle]))
        const cycles = rows.value.map(currentCycle)
        if (code && !cycles.some(cycle => Number(cycle.manual_promo_code_success) === 1)) {
            appliedPromo.value = ''
            Message.warning(t('renewPromoRejected'))
            return quote('')
        }
        appliedPromo.value = code
        if (code && cycles.some(cycle => Number(cycle.promo_code_exclude_client_level) === 1)) Message.info(t('renewPromoExclusive'))
    } catch (failure) { if (own === generation && !controller.signal.aborted) error.value = failure.message }
    finally { if (own === generation) loading.value = false }
}
async function submit() {
    if (!props.visible || busy.value || loading.value || error.value || !valid.value) return false
    const own = generation
    busy.value = true; error.value = ''
    try {
        const data = await clientRequest('/host/renew/batch', { method: 'post', data: {
            ids: rows.value.map(row => row.id), billing_cycles: cycleCodes.value,
            expected_amount: total.value, customfield: { promo_code: appliedPromo.value },
        } })
        if (own !== generation) return false
        emit('update:visible',false); emit('success')
        const orderId = data.order_id || data.id
        if (orderId) navigateClient(clientHref('orderDetail',{ id: orderId }))
        return true
    } catch (failure) {
        if (own !== generation) return false
        if (failure.body?.data?.reason === 'quote_changed') {
            Message.warning(failure.message)
            busy.value = false
            await quote()
        } else error.value = failure.message
        return false
    }
    finally { busy.value = false }
}
watch([() => props.visible, selectionKey], ([visible]) => {
    if (visible) {
        promo.value = ''; appliedPromo.value = ''; selectedCycles.value = {}; cycleCodes.value = {}; quote('')
    } else {
        generation++; controller?.abort(); quotedSelection.value = ''; rows.value = []
    }
}, { immediate: true })
onBeforeUnmount(() => { generation++; controller?.abort() })
</script>
<template><AModal :visible="visible" :title="t('batchRenew')" :ok-text="t('renew')" :cancel-text="t('cancel')" :ok-loading="busy" :ok-button-props="{ disabled: loading || !valid || Boolean(error) }" :on-before-ok="submit" :closable="!busy" :esc-to-close="!busy" :cancel-button-props="{disabled:busy}" :mask-closable="false" :width="920" :modal-style="{ maxWidth: 'calc(100vw - 24px)' }" @cancel="!busy && emit('update:visible',false)">
    <p>{{ t('renewHint') }}</p><AAlert v-if="error" type="error">{{ error }} <AButton type="text" @click="quote(promo.trim())">{{ t('retry') }}</AButton></AAlert>
    <ATable :columns="columns" :data="rows" :loading="loading" row-key="id" :scroll="{ x: 650 }" :pagination="false">
        <template #cycle="{ record }">
            <ASelect :disabled="busy || loading" :model-value="selectedCycles[record.id] ?? 0" :options="(record.billing_cycles || []).map((cycle,index) => ({value:index,label:`${currency}${cycle.price} / ${cycle.customfield?.multi_language?.billing_cycle || cycle.billing_cycle}`}))" @change="changeCycle(record, $event)" />
        </template>
        <template #price="{ record }">
            {{ currency }}{{ currentCycle(record)?.price ?? '—' }}
            <div v-for="[label, amount] in discounts(record)" :key="label"><small>{{ t(label) }} −{{ currency }}{{ amount }}</small></div>
        </template>
        <template #empty><AEmpty :description="t('empty')" /></template>
    </ATable>
    <div class="renew-footer"><div v-if="hasAddon(addons,'PromoCode')" class="renew-promo"><AInput v-model="promo" allow-clear :placeholder="t('promo')" :input-attrs="{ 'aria-label': t('promo') }" :disabled="busy || loading" :max-length="9" /><AButton :disabled="busy || loading" @click="quote(promo.trim())">{{ t('apply') }}</AButton></div><strong>{{ t('total') }}：{{ loading || error ? '—' : `${currency}${total}` }}</strong></div>
</AModal></template>
<style scoped>.renew-footer{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-top:24px}.renew-promo{display:flex;gap:8px;max-width:320px}.renew-footer strong{color:#0052d9;font-size:22px}@media(max-width:768px){.renew-footer{align-items:stretch;flex-direction:column}.renew-promo{max-width:none}}</style>
