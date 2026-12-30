<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Avatar as AAvatar, Button as AButton, Card as ACard, Descriptions as ADescriptions, DescriptionsItem as ADescriptionsItem, Empty as AEmpty, ImagePreview as AImagePreview, Modal as AModal, Spin as ASpin, Tag as ATag, Message } from '@arco-design/web-vue'
import { IconArrowLeft, IconCustomerService, IconDownload, IconFile, IconMessage, IconRefresh } from '@arco-design/web-vue/es/icon'
import { withTraditional } from '@/i18n/traditional.js'
import { clientHref } from '../routes.js'
import { financeTime } from '../finance-model.js'
import { ticketApi } from '../ticket-api.js'
import { ticketConversation, ticketMessageText } from '../ticket-detail-model.js'
import TicketMessageInput from '../components/TicketMessageInput.vue'

const props = defineProps({ context: { type: Object, required: true } })
const { t, locale } = useI18n({ useScope: 'local', messages: withTraditional({
    'zh-CN': {
        title: '工单详情', back: '返回工单列表', refresh: '刷新', retry: '重试', loading: '正在读取工单…',
        loadFailed: '工单未能加载', invalidId: '工单编号无效', noPermission: '您没有查看此工单的权限',
        created: '提交时间', department: '工单部门', departmentId: '部门 #{id}', status: '当前状态', products: '关联产品', productId: '产品 #{id}',
        conversation: '沟通记录', customer: '用户', support: '客服', original: '原始问题', reply: '回复', quote: '引用回复', quoted: '引用消息',
        deletedQuote: '被引用的消息已删除', viewOriginal: '查看原消息', cancelQuote: '取消引用', replyTitle: '回复工单',
        replyHint: '请输入回复内容，支持粘贴截图', send: '发送回复', contentRequired: '请输入回复内容', contentLong: '回复内容不能超过3000个字符',
        uploadsPending: '请等待附件上传完成', replySent: '回复已发送', replyBlocked: '当前工单暂不支持回复', replyPermission: '您没有回复此工单的权限',
        operationBlocked: '当前工单不可操作', actionFailed: '操作未能完成，请重试', close: '关闭工单', closeTitle: '确认关闭工单',
        closeConfirm: '确认关闭工单“{title}”？', closed: '工单已关闭', cancel: '取消', confirm: '确认关闭',
        urge: '催单', urgeSent: '催单已发送', urgeWait: '{minutes}分钟后可再次催单', attachment: '附件', download: '下载',
        downloadFailed: '附件下载失败，请重试', preview: '预览图片', noMessages: '暂无沟通记录', nodes: '关联节点数',
    },
    'en-US': {
        title: 'Ticket details', back: 'Back to tickets', refresh: 'Refresh', retry: 'Retry', loading: 'Loading ticket…',
        loadFailed: 'The ticket could not load', invalidId: 'Invalid ticket ID', noPermission: 'You do not have permission to view this ticket',
        created: 'Submitted', department: 'Department', departmentId: 'Department #{id}', status: 'Status', products: 'Related products', productId: 'Product #{id}',
        conversation: 'Conversation', customer: 'Customer', support: 'Support', original: 'Original request', reply: 'Reply', quote: 'Quote reply', quoted: 'Quoted message',
        deletedQuote: 'The quoted message has been deleted', viewOriginal: 'View original message', cancelQuote: 'Cancel quote', replyTitle: 'Reply to ticket',
        replyHint: 'Enter a reply. You can paste screenshots.', send: 'Send reply', contentRequired: 'Enter your reply', contentLong: 'Replies must be no longer than 3000 characters',
        uploadsPending: 'Wait for the attachments to finish uploading', replySent: 'Reply sent', replyBlocked: 'Replies are currently unavailable for this ticket', replyPermission: 'You do not have permission to reply',
        operationBlocked: 'This ticket cannot currently be changed', actionFailed: 'The action could not be completed. Please retry.', close: 'Close ticket', closeTitle: 'Confirm closing this ticket',
        closeConfirm: 'Close the ticket “{title}”?', closed: 'Ticket closed', cancel: 'Cancel', confirm: 'Close ticket',
        urge: 'Send reminder', urgeSent: 'Reminder sent', urgeWait: 'Another reminder is available in {minutes} minutes', attachment: 'Attachments', download: 'Download',
        downloadFailed: 'The attachment could not be downloaded. Please retry.', preview: 'Preview image', noMessages: 'No messages yet', nodes: 'Related nodes',
    },
}) })

