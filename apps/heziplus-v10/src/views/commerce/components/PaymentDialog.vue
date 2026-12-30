<script setup>
import { settlePromises } from '@/utils/compat.js'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import QRCode from 'qrcode'
import {
    Alert as AAlert, Button as AButton, Checkbox as ACheckbox, Empty as AEmpty,
    ImagePreview as AImagePreview, Modal as AModal, Radio as ARadio, RadioGroup as ARadioGroup, Spin as ASpin,
    Step as AStep, Steps as ASteps, Upload as AUpload,
} from '@arco-design/web-vue'
import { IconCheck } from '@arco-design/web-vue/es/icon'
import {
    paymentMethods, paymentStatus, getPaymentOrder, createPayment, useBalance,
    cancelBalance, getCreditDetails, creditPay, getPaymentAccount,
    submitOfflinePayment, submitPaymentProof, changePaymentMethod, uploadPaymentProof,
} from '/api/commerce.js'
import { commonConfig } from '/api/product.js'
import messages from '../payment-locales.js'
import { paymentUrl, readPaymentResponse } from '../payment/response.js'

const props = defineProps({
    visible: Boolean,
    orderId: { type: [String, Number], default: '' },
    amount: { type: [String, Number], default: '' },
    allowCredit: { type: Boolean, default: true },
})
const emit = defineEmits(['update:visible', 'success', 'cancel'])
const { t, locale } = useI18n({ useScope: 'local', messages })
const loading = ref(false)
const busy = ref(false)
const checking = ref(false)
const error = ref('')
const notice = ref('')
const order = ref(null)
const customfields = ref({})
const gateways = ref([])
const balance = ref(null)
const credit = ref(null)
const selected = ref('')
const applyBalance = ref(false)
const response = ref(null)
const qrImage = ref('')
const prepared = ref(false)
const uncertain = ref(false)
const files = ref([])
const changingMethod = ref(false)
const remaining = ref(null)
const previewImage = ref('')
const previewVisible = ref(false)
let session = 0
let controller
let pollTimer
let expiryTimer
let pollUntil = 0
let pollErrors = 0
let disposed = false
let appliedOrder = ''
let successOrder = ''
const uploads = new Set()
const origin = window.location.origin

const offlineStatus = computed(() => ['WaitUpload', 'WaitReview', 'ReviewFail'].includes(order.value?.status))
const isRecharge = computed(() => order.value?.type === 'recharge')
const expired = computed(() => remaining.value === 0)
const balanceAllowed = computed(() => order.value && order.value.type !== 'recharge' && Number(customfields.value.is_pre_invoice) !== 1)
const uploadBusy = computed(() => files.value.some(file => file.status === 'uploading'))
const isBusy = computed(() => busy.value || checking.value || uploadBusy.value)
const methods = computed(() => {
    if (!order.value) return []
    const choices = gateways.value.filter(item => item?.name && !['credit', 'CreditLimit'].includes(item.name))
    if (balanceAllowed.value && Number(balance.value) > 0 && Number(balance.value) >= Number(order.value.amount)) {
        choices.unshift({ name: 'credit', title: t('payment.balance') })
    }
    if (props.allowCredit && order.value.type !== 'recharge' && credit.value?.status === 'Active' && Number(credit.value.remaining_amount) > 0) {
        choices.unshift({ name: 'CreditLimit', title: t('payment.credit'), disabled: Number(credit.value.remaining_amount) < Number(order.value.amount) })
    }
    if (Number(order.value.amount) === 0 && !choices.some(item => item.name === 'credit')) {
        choices.unshift({ name: 'credit', title: t('payment.balance') })
    }
    return choices
})
const selectedMethod = computed(() => methods.value.find(item => item.name === selected.value))
const canSubmit = computed(() => order.value?.status === 'Unpaid' && !expired.value && selected.value && !methods.value.find(item => item.name === selected.value)?.disabled)
const financeUrl = '/finance.htm'
const countdown = computed(() => {
    const seconds = remaining.value || 0
    const hours = Math.floor(seconds / 3600)
    return [hours || null, Math.floor(seconds % 3600 / 60), seconds % 60].filter(value => value !== null).map(value => String(value).padStart(2, '0')).join(':')
})

