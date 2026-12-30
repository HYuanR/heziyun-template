<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import QRCode from 'qrcode'
import { Alert as AAlert, Button as AButton, Form as AForm, FormItem as AFormItem, Input as AInput, InputPassword as AInputPassword, Modal as AModal, Select as ASelect, Spin as ASpin } from '@arco-design/web-vue'
import AuthCaptcha from './AuthCaptcha.vue'
import { authApi, safeAuthUrl } from './auth-api.js'
import messages from './auth-locales.js'

const props = defineProps({ commonData: { type: Object, default: () => ({}) }, actionType: { type: String, default: 'exception_login' } })
const { t } = useI18n({ useScope: 'local', messages })
const captcha = ref(null)
const visible = ref(false)
const methods = ref([])
const methodId = ref('')
const value = ref('')
const error = ref('')
const notice = ref('')
const sending = ref(false)
const verifying = ref(false)
const cooldown = ref(0)
const certification = ref(null)
const qr = ref('')
const verified = ref(false)
const method = computed(() => methods.value.find(item => item.value === methodId.value) || {})
const methodLabels = computed(() => ({ phone_code: t('auth.securityPhone'), email_code: t('auth.securityEmail'), operate_password: t('auth.operationPassword'), certification: t('auth.certification') }))
let pending
let timer
let cooldownTimer
let controller
let version = 0
let expires = 0
function stop() { clearTimeout(timer); controller?.abort() }
function close() {
    if (sending.value) return
    stop()
    visible.value = false
    pending?.reject(Object.assign(new Error('cancelled'), { cancelled: true }))
    pending = null
}
function open(available) {
    close()
    methods.value = available.filter(item => ['phone_code', 'email_code', 'operate_password', 'certification'].includes(item.value))
    if (!methods.value.length) return Promise.reject(new Error(t('auth.noMethods')))
    error.value = ''
    notice.value = ''
    visible.value = true
    methodId.value = ''
    methodId.value = methods.value[0].value
    return new Promise((resolve, reject) => { pending = { resolve, reject } })
}
function params() {
    return { account: method.value.account, phone_code: method.value.phone_code, security_verify_token: method.value.security_verify_token || '' }
}
async function checkCertification(automatic = false, own = version) {
    if (!certification.value || verifying.value || !visible.value) return
    verifying.value = true
    try {
        const result = await authApi.certificationStatus({ ...params(), certify_id: certification.value.certify_id }, { signal: controller.signal })
        if (own !== version || !visible.value) return
        if (Number(result.verify_status) === 1) { verified.value = true; value.value = certification.value.certify_id; confirm(); return }
        if (!automatic) notice.value = t('auth.certificationPending')
    } catch (cause) { if (!controller.signal.aborted) error.value = cause.message || t('auth.failed') }
    finally { if (own === version) verifying.value = false }
    if (automatic && own === version && visible.value && !error.value && Date.now() < expires) timer = setTimeout(() => checkCertification(true, own), 3000)
}
async function beginCertification() {
    const own = ++version
    stop()
    controller = new AbortController()
    certification.value = null
    qr.value = ''
    verified.value = false
    error.value = ''
    verifying.value = true
    try {
        const data = await authApi.certification(params())
        if (own !== version || !visible.value) return
        if (!data?.certify_id || !safeAuthUrl(data.certify_url)) throw new Error(t('auth.failed'))
        certification.value = data
        qr.value = await QRCode.toDataURL(data.certify_url, { width: 200, margin: 1 })
        expires = Date.now() + 300000
        timer = setTimeout(() => checkCertification(true, own), 3000)
    } catch (cause) { if (own === version) error.value = cause.message || t('auth.failed') }
    finally { if (own === version) verifying.value = false }
}
async function sendCode() {
    if (sending.value || cooldown.value) return
    sending.value = true
    error.value = ''
    try {
        const challenge = Number(props.commonData.captcha_client_security_verify) === 1 ? await captcha.value.open() : {}
        const phone = methodId.value === 'phone_code'
        await authApi.sendCode(phone ? 'phone' : 'email', { action: props.actionType, ...(phone ? { phone: method.value.account, phone_code: method.value.phone_code } : { email: method.value.account }), ...challenge })
        notice.value = t('auth.codeSent')
        cooldown.value = 60
        clearInterval(cooldownTimer)
        cooldownTimer = setInterval(() => { if (--cooldown.value <= 0) clearInterval(cooldownTimer) }, 1000)
    } catch (cause) { if (!cause.cancelled) error.value = cause.message || t('auth.failed') }
    finally { sending.value = false }
}
function confirm() {
    if (sending.value || !value.value || methodId.value === 'certification' && !verified.value) { error.value = t('auth.required'); return }
    const result = {
        security_verify_method: methodId.value, security_verify_value: value.value,
        certify_id: methodId.value === 'certification' ? certification.value.certify_id : '', security_verify_token: method.value.security_verify_token || '',
    }
    stop()
    visible.value = false
    const request = pending
    pending = null
    request?.resolve(result)
}
watch(methodId, id => {
    ++version
    stop()
    value.value = ''
    error.value = ''
    notice.value = ''
    certification.value = null
    verified.value = false
    verifying.value = false
    if (id === 'certification') beginCertification()
}, { flush: 'sync' })
onBeforeUnmount(() => { ++version; stop(); clearInterval(cooldownTimer); pending?.reject(Object.assign(new Error('cancelled'), { cancelled: true })) })
defineExpose({ open })
</script>

