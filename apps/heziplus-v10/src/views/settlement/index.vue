<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    Alert as AAlert, Button as AButton, Card as ACard,
    Checkbox as ACheckbox, Descriptions as ADescriptions,
    DescriptionsItem as ADescriptionsItem, Empty as AEmpty,
    Spin as ASpin, Table as ATable,
} from '@arco-design/web-vue'
import { batchProductQuotes, calcPrice, cartCheckout, getCart, getProductDetail, productCheckout } from '/api/commerce.js'
import { createQuoteReader, hasPromotion } from '@/views/commerce/product-quotes.js'
import CommercePage from '@/views/commerce/components/CommercePage.vue'
import PaymentDialog from '@/views/commerce/components/PaymentDialog.vue'
import { useCommerceCommon } from '@/views/commerce/useCommerceCommon.js'
import { formatMoney, quotePreviews, readSession, safeLink, sameCartItem, writeSession } from '@/views/commerce/utils.js'
import { checkoutOwner, checkoutReference, clearCheckout, readCheckout, saveCheckout } from '@/views/commerce/checkout-storage.js'
import { catalogHref, clientHref } from '@/views/clientarea/routes.js'
import { settlePromises } from '@/utils/compat.js'
import messages from './locales.js'
import { siteContext } from '@/site-content/useSiteSection.js'
import { useCommerceWords } from '@/site-content/commerce/words.js'

const { t } = useI18n({ useScope: 'local', messages })
const { commonData, currency, settingsLoading, settingsFailed, loadSettings } = useCommerceCommon()
const query = new URLSearchParams(location.search)
const fromCart = Boolean(query.get('cart'))
const reference = checkoutReference()
const items = ref([])
const standalone = siteContext() === 'web'
const word = useCommerceWords()
const loading = ref(true)
const loadError = ref('')
const accepted = ref(false)
const agreementError = ref('')
const submitError = ref('')
const submitting = ref(false)
const paymentVisible = ref(false)
const order = ref(null)
const agreementRegion = ref(null)
let loadVersion = 0
let quoteController
let destroyed = false
let legacyValues = {}
let loadedOwner = ''

const quoteLoading = computed(() => items.value.some(item => item.loading))
const quotesReady = computed(() => items.value.length > 0 && items.value.every(item => item.quote && !item.error && !item.loading))
const checkoutReady = computed(() => !loading.value && !loadError.value && quotesReady.value && !settingsLoading.value && !settingsFailed.value)
const accountRequired = computed(() => Number(commonData.value?.custom_fields?.before_settle) === 1)
const serviceUrl = computed(() => commonData.value?.terms_service_url ? safeLink(commonData.value.terms_service_url) : '')
const privacyUrl = computed(() => commonData.value?.terms_privacy_url ? safeLink(commonData.value.terms_privacy_url) : '')
const busy = computed(() => loading.value || quoteLoading.value || submitting.value)
const columns = computed(() => [
    { title: t('configItem'), dataIndex: 'name', width: 160 },
    { title: t('configValue'), dataIndex: 'value' },
])
const totals = computed(() => items.value.reduce((sum, item) => {
    if (!item.quote) return sum
    sum.original += Number(item.quote.price)
    sum.total += Number(item.quote.price_total)
    sum.level += Number(item.quote.price_client_level_discount) || 0
    sum.promo += Number(item.quote.price_promo_code_discount) || 0
    sum.event += Number(item.quote.price_event_promotion_discount) || 0
    return sum
}, { original: 0, total: 0, level: 0, promo: 0, event: 0 }))
const discounts = computed(() => [
    { key: 'levelDiscount', amount: totals.value.level },
    { key: 'promoDiscount', amount: totals.value.promo },
    { key: 'eventDiscount', amount: totals.value.event },
].filter(discount => discount.amount > 0))