function money(value) {
    if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return '—'
    const amount = new Intl.NumberFormat(locale.value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value))
    return `${commonConfig.value.currency_prefix || ''}${amount}${commonConfig.value.currency_code ? ` ${commonConfig.value.currency_code}` : ''}`
}
function current(token) { return !disposed && props.visible && token === session }
function stopPolling() { clearTimeout(pollTimer); pollTimer = undefined }
function stopReads() {
    controller?.abort()
    stopPolling()
    clearInterval(expiryTimer)
    for (const upload of uploads) upload.abort()
    uploads.clear()
}
function finish(id) {
    if (successOrder === String(id)) return
    successOrder = String(id)
    appliedOrder = ''
    stopReads()
    emit('success', id)
    emit('update:visible', false)
}
function setOrder(data) {
    const value = data?.order
    if (!value || String(value.id) !== String(props.orderId) || value.amount === '' || value.amount === null || !Number.isFinite(Number(value.amount)) || Number(value.amount) < 0) {
        throw new Error(t('payment.invalidOrder'))
    }
    order.value = value
    customfields.value = data.customfields || {}
    if (Number(value.unpaid_timeout) > 0 && Number.isFinite(Number(value.remain_pay_time))) {
        remaining.value = Math.max(0, Number(value.remain_pay_time))
    } else remaining.value = null
}
function startExpiry(token) {
    clearInterval(expiryTimer)
    if (remaining.value === null || remaining.value === 0) return
    expiryTimer = setInterval(() => {
        if (!current(token)) return clearInterval(expiryTimer)
        remaining.value = Math.max(0, remaining.value - 1)
        if (remaining.value === 0) {
            clearInterval(expiryTimer)
            stopPolling()
            notice.value = t('payment.expired')
        }
    }, 1000)
}
function loadFiles() {
    files.value = (order.value?.voucher || []).map((file, index) => ({
        uid: `existing-${index}`, name: file.name || file.save_name,
        url: paymentUrl(file.url, window.location.origin), status: 'done', response: file,
    }))
}
async function setResponse(data, token) {
    const result = readPaymentResponse(data, window.location.origin)
    const image = result.image || (result.qr ? await QRCode.toDataURL(result.qr, { width: 220, margin: 1 }) : '')
    if (!current(token)) return
    response.value = result
    qrImage.value = image
}
async function initialize() {
    const token = ++session
    stopReads()
    controller = new AbortController()
    const options = { signal: controller.signal }
    loading.value = true
    error.value = ''
    notice.value = ''
    order.value = null
    balance.value = null
    credit.value = null
    gateways.value = []
    response.value = null
    qrImage.value = ''
    prepared.value = false
    uncertain.value = false
    selected.value = ''
    remaining.value = null
    files.value = []
    try {
        const data = await getPaymentOrder(props.orderId, options)
        if (!current(token)) return
        setOrder(data)
        if (order.value.status === 'Paid') return finish(props.orderId)
        startExpiry(token)
        if (offlineStatus.value) {
            selected.value = 'UserCustom'
            loadFiles()
            await setResponse(await createPayment({ id: props.orderId, gateway: 'UserCustom' }), token)
            return
        }
        if (order.value.status !== 'Unpaid') return
        const results = await settlePromises([
            paymentMethods(options), getPaymentAccount(options), getCreditDetails(options),
        ])
        if (!current(token)) return
        if (results[0].status === 'rejected') throw results[0].reason
        gateways.value = Array.isArray(results[0].value?.list) ? results[0].value.list : []
        if (results[1].status === 'fulfilled') balance.value = results[1].value?.account?.credit ?? null
        if (results[2].status === 'fulfilled') credit.value = results[2].value?.credit_limit || null
        selected.value = methods.value.find(item => !item.disabled)?.name || ''
        applyBalance.value = balanceAllowed.value && Number(balance.value) > 0 && selected.value !== 'CreditLimit'
    } catch (failure) {
        if (current(token)) error.value = failure.message || t('payment.failed')
    } finally {
        if (current(token)) loading.value = false
    }
}
async function checkStatus(manual = false, token = session) {
    if (!current(token) || checking.value) return false
    checking.value = true
    try {
        const result = await paymentStatus(props.orderId, { signal: controller?.signal })
        if (!current(token)) return false
        if (result.code === 'Paid') { finish(props.orderId); return true }
        const data = await getPaymentOrder(props.orderId, { signal: controller?.signal })
        if (!current(token)) return false
        setOrder(data)
        if (order.value.status === 'Paid') { finish(props.orderId); return true }
        if (manual) notice.value = t('payment.unpaid')
        pollErrors = 0
        return false
    } catch (failure) {
        if (!current(token)) return false
        pollErrors++
        if (Number(failure.status) === 400 || pollErrors >= 3 || manual) {
            stopPolling()
            error.value = failure.message || t('payment.pollError')
        }
        return false
    } finally {
        if (current(token)) checking.value = false
    }
}
function schedulePoll(token) {
    stopPolling()
    if (!current(token) || expired.value || pollErrors >= 3) return
    if (Date.now() >= pollUntil) { notice.value = t('payment.timeout'); return }
    pollTimer = setTimeout(async () => {
        if (await checkStatus(false, token) || !current(token) || error.value) return
        schedulePoll(token)
    }, 2000)
}
function startPolling(token) {
    pollErrors = 0
    pollUntil = Date.now() + 300000
    schedulePoll(token)
}
async function refreshStatus() {
    error.value = ''
    notice.value = ''
    await checkStatus(true)
}
async function chooseAgain() {
    if (isBusy.value || checking.value || uncertain.value) return
    stopPolling()
    if (await checkStatus(true) || !props.visible || error.value) return
    prepared.value = false
    response.value = null
    qrImage.value = ''
    notice.value = ''
}
async function pay() {
    if (isBusy.value || checking.value || !canSubmit.value || uncertain.value) return
    const token = session
    const id = props.orderId
    busy.value = true
    error.value = ''
    notice.value = ''
    response.value = null
    qrImage.value = ''
    stopPolling()
    let mutated = false
    try {
        const data = await getPaymentOrder(id, { signal: controller?.signal })
        if (!current(token)) return
        setOrder(data)
        if (order.value.status === 'Paid') return finish(id)
        if (!canSubmit.value) throw new Error(t('payment.unavailable'))
        const gateway = Number(order.value.amount) === 0 ? 'credit' : selected.value
        if (balanceAllowed.value && gateway !== 'credit') {
            if (gateway !== 'CreditLimit' && applyBalance.value && Number(balance.value) > 0) {
                mutated = true
                await useBalance(id)
                appliedOrder = String(id)
                if (!current(token)) { releaseBalance(id).catch(() => {}); return }
            } else if (Number(order.value.credit) > 0) {
                mutated = true
                await cancelBalance(id)
                appliedOrder = ''
            }
            const updated = await getPaymentOrder(id, { signal: controller?.signal })
            if (!current(token)) return
            setOrder(updated)
            if (order.value.status === 'Paid') return finish(id)
        }
        mutated = true
        const result = gateway === 'CreditLimit'
            ? await creditPay({ id, gateway: 'CreditLimit' })
            : await createPayment({ id, gateway: Number(order.value.amount_unpaid) === 0 ? 'credit' : gateway })
        if (!current(token)) return
        prepared.value = true
        if (await checkStatus(false, token) || !current(token)) return
        await setResponse(result, token)
        if (gateway !== 'UserCustom' && !error.value) startPolling(token)
    } catch (failure) {
        if (!current(token)) return
        if (mutated && !(Number(failure.status) >= 400 && Number(failure.status) < 500)) {
            uncertain.value = true
            prepared.value = true
            error.value = t('payment.uncertain')
        } else error.value = failure.message || t('payment.failed')
    } finally {
        if (current(token)) busy.value = false
    }
}
async function offlineAction(action) {
    if (isBusy.value || checking.value) return
    const token = session
    busy.value = true
    error.value = ''
    try {
        if (action === 'apply') await submitOfflinePayment(props.orderId)
        else if (action === 'change') await changePaymentMethod(props.orderId)
        else {
            const voucher = files.value.filter(file => file.status === 'done').map(file => file.response?.save_name).filter(Boolean)
            if (!voucher.length) throw new Error(t('payment.proofRequired'))
            await submitPaymentProof({ id: props.orderId, voucher })
        }
        if (!current(token)) return
        changingMethod.value = false
        if (action === 'change') {
            appliedOrder = ''
            busy.value = false
            return await initialize()
        }
        const data = await getPaymentOrder(props.orderId, { signal: controller?.signal })
        if (!current(token)) return
        setOrder(data)
        if (order.value.status === 'Paid') return finish(props.orderId)
        loadFiles()
        notice.value = action === 'proof' ? t('payment.waitReview') : ''
    } catch (failure) {
        if (current(token)) error.value = failure.message || t('payment.uncertain')
    } finally {
        if (current(token)) busy.value = false
    }
}
function beforeUpload(file) {
    if (/^image\/(?:png|jpe?g|gif|webp|bmp)$/i.test(file.type) || file.type === 'application/pdf' || /\.(?:png|jpe?g|gif|webp|bmp|pdf)$/i.test(file.name)) return true
    error.value = t('payment.proofType')
    return false
}
function uploadProof({ fileItem, onSuccess, onError }) {
    const abort = new AbortController()
    const token = session
    uploads.add(abort)
    const form = new FormData()
    form.append('file', fileItem.file)
    uploadPaymentProof(form, { signal: abort.signal }).then(data => {
        if (!data?.save_name) throw new Error(t('payment.proofFailed'))
        if (current(token)) onSuccess(data)
    }).catch(failure => {
        if (current(token) && !abort.signal.aborted) { error.value = failure.message || t('payment.proofFailed'); onError(failure) }
    }).finally(() => uploads.delete(abort))
    return { abort: () => abort.abort() }
}
function previewFile(file) {
    const href = [file.url, file.response?.image_url, file.response?.url].map(value => paymentUrl(value, origin)).find(Boolean)
    if (!href) return
    if (isRecharge.value && /\.(?:png|jpe?g|gif|webp|bmp)$/i.test(file.name || '')) {
        previewImage.value = href
        previewVisible.value = true
    } else window.open(href, '_blank', 'noopener,noreferrer')
}
async function releaseBalance(id) {
    if (appliedOrder !== String(id)) return
    const data = await getPaymentOrder(id)
    if (data?.order?.status === 'Unpaid') await cancelBalance(id)
    if (appliedOrder === String(id)) appliedOrder = ''
    return data?.order?.status
}
async function close() {
    if (isBusy.value) return
    busy.value = true
    try {
        const status = await releaseBalance(props.orderId)
        if (status === 'Paid') return finish(props.orderId)
        stopReads()
        emit('cancel', props.orderId)
        emit('update:visible', false)
    } catch {
        error.value = t('payment.releaseFailed')
    } finally {
        busy.value = false
    }
}

