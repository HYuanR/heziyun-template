<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Checkbox as ACheckbox, Empty as AEmpty, Form as AForm, FormItem as AFormItem, Input as AInput, InputPassword as AInputPassword, InputSearch as AInputSearch, Message, Modal as AModal, Switch as ASwitch, Table as ATable, Tag as ATag, Textarea as ATextarea } from '@arco-design/web-vue'
import { clientHref } from '@/views/clientarea/routes.js'
import { allowed, clientRequest, copyText, dateTime, hasAddon, useProductTable } from '../product-api.js'
import SecurityNav from './SecurityNav.vue'
import messages from '../product-locales.js'
const props = defineProps({ permissions: [String, Array], addons: { type: Array, default: () => [] }, commonData: Object, context: Object })
const { t, locale } = useI18n({ useScope: 'local', messages })
const view = new URLSearchParams(location.search).get('view') || 'security'
const kind = { security: 'api', security_ssh: 'ssh', security_log: 'logs', security_group: 'groups' }[view] || 'api'
const endpoint = { api: '/api', ssh: '/ssh_key', logs: '/log', groups: '/security_group' }[kind]
// Original security_ssh.php and security_group.php gate these tabs by these addon names.
const canAccess = computed(() => kind === 'api' ? allowed(props.permissions, 'ApiController::list') : kind === 'logs' ? allowed(props.permissions, 'LogController::list') : hasAddon(props.addons, kind === 'ssh' ? 'IdcsmartSshKey' : 'IdcsmartCloud'))
const { rows, meta, loading, error, ready, query, load } = useProductTable(endpoint, () => kind === 'logs' ? { type: 'api' } : {})
const dialog = ref(''), formError = ref(''), busy = ref(false), target = ref(null), secrets = ref(null), saved = ref(false)
const form = reactive({ name: '', public_key: '', description: '', ip: '', status: false })
const canCreate = computed(() => ready.value && (kind !== 'api' || Number(meta.value.create_api) === 1))
const columns = computed(() => kind === 'logs' ? [
    { title: 'ID', dataIndex: 'id', width: 90 }, { title: t('logDescription'), dataIndex: 'description' }, { title: t('created'), slotName: 'created', width: 190 }, { title: 'IP', dataIndex: 'ip', width: 180 },
] : kind === 'ssh' ? [
    { title: t('name'), dataIndex: 'name', width: 230 }, { title: t('fingerprint'), dataIndex: 'finger_print' }, { title: t('actions'), slotName: 'actions', width: 190 },
] : kind === 'groups' ? [
    { title: t('name'), slotName: 'name', width: 200 }, { title: t('hostCount'), dataIndex: 'host_num', width: 110 }, { title: t('ruleCount'), dataIndex: 'rule_num', width: 110 }, { title: t('description'), dataIndex: 'description' }, { title: t('created'), slotName: 'created', width: 190 }, { title: t('actions'), slotName: 'actions', width: 230 },
] : [
    { title: 'ID', dataIndex: 'id', width: 90 }, { title: t('name'), dataIndex: 'name', width: 200 }, { title: t('created'), slotName: 'created', width: 190 }, { title: t('whitelist'), slotName: 'whitelist', width: 200 }, { title: t('ips'), slotName: 'ip' }, { title: t('actions'), slotName: 'actions', width: 110 },
])
const dialogTitle = computed(() => dialog.value === 'whitelist' ? t('whitelist') : dialog.value === 'delete' ? t('confirmDelete') : `${t(dialog.value === 'edit' ? 'edit' : 'create')} ${t(kind)}`)
function open(mode, row = null) {
    target.value = row; dialog.value = mode; formError.value = ''
    Object.assign(form, { name: row?.name || '', public_key: row?.public_key || '', description: row?.description || '', ip: row?.ip || '', status: Number(row?.status) === 1 })
}
async function submit() {
    if (busy.value || !canAccess.value || !ready.value) return false
    if (dialog.value !== 'delete' && (dialog.value === 'whitelist' ? form.status && !form.ip.trim() : !form.name.trim() || kind === 'ssh' && !form.public_key.trim())) { formError.value = t('required'); return false }
    busy.value = true; formError.value = ''
    try {
        const row = target.value
        if (dialog.value === 'delete') await clientRequest(`${endpoint}/${encodeURIComponent(row.id)}`, { method: 'delete' })
        else if (dialog.value === 'whitelist') await clientRequest(`/api/${encodeURIComponent(row.id)}/white_list`, { method: 'put', data: { id: row.id, status: form.status ? 1 : 0, ip: form.ip } })
        else {
            const data = kind === 'ssh' ? { name: form.name, public_key: form.public_key } : kind === 'groups' ? { name: form.name, description: form.description } : { name: form.name }
            const result = await clientRequest(row ? `${endpoint}/${encodeURIComponent(row.id)}` : endpoint, { method: row ? 'put' : 'post', data: row ? { ...data, id: row.id } : data })
            if (kind === 'api') { secrets.value = result; saved.value = false }
        }
        dialog.value = ''; Message.success(t('success')); await load(); return true
    } catch (failure) { formError.value = failure.message || t('failed'); return false }
    finally { busy.value = false }
}
async function copy(value) { try { await copyText(value); Message.success(t('copied')) } catch { Message.error(t('copyFailed')) } }
watch(canAccess, available => { if (available) load() }, { immediate: true })
</script>
<template>
    <section class="security-page ca-panel">
        <h2>{{ t('security') }}</h2>
        <SecurityNav :current="view" :permissions="permissions" :addons="addons" />
        <AAlert v-if="!canAccess" type="warning">{{ t('noPermission') }}</AAlert>
        <template v-else>
            <div class="security-toolbar"><AButton v-if="kind !== 'logs'" type="primary" :disabled="!canCreate || busy" @click="open('create')">{{ t({ api: 'newApi', ssh: 'newSsh', groups: 'newGroup' }[kind]) }}</AButton><span v-else />
                <div><AInputSearch v-model="query.keywords" allow-clear :placeholder="t('search')" :input-attrs="{ 'aria-label': t('search') }" @search="load(true)" @clear="load(true)" /><AButton :loading="loading" :disabled="busy" @click="load()">{{ t('refresh') }}</AButton></div>
            </div>
            <AAlert v-if="error" type="error">{{ error }} <AButton type="text" @click="load()">{{ t('retry') }}</AButton></AAlert>
            <ATable :columns="columns" :data="rows" :loading="loading" row-key="id" :scroll="{ x: kind === 'groups' ? 1050 : 800 }" :pagination="{ current: query.page, pageSize: query.limit, total: Number(meta.count) || 0, showTotal: true, showPageSize: true, pageSizeOptions: [10,20,50,100] }" @page-change="query.page = $event; load()" @page-size-change="query.limit = $event; load(true)">
                <template #name="{ record }"><a :href="clientHref('group_rules', { id: record.id })">{{ record.name }}</a></template>
                <template #created="{ record }">{{ dateTime(record.create_time, locale) }}</template>
                <template #whitelist="{ record }"><ATag :color="Number(record.status) ? 'green' : 'gray'">{{ t(Number(record.status) ? 'enabled' : 'disabled') }}</ATag><AButton type="text" :disabled="!ready || busy" @click="open('whitelist', record)">{{ t('settings') }}</AButton></template>
                <template #ip="{ record }"><span class="security-pre">{{ Number(record.status) ? record.ip || '—' : '—' }}</span></template>
                <template #actions="{ record }"><AButton v-if="kind === 'groups'" type="text" :href="clientHref('group_rules', { id: record.id })">{{ t('manage') }}</AButton><AButton v-if="kind !== 'api'" type="text" :disabled="!ready || busy" @click="open('edit', record)">{{ t('edit') }}</AButton><AButton type="text" status="danger" :disabled="!ready || busy" @click="open('delete', record)">{{ t('delete') }}</AButton></template>
                <template #empty><AEmpty :description="t('empty')" /></template>
            </ATable>
        </template>
        <AModal :visible="Boolean(dialog)" :title="dialogTitle" :ok-text="t(dialog === 'delete' ? 'delete' : 'save')" :cancel-text="t('cancel')" :ok-button-props="{ status: dialog === 'delete' ? 'danger' : 'normal', disabled: !ready }" :ok-loading="busy" :on-before-ok="submit" :mask-closable="false" :width="620" :modal-style="{ maxWidth: 'calc(100vw - 32px)' }" @cancel="!busy && (dialog = '')">
            <p v-if="dialog === 'delete'">{{ t('deleteMessage', { name: target?.name || target?.id }) }}</p>
            <AForm v-else layout="vertical" novalidate @submit="submit">
                <template v-if="dialog === 'whitelist'"><AAlert>{{ t('whitelistHint') }}</AAlert><AFormItem :label="t('status')"><ASwitch v-model="form.status" /></AFormItem><AFormItem v-if="form.status" :label="t('ips')" required><ATextarea v-model="form.ip" :auto-size="{ minRows: 4, maxRows: 10 }" /></AFormItem></template>
                <template v-else><AFormItem :label="t('name')" required><AInput v-model="form.name" :max-length="100" /></AFormItem><AFormItem v-if="kind === 'ssh'" :label="t('publicKey')" required><ATextarea v-model="form.public_key" :auto-size="{ minRows: 5, maxRows: 10 }" /></AFormItem><AFormItem v-if="kind === 'groups'" :label="t('description')"><ATextarea v-model="form.description" :auto-size="{ minRows: 3, maxRows: 8 }" /></AFormItem></template>
            </AForm><AAlert v-if="formError" type="error">{{ formError }}</AAlert>
        </AModal>
        <AModal :visible="Boolean(secrets)" :title="t('newApi')" :closable="false" :mask-closable="false" :esc-to-close="false" :footer="false" :width="680" :modal-style="{ maxWidth: 'calc(100vw - 32px)' }">
            <template v-if="secrets"><AAlert type="warning">{{ t('saveSecret') }}</AAlert><AForm layout="vertical" class="security-secret"><AFormItem :label="t('name')">{{ secrets.name }}</AFormItem><AFormItem label="ID">{{ secrets.id }}</AFormItem><AFormItem :label="t('apiUrl')">{{ secrets.api_url }}</AFormItem><AFormItem v-for="[field,label] in [['token','Token'],['private_key',t('privateKey')]]" :key="field" :label="label"><AInputPassword :model-value="String(secrets[field] || '')" readonly autocomplete="off" /><AButton @click="copy(secrets[field])">{{ t('copy') }}</AButton></AFormItem></AForm><ACheckbox v-model="saved">{{ t('savedSecret') }}</ACheckbox><div class="security-secret-footer"><AButton type="primary" :disabled="!saved" @click="secrets = null">{{ t('done') }}</AButton></div></template>
        </AModal>
    </section>
</template>
<style scoped>
.security-page { background: #fff; border: 1px solid #e5e8ef; border-radius: 6px; padding: 24px; }
.security-page h2 { margin: 0 0 20px; font-size: 22px; }.security-toolbar { display: flex; justify-content: space-between; gap: 16px; margin: 22px 0; }.security-toolbar > div { display: flex; gap: 10px; }.security-toolbar :deep(.arco-input-search) { width: 280px; }.security-pre { white-space: pre-wrap; overflow-wrap: anywhere; }.security-secret { margin-top: 20px; }.security-secret-footer { display: flex; justify-content: flex-end; margin-top: 20px; } :deep(textarea) { resize: none; }
@media(max-width:768px) { .security-page { padding: 16px; }.security-toolbar { flex-wrap: wrap; }.security-toolbar > div { width: 100%; }.security-toolbar :deep(.arco-input-search) { flex: 1; width: 0; } }
</style>
