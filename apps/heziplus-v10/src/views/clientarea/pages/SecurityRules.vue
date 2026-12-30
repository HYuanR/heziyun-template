<script setup>
import { settlePromises } from '@/utils/compat.js'
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Checkbox as ACheckbox, CheckboxGroup as ACheckboxGroup, Empty as AEmpty, Form as AForm, FormItem as AFormItem, Input as AInput, InputSearch as AInputSearch, Message, Modal as AModal, Select as ASelect, Table as ATable, Textarea as ATextarea } from '@arco-design/web-vue'
import SlidingTabs from '@/views/clientarea/components/SlidingTabs.vue'
import { clientHref } from '@/views/clientarea/routes.js'
import { clientRequest, dateTime, protocolPorts, useProductTable, validRule } from '../product-api.js'
import messages from '../product-locales.js'
const props = defineProps({ permissions: [String, Array], addons: { type: Array, default: () => [] }, commonData: Object, context: Object })
const { t, locale } = useI18n({ useScope: 'local', messages })
const id = new URLSearchParams(location.search).get('id') || ''
const tab = ref('in'), selection = ref([]), dialog = ref(''), busy = ref(false), formError = ref(''), target = ref(null), available = ref([]), hostsLoading = ref(false), results = ref([])
// Original group_rules.php allows direct entry; API authorization owns access, unlike its gated navigation tab.
const canAccess = computed(() => /^\d+$/.test(id) && (props.context ? props.context.permissionsLoaded : props.permissions === 'all' || Array.isArray(props.permissions) && props.permissions.length > 0))
const { rows, meta, loading, error, ready, query, load } = useProductTable(() => `/security_group/${encodeURIComponent(id)}/${tab.value === 'relation' ? 'host' : 'rule'}`, () => tab.value === 'relation' ? { id } : { id, direction: tab.value })
const form = reactive({ protocol: 'tcp', port: '', ip: '', description: '', hosts: [], presets: [] })
const presets = [['SSH','ssh',22],['RDP','rdp',3389],['Telnet','telnet',23],['ICMP','icmp',0],['HTTP','http',80],['HTTPS','https',443],['MySQL','mysql',3306],['MS SQL','mssql',1433],['PostgreSQL','postgresql',5432],['Oracle','oracle',1521],['Redis','redis',6379]]
const presetGroups = computed(() => [['remoteLogin',0,4],['webServer',4,6],['database',6,11]].map(([key,start,end]) => {
    const items = presets.slice(start,end), count = items.filter(([,protocol]) => form.presets.includes(protocol)).length
    return { key, items, checked: count === items.length, indeterminate: count > 0 && count < items.length }
}))
const protocols = ['all','all_tcp','all_udp','tcp','udp','icmp','ssh','telnet','http','https','mssql','oracle','mysql','rdp','postgresql','redis']
const tabs = computed(() => [{ value: 'in', label: t('inbound') }, { value: 'out', label: t('outbound') }, { value: 'relation', label: t('instances') }])
const columns = computed(() => tab.value === 'relation' ? [
    { title: t('instances'), slotName: 'product' }, { title: 'IP', dataIndex: 'ip' }, { title: t('actions'), slotName: 'actions', width: 130 },
] : [{ title: 'ID', dataIndex: 'id', width: 90 }, { title: t('protocol'), dataIndex: 'protocol', width: 140 }, { title: t('port'), dataIndex: 'port', width: 170 }, { title: t('sourceIp'), dataIndex: 'ip', width: 210 }, { title: t('description'), dataIndex: 'description' }, { title: t('created'), slotName: 'created', width: 190 }, { title: t('actions'), slotName: 'actions', width: 170 }])
const dialogTitle = computed(() => t(dialog.value === 'relation' ? 'link' : dialog.value === 'batch' ? 'batchRules' : dialog.value === 'delete' ? 'confirmDelete' : dialog.value === 'edit' ? 'editRule' : 'addRule'))
function changeProtocol(value) { form.protocol = value; form.port = protocolPorts[value] || '' }
function changePresetGroup(group, checked) {
    const protocols = group.items.map(([,protocol]) => protocol)
    form.presets = checked ? [...new Set([...form.presets,...protocols])] : form.presets.filter(protocol => !protocols.includes(protocol))
}
async function open(mode, row) {
    if (!ready.value || busy.value) return
    dialog.value = mode; target.value = row || null; formError.value = ''
    Object.assign(form, { protocol: row?.protocol || 'tcp', port: String(row?.port ?? ''), ip: row?.ip || (mode === 'batch' ? '0.0.0.0/0' : ''), description: row?.description || '', hosts: [], presets: [] })
    if (mode === 'relation') {
        hostsLoading.value = true
        try { const data = await clientRequest('/host', { params: { status: 'Active', scene: 'security_group', page: 1, limit: 10000 } }); available.value = Array.isArray(data.list) ? data.list : [] }
        catch (failure) { formError.value = failure.message }
        finally { hostsLoading.value = false }
    }
}
async function submit() {
    if (busy.value || !ready.value || !canAccess.value) return false
    const mode = dialog.value
    if (mode !== 'delete' && mode !== 'relation' && !validRule({ ...form, protocol: mode === 'batch' ? 'tcp' : form.protocol, port: mode === 'batch' ? '1' : form.port })) { formError.value = t('invalidRule'); return false }
    if (mode === 'batch' && !form.presets.length) { formError.value = t('choosePorts'); return false }
    if (mode === 'relation' && !form.hosts.length) { formError.value = t('required'); return false }
    busy.value = true; formError.value = ''; results.value = []
    try {
        if (mode === 'delete') {
            const ids = target.value ? [target.value.id] : [...selection.value]
            const settled = await settlePromises(ids.map(ruleId => clientRequest(tab.value === 'relation' ? `/security_group/${id}/host/${encodeURIComponent(ruleId)}` : `/security_group/rule/${encodeURIComponent(ruleId)}`, { method: 'delete' })))
            results.value = settled.flatMap((result, index) => result.status === 'rejected' ? [{ id: ids[index], msg: result.reason.message }] : [])
            if (results.value.length) formError.value = t('partialFailure')
        } else if (mode === 'relation') {
            const data = await clientRequest(`/security_group/${id}/host`, { method: 'post', data: { id, host_id: form.hosts } })
            results.value = Array.isArray(data) ? data : []
        } else if (mode === 'batch') {
            await clientRequest(`/security_group/${id}/rule/batch`, { method: 'post', data: { id, rule: presets.filter(([,protocol]) => form.presets.includes(protocol)).map(([,protocol,port]) => ({ protocol, port, direction: tab.value, ip: form.ip, description: form.description })) } })
        } else {
            const ruleId = mode === 'edit' ? target.value.id : id
            await clientRequest(mode === 'edit' ? `/security_group/rule/${encodeURIComponent(ruleId)}` : `/security_group/${id}/rule`, { method: mode === 'edit' ? 'put' : 'post', data: { id: ruleId, protocol: form.protocol, port: form.port, ip: form.ip, description: form.description, direction: tab.value } })
        }
        if (!formError.value) { dialog.value = ''; Message.success(t('success')) }
        selection.value = []; await load(); return !formError.value
    } catch (failure) { formError.value = failure.message || t('failed'); await load(); return false }
    finally { busy.value = false }
}
watch(tab, () => { selection.value = []; load(true) })
watch(canAccess, value => { if (value) load() }, { immediate: true })
</script>
<template>
    <section class="rules-page ca-panel">
        <div class="rules-heading"><AButton :href="clientHref('security_group')">{{ t('back') }}</AButton><h2>{{ t('rules') }} #{{ id }}</h2></div>
        <AAlert v-if="!canAccess" type="warning">{{ /^\d+$/.test(id) ? t('noPermission') : t('missingId') }}</AAlert>
        <template v-else><SlidingTabs v-model="tab" :options="tabs" />
            <div class="rules-toolbar"><div><AButton type="primary" :disabled="!ready || busy" @click="open(tab === 'relation' ? 'relation' : 'create')">{{ t(tab === 'relation' ? 'link' : 'addRule') }}</AButton><AButton v-if="tab !== 'relation'" :disabled="!ready || busy" @click="open('batch')">{{ t('batchRules') }}</AButton><AButton status="danger" :disabled="!selection.length || !ready || busy" @click="open('delete')">{{ t('deleteSelected') }}</AButton></div><AInputSearch v-model="query.keywords" allow-clear :placeholder="t('search')" :input-attrs="{ 'aria-label': t('search') }" @search="load(true)" @clear="load(true)" /></div>
            <AAlert v-if="error" type="error">{{ error }} <AButton @click="load()">{{ t('retry') }}</AButton></AAlert>
            <ATable v-model:selected-keys="selection" row-key="id" :columns="columns" :data="rows" :loading="loading" :row-selection="{ type: 'checkbox', showCheckedAll: true }" :scroll="{ x: 840 }" :pagination="{ current: query.page, pageSize: query.limit, total: Number(meta.count) || 0, showTotal: true, showPageSize: true }" @page-change="query.page = $event; selection = []; load()" @page-size-change="query.limit = $event; selection = []; load(true)">
                <template #product="{ record }"><a :href="clientHref('productdetail',{ id: record.id })">{{ record.name || record.product_name }}</a></template><template #created="{ record }">{{ dateTime(record.create_time, locale) }}</template><template #actions="{ record }"><AButton v-if="tab !== 'relation'" type="text" :disabled="!ready || busy" @click="open('edit',record)">{{ t('edit') }}</AButton><AButton type="text" status="danger" :disabled="!ready || busy" @click="open('delete',record)">{{ t(tab === 'relation' ? 'unlink' : 'delete') }}</AButton></template><template #empty><AEmpty :description="t('empty')" /></template>
            </ATable>
            <AAlert v-if="results.length" :title="t('relationResult')"><p v-for="(result,index) in results" :key="index">{{ result.name || result.id }}：{{ result.msg }}</p></AAlert>
        </template>
        <AModal :visible="Boolean(dialog)" :title="dialogTitle" :ok-text="t(dialog === 'delete' ? 'delete' : 'save')" :cancel-text="t('cancel')" :ok-loading="busy" :on-before-ok="submit" :mask-closable="false" :width="650" :modal-style="{ maxWidth: 'calc(100vw - 32px)' }" @cancel="!busy && (dialog = '')">
            <p v-if="dialog === 'delete'">{{ t('deleteMessage', { name: target?.name || target?.id || selection.join(', ') }) }}</p>
            <AForm v-else layout="vertical" novalidate>
                <template v-if="dialog === 'relation'"><ACheckbox :model-value="available.length>0&&form.hosts.length===available.length" :indeterminate="form.hosts.length>0&&form.hosts.length<available.length" :disabled="hostsLoading||!available.length" @change="form.hosts=$event?available.map(host=>host.id):[]">{{t('all')}}</ACheckbox><AFormItem :label="t('chooseHosts')" required><ASelect v-model="form.hosts" multiple allow-search :loading="hostsLoading" :options="available.map(host => ({ value: host.id, label: `#${host.id} ${host.name || host.product_name}` }))" /></AFormItem></template>
                <template v-else><AFormItem v-if="dialog === 'batch'" :label="t('commonPorts')"><div class="rules-preset-groups"><section v-for="group in presetGroups" :key="group.key" class="rules-preset-group" :data-preset-group="group.key"><ACheckbox :model-value="group.checked" :indeterminate="group.indeterminate" :disabled="busy" @change="changePresetGroup(group,$event)">{{ t(group.key) }}</ACheckbox><ACheckboxGroup v-model="form.presets" :disabled="busy" :aria-label="t(group.key)"><ACheckbox v-for="[name,protocol,port] in group.items" :key="protocol" :value="protocol">{{ name }} ({{ port }})</ACheckbox></ACheckboxGroup></section></div></AFormItem><template v-else><AFormItem :label="t('protocol')" required><ASelect :model-value="form.protocol" :options="protocols" @change="changeProtocol" /></AFormItem><AFormItem :label="t('port')" required><AInput v-model="form.port" :disabled="!['tcp','udp'].includes(form.protocol)" placeholder="1-65535" /></AFormItem></template><AFormItem :label="t('sourceIp')" required><AInput v-model="form.ip" placeholder="0.0.0.0/0" /></AFormItem><AFormItem :label="t('description')"><ATextarea v-model="form.description" :auto-size="{ minRows: 3,maxRows: 8 }" /></AFormItem></template>
            </AForm><AAlert v-if="formError" type="error">{{ formError }}</AAlert>
        </AModal>
    </section>
