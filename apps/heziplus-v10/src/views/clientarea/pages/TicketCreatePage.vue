<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Card as ACard, Empty as AEmpty, Form as AForm, FormItem as AFormItem, Input as AInput, Select as ASelect, Spin as ASpin } from '@arco-design/web-vue'
import { IconArrowLeft } from '@arco-design/web-vue/es/icon'
import { ticketApi } from '../ticket-api.js'
import { clientHref, navigateClient } from '../routes.js'
import { sanitizeDescriptionHtml } from '@/views/goodsList/utils/product-description.js'
import TicketMessageInput from '../components/TicketMessageInput.vue'
import messages from '../ticket-locales.js'

const props = defineProps({ context: { type: Object, required: true } })
const { t, locale } = useI18n({ useScope: 'local', messages })
const form = reactive({ title: '', ticket_type_id: '', host_id: '' })
const formRef = ref(null)
const message = ref({ content: '', attachment: [] })
const departments = ref([])
const hosts = ref([])
const departmentRule = ref(null)
const config = ref({})
const loading = ref(false)
const departmentLoading = ref(false)
const busy = ref(false)
const uploading = ref(false)
const error = ref('')
const departmentError = ref('')
const emptyMessage = ref('')
let controller
let departmentController
let submitController
let departmentVersion = 0
let loadVersion = 0
let active = true
const sourceHostId = new URLSearchParams(location.search).get('host_id') || ''
const canCreate = computed(() => props.context.can('TicketController::create'))
const selectedDepartment = computed(() => departments.value.find(item => String(item.id) === String(form.ticket_type_id)))
const departmentOptions = computed(() => departments.value.filter(item => Number(item.hidden) !== 1).map(item => ({
    value: item.id,
    label: Number(item.disabled) === 1 && item.disabled_reason ? `${item.name} (${item.disabled_reason})` : item.name,
    disabled: Number(item.disabled) === 1,
})))
const hostRequired = computed(() => Number(departmentRule.value?.host_required) === 1)
const rules = computed(() => ({
    title: [{ required: true, message: t('titleRequired') }],
    ticket_type_id: [{ required: true, message: t('departmentRequired') }],
    host_id: [{ required: hostRequired.value, message: t('hostRequired') }],
}))
const hostOptions = computed(() => hosts.value.map(item => ({
    value: item.id,
    label: `${item.product_name || t('unknownHost')} (${item.dedicate_ip || item.name || item.id})`,
})))
const notice = computed(() => Number(config.value.ticket_notice_open) === 1 ? sanitizeDescriptionHtml(config.value.ticket_notice_description || '') : '')
const departmentMessage = computed(() => departmentError.value || (form.ticket_type_id && !departmentLoading.value && !hosts.value.length ? emptyMessage.value || t('noHosts') : ''))

