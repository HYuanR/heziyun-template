<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Empty as AEmpty, InputSearch as AInputSearch, Message, Modal as AModal, Select as ASelect, Table as ATable, Tag as ATag } from '@arco-design/web-vue'
import { IconPlus, IconRefresh } from '@arco-design/web-vue/es/icon'
import { readClientToken } from '/api/clientarea.js'
import { withTraditional } from '@/i18n/traditional.js'
import { sanitizeDescriptionHtml } from '@/views/goodsList/utils/product-description.js'
import { clientHref } from '../routes.js'
import { ticketApi } from '../ticket-api.js'

const props = defineProps({ context: { type: Object, required: true } })
const { t, locale } = useI18n({ useScope: 'local', messages: withTraditional({
    'zh-CN': {
        title: '我的工单', create: '新建工单', refresh: '刷新', search: '搜索工单编号或标题', department: '工单部门', statuses: '工单状态',
        subject: '工单标题', status: '状态', created: '提交时间', lastReply: '上次回复', actions: '操作', view: '查看', urge: '催单', close: '关闭',
        empty: '暂无符合条件的工单', noPermission: '您没有查看工单的权限', failed: '工单列表未能加载', metadataFailed: '部分筛选选项或公告未能加载',
        retry: '重试', closeTitle: '关闭工单', closeConfirm: '确认关闭工单「{title}」？', cancel: '取消', confirm: '确认关闭', closed: '工单已关闭',
        urged: '已提交催单提醒', operationFailed: '操作未能完成', operationUnavailable: '当前工单不允许执行此操作', urgeCooldown: '请在 {minutes} 分钟后再次催单',
        urgeUnavailable: '当前状态不支持催单', accountChanged: '登录账号已变更，请重新操作',
    },
    'en-US': {
        title: 'My tickets', create: 'New ticket', refresh: 'Refresh', search: 'Search ticket number or subject', department: 'Department', statuses: 'Ticket status',
        subject: 'Subject', status: 'Status', created: 'Submitted', lastReply: 'Last reply', actions: 'Actions', view: 'View', urge: 'Remind', close: 'Close',
        empty: 'No matching tickets', noPermission: 'You do not have permission to view tickets', failed: 'The ticket list could not load', metadataFailed: 'Some filter options or the notice could not load',
        retry: 'Retry', closeTitle: 'Close ticket', closeConfirm: 'Close ticket “{title}”?', cancel: 'Cancel', confirm: 'Close ticket', closed: 'Ticket closed',
        urged: 'Reminder submitted', operationFailed: 'The action could not be completed', operationUnavailable: 'This ticket does not allow this action', urgeCooldown: 'You can send another reminder in {minutes} minutes',
        urgeUnavailable: 'Reminders are unavailable for this status', accountChanged: 'The signed-in account changed. Please try again',
    },
}) })

const initialQuery = new URLSearchParams(location.search)
const requestedStatuses = [...initialQuery.getAll('status'), ...initialQuery.getAll('status[]')].filter(value => /^\d+$/.test(value)).map(Number)
const filters = reactive({
    page: Math.max(1, Number(initialQuery.get('page')) || 1), limit: 20,
    keywords: initialQuery.get('keywords') || '', ticket_type_id: initialQuery.get('ticket_type_id') || '', status: requestedStatuses,
})
const rows = ref([])
const count = ref(0)
const statuses = ref([])
const departments = ref([])
const config = ref({})
const loading = ref(false)
const error = ref('')
const metadataErrors = reactive({ statuses: false, departments: false, config: false })
const actionError = ref('')
const mutating = ref(false)
const activeAction = ref('')
const closeTarget = ref(null)
const closeVisible = ref(false)
const now = ref(Date.now())
const canList = computed(() => props.context.can('TicketController::ticketList'))
const canView = computed(() => props.context.can('TicketController::index'))
const canCreate = computed(() => props.context.can('TicketController::create'))
const metadataFailed = computed(() => Object.values(metadataErrors).some(Boolean))
const notice = computed(() => Number(config.value.ticket_notice_open) === 1
    ? sanitizeDescriptionHtml(config.value.ticket_notice_description || '') : '')
