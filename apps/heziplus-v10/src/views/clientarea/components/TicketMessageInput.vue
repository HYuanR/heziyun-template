<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Textarea as ATextarea, Upload as AUpload } from '@arco-design/web-vue'
import { IconUpload } from '@arco-design/web-vue/es/icon'
import { readClientToken } from '/api/clientarea.js'
import { ticketApi } from '../ticket-api.js'
import messages from '../ticket-locales.js'

const props = defineProps({
    modelValue: { type: Object, required: true },
    disabled: Boolean,
    maxLength: { type: Number, default: 3000 },
    placeholder: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'uploading'])
const { t } = useI18n({ useScope: 'local', messages })
const upload = ref(null)
const files = ref([])
const error = ref('')
const requests = new Map()
const extensions = ['png', 'jpg', 'jpeg', 'gif', 'doc', 'docx', 'key', 'numbers', 'pages', 'pdf', 'ppt', 'pptx', 'txt', 'rtf', 'vcf', 'xls', 'xlsx', 'zip', 'md', 'ofd', 'xml', 'ico', 'apk', 'mp4']
const accept = extensions.map(extension => '.' + extension).join(',')
const content = computed({
    get: () => props.modelValue.content || '',
    set: value => emit('update:modelValue', { ...props.modelValue, content: value }),
})
let active = true

function revoke(file) {
    if (file.url?.startsWith('blob:')) URL.revokeObjectURL(file.url)
}
function reportUploads(list = files.value) {
    emit('uploading', list.some(file => file.status !== 'done'))
}
function syncAttachments(list) {
    const attachment = list.filter(file => file.status === 'done' && file.response?.save_name).map(file => file.response.save_name)
    emit('update:modelValue', { ...props.modelValue, attachment })
    reportUploads(list)
}
function beforeUpload(file) {
    if (props.disabled) return false
    if (file.size > 150 * 1024 * 1024) { error.value = t('fileTooLarge'); return false }
    if (!extensions.includes(file.name.split('.').pop().toLowerCase())) { error.value = t('fileTypeInvalid'); return false }
    return true
}
function sendFile(options) {
    const controller = new AbortController()
    const uid = options.fileItem.uid
    const token = readClientToken()
    requests.set(uid, controller)
    emit('uploading', true)
    error.value = ''
    ticketApi.upload(options.fileItem.file, {
        signal: controller.signal,
        onUploadProgress(event) {
            if (active && !controller.signal.aborted && event.total) options.onProgress(event.loaded / event.total)
        },
    }).then(data => {
        if (!active || controller.signal.aborted || token !== readClientToken()) return
        if (typeof data.save_name !== 'string' || !data.save_name) throw new Error(t('uploadFailed'))
        options.onSuccess(data)
    }).catch(failure => {
        if (!active || controller.signal.aborted || token !== readClientToken()) return
        error.value = failure.message || t('uploadFailed')
        options.onError(failure)
    }).finally(() => {
        if (requests.get(uid) === controller) requests.delete(uid)
        if (active) reportUploads()
    })
    return { abort: () => controller.abort() }
}
function beforeRemove(file) {
    if (props.disabled) return false
    requests.get(file.uid)?.abort()
    requests.delete(file.uid)
    revoke(file)
    reportUploads(files.value.filter(item => item.uid !== file.uid))
    return true
}
function paste(event) {
    if (props.disabled) return
    const images = Array.from(event.clipboardData?.items || [])
        .filter(item => item.kind === 'file' && item.type.startsWith('image/'))
        .map(item => item.getAsFile()).filter(Boolean)
    if (!images.length) return
    event.preventDefault()
    const stamp = Date.now()
    upload.value?.upload(images.map((image, index) => new File([image], `paste-${stamp}-${index}.${image.type.split('/')[1].replace('jpeg', 'jpg')}`, { type: image.type })))
}
function reset() {
    requests.forEach(controller => controller.abort())
    requests.clear()
    files.value.forEach(revoke)
    files.value = []
    error.value = ''
    emit('uploading', false)
}
watch(() => props.modelValue.attachment, attachment => {
    const current = files.value.filter(file => file.status === 'done').map(file => file.response?.save_name)
    const values = Array.isArray(attachment) ? attachment : []
    if (JSON.stringify(current) === JSON.stringify(values)) return
    reset()
    files.value = values.map((name, index) => ({ uid: 'saved-' + index, name: name.split('^').pop(), status: 'done', response: { save_name: name } }))
}, { immediate: true })
onBeforeUnmount(() => { active = false; reset() })
defineExpose({ reset })
</script>

<template>
    <div class="ticket-message-input">
        <ATextarea v-model="content" :disabled="disabled" :max-length="maxLength" show-word-limit
            :auto-size="{ minRows: 7, maxRows: 16 }" :placeholder="placeholder || t('contentPlaceholder')" @paste="paste" />
        <div class="ticket-message-uploads">
            <AUpload ref="upload" v-model:file-list="files" :custom-request="sendFile" :on-before-upload="beforeUpload"
                :on-before-remove="beforeRemove" :accept="accept" :disabled="disabled" :show-link="false" image-preview multiple @change="syncAttachments">
                <template #upload-button><AButton :disabled="disabled"><template #icon><IconUpload /></template>{{ t('upload') }}</AButton></template>
            </AUpload>
            <span class="ticket-message-hint">{{ t('uploadHint') }}</span>
        </div>
        <AAlert v-if="error" type="error" closable @close="error = ''">{{ error }}</AAlert>
    </div>
</template>

<style scoped>
.ticket-message-input { width:100%; min-width:0; }
.ticket-message-uploads { margin-top:12px; }
.ticket-message-hint { display:block; margin-top:8px; color:var(--color-text-3); font-size:12px; line-height:1.6; }
.ticket-message-input :deep(.arco-upload) { width:100%; }
.ticket-message-input :deep(.arco-upload-list-item) { max-width:100%; }
.ticket-message-input :deep(.arco-alert) { margin-top:10px; }
</style>