const id = new URLSearchParams(location.search).get('id') || ''
const ticket = ref(null)
const types = ref([])
const hosts = ref([])
const loading = ref(false)
const refreshing = ref(false)
const error = ref('')
const actionError = ref('')
const busy = ref('')
const message = ref({ content: '', attachment: [] })
const uploading = ref(false)
const composer = ref(null)
const messageInput = ref(null)
const quote = ref(null)
const closeVisible = ref(false)
const previewVisible = ref(false)
const previewUrl = ref('')
const highlighted = ref('')
const downloading = ref('')
const now = ref(Date.now())
const lastUrge = ref(0)
let controller, actionController, refreshTimer, clockTimer, highlightTimer
let version = 0
let stopped = false
let loadedAt = 0
const downloads = new Set()

const readable = computed(() => props.context.authenticated && props.context.permissionsLoaded && props.context.can('TicketController::index'))
const canOperate = computed(() => Number(ticket.value?.can_operate) === 1)
const replyPermission = computed(() => props.context.can('TicketController::reply'))
const canReply = computed(() => readable.value && replyPermission.value && canOperate.value && Number(ticket.value?.can_reply) === 1)
const canClose = computed(() => readable.value && canOperate.value && props.context.can('TicketController::close') && Number(ticket.value?.status_id) !== 4)
const canUrge = computed(() => readable.value && canOperate.value && props.context.can('TicketController::urge') && [1, 2, 3].includes(Number(ticket.value?.status_id)))
const canDownload = computed(() => readable.value && props.context.can('TicketController::download'))
const replyReason = computed(() => !replyPermission.value ? t('replyPermission') : !canOperate.value ? t('operationBlocked') : ticket.value?.reply_unavailable_reason || t('replyBlocked'))
const messages = computed(() => ticketConversation(ticket.value))
const title = computed(() => ticket.value ? `#${ticket.value.ticket_num || ticket.value.id} — ${ticket.value.title || ''}` : t('title'))
const department = computed(() => types.value.find(item => String(item.id) === String(ticket.value?.ticket_type_id))?.name || ticket.value?.ticket_type_name || t('departmentId', { id: ticket.value?.ticket_type_id || '—' }))
const relatedHosts = computed(() => (Array.isArray(ticket.value?.host_ids) ? ticket.value.host_ids : []).filter(value => /^[1-9]\d*$/.test(String(value))).map(value => {
    const host = hosts.value.find(item => String(item.id) === String(value))
    return { id: value, label: host ? `${host.product_name || host.name || t('productId', { id: value })}${host.product_name && host.name ? ` (${host.name})` : ''}` : t('productId', { id: value }) }
}))
const remainingUrge = computed(() => Math.max(0, Math.ceil(Math.max(Number(ticket.value?.last_urge_time) || 0, lastUrge.value) + 900 - now.value / 1000)))
const quotePreview = computed(() => ticketMessageText(quote.value, quote.value?.html))

function sender(item) { return item?.sender_name || (item?.type === 'Admin' ? item.admin_name || t('support') : item?.client_name || t('customer')) }
function time(value) { return financeTime(value, locale.value) }
function current(request, accountId) { return !stopped && request === version && accountId === props.context.account.id && readable.value }

function updateClock() {
    clearTimeout(clockTimer)
    now.value = Date.now()
    if (!stopped && !document.hidden && remainingUrge.value > 0) clockTimer = setTimeout(updateClock, 1000)
}
function scheduleRefresh() {
    clearTimeout(refreshTimer)
    if (!stopped && !document.hidden && readable.value) refreshTimer = setTimeout(() => load(true), 60000)
}
function visibilityChanged() {
    clearTimeout(refreshTimer)
    clearTimeout(clockTimer)
    if (document.hidden) return
    updateClock()
    if (!busy.value && Date.now() - loadedAt >= 60000) load(true)
    else scheduleRefresh()
}