function record(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null
}
function money(value, precision = 2) {
    if (value === '' || value === null || value === undefined || !Number.isFinite(Number(value))) return '—'
    return `${currency.value || ''}${precision === 2 ? formatMoney(value) : Number(value).toFixed(precision)}`
}
function message(error, fallback) {
    return error?.data?.msg || error?.response?.data?.msg || error?.message || t(fallback)
}
function productName(item) {
    return item.name || t('productFallback', { id: item.product_id })
}
function preview(item) {
    return quotePreviews(item.quote).filter(record).map((row, index) => ({
        key: index,
        name: row.name || t('configFallback'),
        value: row.value ?? '—',
    }))
}
function billingCycle(item) {
    return item.quote?.customfield?.multi_language?.billing_cycle || item.quote?.billing_cycle || ''
}
function validAmount(value) {
    return value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value)) && Number(value) >= 0
}
function normalizeItem(source, position) {
    const productId = source?.product_id || source?.id
    const qty = source?.qty === undefined ? 1 : Number(source.qty)
    if (!record(source) || !productId || !Number.isInteger(qty) || qty < 1) return null
    return {
        product_id: productId,
        position,
        name: source.name || '',
        qty,
        config_options: { ...(record(source.config_options) || {}) },
        customfield: { ...(record(source.customfield) || {}) },
        self_defined_field: { ...(record(source.self_defined_field) || {}) },
        quote: null,
        loading: false,
        error: '',
        quoteVersion: 0,
    }
}
function matchesCart(displayed, list) {
    if (!Array.isArray(list)) return false
    return displayed.every(item => {
        const current = normalizeItem(list[item.position], item.position)
        return sameCartItem(current, item)
    })
}
function directPurchase(saved) {
    const id = query.get('id')
    const fresh = record(reference ? saved.product_information : readSession('product_information', null))
    const cached = record(reference ? saved.settleItem : readSession('settleItem', null))
    const matches = snapshot => snapshot && Object.keys(snapshot).length > 0 &&
        (!id || !(snapshot.product_id || snapshot.id) || String(snapshot.product_id || snapshot.id) === id)
    const snapshot = matches(fresh) ? fresh : matches(cached) ? cached : null
    if (!snapshot) return null
    const source = { ...snapshot, product_id: id || snapshot.product_id || snapshot.id }
    const item = normalizeItem(source)
    if (item && !reference) {
        // Keep the original refresh/back-navigation snapshot, never a cached price.
        if (matches(fresh) && writeSession('settleItem', source) !== false) {
            try { sessionStorage.removeItem('product_information') } catch { /* Keep a usable refresh snapshot. */ }
        }
        legacyValues = matches(fresh) ? { product_information: fresh, settleItem: source } : { settleItem: cached }
    }
    return item
}