async function load() {
    const version = ++loadVersion
    controller?.abort()
    controller = new AbortController()
    loading.value = true
    error.value = ''
    try {
        const options = { signal: controller.signal }
        const types = await ticketApi.types(options)
        if (!active || version !== loadVersion) return
        if (!Array.isArray(types.list)) throw new Error(t('loadFailed'))
        departments.value = types.list
        ticketApi.config(options).then(value => {
            if (active && version === loadVersion) config.value = value
        }).catch(() => {})
    } catch (failure) {
        if (active && version === loadVersion && !controller.signal.aborted) error.value = failure.message || t('loadFailed')
    } finally {
        if (active && version === loadVersion) loading.value = false
    }
}
async function loadDepartment() {
    const version = ++departmentVersion
    departmentController?.abort()
    departmentController = new AbortController()
    const selectedHost = form.host_id || sourceHostId
    const id = form.ticket_type_id
    form.host_id = ''
    hosts.value = []
    departmentRule.value = null
    departmentError.value = ''
    emptyMessage.value = ''
    departmentLoading.value = Boolean(id)
    if (!id) return
    if (!selectedDepartment.value || Number(selectedDepartment.value.disabled) === 1 || Number(selectedDepartment.value.hidden) === 1) {
        departmentError.value = selectedDepartment.value?.disabled_reason || t('departmentInvalid')
        departmentLoading.value = false
        return
    }
    try {
        const options = { signal: departmentController.signal }
        const products = []
        let page = 1
        let data
        do {
            data = await ticketApi.departmentHosts(id, { page }, options)
            if (!active || version !== departmentVersion) return
            if (!Array.isArray(data.list) || String(data.department?.id) !== String(id) ||
                !Number.isInteger(Number(data.limit)) || Number(data.limit) <= 0 ||
                !Number.isInteger(Number(data.count)) || Number(data.count) < 0 ||
                (Number(data.count) > products.length && !data.list.length)) throw new Error(t('departmentFailed'))
            products.push(...data.list)
            page++
        } while ((page - 1) * Number(data.limit) < Number(data.count))
        departmentRule.value = data.department
        hosts.value = products
        emptyMessage.value = data.empty_message || ''
        const previousHost = products.find(item => String(item.id) === String(selectedHost))
        if (previousHost) form.host_id = previousHost.id
    } catch (failure) {
        if (active && version === departmentVersion && !departmentController.signal.aborted) departmentError.value = failure.message || t('departmentFailed')
    } finally {
        if (active && version === departmentVersion) departmentLoading.value = false
    }
}
async function submit() {
    if (!canCreate.value || busy.value) return
    error.value = ''
    if (!form.title.trim()) { error.value = t('titleRequired'); return }
    if (!form.ticket_type_id) { error.value = t('departmentRequired'); return }
    if (departmentLoading.value) { error.value = t('departmentLoading'); return }
    if (departmentError.value || String(departmentRule.value?.id) !== String(form.ticket_type_id)) { error.value = departmentError.value || t('departmentFailed'); return }
    if (hostRequired.value && !form.host_id) { error.value = t('hostRequired'); return }
    if (form.host_id && !hosts.value.some(item => String(item.id) === String(form.host_id))) { error.value = t('hostInvalid'); return }
    if (!message.value.content.trim()) { error.value = t('contentRequired'); return }
    if (uploading.value) { error.value = t('uploading'); return }
    busy.value = true
    submitController = new AbortController()
    try {
        const result = await ticketApi.create({
            title: form.title,
            ticket_type_id: form.ticket_type_id,
            host_ids: form.host_id ? [form.host_id] : [],
            content: message.value.content,
            content_format: 'text',
            attachment: [...message.value.attachment],
        }, { signal: submitController.signal })
        if (!active) return
        if (!/^[1-9]\d*$/.test(String(result.id))) throw new Error(t('operationFailed'))
        navigateClient(clientHref('ticketDetail', { id: result.id }))
    } catch (failure) {
        if (active && !submitController.signal.aborted) error.value = failure.message || t('operationFailed')
    } finally {
        if (active) busy.value = false
    }
}
watch(() => form.ticket_type_id, loadDepartment)
watch([() => form.ticket_type_id, () => form.host_id, hostRequired], () => {
    formRef.value?.clearValidate(['ticket_type_id', 'host_id'])
    error.value = ''
}, { flush: 'post' })
watch(locale, () => {
    load()
    if (form.ticket_type_id) loadDepartment()
})
load()
onBeforeUnmount(() => {
    active = false
    controller?.abort()
    departmentController?.abort()
    submitController?.abort()
})
</script>