const departmentOptions = computed(() => departments.value.filter(item => !Number(item.hidden)).map(item => ({ label: item.name, value: String(item.id) })))
const statusOptions = computed(() => statuses.value.map(item => ({ label: item.name, value: Number(item.id) })))
const columns = computed(() => [
    { title: t('subject'), slotName: 'subject', width: 350 },
    { title: t('department'), dataIndex: 'name', width: 150, ellipsis: true, tooltip: true },
    { title: t('status'), slotName: 'status', width: 120 },
    { title: t('created'), slotName: 'created', width: 165 },
    { title: t('lastReply'), slotName: 'lastReply', width: 165 },
    { title: t('actions'), slotName: 'actions', width: 220, fixed: 'right' },
])
const pagination = computed(() => ({ current: filters.page, pageSize: filters.limit, total: count.value, showTotal: true, showPageSize: true, pageSizeOptions: [20, 50, 100] }))
let sessionVersion = 0
let listVersion = 0
let listController
let metadataController
let actionController
let statusInitialized = requestedStatuses.length > 0
let disposed = false
const clock = setInterval(() => { now.value = Date.now() }, 30000)

function identity() { return `${props.context.account?.id || ''}:${readClientToken()}` }
function current(session, token) { return !disposed && session === sessionVersion && token === identity() }
function date(value) {
    const time = Number(value)
    if (!Number.isFinite(time) || time <= 0) return '—'
    return new Date(time * 1000).toLocaleString(locale.value, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
}
function title(row) { return `#${row.ticket_num || row.id} - ${row.title || '—'}` }
function color(value) { return /^(?:#[\da-f]{3,8}|rgba?\([\d\s,.%]+\))$/i.test(String(value || '')) ? value : 'var(--client-text)' }
function closed(row) {
    const metadata = statuses.value.find(item => String(item.id) === String(row.status_id))
    // The built-in replied status remains actionable, while custom terminal statuses follow their metadata.
    return Number(row.status_id) === 4 || Boolean(metadata && Number(metadata.status) === 1 && Number(metadata.id) !== 3)
}
function allowed(action, row) {
    return canView.value && props.context.can(`TicketController::${action}`) && !closed(row) && Number(row.can_operate ?? 1) === 1
}
function urgeWait(row) { return Math.max(0, Number(row.last_urge_time || 0) * 1000 + 15 * 60000 - now.value) }
function urgeReason(row) {
    if (![1, 2, 3].includes(Number(row.status_id))) return t('urgeUnavailable')
    return urgeWait(row) > 0 ? t('urgeCooldown', { minutes: Math.ceil(urgeWait(row) / 60000) }) : ''
}

async function loadList() {
    listController?.abort()
    if (!canList.value) { rows.value = []; count.value = 0; loading.value = false; return }
    const version = ++listVersion
    const session = sessionVersion, token = identity()
    const controller = listController = new AbortController()
    loading.value = true
    error.value = ''
    try {
        const data = await ticketApi.list({ ...filters, status: Array.isArray(filters.status) ? [...filters.status] : [], orderby: 'id', sort: 'desc' }, { signal: controller.signal })
        if (!current(session, token) || version !== listVersion) return
        rows.value = Array.isArray(data.list) ? data.list : []
        count.value = Math.max(0, Number(data.count) || 0)
        const lastPage = Math.max(1, Math.ceil(count.value / filters.limit))
        if (filters.page > lastPage) { filters.page = lastPage; return loadList() }
    } catch (failure) {
        if (current(session, token) && version === listVersion && !controller.signal.aborted) error.value = failure.message || t('failed')
    } finally {
        if (current(session, token) && version === listVersion) loading.value = false
    }
}

async function initialize() {
    metadataController?.abort()
    if (!canList.value) return
    const session = sessionVersion, token = identity()
    const controller = metadataController = new AbortController()
    Object.assign(metadataErrors, { statuses: false, departments: false, config: false })
    const reads = [
        ['departments', ticketApi.types, departments],
        ['config', ticketApi.config, config],
    ]
    for (const [key, read, target] of reads) {
        read({ signal: controller.signal }).then(data => {
            if (current(session, token) && !controller.signal.aborted) target.value = key === 'config' ? data : Array.isArray(data.list) ? data.list : []
        }).catch(() => {
            if (current(session, token) && !controller.signal.aborted) metadataErrors[key] = true
        })
    }
    try {
        const data = await ticketApi.statuses({ signal: controller.signal })
        if (!current(session, token) || controller.signal.aborted) return
        statuses.value = Array.isArray(data.list) ? data.list : []
        if (!statusInitialized) {
            filters.status = [...new Set([3, ...statuses.value.filter(item => Number(item.status) === 0).map(item => Number(item.id))])]
            statusInitialized = true
        }
    } catch {
        if (!current(session, token) || controller.signal.aborted) return
        metadataErrors.statuses = true
        if (!statusInitialized) filters.status = [3]
    }
    if (current(session, token)) await loadList()
}

function search() { filters.page = 1; loadList() }
function changePage(value) { filters.page = value; loadList() }
function changePageSize(value) { filters.limit = value; filters.page = 1; loadList() }
function askClose(row) {
    if (mutating.value || !allowed('close', row)) return
    actionError.value = ''
    closeTarget.value = { ...row, session: identity() }
    closeVisible.value = true
}
async function operate(action, row) {
    if (mutating.value || !allowed(action, row)) return false
    if (action === 'urge' && urgeReason(row)) { actionError.value = urgeReason(row); return false }
    const session = sessionVersion, token = identity()
    if (row.session && row.session !== token) { actionError.value = t('accountChanged'); return false }
    const controller = actionController = new AbortController()
    mutating.value = true
    activeAction.value = `${action}:${row.id}`
    actionError.value = ''
    try {
        const { ticket } = await ticketApi.detail(row.id, { signal: controller.signal })
        if (!current(session, token)) return false
        if (Number(ticket?.can_operate) !== 1) throw new Error(t('operationUnavailable'))
        if (!allowed(action, row)) return false
        await ticketApi[action](row.id, { signal: controller.signal })
        if (!current(session, token)) return false
        Message.success(t(action === 'close' ? 'closed' : 'urged'))
        await loadList()
        return true
    } catch (failure) {
        if (current(session, token) && !controller.signal.aborted) actionError.value = failure.message || t('operationFailed')
        return false
    } finally {
        if (current(session, token)) { mutating.value = false; activeAction.value = '' }
    }
}
async function confirmClose() { return closeTarget.value ? operate('close', closeTarget.value) : false }

watch([() => props.context.account?.id, canList, locale], () => {
    sessionVersion++
    listVersion++
    listController?.abort()
    metadataController?.abort()
    actionController?.abort()
    rows.value = []; count.value = 0; statuses.value = []; departments.value = []; config.value = {}
    closeVisible.value = false; closeTarget.value = null; mutating.value = false; activeAction.value = ''; actionError.value = ''; error.value = ''
    initialize()
}, { immediate: true })
onBeforeUnmount(() => {
    disposed = true
    sessionVersion++
    listController?.abort(); metadataController?.abort(); actionController?.abort()
    clearInterval(clock)
})
</script>

<template>
    <section class="ticket-list-page client-panel">
        <header class="ticket-list-heading">
            <h1>{{ t('title') }}</h1>
            <div class="ticket-heading-actions">
                <AButton v-if="canList" :loading="loading" :aria-label="t('refresh')" @click="initialize"><template #icon><IconRefresh /></template></AButton>
                <AButton v-if="canCreate" type="primary" :href="clientHref('ticketCreate')"><template #icon><IconPlus /></template>{{ t('create') }}</AButton>
            </div>
        </header>
        <AEmpty v-if="!canList" :description="t('noPermission')" />
        <template v-else>
            <div v-if="notice" class="ticket-list-notice" v-html="notice"></div>
            <AAlert v-if="metadataFailed" type="warning" class="ticket-list-alert">{{ t('metadataFailed') }}<template #action><AButton type="text" @click="initialize">{{ t('retry') }}</AButton></template></AAlert>
            <div class="ticket-list-filters">
                <AInputSearch v-model="filters.keywords" allow-clear :placeholder="t('search')" :input-attrs="{ 'aria-label': t('search') }" @search="search" @press-enter="search" @clear="search" />
                <ASelect v-model="filters.ticket_type_id" allow-clear :options="departmentOptions" :placeholder="t('department')" :aria-label="t('department')" @change="search" />
                <ASelect v-model="filters.status" multiple allow-clear :max-tag-count="1" :options="statusOptions" :placeholder="t('statuses')" :aria-label="t('statuses')" @change="search" />
            </div>
            <AAlert v-if="error" type="error" class="ticket-list-alert">{{ error }}<template #action><AButton type="text" @click="loadList">{{ t('retry') }}</AButton></template></AAlert>
            <AAlert v-if="actionError && !closeVisible" type="error" closable class="ticket-list-alert" @close="actionError = ''">{{ actionError }}</AAlert>
            <ATable class="ticket-list-table" row-key="id" :columns="columns" :data="rows" :loading="loading" :pagination="pagination" :scroll="{ x: 1170 }"
                @page-change="changePage" @page-size-change="changePageSize">
                <template #subject="{ record }"><a v-if="canView" class="ticket-subject" :href="clientHref('ticketDetail', { id: record.id })" :title="title(record)">{{ title(record) }}</a><span v-else class="ticket-subject" :title="title(record)">{{ title(record) }}</span></template>
                <template #status="{ record }"><ATag :style="{ color: color(record.color) }">{{ record.status || '—' }}</ATag></template>
                <template #created="{ record }">{{ date(record.post_time || record.create_time) }}</template>
                <template #lastReply="{ record }">{{ date(record.last_reply_time) }}</template>
                <template #actions="{ record }"><div class="ticket-row-actions">
                    <AButton v-if="canView" type="text" size="small" :href="clientHref('ticketDetail', { id: record.id })">{{ t('view') }}</AButton>
                    <span v-if="allowed('urge', record)" :title="urgeReason(record)"><AButton type="text" size="small" :disabled="mutating || Boolean(urgeReason(record))" :loading="activeAction === 'urge:' + record.id" @click="operate('urge', record)">{{ t('urge') }}</AButton></span>
                    <AButton v-if="allowed('close', record)" type="text" status="danger" size="small" :disabled="mutating" @click="askClose(record)">{{ t('close') }}</AButton>
                </div></template>
                <template #empty><AEmpty :description="t('empty')" /></template>
            </ATable>
        </template>
        <AModal v-model:visible="closeVisible" :title="t('closeTitle')" :ok-text="t('confirm')" :cancel-text="t('cancel')" :ok-loading="mutating" :mask-closable="false" :on-before-ok="confirmClose" :on-before-cancel="() => !mutating">
            <p>{{ t('closeConfirm', { title: closeTarget?.title || closeTarget?.ticket_num || '' }) }}</p>
            <AAlert v-if="actionError" type="error">{{ actionError }}</AAlert>
        </AModal>
    </section>
</template>

<style scoped>
.ticket-list-page { min-width:0; padding:22px; color:var(--client-text); background:var(--client-panel); border:1px solid var(--client-border); }
.ticket-list-heading { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:22px; }
.ticket-list-heading h1 { margin:0; font-size:20px; line-height:28px; font-weight:600; }
.ticket-heading-actions { display:flex; align-items:center; gap:10px; flex-shrink:0; }
.ticket-list-notice { margin-bottom:18px; padding:12px 16px; color:var(--client-text); background:var(--hz-soft,#f4f7fc); overflow-wrap:anywhere; }
.ticket-list-notice :deep(p) { margin:0; }
.ticket-list-notice :deep(img) { max-width:100%; height:auto; }
.ticket-list-alert { margin-bottom:14px; }
.ticket-list-filters { display:flex; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px; }
.ticket-list-filters :deep(.arco-input-search) { width:300px; }
.ticket-list-filters :deep(.arco-select) { width:200px; }
.ticket-list-table { max-width:100%; }
.ticket-subject { display:block; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ticket-row-actions { display:flex; align-items:center; white-space:nowrap; }
.ticket-row-actions :deep(.arco-btn) { padding-right:7px; padding-left:7px; }
.ticket-list-page :deep(.arco-pagination) { flex-wrap:wrap; }
@media(max-width:768px) {
    .ticket-list-page { padding:16px; }
    .ticket-list-heading { align-items:flex-start; gap:12px; }
    .ticket-list-heading h1 { font-size:18px; }
    .ticket-heading-actions { gap:6px; }
    .ticket-list-filters { gap:10px; }
    .ticket-list-filters :deep(.arco-input-search) { width:100%; }
    .ticket-list-filters :deep(.arco-select) { flex:1; min-width:120px; }
    .ticket-list-table :deep(.arco-table-col-fixed-right) { position:static!important; }
}
</style>