async function quoteItem(item, readQuote) {
    if (submitting.value || order.value) return false
    const version = ++item.quoteVersion
    item.loading = true
    if (standalone && item.quote) {
        item.lastQuote = { amount: item.quote.price_total, currency: currency.value, cycle: billingCycle(item) }
    }
    item.quote = null
    item.error = ''
    submitError.value = ''
    try {
        const data = await readQuote(item)
        if (destroyed || version !== item.quoteVersion) return false
        if (!validAmount(data?.price) || !validAmount(data?.price_total)) throw new Error(t('invalidQuote'))
        item.quote = data
        if (standalone && item.lastQuote) {
            const sameBasis = item.lastQuote.currency === currency.value && item.lastQuote.cycle === billingCycle(item)
            item.changed = !sameBasis || Number(item.lastQuote.amount) !== Number(data.price_total)
            item.before = sameBasis ? item.lastQuote.amount : null
        }
        return true
    } catch (error) {
        if (!destroyed && version === item.quoteVersion) item.error = message(error, 'quoteFailed')
        return false
    } finally {
        if (!destroyed && version === item.quoteVersion) item.loading = false
    }
}
async function quoteRows(rows) {
    quoteController?.abort()
    quoteController = new AbortController()
    const readQuote = createQuoteReader(rows, calcPrice, batchProductQuotes, quoteController.signal)
    await settlePromises(rows.map(item => quoteItem(item, readQuote)))
}
async function refreshQuotes() {
    if (busy.value || order.value) return
    await quoteRows(items.value)
}
function retryQuote(item) {
    if (busy.value || order.value) return
    return quoteRows(hasPromotion(item) ? items.value.filter(hasPromotion) : [item])
}
async function loadItems() {
    if (submitting.value || order.value) return
    const version = ++loadVersion
    loadedOwner = checkoutOwner()
    loading.value = true
    loadError.value = ''
    submitError.value = ''
    items.value = []
    try {
        const saved = reference ? readCheckout(reference) : null
        if (reference && !saved) throw new Error(t('loadFailed'))
        if (fromCart) {
            const selected = reference ? saved.shoppingCartList : readSession('shoppingCartList', [])
            if (!Array.isArray(selected) || !selected.length) return
            if (selected.some(position => !['number', 'string'].includes(typeof position) || String(position).trim() === '')) throw new Error(t('cartChanged'))
            const positions = [...new Set(selected.map(Number))]
            if (positions.some(position => !Number.isInteger(position) || position < 0)) throw new Error(t('cartChanged'))
            const data = await getCart()
            if (destroyed || version !== loadVersion) return
            if (!Array.isArray(data?.list)) throw new Error(t('loadFailed'))
            const selectedItems = positions.map(position => normalizeItem(data.list[position], position))
            if (selectedItems.some(item => !item)) throw new Error(t('cartChanged'))
            const snapshot = reference ? saved.shoppingCartSnapshot ?? null : readSession('shoppingCartSnapshot', null)
            if (reference && !snapshot) throw new Error(t('cartChanged'))
            if (snapshot !== null) {
                if (!Array.isArray(snapshot) || snapshot.length !== positions.length) throw new Error(t('cartChanged'))
                const saved = positions.map(position => {
                    const entry = snapshot.find(candidate => Number(candidate?.position) === position)
                    return normalizeItem(entry, position)
                })
                if (saved.some(item => !item) || !matchesCart(saved, data.list)) throw new Error(t('cartChanged'))
            }
            items.value = selectedItems
            if (!reference) legacyValues = { shoppingCartList: selected, shoppingCartSnapshot: snapshot }
        } else {
            const item = directPurchase(saved)
            if (!item) return
            items.value = [item]
            try {
                const data = await getProductDetail(item.product_id)
                if (destroyed || version !== loadVersion) return
                item.name = data?.product?.name || data?.name || item.name
            } catch {
                // The configuration quote remains authoritative when the name lookup fails.
            }
        }
        if (destroyed || version !== loadVersion) return
        await quoteRows(items.value)
    } catch (error) {
        if (!destroyed && version === loadVersion) loadError.value = message(error, 'loadFailed')
    } finally {
        if (!destroyed && version === loadVersion) loading.value = false
    }
}
function editHref(item) {
    const params = new URLSearchParams({ id: item.product_id })
    if (fromCart) {
        params.set('change', 'true')
        params.set('name', productName(item))
    }
    return `/goods.html?${params}`
}
function saveForEdit(item, event) {
    if (submitting.value || order.value) {
        event.preventDefault()
        return
    }
    const snapshot = {
        product_id: item.product_id,
        id: item.product_id,
        qty: item.qty,
        config_options: item.config_options,
        customfield: item.customfield,
        self_defined_field: item.self_defined_field,
    }
    if (fromCart) snapshot.position = item.position
    if (writeSession('product_information', snapshot) === false) {
        event.preventDefault()
        submitError.value = t('loadFailed')
    }
}
function loginForCheckout() {
    if (loadedOwner !== 'guest' || checkoutOwner() !== loadedOwner) return false
    let hash
    if (reference) {
        if (readCheckout(reference)) hash = '#checkout=' + reference
    } else if (fromCart) {
        const selected = items.value.map(({ position, product_id, qty, config_options, customfield, self_defined_field }) =>
            ({ position, product_id, qty, config_options, customfield, self_defined_field }))
        hash = saveCheckout({ shoppingCartList: selected.map(item => item.position), shoppingCartSnapshot: selected })
    } else {
        hash = saveCheckout({ product_information: { ...legacyValues.settleItem, product_id: items.value[0].product_id } })
    }
    if (!hash) {
        submitError.value = t('request.checkoutStorageFailed')
        return true
    }
    if (window.name === 'hezi-member-cart' && window.parent !== window) {
        window.parent.postMessage({ type: 'hezi-cart-login', checkout: hash }, location.origin)
    } else {
        const search = fromCart ? '?cart=1' : '?id=' + encodeURIComponent(items.value[0].product_id)
        location.assign(clientHref('login', { returnUrl: '/settlement.html' + search }) + hash)
    }
    return true
}
async function submit() {
    if (submitting.value || loading.value || quoteLoading.value) return
    if (order.value) {
        paymentVisible.value = true
        return
    }
    if (!checkoutReady.value) return
    agreementError.value = ''
    submitError.value = ''
    if (!accepted.value) {
        agreementError.value = t('agreementRequired')
        await nextTick()
        agreementRegion.value?.querySelector('input')?.focus()
        return
    }
    if (accountRequired.value) {
        if (loginForCheckout()) return
        window.open('/clientarea.html?view=account', '_blank', 'noopener')
        return
    }
    submitting.value = true
    try {
        if (checkoutOwner() !== loadedOwner || (reference && !readCheckout(reference))) throw new Error(t('loadFailed'))
        // Positions are mutable indexes. Verify their identities immediately before checkout.
        if (fromCart) {
            const current = await getCart()
            if (destroyed) return
            if (checkoutOwner() !== loadedOwner || !matchesCart(items.value, current?.list)) throw new Error(t('cartChanged'))
        }
        const item = items.value[0]
        const expected = items.value.some(hasPromotion) ? { expected_amount: totals.value.total.toFixed(2) } : {}
        const result = await (fromCart
            ? cartCheckout({ positions: items.value.map(entry => entry.position), ...expected })
            : productCheckout({
                ...expected,
                product_id: item.product_id,
                config_options: item.config_options,
                customfield: item.customfield,
                self_defined_field: item.self_defined_field,
                qty: item.qty,
            }))
        if (!result?.order_id) throw new Error(t('submitFailed'))
        order.value = { id: result.order_id, amount: validAmount(result.amount) ? result.amount : '' }
        // The server now owns the order even if the customer closes the payment gateway.
        clearCheckout(reference)
        for (const [key, value] of Object.entries(legacyValues)) {
            if (value && JSON.stringify(readSession(key, null)) === JSON.stringify(value)) {
                try { sessionStorage.removeItem(key) } catch { /* The order was already created. */ }
            }
        }
        // Once an order exists, only reopen it. The dialog reloads its authoritative amount.
        if (!destroyed) paymentVisible.value = true
    } catch (error) {
        if (destroyed) return
        if (Number(error?.status || error?.response?.status) === 401 && loginForCheckout()) return
        if ((error.reason || error.response?.data?.data?.reason) === 'quote_changed') {
            submitting.value = false
            await refreshQuotes()
        }
        submitError.value = message(error, 'submitFailed')
    } finally {
        if (!destroyed) submitting.value = false
    }
}
function paymentSucceeded() {
    if (window.name === 'hezi-member-cart' && window.parent !== window) {
        window.parent.postMessage({ type: 'hezi-cart-paid' }, location.origin)
        return
    }
    paymentFinished()
}