watch(selected, () => {
    if (selected.value === 'CreditLimit') applyBalance.value = false
})
watch(() => [props.visible, props.orderId], ([visible]) => {
    if (visible && props.orderId !== '' && props.orderId !== null) {
        successOrder = ''
        initialize()
    } else {
        ++session
        stopReads()
        previewVisible.value = false
        busy.value = false
        checking.value = false
        if (appliedOrder) releaseBalance(appliedOrder).catch(() => {})
    }
}, { immediate: true })
onBeforeUnmount(() => {
    disposed = true
    ++session
    stopReads()
    if (appliedOrder) releaseBalance(appliedOrder).catch(() => {})
})
</script>

<template>
    <AModal :visible="visible" :title="t('payment.title')" :width="780" :mask-closable="false"
        :closable="!isBusy && !loading" :esc-to-close="!isBusy && !loading" :footer="false" modal-class="commerce-payment-dialog"
        @cancel="close">
        <div class="payment-dialog" :class="{ 'is-recharge': isRecharge }" :aria-busy="loading || isBusy">
            <ASpin v-if="loading" class="payment-loading" :tip="t('payment.loading')" />
            <template v-else>
                <div v-if="order" class="payment-summary">
                    <div>
                        <p class="payment-order">{{ t('payment.order') }} #{{ orderId }}</p>
                        <p class="payment-expiry" v-if="remaining > 0">{{ t('payment.expiry', { time: countdown }) }}</p>
                    </div>
                    <div class="payment-amounts">
                        <span>{{ t('payment.due') }}</span><strong>{{ money(order.amount_unpaid ?? order.amount) }}</strong>
                        <small>{{ t('payment.total') }} {{ money(order.amount) }}</small>
                        <small v-if="Number(order.credit) > 0">{{ t('payment.balanceApplied') }} {{ money(order.credit) }}</small>
                    </div>
                </div>
                <AAlert v-if="error" type="error" class="payment-alert">{{ error }}</AAlert>
                <AAlert v-if="notice || expired" type="warning" class="payment-alert">{{ notice || t('payment.expired') }}</AAlert>
                <div class="payment-layout" :class="{ 'has-choices': order && !offlineStatus && order.status === 'Unpaid' }">
                    <div class="payment-choices">
                        <template v-if="order && !offlineStatus && order.status === 'Unpaid'">
                            <h3>{{ t('payment.methods') }}</h3>
                            <ARadioGroup v-if="methods.length" v-model="selected" class="payment-methods" :disabled="isBusy || prepared">
                                <ARadio v-for="method in methods" :key="method.name" :value="method.name" :disabled="method.disabled">
                                    <template #radio="{ checked, disabled }">
                                        <div class="payment-method" :class="{ selected: checked, disabled }">
                                            <img v-if="paymentUrl(method.url, origin, true)" :src="paymentUrl(method.url, origin, true)" alt="" referrerpolicy="no-referrer" />
                                            <span>{{ method.title || method.name }}<small v-if="method.name === 'credit'">{{ t('payment.available', { amount: money(balance) }) }}</small><small v-else-if="method.name === 'CreditLimit'">{{ t('payment.available', { amount: money(credit.remaining_amount) }) }}</small></span>
                                            <span v-if="isRecharge && checked" class="payment-method-selected-mark" aria-hidden="true"><IconCheck /></span>
                                        </div>
                                    </template>
                                </ARadio>
                            </ARadioGroup>
                            <AEmpty v-else :description="t('payment.noMethods')" />
                            <ACheckbox v-if="balanceAllowed && Number(balance) > 0 && !['credit', 'CreditLimit'].includes(selected)"
                                v-model="applyBalance" :disabled="isBusy || prepared" class="payment-balance">
                                {{ t('payment.useBalance', { amount: money(balance) }) }}
                            </ACheckbox>
                            <p v-if="selected === 'CreditLimit'" class="payment-hint">{{ t('payment.creditHint') }}</p>
                        </template>
                        <AAlert v-else-if="order && !offlineStatus" type="warning">{{ t('payment.unavailable') }}</AAlert>
                    </div>

                    <div class="payment-content">
                        <div v-if="isRecharge && canSubmit && !prepared" class="payment-selection">
                            <img v-if="paymentUrl(selectedMethod?.url, origin, true)" :src="paymentUrl(selectedMethod.url, origin, true)" alt="" referrerpolicy="no-referrer" />
                            <h3>{{ selectedMethod?.title || selectedMethod?.name }}</h3>
                            <AButton type="primary" :loading="busy" :disabled="checking" @click="pay">{{ t('payment.confirm') }}</AButton>
                        </div>
                        <div v-if="response && selected === 'UserCustom'" class="payment-offline">
                            <h3>{{ t('payment.instructions') }}</h3>
                            <div class="payment-instructions" v-html="response.instructions"></div>
                        </div>
                        <div v-else-if="prepared && response" class="payment-gateway">
                            <div v-if="qrImage" class="payment-qr">
                                <img :src="qrImage" :alt="t('payment.scan')" referrerpolicy="no-referrer" />
                                <p>{{ t('payment.scan') }}</p>
                            </div>
                            <div v-if="response.form || response.link" class="payment-redirect">
                                <p>{{ t('payment.bankHint') }}</p>
                                <form v-if="response.form" novalidate :action="response.form.action" :method="response.form.method" target="_blank" rel="noopener noreferrer">
                                    <input v-for="(field, index) in response.form.fields" :key="index" type="hidden" :name="field.name" :value="field.value" />
                                    <AButton type="primary" html-type="submit">{{ t('payment.bank') }}</AButton>
                                </form>
                                <AButton v-else type="primary" :href="response.link" target="_blank" rel="noopener noreferrer">{{ t('payment.bank') }}</AButton>
                            </div>
                            <AAlert v-if="!qrImage && !response.form && !response.link" type="warning">{{ t('payment.unsupported') }}</AAlert>
                            <p class="payment-hint" role="status">{{ t('payment.waiting') }}</p>
                        </div>

                        <template v-if="offlineStatus">
                            <ASteps :current="order.status === 'WaitUpload' ? 2 : 3" size="small" class="payment-steps">
                                <AStep :title="t('payment.offline')" /><AStep :title="t('payment.upload')" /><AStep :title="t('payment.review')" />
                            </ASteps>
                            <AAlert v-if="order.status === 'ReviewFail'" type="error" class="payment-alert">
                                {{ t('payment.reviewFail') }} <span v-if="order.review_fail_reason">{{ order.review_fail_reason }}</span>
                            </AAlert>
                            <AAlert v-else-if="order.status === 'WaitReview'" type="info" class="payment-alert">{{ t('payment.waitReview') }}</AAlert>
                            <AUpload v-model:file-list="files" :custom-request="uploadProof" :on-before-upload="beforeUpload" :limit="10" :draggable="isRecharge" :show-link="!isRecharge"
                                accept="image/png,image/jpeg,image/gif,image/webp,image/bmp,application/pdf" multiple :disabled="busy" @preview="previewFile">
                                <template v-if="!isRecharge" #upload-button><AButton :disabled="busy">{{ t('payment.upload') }}</AButton></template>
                            </AUpload>
                            <p class="payment-hint">{{ t('payment.uploadHint') }}</p>
                        </template>
                    </div>
                </div>

                <div class="payment-actions">
                    <AButton v-if="!order" type="primary" @click="initialize">{{ t('payment.retry') }}</AButton>
                    <template v-else-if="offlineStatus">
                        <AButton :disabled="isBusy" @click="changingMethod = true">{{ t('payment.changeMethod') }}</AButton>
                        <AButton type="primary" :loading="busy" :disabled="uploadBusy || !files.some(file => file.status === 'done')" @click="offlineAction('proof')">{{ t(order.status === 'WaitUpload' ? 'payment.submitProof' : 'payment.replaceProof') }}</AButton>
                        <AButton :loading="checking" :disabled="isBusy" @click="refreshStatus">{{ t('payment.check') }}</AButton>
                    </template>
                    <AButton v-else-if="prepared && selected === 'UserCustom' && !uncertain" type="primary" :loading="busy" :disabled="expired" @click="offlineAction('apply')">{{ t('payment.apply') }}</AButton>
                    <AButton v-else-if="prepared || expired" type="primary" :loading="checking" :disabled="isBusy" @click="refreshStatus">{{ t('payment.check') }}</AButton>
                    <AButton v-else-if="canSubmit && !isRecharge" type="primary" :loading="busy" :disabled="checking" @click="pay">{{ t('payment.confirm') }}</AButton>
                    <AButton v-if="order && error && !prepared && !offlineStatus" :disabled="isBusy" @click="initialize">{{ t('payment.retry') }}</AButton>
                    <AButton v-if="prepared && !offlineStatus && !uncertain && selected !== 'UserCustom' && !expired" :disabled="isBusy || checking" @click="chooseAgain">{{ t('payment.changeMethod') }}</AButton>
                    <AButton v-if="order && (!methods.length && !offlineStatus || prepared && response && !qrImage && !response.form && !response.link && selected !== 'UserCustom')" :href="financeUrl">{{ t('payment.finance') }}</AButton>
                    <AButton :disabled="isBusy" @click="close">{{ t(offlineStatus ? 'payment.close' : 'payment.cancel') }}</AButton>
                </div>
            </template>
        </div>
    </AModal>
    <AImagePreview v-if="visible" v-model:visible="previewVisible" :src="previewImage" />
    <AModal v-model:visible="changingMethod" :title="t('payment.changeTitle')" :mask-closable="false"
        :footer="false" :closable="!busy" :esc-to-close="!busy">
        {{ t('payment.changeHint') }}
        <div class="payment-actions">
            <AButton :disabled="busy" @click="changingMethod = false">{{ t('payment.back') }}</AButton>
            <AButton type="primary" :loading="busy" @click="offlineAction('change')">{{ t('payment.changeConfirm') }}</AButton>
        </div>
    </AModal>