<template>
    <AModal :visible="visible" :title="t('auth.security')" :width="480" :footer="false" :mask-closable="false" :closable="!sending" @cancel="close">
        <AAlert v-if="error" type="error" style="margin-bottom:16px">{{ error }}</AAlert>
        <AAlert v-if="notice" type="info" style="margin-bottom:16px">{{ notice }}</AAlert>
        <AForm :model="{ value }" layout="vertical" novalidate @submit-success="confirm">
            <AFormItem :label="t('auth.verifyMethod')"><ASelect v-model="methodId" :options="methods.map(item => ({ value: item.value, label: item.label || methodLabels[item.value] }))" :disabled="sending" /></AFormItem>
            <template v-if="methodId === 'certification'">
                <div class="auth-security-qr"><ASpin v-if="verifying && !qr" /><img v-if="qr" :src="qr" :alt="t('auth.certification')" /><p>{{ t('auth.certificationHint') }}</p><a v-if="certification" :href="safeAuthUrl(certification.certify_url)" target="_blank" rel="noopener noreferrer">{{ t('auth.openCertification') }}</a></div>
                <AButton :loading="verifying" :disabled="!certification" @click="checkCertification(false)">{{ t('auth.checkCertification') }}</AButton>
            </template>
            <AFormItem v-else field="value" :label="method.label || methodLabels[methodId]" required>
                <div class="auth-security-code"><AInputPassword v-if="methodId === 'operate_password'" v-model="value" autocomplete="current-password" :disabled="sending" :input-attrs="{ 'aria-label': method.label || methodLabels[methodId] }" /><AInput v-else v-model="value" autocomplete="one-time-code" :disabled="sending" :placeholder="method.tip" :input-attrs="{ 'aria-label': method.label || methodLabels[methodId] }" /><AButton v-if="['phone_code','email_code'].includes(methodId)" :loading="sending" :disabled="cooldown > 0" @click="sendCode">{{ cooldown ? t('auth.resend', { seconds: cooldown }) : t('auth.sendCode') }}</AButton></div>
            </AFormItem>
            <div class="auth-security-actions"><AButton :disabled="sending" @click="close">{{ t('auth.cancel') }}</AButton><AButton type="primary" html-type="submit" :disabled="methodId === 'certification' && !verified || sending">{{ t('auth.confirm') }}</AButton></div>
        </AForm>
        <AuthCaptcha ref="captcha" />
    </AModal>
</template>

<style scoped>
.auth-security-code { display:flex;gap:10px;width:100%; }.auth-security-code .arco-input-wrapper { min-width:0; }
.auth-security-actions { display:flex;gap:10px;justify-content:flex-end;margin-top:20px; }
.auth-security-qr { text-align:center;margin:16px 0; }.auth-security-qr img { width:200px;height:200px; }.auth-security-qr p { color:var(--color-text-3);line-height:1.7; }
</style>