function paymentFinished() {
    location.href = '/clientarea.html?view=finance'
}

watch(accepted, value => { if (value) agreementError.value = '' })
onMounted(() => {
    loadSettings()
    loadItems()
})
onBeforeUnmount(() => {
    destroyed = true
    quoteController?.abort()
    loadVersion++
})
</script>

<template>
    <CommercePage :title="t('title')" :subtitle="t('subtitle')">
        <div class="settlement-content">
            <AAlert v-if="settingsFailed" type="error" class="page-alert">
                {{ t('settingsFailed') }}
                <template #action><AButton size="small" :loading="settingsLoading" @click="loadSettings(true)">{{ t('retry') }}</AButton></template>
            </AAlert>
            <AAlert v-if="Number(commonData.donot_save_client_product_password) === 1" class="page-alert">
                {{ t('passwordNotice') }}
            </AAlert>

            <ACard v-if="loading && !items.length" :bordered="false" class="state-panel">
                <ASpin :tip="t('refreshing')" />
            </ACard>
            <ACard v-else-if="loadError" :bordered="false" class="state-panel">
                <AAlert type="error">{{ loadError }}</AAlert>
                <div class="state-actions">
                    <AButton type="primary" @click="loadItems">{{ t('retry') }}</AButton>
                    <a v-if="fromCart" href="/shoppingCar.html">{{ t('backToCart') }}</a>
                    <a v-else :href="catalogHref()">{{ t('browse') }}</a>
                </div>
            </ACard>
            <ACard v-else-if="!items.length" :bordered="false" class="empty-panel">
                <AEmpty :description="t('noProducts')" />
                <p>{{ t('noProductsHint') }}</p>
                <a :href="catalogHref()" class="browse-link">{{ t('browse') }}</a>
            </ACard>

            <ACard v-for="item in items" :key="item.position ?? item.product_id" :bordered="false" class="product-panel">
                <template #title>{{ productName(item) }}</template>
                <template #extra>
                    <a :href="editHref(item)" :aria-disabled="submitting || Boolean(order)" @click="saveForEdit(item, $event)">{{ t('edit') }}</a>
                </template>
                <AAlert v-if="item.error" type="error" class="quote-alert">
                    {{ item.error }}
                    <template #action><AButton size="small" :disabled="busy || Boolean(order)" @click="retryQuote(item)">{{ t('retry') }}</AButton></template>
                </AAlert>
                <AAlert v-if="standalone && item.changed && item.quote && !item.loading" type="info" class="quote-alert" role="status">
                    {{ word.updated }}<template v-if="item.before != null"> · {{ word.before }} {{ money(item.before) }} → {{ money(item.quote.price_total) }}</template>
                </AAlert>
                <ASpin :loading="item.loading" class="product-spin" :tip="t('refreshing')">
                    <h2 class="section-label">{{ t('configuration') }}</h2>
                    <ATable :columns="columns" :data="preview(item)" :pagination="false" :bordered="{ cell: true }" size="small">
                        <template #empty><AEmpty /></template>
                    </ATable>
                    <ADescriptions class="product-prices" :column="{ xs: 1, sm: 3 }" :label-style="{ color: '#86909c' }">
                        <ADescriptionsItem :label="t('unitPrice')">
                            <template v-if="item.quote?.host_billing_cycle === 'on_demand'">
                                <div>{{ money(item.quote.base_price) }} <span class="cycle">{{ t('setupFee') }}</span></div>
                                <div>{{ money(item.quote.base_renew_price, 4) }}<span class="cycle">{{ t('perHour') }}</span></div>
                                <div v-if="Number(item.quote.base_on_demand_flow_price)">{{ money(item.quote.base_on_demand_flow_price, 4) }}<span class="cycle">{{ t('perGb') }}</span></div>
                            </template>
                            <template v-else>{{ item.quote ? money(Number(item.quote.price) / item.qty) : '—' }}<span v-if="billingCycle(item)" class="cycle"> / {{ billingCycle(item) }}</span></template>
                        </ADescriptionsItem>
                        <ADescriptionsItem :label="t('quantity')">{{ item.qty }}</ADescriptionsItem>
                        <ADescriptionsItem :label="t('subtotal')"><strong>{{ item.quote ? money(item.quote.price_total) : '—' }}</strong></ADescriptionsItem>
                    </ADescriptions>
                    <p v-if="item.customfield.promo_code" class="promo-code">{{ t('promoCode', { code: item.customfield.promo_code }) }}</p>
                </ASpin>
            </ACard>
        </div>

        <template v-if="items.length && !loadError" #aside>
            <ACard :bordered="false" class="summary-panel" :title="t('summary')">
                <div class="summary-items">
                    <div v-for="item in items" :key="item.position ?? item.product_id" class="summary-product">
                        <span>{{ productName(item) }} <small>× {{ item.qty }}</small></span>
                        <strong>{{ item.quote && !item.loading ? money(item.quote.price_total) : '—' }}</strong>
                    </div>
                </div>
                <dl class="summary-totals">
                    <div><dt>{{ t('originalTotal') }}</dt><dd>{{ quotesReady ? money(totals.original) : '—' }}</dd></div>
                    <div v-for="discount in discounts" v-show="quotesReady" :key="discount.key"><dt>{{ t(discount.key) }}</dt><dd class="discount">−{{ money(discount.amount) }}</dd></div>
                    <div class="grand-total"><dt>{{ t('total') }}</dt><dd aria-live="polite">{{ quotesReady ? money(totals.total) : '—' }}</dd></div>
                </dl>
                <AButton class="refresh-button" long :disabled="busy || Boolean(order)" @click="refreshQuotes">{{ t('refresh') }}</AButton>

                <AAlert v-if="accountRequired" type="warning" class="account-alert">
                    {{ t('accountRequired') }}
                    <a href="/clientarea.html?view=account" target="_blank" rel="noopener">{{ t('account') }}</a>
                </AAlert>
                <AAlert v-if="order" type="success" class="checkout-alert">{{ t('orderCreated') }}</AAlert>
                <div ref="agreementRegion" class="agreement-region" role="group" :aria-invalid="Boolean(agreementError)" :aria-describedby="agreementError ? 'settlement-agreement-error' : undefined">
                    <ACheckbox v-model="accepted" :disabled="submitting || Boolean(order)">
                        {{ t('agreePrefix') }}
                        <a v-if="serviceUrl" :href="serviceUrl" target="_blank" rel="noopener">{{ t('service') }}</a>
                        <span v-else>{{ t('service') }}</span>
                        {{ t('agreeAnd') }}
                        <a v-if="privacyUrl" :href="privacyUrl" target="_blank" rel="noopener">{{ t('privacy') }}</a>
                        <span v-else>{{ t('privacy') }}</span>
                    </ACheckbox>
                </div>
                <p v-if="agreementError" id="settlement-agreement-error" class="validation-error" role="alert">{{ agreementError }}</p>
                <AAlert v-if="submitError" type="error" class="checkout-alert">{{ submitError }}</AAlert>
                <AButton type="primary" size="large" long class="submit-button" :loading="submitting" :disabled="!order && !checkoutReady" @click="submit">{{ order ? t('continuePayment') : t('submit') }}</AButton>
                <p class="payment-hint">{{ t('paymentHint') }}</p>
                <a v-if="submitError || order" class="invoice-link" href="/clientarea.html?view=finance">{{ t('viewOrders') }}</a>
                <a v-else-if="fromCart" class="invoice-link" href="/shoppingCar.html">{{ t('backToCart') }}</a>
            </ACard>
        </template>
    </CommercePage>
    <PaymentDialog v-if="order" v-model:visible="paymentVisible" :order-id="order.id" :amount="order.amount" @success="paymentSucceeded" @cancel="paymentFinished" />