</template>

<style scoped>
.payment-dialog { --primary-6: 0, 82, 217; color: #17202f; font-size: 14px; }
.payment-loading { display: flex; min-height: 270px; align-items: center; justify-content: center; }
.payment-summary { display: flex; justify-content: space-between; gap: 24px; padding: 0 0 22px; border-bottom: 1px solid #e7eaf0; margin-bottom: 22px; }
.payment-order { margin: 0; font-size: 15px; font-weight: 600; overflow-wrap: anywhere; }
.payment-expiry { margin: 9px 0 0; color: #8b5c00; font-size: 12px; }
.payment-amounts { display: grid; grid-template-columns: auto auto; align-items: baseline; gap: 5px 10px; text-align: right; }
.payment-amounts strong { color: #0052d9; font-size: 25px; font-variant-numeric: tabular-nums; }
.payment-amounts small { grid-column: 1 / -1; color: #657189; font-size: 12px; }
.payment-alert { margin-bottom: 16px; }
h3 { margin: 0 0 12px; font-size: 14px; font-weight: 600; }
.payment-methods { display: flex; flex-wrap: wrap; gap: 10px; }
.payment-methods :deep(.arco-radio) { padding: 0; margin: 0; min-width: 140px; }
.payment-method { display: flex; align-items: center; gap: 9px; min-height: 58px; padding: 9px 15px; border: 1px solid #dce1e9; border-radius: 3px; box-sizing: border-box; }
.payment-method.selected { color: #0052d9; border-color: #0052d9; background: #f2f7ff; }
.payment-method.disabled { opacity: .5; }
.payment-method img { width: 26px; height: 26px; object-fit: contain; }
.payment-method small { display: block; margin-top: 3px; font-size: 11px; color: #657189; }
.payment-methods :deep(.arco-radio:focus-within .payment-method) { border-color: #0052d9; }
.payment-balance { margin-top: 18px; }
.payment-hint { margin: 12px 0 0; color: #657189; line-height: 1.7; font-size: 12px; }
.payment-gateway { margin-top: 22px; padding: 22px; border: 1px solid #e7eaf0; text-align: center; }
.payment-qr > img { display: block; width: 200px; height: 200px; object-fit: contain; margin: auto; }
.payment-qr > p, .payment-redirect > p { color: #657189; line-height: 1.7; font-size: 13px; }
.payment-redirect { margin: 12px 0; }
.payment-offline { margin-top: 24px; }
.payment-instructions { padding: 16px; background: #f6f8fb; overflow-wrap: anywhere; line-height: 1.8; overflow: auto; }
.payment-instructions :deep(img) { max-width: 100%; height: auto; }
.payment-instructions :deep(table) { max-width: 100%; border-collapse: collapse; }
.payment-instructions :deep(td), .payment-instructions :deep(th) { padding: 5px 9px; border: 1px solid #dce1e9; }
.payment-instructions :deep(a) { color: #0052d9; text-decoration: none; }
.payment-steps { margin: 24px 0; }
.payment-steps :deep(.arco-steps-item-title) { white-space: normal; font-size: 12px; }
.payment-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 10px; border-top: 1px solid #e7eaf0; margin-top: 24px; padding-top: 20px; }
.payment-actions :deep(.arco-btn) { min-height: 36px; }
.is-recharge .payment-layout.has-choices { display:grid; grid-template-columns:230px minmax(0,1fr); align-items:start; gap:24px; }
.is-recharge .payment-choices,.is-recharge .payment-content { min-width:0; }
.is-recharge .has-choices .payment-content { min-height:240px; padding-left:24px; border-left:1px solid var(--hz-border,#e7eaf0); }
.is-recharge .payment-methods { display:grid; grid-template-columns:minmax(0,1fr); gap:12px; }
.is-recharge .payment-methods :deep(.arco-radio) { width:100%; min-width:0; }
.is-recharge .payment-method { position:relative; width:100%; min-height:64px; gap:12px; padding:14px 16px; border-radius:0; text-align:left; transition:border-color 180ms ease,background-color 180ms ease; }
.is-recharge .payment-method.selected.disabled { opacity:1; }
.is-recharge .payment-method>img { flex:none; width:30px; height:30px; }
.is-recharge .payment-method>span:not(.payment-method-selected-mark) { min-width:0; line-height:1.5; white-space:normal; overflow-wrap:anywhere; }
.payment-method-selected-mark { position:absolute; right:0; bottom:0; width:24px; height:24px; }
.payment-method-selected-mark::before { content:''; position:absolute; inset:0; border-bottom:24px solid var(--hz-primary,#0052d9); border-left:24px solid transparent; }
.payment-method-selected-mark .arco-icon { position:absolute; right:1px; bottom:1px; color:#fff; font-size:12px; }
.is-recharge .payment-selection { display:flex; min-height:240px; flex-direction:column; align-items:center; justify-content:center; gap:16px; text-align:center; }
.is-recharge .payment-selection>img { width:48px; height:48px; object-fit:contain; }
.is-recharge .payment-selection h3 { margin:0; font-size:16px; overflow-wrap:anywhere; }
.is-recharge .payment-selection>.arco-btn { width:168px; max-width:100%; }
.is-recharge .has-choices .payment-gateway { margin-top:0; padding:0; border:0; }
.is-recharge .has-choices .payment-offline { margin-top:0; }
.is-recharge :deep(.arco-upload-drag) { box-sizing:border-box; min-height:96px; padding:16px; }
@media (max-width:768px) {
    .is-recharge .payment-layout.has-choices { grid-template-columns:minmax(0,1fr); gap:20px; }
    .is-recharge .has-choices .payment-content { min-height:0; padding:20px 0 0; border-left:0; border-top:1px solid var(--hz-border,#e7eaf0); }
    .is-recharge .payment-methods { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .is-recharge .payment-method { padding:12px; }
    .is-recharge .payment-method>img { width:24px; height:24px; }
    .is-recharge .payment-selection { min-height:180px; }
}
@media (max-width:360px) { .is-recharge .payment-methods { grid-template-columns:minmax(0,1fr); } }
@media (max-width: 640px) {
    .payment-summary { gap: 12px; flex-direction: column; }
    .payment-amounts { justify-content: start; text-align: left; }
    .payment-methods :deep(.arco-radio) { width: calc(50% - 5px); min-width: 0; }
    .payment-method { padding: 10px; height: 100%; overflow-wrap: anywhere; }
    .payment-gateway { padding: 16px 10px; }
    .payment-actions :deep(.arco-btn) { height: auto; min-height: 40px; white-space: normal; }
}
@media (prefers-reduced-motion: reduce) {
    .payment-dialog :deep(*) { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
</style>

<style>
.commerce-payment-dialog { max-width: calc(100vw - 28px); --primary-6: 0, 82, 217; }
.commerce-payment-dialog .arco-modal-body { max-height: calc(100dvh - 150px); overflow-y: auto; }
@media (max-width: 640px) { .commerce-payment-dialog .arco-modal-body { padding: 18px; } }
</style>
