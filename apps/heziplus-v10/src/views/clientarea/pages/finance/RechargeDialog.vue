<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Form as AForm, FormItem as AFormItem, InputNumber as AInputNumber, Modal as AModal, Spin as ASpin } from '@arco-design/web-vue'
import { readClientToken } from '/api/clientarea.js'
import { useClientareaContext } from '@/views/clientarea/context.js'
import { coinRechargeOffers, coinSummary, rechargeBalance } from '../../finance-api.js'
import { financeMoney, financeTime, rechargeReward } from '../../finance-model.js'
import { sanitizeDescriptionHtml } from '@/views/goodsList/utils/product-description.js'
import messages from '../../finance-locales.js'

const props = defineProps({ visible: Boolean })
const emit = defineEmits(['update:visible', 'success'])
const context = useClientareaContext()
const { t, locale } = useI18n({ useScope: 'local', messages })
const amount = ref()
const submitting = ref(false)
const error = ref('')
const offers = ref([])
const rewardLimit = ref(null)
const coin = ref({})
const offersLoading = ref(false)
const orderId = ref('')
const paymentVisible = ref(false)
const PaymentDialog = shallowRef(null)
let paymentReady
let disposed = false
onBeforeUnmount(() => { disposed = true })

// Load on open and require a usable payment UI before creating an order.
function preparePayment() {
    if (!paymentReady) {
        paymentReady = import('@/views/commerce/components/PaymentDialog.vue')
            .then(module => { PaymentDialog.value = module.default })
            .catch(() => { paymentReady = undefined })
    }
    return paymentReady
}

const notice = computed(() => sanitizeDescriptionHtml(context.commonData?.recharge_money_notice_content || ''))
const coinDescription = computed(() => Number(coin.value.coin_description_open) === 1 ? sanitizeDescriptionHtml(coin.value.coin_description || '') : '')
const currency = computed(() => context.commonData?.currency_prefix || context.commonData?.currency_code || '')
const offerRows = computed(() => offers.value.map(offer => ({
    offer, estimate: rechargeReward(offer, amount.value, rewardLimit.value),
})))
watch(() => props.visible, async visible => {
    if (!visible) return
    preparePayment()
    error.value = ''; amount.value = undefined; offers.value = []; rewardLimit.value = null; coin.value = {}
    if (!context.hasAddon('Coin')) return
    offersLoading.value = true
    try { const [detail, summary] = await Promise.all([coinRechargeOffers(), coinSummary()]); offers.value = detail.coins || []; coin.value = summary; rewardLimit.value = summary.per_recharge_get_coin_max ?? null } catch (failure) { error.value = failure.message || t('loadFailed') } finally { offersLoading.value = false }
})
function reward(value) { return rewardLimit.value === null ? Number(value) : Math.min(Number(value), Number(rewardLimit.value)) }
function number(value) { return financeMoney(value, '', locale.value) }
function offerTime(offer) { return Number(offer.begin_time) === 0 ? t('longTerm') : `${financeTime(offer.begin_time, locale.value, true)} — ${financeTime(offer.end_time, locale.value, true)}` }
async function submit() {
    if (submitting.value || Number(context.commonData?.recharge_open) !== 1) return
    if (!Number.isFinite(Number(amount.value)) || Number(amount.value) <= 0 || !/^\d+(\.\d{1,2})?$/.test(String(amount.value))) { error.value = t('amountRequired'); return }
    submitting.value = true
    error.value = ''
    try {
        const requestedAmount = amount.value
        if (!PaymentDialog.value) {
            const token = readClientToken()
            await preparePayment()
            if (disposed || !props.visible || token !== readClientToken()) return
            if (!PaymentDialog.value) throw new Error(t('loadFailed'))
        }
        const result = await rechargeBalance(requestedAmount)
        orderId.value = result.id || result.order_id
        if (!orderId.value) throw new Error(t('operationFailed'))
        emit('update:visible', false)
        paymentVisible.value = true
    } catch (failure) { error.value = failure.message || t('operationFailed') } finally { submitting.value = false }
}
function paymentDone() { paymentVisible.value = false; emit('success') }
</script>
<template>
    <AModal :visible="visible" modal-class="finance-recharge-dialog" :title="t('recharge')" :width="640" :footer="false" :mask-closable="!submitting" @cancel="!submitting && emit('update:visible', false)">
        <AForm layout="vertical" :model="{ amount }" novalidate @submit-success="submit">
            <AFormItem :label="t('rechargeAmount')"><AInputNumber v-model="amount" :min="0" :precision="2" :step="0.01" hide-button :disabled="submitting" /></AFormItem>
            <AAlert v-if="error" type="error">{{ error }}</AAlert>
            <ASpin :loading="offersLoading">
                <section v-if="offers.length" class="recharge-offers">
                    <h3>{{ t('offer') }}</h3>
                    <div v-if="coinDescription" class="coin-description" v-html="coinDescription" />
                    <div v-for="{ offer, estimate } in offerRows" :key="offer.id" class="recharge-offer"><h4>{{ offer.name }}</h4><p class="offer-time">{{ offerTime(offer) }}</p>
                        <template v-if="offer.return?.length"><AButton v-for="step in offer.return" :key="step.amount" :type="Number(amount) === Number(step.amount) ? 'primary' : 'secondary'" :disabled="submitting" @click="amount = Number(step.amount)">{{ t('offerStep', { amount: step.amount, award: reward(step.award) }) }}</AButton></template>
                        <AButton v-else :disabled="submitting" @click="amount = Number(offer.recharge_min)">{{ t('offerProportion', { min: offer.recharge_min, percent: offer.recharge_proportion }) }}</AButton>
                        <div v-if="estimate" class="offer-estimate">
                            <p>{{ t('offerCurrentReward', { award: number(estimate.award), coin: coin.name || t('coin') }) }}</p>
                            <p v-if="estimate.gap">{{ t('offerNextReward', { gap: financeMoney(estimate.gap, currency, locale), award: number(estimate.nextAward), coin: coin.name || t('coin') }) }}</p>
                        </div>
                    </div>
                </section>
            </ASpin>
            <section v-if="notice" class="recharge-notice"><h3>{{ t('rechargeNotice') }}</h3><div v-html="notice" /></section>
            <div class="modal-actions"><AButton :disabled="submitting" @click="emit('update:visible', false)">{{ t('cancel') }}</AButton><AButton type="primary" html-type="submit" :loading="submitting" :disabled="Number(context.commonData?.recharge_open) !== 1">{{ t('recharge') }}</AButton></div>
        </AForm>
    </AModal>
    <PaymentDialog v-if="orderId" v-model:visible="paymentVisible" :order-id="orderId" @success="paymentDone" @cancel="paymentDone" />
</template>
<style scoped>
.modal-actions{display:flex;justify-content:flex-end;gap:12px;margin-top:24px}.recharge-offers,.recharge-notice{margin-top:20px;padding:18px;background:var(--color-fill-1);border-radius:12px}.recharge-offers h3,.recharge-notice h3{margin-top:0}.recharge-offers button{margin:4px;max-width:100%;height:auto;min-height:32px;white-space:normal;text-align:left}.recharge-offers,.recharge-notice{overflow-wrap:anywhere}.recharge-notice :deep(img),.coin-description :deep(img){max-width:100%}.recharge-offer+.recharge-offer{margin-top:20px}.recharge-offer h4{margin-bottom:6px}.offer-time,.coin-description{font-size:13.5px;color:var(--color-text-3)}.offer-estimate{font-size:13.5px;color:rgb(var(--primary-6))}.offer-estimate p{margin:6px 0 0}
</style>