</template>

<style scoped lang="less">
.settlement-content { display: grid; gap: 20px; min-width: 0; }
.page-alert { margin: 0; }
.product-panel, .summary-panel, .state-panel, .empty-panel { min-width: 0; border: 1px solid var(--commerce-line); border-radius: var(--commerce-radius); background: #fff; }
.product-panel :deep(.arco-card-header), .summary-panel :deep(.arco-card-header) { height: auto; min-height: 56px; padding: 14px 20px; border-bottom-color: #f0f1f3; gap: 12px; }
.product-panel :deep(.arco-card-header-title), .summary-panel :deep(.arco-card-header-title) { color: #1d2129; font-size: 17px; font-weight: 600; white-space: normal; overflow-wrap: anywhere; }
.product-panel :deep(.arco-card-body), .summary-panel :deep(.arco-card-body) { padding: 20px; }
.product-panel :deep(.arco-card-header-extra) { flex-shrink: 0; font-size: 13px; }
.product-spin { display: block; width: 100%; min-height: 132px; }
.section-label { margin: 0 0 10px; color: #4e5969; font-size: 14px; font-weight: 500; }
.quote-alert { margin-bottom: 20px; }
.product-panel :deep(.arco-table-th), .product-panel :deep(.arco-table-td) { padding: 9px 14px; color: #4e5969; overflow-wrap: anywhere; }
.product-panel :deep(.arco-table-th) { background: #f7f8fa; font-weight: 500; }
.product-prices { margin-top: 18px; }
.product-prices :deep(.arco-descriptions-item-value) { font-variant-numeric: tabular-nums; }
.cycle, .promo-code { color: #86909c; font-size: 12px; font-weight: 400; }
.promo-code { margin: 10px 0 0; overflow-wrap: anywhere; }
.summary-panel { min-width: 0; }
.summary-items { display: grid; gap: 12px; padding-bottom: 16px; border-bottom: 1px solid var(--commerce-line); }
.summary-product { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; color: #4e5969; font-size: 14px; line-height: 1.6; }
.summary-product > span { overflow-wrap: anywhere; }
.summary-product small { color: #86909c; white-space: nowrap; font-size: 12px; }
.summary-product strong { flex-shrink: 0; font-weight: 500; font-variant-numeric: tabular-nums; }
.summary-totals { display: grid; gap: 12px; margin: 18px 0 14px; }
.summary-totals > div { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; font-size: 13px; }
.summary-totals dt { color: #4e5969; }
.summary-totals dd { margin: 0; color: #1d2129; font-variant-numeric: tabular-nums; white-space: nowrap; }
.summary-totals .discount { color: #f53f3f; }
.summary-totals .grand-total { margin-top: 4px; padding-top: 16px; border-top: 1px solid var(--commerce-line); }
.grand-total dt { color: #1d2129; font-size: 14px; }
.grand-total dd { color: var(--commerce-blue); font-size: 28px; font-weight: 600; line-height: 1.3; }
.refresh-button { margin: 4px 0 18px; }
.agreement-region { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 4px; margin: 4px 0 16px; color: #4e5969; font-size: 12px; line-height: 1.8; }
.agreement-region :deep(.arco-checkbox) { margin: 0; font-size: 12px; }
.agreement-region :deep(.arco-checkbox-label) { padding-left: 6px; }
.account-alert, .checkout-alert { margin-bottom: 16px; }
.account-alert a { display: block; margin-top: 5px; }
.validation-error { margin: -5px 0 14px; color: #f53f3f; font-size: 12px; }
.submit-button { min-height: 42px; }
.payment-hint { margin: 12px 0 0; color: #86909c; font-size: 12px; line-height: 1.7; text-align: center; }
.invoice-link { display: block; margin-top: 14px; text-align: center; font-size: 13px; }
.state-panel :deep(.arco-card-body) { display: grid; place-content: center; min-height: 240px; padding: 32px; }
.state-actions { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 20px; margin-top: 24px; }
.empty-panel :deep(.arco-card-body) { min-height: 280px; padding: 46px 24px; text-align: center; }
.empty-panel p { color: #86909c; font-size: 13px; line-height: 1.7; }
.browse-link { display: inline-block; padding: 8px 16px; border: 1px solid var(--commerce-blue); border-radius: 3px; font-size: 14px; }
a { color: var(--commerce-blue); text-decoration: none; cursor: pointer; }
a:hover, a:focus-visible { color:rgb(var(--primary-7)); text-decoration:none; }
a[aria-disabled='true'] { color: #c9cdd4; cursor: not-allowed; }
:deep(.arco-btn:focus-visible), :deep(.arco-checkbox:focus-within .arco-checkbox-icon) { outline: none; box-shadow: none; }
:deep(.arco-checkbox:focus-within .arco-checkbox-icon) { border-color: var(--commerce-blue); background: rgb(var(--primary-1)); }
:deep(.arco-checkbox-checked:focus-within .arco-checkbox-icon) { background: var(--commerce-blue); }
@media (max-width: 640px) {
    .settlement-content { gap: 16px; }
    .product-panel :deep(.arco-card-header), .summary-panel :deep(.arco-card-header) { padding: 12px 16px; min-height: 52px; }
    .product-panel :deep(.arco-card-body), .summary-panel :deep(.arco-card-body) { padding: 14px 16px; }
    .product-panel :deep(.arco-card-header-title), .summary-panel :deep(.arco-card-header-title) { font-size: 16px; }
    .product-panel :deep(.arco-table-th), .product-panel :deep(.arco-table-td) { padding: 8px 12px; }
    .product-prices { margin-top: 16px; }
    .grand-total dd { font-size: 26px; }
}
@media (prefers-reduced-motion: reduce) {
    *, :deep(*) { transition: none !important; animation: none !important; }
}
</style>