async function load(silent = false) {
    if (stopped || !readable.value || (silent && busy.value)) { scheduleRefresh(); return }
    if (!/^[1-9]\d*$/.test(id)) { error.value = t('invalidId'); return }
    const request = ++version
    const accountId = props.context.account.id
    controller?.abort()
    controller = new AbortController()
    const options = { signal: controller.signal }
    loading.value = !ticket.value
    refreshing.value = true
    error.value = ''
    try {
        const data = await ticketApi.detail(id, options)
        if (!current(request, accountId)) return
        if (!data.ticket || String(data.ticket.id) !== id) throw new Error(t('loadFailed'))
        ticket.value = data.ticket
        loadedAt = Date.now()
        updateClock()
        if (!silent && !types.value.length) {
            ticketApi.types(options).then(data => { if (current(request, accountId)) types.value = Array.isArray(data.list) ? data.list : [] }).catch(() => {})
            if (props.context.permissions === 'all') ticketApi.hosts({ page: 1, limit: 1000 }, options)
                .then(data => { if (current(request, accountId)) hosts.value = Array.isArray(data.list) ? data.list : [] }).catch(() => {})
        }
    } catch (cause) {
        if (current(request, accountId) && !options.signal.aborted) error.value = cause.message || t('loadFailed')
    } finally {
        if (current(request, accountId)) {
            loading.value = false
            refreshing.value = false
            scheduleRefresh()
        }
    }
}

async function perform(action) {
    if (busy.value || !readable.value) return false
    const allowed = action === 'reply' ? canReply.value : action === 'close' ? canClose.value : canUrge.value && remainingUrge.value === 0
    if (!allowed) return false
    if (action === 'reply') {
        if (uploading.value) { actionError.value = t('uploadsPending'); return false }
        if (!message.value.content.trim()) { actionError.value = t('contentRequired'); return false }
        if (message.value.content.length > 3000) { actionError.value = t('contentLong'); return false }
    }
    const accountId = props.context.account.id
    const request = version
    actionController = new AbortController()
    const signal = actionController.signal
    busy.value = action
    actionError.value = ''
    try {
        if (action === 'reply') await ticketApi.reply(id, { content: message.value.content, content_format: 'text', attachment: message.value.attachment.slice(), quote_reply_id: quote.value?.id || 0 }, { signal })
        else if (action === 'close') await ticketApi.close(id, { signal })
        else await ticketApi.urge(id, { signal })
        if (!current(request, accountId) || signal.aborted) return false
        if (action === 'reply') { message.value = { content: '', attachment: [] }; messageInput.value?.reset(); quote.value = null }
        if (action === 'close') closeVisible.value = false
        if (action === 'urge') { lastUrge.value = Math.floor(Date.now() / 1000); updateClock() }
        Message.success(t(action === 'reply' ? 'replySent' : action === 'close' ? 'closed' : 'urgeSent'))
        busy.value = ''
        await load(true)
        return true
    } catch (cause) {
        if (current(request, accountId) && !signal.aborted) actionError.value = cause.message || t('actionFailed')
        return false
    } finally {
        if (!stopped && accountId === props.context.account.id) busy.value = ''
    }
}