</template>
<style scoped>
.rules-preset-groups { display: grid; gap: 16px; width: 100%; min-width: 0; }.rules-preset-group { display: grid; gap: 8px; min-width: 0; }.rules-preset-group :deep(.arco-checkbox-group) { padding-left: 24px; gap: 8px 12px; }.rules-preset-group :deep(.arco-checkbox-label) { white-space: normal; overflow-wrap: anywhere; }.rules-preset-group > :deep(.arco-checkbox) { font-weight: 500; }
.rules-page { padding: 24px; border: 1px solid #e5e8ef; border-radius: 6px; background: #fff; }.rules-heading { display: flex; align-items: center; gap: 16px; margin-bottom: 22px; }.rules-heading h2 { font-size: 22px; margin: 0; }.rules-toolbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin: 22px 0; }.rules-toolbar > div { display: flex; gap: 10px; flex-wrap: wrap; }.rules-toolbar :deep(.arco-input-search) { width: 260px; }:deep(.arco-checkbox-group) { display: flex; gap: 12px; flex-wrap: wrap; }:deep(textarea) { resize: none; }@media(max-width:768px) { .rules-page { padding: 16px; }.rules-toolbar { flex-direction: column; }.rules-toolbar :deep(.arco-input-search) { width: 100%; } }
</style>
