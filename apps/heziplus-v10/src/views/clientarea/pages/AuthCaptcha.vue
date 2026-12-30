<script setup>
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Form as AForm, FormItem as AFormItem, Input as AInput, Modal as AModal } from '@arco-design/web-vue'
import { authApi, parseCaptcha, verifyCaptcha } from './auth-api.js'
import { mountCaptchaWidget } from './captcha-widget.js'
import messages from './auth-locales.js'

const { t } = useI18n({ useScope: 'local', messages })
const loading = ref(false)
const busy = ref(false)
const error = ref('')
const image = ref('')
const token = ref('')
const code = ref('')
const revision = ref(0)
let pending
let controller
let disposeWidget
function clearWidget() {
    disposeWidget?.()
    disposeWidget = undefined
}
async function refresh() {
    if (!pending || busy.value || loading.value) return
    const own = ++revision.value
    controller?.abort()
    const request = controller = new AbortController()
    loading.value = true
    clearWidget()
    token.value = ''
    code.value = ''
    error.value = ''
    try {
        const result = parseCaptcha(await authApi.captcha({ signal: request.signal }))
        if (own !== revision.value) return
        if (result.html) {
            if (image.value) {
                image.value = ''
                await nextTick()
                if (own !== revision.value) return
            }
            loading.value = false
            const widget = mountCaptchaWidget(result.html, request.signal, { verified: settle, cancel: close, failed: widgetFailed })
            disposeWidget = widget.dispose
            await widget.ready
        } else {
            image.value = result.image
            token.value = result.token
        }
    } catch {
        if (own !== revision.value) return
        widgetFailed()
    }
    finally { if (own === revision.value) loading.value = false }
}
function widgetFailed() {
    if (!pending) return
    const message = t('auth.captchaUnsupported')
    if (image.value) error.value = message
    else settle(undefined, new Error(message))
}
function settle(result, failure = Object.assign(new Error('cancelled'), { cancelled: true })) {
    const request = pending
    pending = null
    document.removeEventListener('keydown', cancelOnEscape)
    ++revision.value
    controller?.abort()
    image.value = ''
    clearWidget()
    loading.value = false
    busy.value = false
    if (result) request?.resolve(result)
    else request?.reject(failure)
}
function close() { if (!busy.value) settle() }
function cancelOnEscape(event) {
    if (event.key === 'Escape' && !image.value && !event.isComposing) close()
}
function open() {
    settle()
    return new Promise((resolve, reject) => {
        pending = { resolve, reject }
        document.addEventListener('keydown', cancelOnEscape)
        refresh()
    })
}
async function confirm() {
    if (busy.value || loading.value || !token.value) return
    if (!code.value.trim()) { error.value = t('auth.required'); return }
    busy.value = true
    error.value = ''
    const own = revision.value
    try {
        const result = await verifyCaptcha(code.value.replace(/\s/g, ''), token.value, controller.signal)
        if (own === revision.value) settle(result)
    } catch (cause) { if (own === revision.value) error.value = cause.message || t('auth.failed') }
    finally { if (own === revision.value) busy.value = false }
}
onBeforeUnmount(() => settle())
defineExpose({ open })
</script>

<template>
    <AModal v-if="image" :visible="true" :title="t('auth.captcha')" :width="430" :footer="false" :mask-closable="false" :closable="!busy" :esc-to-close="!busy" @cancel="close">
        <AAlert v-if="error" type="error" style="margin-bottom:16px">{{ error }}</AAlert>
        <AForm :model="{ code }" layout="vertical" novalidate @submit-success="confirm">
            <AFormItem field="code" :label="t('auth.captchaCode')" required>
                <div class="auth-captcha-field">
                    <AInput v-model="code" autocomplete="off" :disabled="busy || !token" :input-attrs="{ 'aria-label': t('auth.captchaCode') }" allow-clear />
                    <AButton :aria-label="t('auth.captchaRefresh')" :disabled="busy || loading" @click="refresh" class="auth-captcha-image">
                        <img :src="image" :alt="t('auth.captchaRefresh')" />
                    </AButton>
                </div>
            </AFormItem>
            <div class="auth-captcha-actions"><AButton :disabled="busy" @click="close">{{ t('auth.cancel') }}</AButton><AButton type="primary" html-type="submit" :loading="busy" :disabled="!token">{{ t('auth.confirm') }}</AButton></div>
        </AForm>
    </AModal>
</template>

<style scoped>
.auth-captcha-field { display:flex;gap:12px;width:100%;align-items:center; }
.auth-captcha-image { width:120px;min-width:120px;height:42px;padding:0;background:#fff;border:1px solid var(--color-border-2); }
.auth-captcha-image img { max-width:100%;max-height:100%;object-fit:contain; }
.auth-captcha-actions { display:flex;justify-content:flex-end;gap:10px; }
</style>
