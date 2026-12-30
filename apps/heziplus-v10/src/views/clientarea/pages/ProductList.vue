<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Empty as AEmpty, InputSearch as AInputSearch, Message, Modal as AModal, Popover as APopover, Select as ASelect, Switch as ASwitch, Table as ATable, Tag as ATag, Textarea as ATextarea } from '@arco-design/web-vue'
import SlidingTabs from '@/views/clientarea/components/SlidingTabs.vue'
import { catalogHref, clientHref, productListReturnHref } from '@/views/clientarea/routes.js'
import { clientRequest, copyText, dateTime, hasAddon, useProductTable } from '../product-api.js'
import ProductRenew from './ProductRenew.vue'
import messages from '../product-locales.js'
const props = defineProps({ permissions: [String, Array], addons: { type: Array, default: () => [] }, commonData: { type: Object, default: () => ({}) }, context: Object })
const { t, locale } = useI18n({ useScope: 'local', messages })
const url = new URLSearchParams(location.search), view = url.get('view') || 'productList'
const cross = view === 'crossModule'
const menuId = url.get('m') || ''
const tab = ref(url.get('tab') || (cross ? 'using' : 'all')), status = ref(url.get('status') || ''), center = ref(''), selection = ref([]), renewVisible = ref(false), notesVisible = ref(false), notes = ref(''), busy = ref(false), actionError = ref(''), autoTarget = ref(null)
const { rows, meta, loading, error, ready, query, load } = useProductTable(cross ? '/home/host' : '/client/host', () => {
    const area = meta.value.data_center?.[center.value] || {}
    return { m: menuId, tab: tab.value === 'all' ? '' : tab.value, status: status.value, country_id: area.country_id, city: area.city, area: area.area }
})
query.keywords = url.get('keywords') || ''
const displayRows = computed(() => rows.value.map(row => {
    const ips = [row.ip || row.dedicate_ip, row.assign_ip].join(',').split(',').map(ip => ip.trim()).filter(Boolean)
    return { ...row, ips: [...new Set(ips)] }
}))
const currency = computed(() => props.commonData.currency_prefix || props.commonData.currency_code || '')
const statuses = ['Unpaid','Pending','Active','Suspended','Deleted','Failed','Grace','Keep']
const colors = { Active:'green', Unpaid:'red', Pending:'blue', Suspended:'orange', Deleted:'gray', Failed:'red', Grace:'gold', Keep:'orange' }
const tabs = computed(() => ['using','expiring','overdue','deleted','all'].map(value => ({ value, label: `${t(value)}${Number(meta.value[`${value}_count`]) > 0 ? ` (${meta.value[`${value}_count`]})` : ''}` })))
const selectedFields = computed(() => {
    const fields = meta.value.select_field
    return cross && Array.isArray(fields) && (menuId || fields.length) ? fields : null
})
const fieldVisible = field => !selectedFields.value || selectedFields.value.includes(field)
const columns = computed(() => [
    { title:'ID',slotName:'id',width:85 },
    fieldVisible('product_name') && { title:t('product'),slotName:'product',width:220 },
    cross && fieldVisible('area') && { title:t('region'),slotName:'region',width:190 },
    fieldVisible('ip') && { title:'IP',slotName:'ip',width:190 },
    cross && fieldVisible('base_info') && { title:t('baseInfo'),slotName:'baseInfo',width:170 },
    cross && fieldVisible('os') && { title:t('os'),slotName:'os',width:120 },
    cross && fieldVisible('billing_cycle') && { title:t('cycle'),dataIndex:'billing_cycle',slotName:'cycle',width:130 },
    cross && selectedFields.value?.includes('renew_amount') && {
        title: meta.value.renew_amount_label || t('renewAmount'), slotName: 'renewAmount', width: 150,
    },
    cross && fieldVisible('is_auto_renew') && hasAddon(props.addons,'IdcsmartRenew') && { title:t('autoRenew'),slotName:'auto',width:110 },
    fieldVisible('active_time') && { title:t('activeTime'),dataIndex:cross?'active_time':'create_time',slotName:'active',width:180,sortable:{sortDirections:['ascend','descend'],sorter:true} },
    fieldVisible('due_time') && { title:t('due'),slotName:'due',dataIndex:'due_time',width:180,sortable:{sortDirections:['ascend','descend'],sorter:true} },
    fieldVisible('status') && { title:t('status'),slotName:'status',width:120 }, fieldVisible('notes') && { title:t('notes'),dataIndex:'client_notes',width:190 },
].filter(Boolean))
const selectionWidth = 40
const rowSelection = { type: 'checkbox', showCheckedAll: true, ...(cross ? { width: selectionWidth } : {}) }
const crossTableStyle = computed(() => cross ? {
    '--cross-table-width': `${columns.value.reduce((width, column) => width + column.width, selectionWidth)}px`,
    '--cross-table-min-width': columns.value.length === 1 ? '0px' : '100%',
} : undefined)
function detailHref(id) {
    return clientHref('productdetail', { id, returnUrl: productListReturnHref(location.href) })
}
function refresh(reset = false) {
    selection.value = []; const current = new URL(location.href)
    for (const [key,value] of Object.entries({ tab:tab.value,status:status.value,keywords:query.keywords })) value ? current.searchParams.set(key,value) : current.searchParams.delete(key)
    history.replaceState(history.state,'',current); load(reset)
}
async function copy(value) { try { await copyText(value); Message.success(t('copied')) } catch { Message.error(t('copyFailed')) } }
async function saveNotes() {
    if (!ready.value || busy.value || !selection.value.length) return false
    busy.value = true; actionError.value = ''
    try { await clientRequest('/host/notes/batch',{ method:'put',data:{ids:selection.value,notes:notes.value} });notesVisible.value=false;refresh();return true }
    catch(failure){actionError.value=failure.message;return false}finally{busy.value=false}
}
async function saveAuto() {
    if (!ready.value || busy.value || !autoTarget.value) return false
    busy.value=true;actionError.value=''
    try { const row=autoTarget.value;await clientRequest(`/host/${encodeURIComponent(row.id)}/renew/auto`,{method:'put',data:{id:row.id,status:Number(row.is_auto_renew)===1?0:1}});autoTarget.value=null;refresh();return true }
    catch(failure){actionError.value=failure.message;return false}finally{busy.value=false}
}
function sort(field,direction) { query.orderby=direction ? field || (cross?'active_time':'create_time') : 'id';query.sort=direction==='ascend'?'asc':'desc';refresh(!cross) }
onMounted(() => refresh())
</script>
<template><section class="products-page ca-panel"><div class="product-heading"><h2>{{ t('products') }}</h2><AButton :href="catalogHref()" type="primary">{{ t('newProduct') }}</AButton></div><SlidingTabs v-model="tab" :options="tabs" @change="refresh(true)" />
    <div class="products-toolbar"><div><AButton type="primary" :disabled="!ready || busy || !selection.length" @click="renewVisible=true">{{ t('batchRenew') }}</AButton><AButton :disabled="!ready || busy || !selection.length" @click="notes='';notesVisible=true;actionError=''">{{ t('batchNotes') }}</AButton><span>{{ t('selected',{count:selection.length}) }}</span></div><div class="products-filters"><ASelect v-if="cross && meta.data_center?.length" v-model="center" allow-clear :placeholder="t('region')" :options="meta.data_center.map((item,index)=>({value:index,label:[item.country_name,item.customfield?.multi_language?.city||item.city,item.customfield?.multi_language?.area||item.area].filter(Boolean).join(' - ')}))" @change="refresh(true)" /><ASelect v-model="status" allow-clear :placeholder="t('status')" :options="statuses.map(value=>({value,label:t(value)}))" @change="refresh(true)" /><AInputSearch v-model="query.keywords" allow-clear :placeholder="t('search')" :input-attrs="{'aria-label':t('search')}" @search="refresh(true)" @clear="refresh(true)" /><AButton :loading="loading" :disabled="busy" @click="refresh()">{{ t('refresh') }}</AButton></div></div>
    <AAlert v-if="error" type="error">{{ error }}<AButton type="text" @click="refresh()">{{ t('retry') }}</AButton></AAlert><AAlert v-if="actionError" type="error">{{ actionError }}</AAlert>
    <ATable v-model:selected-keys="selection" :class="{ 'cross-product-table': cross }" :style="crossTableStyle" :columns="columns" :data="displayRows" row-key="id" :loading="loading" :row-selection="rowSelection" :table-layout-fixed="cross" :scroll="cross ? undefined : { x: 1100 }" :pagination="{current:query.page,pageSize:query.limit,total:Number(meta.count)||0,showTotal:true,showPageSize:true,pageSizeOptions:[20,50,100]}" @page-change="query.page=$event;refresh()" @page-size-change="query.limit=$event;refresh(true)" @sorter-change="sort">
        <template #cycle="{record}">{{ t(record.billing_cycle === 'on_demand' || record.billing_cycle === 'recurring_prepayment_on_demand' ? 'demandFee' : 'monthYear') }}</template>
        <template #renewAmount="{ record }">
            {{ record.renew_amount_display == null || record.renew_amount_display === '' ? '—' : (commonData.currency_prefix || '') + record.renew_amount_display + (commonData.currency_suffix || '') }}
        </template>
        <template #id="{record}"><a :href="detailHref(record.id)">{{ record.id }}</a></template><template #product="{record}"><a :href="detailHref(record.id)"><strong>{{ record.product_name }}</strong><br>{{ record.name }}</a></template><template #region="{record}">{{ [record.country,record.city,record.area].filter(Boolean).join(' - ') || '—' }}</template>
        <template #ip="{record}">
            <div v-if="record.status !== 'Deleted' && record.ips.length">
                {{ record.ips[0] }}
                <APopover v-if="record.ips.length > 1" trigger="click">
                    <AButton type="text" size="mini" :aria-label="t('ips')">({{ record.ips.length }})</AButton>
                    <template #content><div v-for="ip in record.ips" :key="ip">
                        {{ ip }} <AButton type="text" size="mini" @click="copy(ip)">{{ t('copy') }}</AButton>
                    </div></template>
                </APopover>
                <AButton type="text" size="mini" @click="copy(record.ips.join('\n'))">{{ t('copy') }}</AButton>
                <div class="product-secondary">{{ record.ips.slice(1).join(', ') }}</div>
            </div><span v-else>—</span>
        </template>
        <template #auto="{record}"><ASwitch v-if="record.status==='Active'" :model-value="Number(record.is_auto_renew)===1" :disabled="!ready||busy" @change="autoTarget=record" /><span v-else>—</span></template><template #baseInfo="{record}">{{ Number(record.show_base_info)===1 ? record.base_info || '—' : '—' }}</template><template #os="{record}"><span class="product-os" :title="record.image_name"><img v-if="/^[a-zA-Z0-9_-]+$/.test(record.image_icon || '')" :src="`/plugins/server/mf_cloud/template/clientarea/pc/default/img/mf_cloud/${record.image_icon}.svg`" :alt="record.image_name || t('os')" width="20" height="20" /><span v-else>{{ record.image_name || '—' }}</span></span></template><template #active="{record}">{{ dateTime(cross?record.active_time:record.create_time,locale) }}</template><template #due="{record}">{{ dateTime(record.due_time,locale) }}</template><template #status="{record}"><ATag :color="colors[record.status]||'gray'">{{ statuses.includes(record.status)?t(record.status):record.status }}</ATag></template><template #empty><AEmpty :description="t('empty')" /></template>
    </ATable>
    <ProductRenew v-model:visible="renewVisible" :ids="selection" :addons="addons" :currency="currency" @success="refresh()" />
    <AModal v-model:visible="notesVisible" :title="t('batchNotes')" :ok-text="t('save')" :cancel-text="t('cancel')" :ok-loading="busy" :on-before-ok="saveNotes" :mask-closable="false"><ATextarea v-model="notes" :auto-size="{minRows:4,maxRows:10}" :placeholder="t('notes')" /><AAlert v-if="actionError" type="error">{{ actionError }}</AAlert></AModal>
    <AModal :visible="Boolean(autoTarget)" :title="t('autoRenew')" :ok-text="t('save')" :cancel-text="t('cancel')" :ok-loading="busy" :on-before-ok="saveAuto" @cancel="!busy&&(autoTarget=null)">{{ t('confirmAutoRenew',{action:t(Number(autoTarget?.is_auto_renew)===1?'turnOff':'turnOn')}) }}</AModal>
</section></template>
<style scoped>
.cross-product-table :deep(.arco-table-content > .arco-table-element) {
    width: var(--cross-table-width);
    min-width: var(--cross-table-min-width);
}
.products-page{padding:24px;background:#fff;border:1px solid #e5e8ef;border-radius:6px}.product-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:22px}.product-heading h2{margin:0;font-size:22px}.products-toolbar{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;margin:24px 0}.products-toolbar>div{display:flex;align-items:center;flex-wrap:wrap;gap:10px}.products-toolbar>div>span,.product-secondary{color:#86909c;font-size:12.5px}.products-filters{justify-content:flex-end;flex:1}.products-filters :deep(.arco-select){width:150px}.products-filters :deep(.arco-input-search){width:240px}:deep(textarea){resize:none}@media(max-width:1000px){.products-toolbar{flex-direction:column}.products-filters{width:100%;justify-content:flex-start}}@media(max-width:768px){.products-page{padding:16px}.products-filters :deep(.arco-input-search){width:100%}.products-filters :deep(.arco-select){flex:1;min-width:120px}}
</style>