<template>
    <section class="ticket-create-page">
        <div class="ticket-create-heading"><div><AButton type="text" :href="clientHref('ticket')"><template #icon><IconArrowLeft /></template>{{ t('back') }}</AButton><h1>{{ t('create') }}</h1></div></div>
        <AAlert v-if="!canCreate" type="warning">{{ t('noPermission') }}</AAlert>
        <ASpin v-else :loading="loading" class="ticket-create-spin">
            <ACard :bordered="false" class="ticket-create-card">
                <AAlert v-if="error" type="error" class="ticket-create-error">{{ error }}<template v-if="!departments.length" #action><AButton @click="load">{{ t('retry') }}</AButton></template></AAlert>
                <div v-if="notice" class="ticket-create-notice" v-html="notice" />
                <AEmpty v-if="!loading && !error && !departmentOptions.length" :description="t('noDepartments')" />
                <AForm v-if="departmentOptions.length" ref="formRef" :model="form" :rules="rules" layout="vertical" @submit="submit">
                    <AFormItem field="title" :label="t('title')" required><AInput v-model="form.title" :max-length="150" show-word-limit :disabled="busy" :placeholder="t('titlePlaceholder')" /></AFormItem>
                    <div class="ticket-create-selects">
                        <AFormItem field="ticket_type_id" :label="t('department')" required><ASelect v-model="form.ticket_type_id" :options="departmentOptions" :disabled="busy" :placeholder="t('departmentPlaceholder')" allow-clear allow-search /></AFormItem>
                        <AFormItem field="host_id" :label="t('product')" :required="hostRequired"><ASelect v-model="form.host_id" :options="hostOptions" :loading="departmentLoading" :disabled="busy || !form.ticket_type_id || departmentLoading || Boolean(departmentError)" :placeholder="t('productPlaceholder')" allow-clear allow-search /></AFormItem>
                    </div>
                    <p v-if="departmentMessage" class="ticket-create-department-message" :class="{ 'is-error': departmentError }">{{ departmentMessage }}<AButton v-if="departmentError" type="text" size="small" @click="loadDepartment">{{ t('retry') }}</AButton></p>
                    <AFormItem :label="t('content')" required><TicketMessageInput v-model="message" :disabled="busy" :placeholder="selectedDepartment?.description || t('contentPlaceholder')" @uploading="uploading = $event" /></AFormItem>
                    <div class="ticket-create-actions"><AButton type="primary" html-type="submit" :loading="busy" :disabled="loading || departmentLoading || uploading">{{ t('submit') }}</AButton><AButton :href="clientHref('ticket')" :disabled="busy">{{ t('cancel') }}</AButton></div>
                </AForm>
            </ACard>
        </ASpin>
    </section>
</template>

<style scoped>
.ticket-create-page { min-width:0; color:var(--color-text-1); }
.ticket-create-heading { display:flex; justify-content:space-between; margin-bottom:18px; }
.ticket-create-heading :deep(.arco-btn) { margin-left:-12px; color:var(--color-text-3); }
.ticket-create-heading h1 { margin:8px 0 0; font-size:22px; font-weight:600; }
.ticket-create-spin { display:block; min-height:260px; }
.ticket-create-card { max-width:1080px; border-radius:0; }
.ticket-create-card :deep(.arco-card-body) { padding:24px; }
.ticket-create-selects { display:grid; grid-template-columns:1fr 1fr; gap:20px; }
.ticket-create-notice { margin-bottom:20px; padding:12px 16px; background:var(--color-fill-1); color:var(--color-text-2); line-height:1.7; overflow-wrap:anywhere; }
.ticket-create-notice :deep(p) { margin:0; }
.ticket-create-notice :deep(img) { max-width:100%; height:auto; }
.ticket-create-notice :deep(table) { display:block; max-width:100%; overflow:auto; }
.ticket-create-error { margin-bottom:18px; }
.ticket-create-department-message { margin:-6px 0 20px; color:var(--color-text-3); font-size:12px; line-height:1.7; }
.ticket-create-department-message.is-error { color:rgb(var(--danger-6)); }
.ticket-create-actions { display:flex; flex-wrap:wrap; gap:12px; padding-top:8px; }
@media(max-width:640px) { .ticket-create-card :deep(.arco-card-body) { padding:16px; } .ticket-create-selects { grid-template-columns:1fr; gap:0; } }
</style>