async function quoteMessage(item) {
    if (!canReply.value || !item.id || busy.value) return
    quote.value = item
    await nextTick()
    composer.value?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    composer.value?.querySelector('textarea')?.focus({ preventScroll: true })
}
function goToMessage(value) {
    const node = document.getElementById('ticket-message-' + String(value))
    if (!node) return
    node.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    highlighted.value = String(value)
    clearTimeout(highlightTimer)
    highlightTimer = setTimeout(() => { highlighted.value = '' }, 1800)
}
function previewContentImage(event) {
    if (event.target?.tagName === 'IMG') { previewUrl.value = event.target.currentSrc || event.target.src; previewVisible.value = true }
}
function previewAttachment(file) {
    if (!canDownload.value) return
    if (file.image) { previewUrl.value = file.url; previewVisible.value = true }
    else download(file)
}
async function download(file) {
    if (!canDownload.value || downloading.value) return
    const url = new URL(file.url)
    if (url.origin !== location.origin || !url.pathname.startsWith('/plugins/addon/idcsmart_ticket/upload/')) {
        window.open(file.url, '_blank', 'noopener,noreferrer')
        return
    }
    const downloadController = new AbortController()
    downloads.add(downloadController)
    downloading.value = file.url
    actionError.value = ''
    const accountId = props.context.account.id
    try {
        const blob = await ticketApi.download({ name: file.saveName }, { signal: downloadController.signal })
        if (stopped || downloadController.signal.aborted || accountId !== props.context.account.id || !canDownload.value) return
        const objectUrl = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = objectUrl
        link.download = file.name
        document.body.append(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (cause) {
        if (!stopped && !downloadController.signal.aborted && accountId === props.context.account.id) actionError.value = cause.message || t('downloadFailed')
    } finally {
        downloads.delete(downloadController)
        if (!stopped && accountId === props.context.account.id) downloading.value = ''
    }
}

watch(() => props.context.account.id, () => {
    version++
    controller?.abort()
    actionController?.abort()
    downloads.forEach(item => item.abort())
    ticket.value = null
    types.value = []
    hosts.value = []
    message.value = { content: '', attachment: [] }
    quote.value = null
    closeVisible.value = false
    previewVisible.value = false
    busy.value = ''
    uploading.value = false
    actionError.value = ''
    lastUrge.value = 0
    load()
}, { immediate: true })
onMounted(() => document.addEventListener('visibilitychange', visibilityChanged))
onBeforeUnmount(() => {
    stopped = true
    version++
    controller?.abort()
    actionController?.abort()
    downloads.forEach(item => item.abort())
    clearTimeout(refreshTimer)
    clearTimeout(clockTimer)
    clearTimeout(highlightTimer)
    document.removeEventListener('visibilitychange', visibilityChanged)
})
</script>

<template>
    <section class="ticket-detail-page">
        <div class="ticket-detail-heading">
            <div><AButton type="text" :href="clientHref('ticket')" class="ticket-back"><template #icon><IconArrowLeft /></template>{{ t('back') }}</AButton><h1>{{ title }}</h1></div>
            <AButton :loading="refreshing" :disabled="Boolean(busy) || !readable" @click="load()"><template #icon><IconRefresh /></template>{{ t('refresh') }}</AButton>
        </div>
        <AAlert v-if="!readable" type="warning">{{ t('noPermission') }}</AAlert>
        <AAlert v-else-if="error" type="error">{{ error }}<template #action><AButton @click="load()">{{ t('retry') }}</AButton></template></AAlert>
        <ASpin :loading="loading" :tip="t('loading')" class="ticket-detail-spin">
            <template v-if="ticket && readable">
                <ACard :bordered="false" class="ticket-summary">
                    <div class="ticket-summary-top"><ATag :style="{ color: ticket.color }">{{ ticket.status }}</ATag><div class="ticket-summary-actions"><AButton v-if="canUrge" :disabled="Boolean(busy) || remainingUrge > 0" :loading="busy === 'urge'" :title="remainingUrge ? t('urgeWait', { minutes: Math.ceil(remainingUrge / 60) }) : undefined" @click="perform('urge')">{{ t('urge') }}</AButton><AButton v-if="canClose" status="danger" :disabled="Boolean(busy)" @click="closeVisible = true">{{ t('close') }}</AButton></div></div>
                    <ADescriptions :column="{ xs: 1, sm: 2, md: 3 }" layout="vertical" size="small">
                        <ADescriptionsItem :label="t('created')">{{ time(ticket.create_time) }}</ADescriptionsItem>
                        <ADescriptionsItem :label="t('department')">{{ department }}</ADescriptionsItem>
                        <ADescriptionsItem :label="t('products')"><div class="ticket-related-products"><a v-for="host in relatedHosts" :key="host.id" :href="clientHref('productdetail', { id: host.id })">{{ host.label }}</a><span v-if="!relatedHosts.length">—</span></div></ADescriptionsItem>
                        <ADescriptionsItem v-if="Number(ticket.node_num) > 0" :label="t('nodes')">{{ ticket.node_num }}</ADescriptionsItem>
                    </ADescriptions>
                </ACard>
                <ACard :title="t('conversation')" :bordered="false" class="ticket-conversation">
                    <AEmpty v-if="!messages.length" :description="t('noMessages')" />
                    <ol v-else class="ticket-messages">
                        <li v-for="item in messages" :id="'ticket-message-' + item.id" :key="item.id" :data-reply-id="item.id" class="ticket-message" :class="{ 'is-support': item.type === 'Admin', 'is-highlighted': highlighted === String(item.id) }">
                            <AAvatar :size="36" class="ticket-message-avatar" aria-hidden="true"><IconCustomerService v-if="item.type === 'Admin'" /><template v-else>{{ Array.from(String(sender(item)))[0] }}</template></AAvatar>
                            <div class="ticket-message-main">
                                <div class="ticket-message-meta"><strong>{{ sender(item) }}</strong><ATag v-if="String(item.id) === '0'" size="small">{{ t('original') }}</ATag><time>{{ time(item.create_time) }}</time></div>
                                <div class="ticket-message-bubble">
                                    <div v-if="item.quote_reply_id" class="ticket-quoted-message">
                                        <span v-if="!item.quoted">{{ t('deletedQuote') }}</span>
                                        <template v-else>
                                            <div class="ticket-quoted-heading">
                                                <strong>{{ t('quoted') }} · {{ sender(item.quoted.source) }}</strong>
                                                <AButton v-if="item.quoted.linked" type="text" size="mini" @click="goToMessage(item.quote_reply_id)">{{ t('viewOriginal') }}</AButton>
                                            </div>
                                            <p>{{ item.quoted.text }}</p>
                                            <span v-if="item.quoted.fileNames.length">{{ t('attachment') }} · {{ item.quoted.fileNames.join('、') }}</span>
                                        </template>
                                    </div>
                                    <div v-if="item.content_format === 'text'" class="ticket-message-content ticket-message-text" v-text="item.content" />
                                    <div v-else class="ticket-message-content" v-html="item.html" @click="previewContentImage" />
                                    <ul v-if="item.files.length" class="ticket-attachments">
                                        <li v-for="file in item.files" :key="file.url"><IconFile /><AButton type="text" :disabled="!canDownload" :title="file.image ? t('preview') : t('download')" @click="previewAttachment(file)">{{ file.name }}</AButton><AButton v-if="canDownload" type="text" :aria-label="t('download') + ' ' + file.name" :loading="downloading === file.url" :disabled="Boolean(downloading)" @click="download(file)"><template #icon><IconDownload /></template></AButton></li>
                                    </ul>
                                </div>
                                <AButton v-if="canReply && Number(item.id) > 0" type="text" size="small" class="ticket-quote-action" :disabled="Boolean(busy)" @click="quoteMessage(item)"><template #icon><IconMessage /></template>{{ t('quote') }}</AButton>
                            </div>
                        </li>
                    </ol>
                </ACard>
                <AAlert v-if="actionError" type="error" class="ticket-action-error">{{ actionError }}</AAlert>
                <div v-if="canReply" ref="composer" class="ticket-reply-region"><ACard :title="t('replyTitle')" :bordered="false" class="ticket-reply-card">
                    <div v-if="quote" class="ticket-selected-quote"><div><strong>{{ t('quoted') }} · {{ sender(quote) }}</strong><AButton type="text" size="mini" :disabled="Boolean(busy)" @click="quote = null">{{ t('cancelQuote') }}</AButton></div><p>{{ quotePreview }}</p></div>
                    <TicketMessageInput ref="messageInput" v-model="message" :disabled="Boolean(busy)" :max-length="3000" :placeholder="t('replyHint')" @uploading="uploading = $event" />
                    <div class="ticket-reply-actions"><AButton type="primary" :loading="busy === 'reply'" :disabled="Boolean(busy) || uploading" @click="perform('reply')">{{ t('send') }}</AButton></div>
                </ACard></div>
                <AAlert v-else type="info" class="ticket-reply-unavailable">{{ replyReason }}</AAlert>
            </template>
        </ASpin>
        <AModal v-model:visible="closeVisible" :title="t('closeTitle')" :footer="false" :width="440" :mask-closable="!busy" :closable="!busy" :esc-to-close="!busy">
            <p class="ticket-close-description">{{ t('closeConfirm', { title: ticket?.title || '' }) }}</p>
            <AAlert v-if="actionError" type="error">{{ actionError }}</AAlert>
            <div class="ticket-close-actions"><AButton :disabled="Boolean(busy)" @click="closeVisible = false">{{ t('cancel') }}</AButton><AButton status="danger" type="primary" :loading="busy === 'close'" :disabled="Boolean(busy) || !canClose" @click="perform('close')">{{ t('confirm') }}</AButton></div>
        </AModal>
        <AImagePreview v-model:visible="previewVisible" :src="previewUrl" />
    </section>
</template>

<style scoped lang="less">
.ticket-detail-page { display: flex; flex-direction: column; gap: 16px; min-width: 0; color: var(--hz-text,var(--color-text-1)); }
.ticket-detail-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.ticket-detail-heading > div { min-width: 0; }
.ticket-detail-heading h1 { margin: 10px 0 0; font-size: 21px; line-height: 1.5; font-weight: 600; overflow-wrap: anywhere; }
.ticket-back { padding-left: 0; }
.ticket-detail-spin { display: flex; min-width: 0; min-height: 160px; flex-direction: column; gap: 16px; }
.ticket-summary,.ticket-conversation,.ticket-reply-card { min-width: 0; border-radius: 0; background: var(--hz-surface,var(--color-bg-2)); }
.ticket-summary :deep(.arco-card-body),.ticket-conversation :deep(.arco-card-body),.ticket-reply-card :deep(.arco-card-body) { padding: 20px; }
.ticket-summary-top { display: flex; justify-content: space-between; gap: 12px; align-items: center; margin-bottom: 18px; }
.ticket-summary-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.ticket-related-products { display: flex; flex-wrap: wrap; gap: 6px 12px; }
.ticket-related-products a { color: rgb(var(--primary-6)); text-decoration: none; overflow-wrap: anywhere; }
.ticket-summary :deep(.arco-descriptions-item-value) { overflow-wrap: anywhere; }
.ticket-conversation :deep(.arco-card-body) { background: var(--hz-soft,var(--color-fill-1)); padding: 24px; }
.ticket-messages { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 24px; }
.ticket-message { --ticket-bubble: rgb(var(--primary-1)); display: flex; flex-direction: row-reverse; align-items: flex-start; gap: 12px; min-width: 0; word-break: break-word; overflow-wrap: anywhere; scroll-margin-top: calc(var(--client-header-height,50px) + 20px); }
.ticket-message.is-support { --ticket-bubble: var(--hz-surface,var(--color-bg-2)); flex-direction: row; }
.ticket-message-avatar { flex: none; margin-top: 24px; background: rgb(var(--primary-2)); color: rgb(var(--primary-6)); font-size: 16px; }
.ticket-message.is-support .ticket-message-avatar { background: var(--color-fill-3); color: var(--color-text-2); }
.ticket-message-main { display: flex; flex-direction: column; align-items: flex-end; max-width: 78%; min-width: 0; }
.ticket-message.is-support .ticket-message-main { align-items: flex-start; }
.ticket-message-meta { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; align-items: center; min-width: 0; margin-bottom: 7px; color: var(--hz-muted,var(--color-text-3)); font-size: 12px; line-height: 17px; }
.ticket-message.is-support .ticket-message-meta { justify-content: flex-start; }
.ticket-message-meta strong { font-weight: 400; min-width: 0; }
.ticket-message-meta time { font-size: 11px; }
.ticket-message-bubble { position: relative; min-width: 0; max-width: 100%; box-sizing: border-box; padding: 12px 16px; background: var(--ticket-bubble); color: var(--color-text-1); transition: outline-color 160ms ease; }
.ticket-message-bubble::before { content: ''; position: absolute; top: 12px; right: -6px; border-top: 6px solid transparent; border-bottom: 6px solid transparent; border-left: 6px solid var(--ticket-bubble); }
.ticket-message.is-support .ticket-message-bubble::before { right: auto; left: -6px; border-left: 0; border-right: 6px solid var(--ticket-bubble); }
.ticket-message.is-highlighted .ticket-message-bubble { outline: 2px solid rgb(var(--primary-6)); outline-offset: 2px; }
.ticket-message-content { line-height: 1.8; min-width: 0; overflow-wrap: anywhere; }
.ticket-message-text { white-space: pre-wrap; }
.ticket-message-content :deep(img) { max-width: 100%; height: auto; cursor: zoom-in; }
.ticket-message-content :deep(pre) { white-space: pre-wrap; max-width: 100%; overflow: auto; }
.ticket-message-content :deep(table) { display: block; max-width: 100%; overflow: auto; border-collapse: collapse; }
.ticket-message-content :deep(td),.ticket-message-content :deep(th) { border: 1px solid var(--color-border-3); padding: 4px 8px; }
.ticket-message-content :deep(a) { color: rgb(var(--primary-6)); }
.ticket-message-content :deep(p) { margin: 0 0 10px; }
.ticket-message-content :deep(p:last-child) { margin-bottom: 0; }
.ticket-quote-action { margin-top: 4px; padding: 0 4px; color: var(--color-text-3); font-size: 12px; }
.ticket-attachments { display: flex; flex-direction: column; list-style: none; padding: 0; margin: 12px 0 0; gap: 4px; }
.ticket-attachments li { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ticket-attachments li > :deep(.arco-icon) { flex: none; }
.ticket-attachments li > :deep(.arco-btn:first-of-type) { min-width: 0; height: auto; text-align: left; white-space: normal; overflow-wrap: anywhere; }
.ticket-attachments li > :deep(.arco-btn:last-child) { flex: none; }
.ticket-quoted-message,.ticket-selected-quote { padding: 12px; margin-bottom: 14px; border-left: 2px solid var(--color-border-3); background: var(--color-fill-2); color: var(--hz-muted,var(--color-text-2)); font-size: 12px; }
.ticket-quoted-heading,.ticket-selected-quote > div { display: flex; justify-content: space-between; gap: 8px; align-items: start; }
.ticket-quoted-heading { flex-wrap: wrap; }
.ticket-quoted-heading strong { flex: 1 1 150px; }
.ticket-quoted-heading :deep(.arco-btn) { max-width: 100%; height: auto; min-height: 24px; padding: 0; white-space: normal; text-align: left; }
.ticket-quoted-message p,.ticket-selected-quote p { margin: 8px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 110px; overflow: auto; }
.ticket-selected-quote { background: var(--hz-soft,var(--color-fill-1)); }
.ticket-reply-actions,.ticket-close-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 16px; }
.ticket-close-description { overflow-wrap: anywhere; line-height: 1.8; }
@media(max-width:600px) {
    .ticket-detail-heading { align-items: flex-start; }
    .ticket-detail-heading h1 { font-size: 18px; }
    .ticket-detail-heading > .arco-btn { flex: none; }
    .ticket-summary :deep(.arco-card-body),.ticket-conversation :deep(.arco-card-body),.ticket-reply-card :deep(.arco-card-body) { padding: 14px; }
    .ticket-message { gap: 10px; }
    .ticket-message-main { max-width: calc(100% - 46px); }
    .ticket-message-bubble { padding: 10px 12px; }
    .ticket-message-meta { gap: 6px; }
    .ticket-summary-actions { gap: 6px; }
}
@media(prefers-reduced-motion:reduce) { .ticket-message-bubble { transition: none; } }
</style>
