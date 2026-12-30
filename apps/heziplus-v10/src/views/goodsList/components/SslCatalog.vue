<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    Alert as AAlert, Button as AButton, Empty as AEmpty, Input as AInput,
    InputNumber as AInputNumber, Popover as APopover, Radio as ARadio,
    RadioGroup as ARadioGroup, Select as ASelect, Spin as ASpin,
    Table as ATable, Tag as ATag,
} from '@arco-design/web-vue'
import { brandList, calcPrice, productGoods, sslProductList } from '/api/product.js'
import { applyPromoCode } from '/api/commerce.js'
import { saveCheckout } from '@/views/commerce/checkout-storage.js'
import { displayName } from '../utils/catalog.js'
import { siteContext } from '@/site-content/useSiteSection.js'
import { useCommerceWords } from '@/site-content/commerce/words.js'

const props = defineProps({
    compactNames: Boolean,
    groupId: { type: [String, Number], required: true },
    currency: { type: String, default: '' },
    commonData: { type: Object, default: () => ({}) },
})
const { t } = useI18n()
const emit = defineEmits(['ready'])
const loading = ref(true)
watch(loading, () => emit('ready'), { once: true })
const error = ref('')
const brands = ref([])
const products = ref([])
const baseProductId = ref('')
const domainType = ref('')
const certType = ref('')
const brandId = ref('')
const selected = ref(null)
const sanCount = ref(0)
const wildcardCount = ref(0)
const years = ref('')
const qty = ref(1)
const promoInput = ref('')
const promoCode = ref('')
const applyingPromo = ref(false)
const quote = ref(null)
const quoteLoading = ref(false)
const quoteError = ref('')
const purchaseError = ref('')
const quoteRegion = ref(null)
const quoteMinHeight = ref(104)
let loadController
let quoteController
let promoController
let loadId = 0
let quoteId = 0
let quoteTimer
let destroyed = false
let promoComposing = false

const domainOptions = computed(() => [
    { value: '', label: t('catalog.ssl.allTypes') },
    { value: 'single', label: t('catalog.ssl.single') },
    { value: 'multi', label: t('catalog.ssl.multi') },
    { value: 'wildcard', label: t('catalog.ssl.wildcard') },
    { value: 'ip', label: 'IP' },
])
const columns = computed(() => [
    { title: t('catalog.ssl.product'), slotName: 'product', width: 230 },
    { title: t('catalog.ssl.info'), slotName: 'info', width: 180 },
    { title: t('catalog.ssl.price'), slotName: 'price', width: 130 },
    { title: t('catalog.ssl.support'), slotName: 'support', width: 160 },
])
const yearOptions = computed(() => (selected.value?.prices || []).map(price => ({
    value: price.years, label: t('catalog.ssl.year', { count: price.years }),
})))

const standalone = siteContext() === 'web'
const word = useCommerceWords()
const previousQuote = ref(null)
let lastQuote
const showSan = computed(() => Number(selected.value?.support_standard) === 1 && Number(selected.value?.support_san) === 1)
const showWildcard = computed(() => Number(selected.value?.support_wildcard) === 1)
const maxDomains = computed(() => Math.max(0, Number(selected.value?.max_domain) || 0))
const minDomains = computed(() => Math.max(0, Number(selected.value?.min_san_count) || 0))
const validConfiguration = computed(() => {
    if (!selected.value || !baseProductId.value || !Number.isInteger(Number(qty.value)) || Number(qty.value) < 1 || Number(qty.value) > 999) return false
    if (!(selected.value.prices || []).some((price) => String(price.years) === String(years.value))) return false
    if (!maxDomains.value) return true
    if (sanCount.value === '' || wildcardCount.value === '') return false
    const counts = [Number(sanCount.value), Number(wildcardCount.value)]
    return counts.every((count) => Number.isInteger(count) && count >= 0 && count <= maxDomains.value) && counts[0] + counts[1] >= minDomains.value
})
const discountRows = computed(() => [
    ['levelDiscount', quote.value?.price_client_level_discount],
    ['promoDiscount', quote.value?.price_promo_code_discount],
    ['eventDiscount', quote.value?.price_event_promotion_discount],
].filter(([, amount]) => Number(amount) > 0))
const totalPrice = computed(() => quote.value?.price_total ?? quote.value?.price)
const canBuy = computed(() => !loading.value && !quoteLoading.value && !applyingPromo.value && !quoteError.value && validConfiguration.value && quote.value && Number(quote.value.price) > 0)
const quoteState = computed(() => !validConfiguration.value ? 'invalid'
    : quoteLoading.value ? 'loading' : quoteError.value ? 'error' : quote.value ? 'ready' : 'empty')
const quoteStateKey = computed(() => quoteState.value === 'ready' ? `ready-${quoteId}` : quoteState.value)

function money(value) {
    if (value === '' || value === null || value === undefined || !Number.isFinite(Number(value))) return '—'
    return `${props.currency}${Number(value).toFixed(2)}`
}
function cancelQuote() {
    // Reserve the current quote footprint while the real replacement is calculated.
    if (quoteRegion.value)
        quoteMinHeight.value = Math.max(104, Math.min(260, quoteRegion.value.getBoundingClientRect().height))
    clearTimeout(quoteTimer)
    quoteId++
    quoteController?.abort()
    promoController?.abort()
    applyingPromo.value = false
    quote.value = null
    quoteLoading.value = false
    quoteError.value = ''
    purchaseError.value = ''
}
function configuration() {
    return {
        ssl_product_id: selected.value.id,
        wildcard_count: maxDomains.value ? Number(wildcardCount.value) : 0,
        san_count: maxDomains.value ? Number(sanCount.value) : 0,
        years: Number(years.value),
    }
}
async function calculate() {
    clearTimeout(quoteTimer)
    if (destroyed || loading.value || !validConfiguration.value) return
    const ownId = ++quoteId
    quoteController?.abort()
    quoteController = new AbortController()
    quoteLoading.value = true
    quote.value = null
    quoteError.value = ''
    try {
        const result = await calcPrice({
            id: baseProductId.value,
            config_options: { ...configuration(), event_promotion: '', promo_code: promoCode.value },
            qty: Number(qty.value),
        }, { signal: quoteController.signal })
        if (destroyed || ownId !== quoteId) return
        if (result.price === '' || result.price === null || result.price === undefined || !Number.isFinite(Number(result.price)) || Number(result.price) < 0 || (result.price_total !== undefined && (result.price_total === '' || result.price_total === null || !Number.isFinite(Number(result.price_total)) || Number(result.price_total) < 0))) throw new Error(t('catalog.ssl.quoteFailed'))
        if (standalone) {
            const amount = Number(result.price_total ?? result.price)
            const basis = JSON.stringify([baseProductId.value, selected.value.id, qty.value, years.value, promoCode.value, props.currency])
            previousQuote.value = lastQuote?.basis === basis && lastQuote.amount !== amount ? lastQuote.amount : null
            lastQuote = { basis, amount }
        }
        quote.value = result
    } catch (failure) {
        if (ownId === quoteId && !quoteController.signal.aborted) quoteError.value = failure.message || t('catalog.ssl.quoteFailed')
    } finally {
        if (ownId === quoteId) quoteLoading.value = false
    }
}
function scheduleQuote() {
    cancelQuote()
    if (!loading.value && validConfiguration.value) {
        quoteLoading.value = true
        quoteTimer = setTimeout(calculate, 200)
    }
}
function selectProduct(product) {
    if (selected.value?.id === product.id) return
    cancelQuote()
    selected.value = product
    sanCount.value = Number(product.support_standard) === 1 && Number(product.support_san) === 1 ? Number(product.min_san_count) || 0 : 0
    wildcardCount.value = !sanCount.value && Number(product.support_wildcard) === 1 ? Number(product.min_san_count) || 0 : 0
    years.value = product.prices?.[0]?.years ?? ''
    promoInput.value = ''
    promoCode.value = ''
    scheduleQuote()
}
function changeCount(field, value) {
    if (field === 'san') sanCount.value = value
    else wildcardCount.value = value
    if (!Number.isInteger(value) || value < 0 || value > maxDomains.value) return
    if (Number(sanCount.value) + Number(wildcardCount.value) < minDomains.value) {
        if (field === 'san' && showWildcard.value) wildcardCount.value = Math.min(maxDomains.value, minDomains.value - value)
        else if (field === 'wildcard' && showSan.value) sanCount.value = Math.min(maxDomains.value, minDomains.value - value)
    }
}
async function loadProducts(initialize = false) {
    const ownId = ++loadId
    loadController?.abort()
    loadController = new AbortController()
    const signal = loadController.signal
    loading.value = true
    error.value = ''
    products.value = []
    selected.value = null
    cancelQuote()
    try {
        if (initialize || !baseProductId.value) {
            const [goods, brandData] = await Promise.all([
                productGoods({ id: props.groupId, keywords: '', page: 1, limit: 12 }, { signal }),
                brandList({}, { signal }),
            ])
            if (ownId !== loadId || signal.aborted) return
            baseProductId.value = goods.list?.[0]?.id || ''
            brands.value = Array.isArray(brandData.list) ? brandData.list : []
            brandId.value = brands.value[0]?.id ?? ''
        }
        if (!baseProductId.value) {
            loading.value = false
            return
        }
        const result = await sslProductList({ cert_type: certType.value, brand_id: brandId.value, domain_type: domainType.value }, { signal })
        if (ownId !== loadId || signal.aborted) return
        if (!Array.isArray(result.products)) throw new Error(t('catalog.ssl.failed'))
        products.value = result.products
        if (Array.isArray(result.brands)) brands.value = result.brands
        loading.value = false
        if (products.value.length) selectProduct(products.value[0])
    } catch (failure) {
        if (ownId === loadId && !signal.aborted) error.value = failure.message || t('catalog.ssl.failed')
    } finally {
        if (ownId === loadId) loading.value = false
    }
}
function filter(field, value) {
    const state = { domainType, certType, brandId }[field]
    if (state.value === value) return
    state.value = value
    loadProducts()
}
async function applyPromo() {
    const code = promoInput.value.trim()
    if (promoComposing || !quote.value || applyingPromo.value || !code || code === promoCode.value) return
    promoController = new AbortController()
    const { signal } = promoController
    applyingPromo.value = true
    purchaseError.value = ''
    try {
        await applyPromoCode({
            scene: 'new', product_id: baseProductId.value, qty: Number(qty.value),
            amount: quote.value.price, billing_cycle_time: Number(years.value) * 365 * 86400, promo_code: code,
        }, { signal })
        if (!signal.aborted) promoCode.value = code
    } catch (failure) {
        if (!signal.aborted) purchaseError.value = failure.message || t('catalog.ssl.promoFailed')
    } finally {
        if (!signal.aborted) applyingPromo.value = false
    }
}
function discountLabel(key) {
    return t(`catalog.ssl.${key}`)
}
function buy() {
    if (!canBuy.value) return
    if (Number(props.commonData.custom_fields?.before_settle) === 1) {
        location.href = '/clientarea.html?view=account'
        return
    }
    try {
        const saved = saveCheckout({ product_information: {
            id: baseProductId.value,
            config_options: configuration(),
            qty: Number(qty.value),
            customfield: { scene: 'new', promo_code: promoCode.value, billing_cycle_time: '', event_promotion: '' },
        } })
        if (!saved) throw new Error(t('catalog.ssl.purchaseFailed'))
        location.href = '/settlement.html' + saved
    } catch {
        purchaseError.value = t('catalog.ssl.purchaseFailed')
    }
}
watch([sanCount, wildcardCount, years, qty, promoCode], scheduleQuote, { flush: 'sync' })
watch(() => props.groupId, () => {
    baseProductId.value = ''
    domainType.value = ''
    certType.value = ''
    loadProducts(true)
}, { immediate: true })
onBeforeUnmount(() => {
    destroyed = true
    loadId++
    loadController?.abort()
    cancelQuote()
})
</script>

<template>
    <section class="hz-ssl" :aria-label="t('catalog.ssl.title')" :aria-busy="loading">
        <div class="hz-ssl__filters">
            <div class="hz-ssl__filter">
                <span id="ssl-domain-type-label">{{ t('catalog.ssl.domainType') }}</span>
                <ARadioGroup
                    data-testid="ssl-domain-type"
                    :model-value="domainType"
                    :options="domainOptions"
                    type="button"
                    role="radiogroup"
                    aria-labelledby="ssl-domain-type-label"
                    @change="filter('domainType', $event)"
                />
            </div>
            <div class="hz-ssl__filter">
                <span id="ssl-cert-type-label">{{ t('catalog.ssl.certType') }}</span>
                <ARadioGroup
                    data-testid="ssl-cert-type"
                    :model-value="certType"
                    :options="[{ value: '', label: t('catalog.ssl.allTypes') }, 'DV', 'OV', 'EV']"
                    type="button"
                    role="radiogroup"
                    aria-labelledby="ssl-cert-type-label"
                    @change="filter('certType', $event)"
                />
            </div>
            <div v-if="brands.length" class="hz-ssl__filter">
                <span id="ssl-brand-label">{{ t('catalog.ssl.brand') }}</span>
                <ARadioGroup
                    data-testid="ssl-brand"
                    :model-value="brandId"
                    :options="brands.map(brand => ({ value: brand.id, label: brand.name }))"
                    type="button"
                    role="radiogroup"
                    aria-labelledby="ssl-brand-label"
                    @change="filter('brandId', $event)"
                />
            </div>
        </div>

        <div v-if="loading" key="loading" class="hz-ssl__state" role="status">
            <ASpin :size="26" />
            <span>{{ t('catalog.ssl.loading') }}</span>
        </div>
        <div v-else-if="error" key="failed" class="hz-ssl__state">
            <AAlert type="error">{{ error }}</AAlert>
            <AButton type="outline" @click="loadProducts(true)">{{ t('catalog.ssl.retry') }}</AButton>
        </div>
        <div v-else-if="!products.length" key="empty" class="hz-ssl__state">
            <AEmpty :description="t('catalog.ssl.empty')" />
        </div>
        <div v-else class="hz-ssl__layout">
            <div class="hz-ssl__products">
                <p class="hz-ssl__table-hint">{{ t('catalog.ssl.tableHint') }}</p>
                <div class="hz-ssl__table-scroll" tabindex="0" role="region" :aria-label="t('catalog.ssl.product')">
                    <ATable
                        :columns="columns"
                        :data="products"
                        row-key="id"
                        :pagination="false"
                        :bordered="false"
                        :scroll="{ x: 700 }"
                        :row-class="record => selected?.id === record.id ? 'is-selected' : ''"
                        size="medium"
                        @row-click="selectProduct"
                    >
                        <template #product="{ record }">
                            <ARadio
                                class="hz-ssl__product-radio"
                                :model-value="selected?.id"
                                :value="record.id"
                                @change="selectProduct(record)"
                            >{{ compactNames ? displayName(record.name) : record.name }}</ARadio>
                        </template>
                        <template #info="{ record }">
                            <span class="hz-ssl__brand-name">{{ record.brand_name }}</span>
                            <ATag size="small" color="arcoblue">{{ record.cert_type }}</ATag>
                        </template>
                        <template #price="{ record }">
                            <span class="hz-ssl__starting-price">{{ money(record.prices?.[0]?.base_price) }}</span>
                        </template>
                        <template #support="{ record }">
                            {{ Number(record.support_wildcard) === 1 ? t('catalog.ssl.yes') : t('catalog.ssl.no') }}
                            <span class="hz-ssl__support-divider">/</span>
                            {{ Number(record.support_san) === 1 ? t('catalog.ssl.yes') : t('catalog.ssl.no') }}
                        </template>
                    </ATable>
                </div>
            </div>

            <aside v-if="selected" :key="selected.id" class="hz-ssl__configuration" :aria-label="t('catalog.ssl.config')">
                <h3>{{ t('catalog.ssl.config') }}</h3>
                <strong class="hz-ssl__selected-name">{{ compactNames ? displayName(selected.name) : selected.name }}</strong>
                <div class="hz-ssl__config-fields">
                    <div v-if="showSan && maxDomains > 0" class="hz-ssl__field">
                        <label for="ssl-san-input">{{ t('catalog.ssl.san') }}</label>
                        <AInputNumber
                            data-testid="ssl-san"
                            :model-value="sanCount"
                            :min="showWildcard ? 0 : minDomains"
                            :max="maxDomains"
                            :precision="0"
                            model-event="input"
                            :input-attrs="{ id: 'ssl-san-input', 'aria-label': t('catalog.ssl.san') }"
                            @update:model-value="changeCount('san', $event)"
                        />
                    </div>
                    <div v-if="showWildcard && maxDomains > 0" class="hz-ssl__field">
                        <label for="ssl-wildcard-input">{{ t('catalog.ssl.wildcardCount') }}</label>
                        <AInputNumber
                            data-testid="ssl-wildcard"
                            :model-value="wildcardCount"
                            :min="showSan ? 0 : minDomains"
                            :max="maxDomains"
                            :precision="0"
                            model-event="input"
                            :input-attrs="{ id: 'ssl-wildcard-input', 'aria-label': t('catalog.ssl.wildcardCount') }"
                            @update:model-value="changeCount('wildcard', $event)"
                        />
                    </div>
                    <div v-if="Number(selected.domain_num) > 0" class="hz-ssl__field">
                        <span>{{ selected.default_type === 'wildcard' ? t('catalog.ssl.wildcardDomains') : t('catalog.ssl.standard') }}</span>
                        <span class="hz-ssl__included-count">{{ selected.domain_num }}</span>
                    </div>
                    <div class="hz-ssl__field">
                        <span id="ssl-years-label">{{ t('catalog.ssl.years') }}</span>
                        <ASelect
                            v-model="years"
                            data-testid="ssl-years"
                            :options="yearOptions"
                            aria-labelledby="ssl-years-label"
                            popup-container=".Heziyun-goodsList"
                        />
                    </div>
                    <div class="hz-ssl__field">
                        <label for="ssl-qty-input">{{ t('catalog.ssl.qty') }}</label>
                        <AInputNumber
                            v-model="qty"
                            data-testid="ssl-qty"
                            :min="1"
                            :max="999"
                            :precision="0"
                            model-event="input"
                            :input-attrs="{ id: 'ssl-qty-input', 'aria-label': t('catalog.ssl.qty') }"
                        />
                    </div>
                </div>

                <form class="hz-ssl__promo" novalidate @submit.prevent="applyPromo">
                    <label for="ssl-promo">{{ t('catalog.ssl.promo') }}</label>
                    <div class="hz-ssl__promo-entry">
                        <AInput
                            v-model="promoInput"
                            :disabled="applyingPromo"
                            :max-length="9"
                            allow-clear
                            autocomplete="off"
                            :input-attrs="{ id: 'ssl-promo', 'aria-label': t('catalog.ssl.promo') }"
                            :placeholder="t('catalog.ssl.promo')"
                            @compositionstart="promoComposing = true"
                            @compositionend="promoComposing = false"
                            @clear="promoCode = ''"
                        />
                        <AButton type="outline" html-type="submit" :loading="applyingPromo" :disabled="!quote || !promoInput.trim() || promoInput.trim() === promoCode">{{ t('catalog.ssl.apply') }}</AButton>
                    </div>
                    <AButton v-if="promoCode" type="text" size="small" :disabled="applyingPromo" class="hz-ssl__remove-promo" @click="promoInput = ''; promoCode = ''">{{ t('catalog.ssl.remove') }} {{ promoCode }}</AButton>
                </form>

                <div ref="quoteRegion" class="hz-ssl__quote" :style="{ minHeight: `${quoteMinHeight}px` }" :aria-busy="quoteLoading" aria-live="polite">
                    <div :key="quoteStateKey" class="hz-ssl__quote-state" :class="{ 'is-ready': quoteState === 'ready' }">
                        <AAlert v-if="!validConfiguration" type="warning">{{ t('catalog.ssl.invalid') }}</AAlert>
                        <div v-else-if="quoteLoading" class="hz-ssl__quote-loading" role="status">
                            <ASpin :size="18" /><span>{{ t('catalog.ssl.quoting') }}</span>
                        </div>
                        <div v-else-if="quoteError" class="hz-ssl__quote-error">
                            <AAlert type="error">{{ quoteError }}</AAlert>
                            <AButton data-testid="ssl-quote-retry" type="outline" size="small" @click="calculate">{{ t('catalog.ssl.recalculate') }}</AButton>
                        </div>
                        <template v-else-if="quote">
                            <div class="hz-ssl__total"><span>{{ t('catalog.ssl.total') }}</span><strong>{{ money(totalPrice) }}</strong></div>
                            <p v-if="standalone && previousQuote !== null">{{ word.before }} {{ money(previousQuote) }} → {{ money(totalPrice) }}</p>
                            <del v-if="discountRows.length">{{ money(quote.price) }}</del>
                            <dl v-if="discountRows.length" class="hz-ssl__discounts">
                                <div v-for="[label, amount] in discountRows" :key="label"><dt>{{ discountLabel(label) }}</dt><dd>{{ money(amount) }}</dd></div>
                            </dl>
                            <APopover v-if="quote.preview?.length" trigger="click" position="top" popup-container=".Heziyun-goodsList">
                                <AButton type="text" size="small" class="hz-ssl__details">{{ t('catalog.ssl.details') }}</AButton>
                                <template #content>
                                    <div class="hz-ssl__preview">
                                        <strong>{{ t('catalog.ssl.details') }}</strong>
                                        <dl><div v-for="(item, index) in quote.preview" :key="index"><dt>{{ item.name }}: {{ item.value }}</dt><dd>{{ money(item.price) }}</dd></div></dl>
                                    </div>
                                </template>
                            </APopover>
                            <AAlert v-if="Number(quote.price) === 0" type="info" class="hz-ssl__unavailable">{{ t('catalog.ssl.unavailable') }}</AAlert>
                        </template>
                    </div>
                </div>
                <AAlert v-if="purchaseError" type="error" class="hz-ssl__purchase-error hz-ssl__feedback">{{ purchaseError }}</AAlert>
                <AButton class="hz-ssl__buy" type="primary" size="large" long :disabled="!canBuy" @click="buy">{{ t('catalog.ssl.buy') }}</AButton>
            </aside>
        </div>
    </section>
</template>

<style scoped lang="less">
.hz-ssl {
    --ssl-blue: #0052d9;
    color: #27334d;
    font-size: 14px;
}
.hz-ssl__filters {
    padding: 4px 24px;
    border: 1px solid #e5e9f0;
    border-radius: 4px;
    background: #fff;
}
.hz-ssl__filter {
    display: flex;
    align-items: center;
    gap: 20px;
    min-height: 64px;
    padding: 12px 0;
    & + & { border-top: 1px solid #e5e9f0; }
    > span:first-child { flex: 0 0 90px; font-weight: 600; }
    :deep(.arco-radio-group-button) { display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; padding: 0; background: transparent; }
    :deep(.arco-radio-button) {
        min-height: 36px; margin: 0; padding: 6px 18px; border: 1px solid #e5e9f0; border-radius: 3px; background: #fff; line-height: 22px;
        transition: color var(--catalog-motion-fast, 140ms), border-color var(--catalog-motion-fast, 140ms), background-color var(--catalog-motion-fast, 140ms);
    }
    :deep(.arco-radio-button-content) { padding: 0; }
    :deep(.arco-radio-button::before), :deep(.arco-radio-button::after) { display: none; }
    :deep(.arco-radio-button:hover), :deep(.arco-radio-button.arco-radio-checked) { border-color: var(--ssl-blue); color: var(--ssl-blue); background: #edf4ff; }
    :deep(.arco-radio-button:focus-within) { border-color: var(--ssl-blue); color: var(--ssl-blue); }
}
.hz-ssl__state {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 16px;
    min-height: 280px;
    margin-top: 16px;
    padding: 24px;
    background: #fff;
    color: #798394;
    text-align: center;
    animation: ssl-feedback-in var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, cubic-bezier(.22, 1, .36, 1)) both;
    > .arco-alert { max-width: 520px; text-align: left; }
}
.hz-ssl__layout { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 16px; align-items: start; margin-top: 16px; }
.hz-ssl__products {
    min-width: 0;
    animation: ssl-panel-in var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, cubic-bezier(.22, 1, .36, 1)) both;
}
.hz-ssl__table-hint { display: none; margin: 0 0 8px; color: #798394; font-size: 12px; }
.hz-ssl__table-scroll {
    min-width: 0;
    max-width: 100%;
    border: 1px solid #e5e9f0;
    border-radius: 4px;
    background: #fff;
    :deep(.arco-table-container) { border-radius: inherit; }
    :deep(.arco-table-th) { background: #eff3f8; color: #586780; font-weight: 500; }
    :deep(.arco-table-td) { overflow-wrap: anywhere; transition: background-color var(--catalog-motion-fast, 140ms) ease; }
    :deep(.arco-table-tr.is-selected .arco-table-td) { background: #f1f6ff; }
    :deep(.arco-table-tr) { cursor: pointer; }
    :deep(.arco-table-content) { scrollbar-width: auto; scrollbar-color: #a8b9d4 #edf2f9; }
    :deep(.arco-table-content::-webkit-scrollbar) { height: 10px; }
    :deep(.arco-table-content::-webkit-scrollbar-track) { background: #edf2f9; }
    :deep(.arco-table-content::-webkit-scrollbar-thumb) { background: #a8b9d4; border-radius: 4px; }
}
.hz-ssl__product-radio { font-weight: 600; color: #17233b; }
.hz-ssl__brand-name { display: block; margin-bottom: 6px; }
.hz-ssl__starting-price { color: var(--ssl-blue); white-space: nowrap; font-variant-numeric: tabular-nums; }
.hz-ssl__support-divider { margin: 0 6px; color: #a1aabd; }
.hz-ssl__configuration {
    min-width: 0; border: 1px solid #e5e9f0; border-radius: 4px; background: #fff; overflow-wrap: anywhere;
    animation: ssl-config-in var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, cubic-bezier(.22, 1, .36, 1)) 40ms both;
}
.hz-ssl__configuration h3 { margin: 0; padding: 16px 20px; background: #f7f7f9; color: #17233b; font-size: 16px; }
.hz-ssl__selected-name { display: block; margin: 18px 20px 0; }
.hz-ssl__config-fields { display: grid; gap: 14px; padding: 16px 20px; }
.hz-ssl__field {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 112px;
    align-items: center;
    gap: 12px;
    :deep(.arco-input-number), :deep(.arco-select-view) { width: 100%; min-width: 0; }
}
.hz-ssl__included-count { text-align: right; }
.hz-ssl__promo { padding: 0 20px 18px; }
.hz-ssl__promo > label { display: block; margin-bottom: 8px; }
.hz-ssl__promo-entry { display: flex; gap: 8px; :deep(.arco-input-wrapper) { flex: 1; min-width: 0; } }
.hz-ssl__remove-promo { margin-top: 6px; }
.hz-ssl__quote { box-sizing: border-box; min-height: 104px; padding: 18px 20px; border-top: 1px solid #e5e9f0; }
.hz-ssl__quote-state {
    animation: ssl-feedback-in var(--catalog-motion-fast, 140ms) var(--catalog-motion-ease, cubic-bezier(.22, 1, .36, 1)) both;
}
.hz-ssl__quote-state.is-ready {
    animation-name: ssl-price-in;
    animation-duration: var(--catalog-motion-base, 240ms);
}
.hz-ssl__quote-loading { display: flex; align-items: center; gap: 10px; min-height: 48px; color: #798394; }
.hz-ssl__quote-error > .arco-btn { margin-top: 10px; }
.hz-ssl__total { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.hz-ssl__total strong { color: var(--ssl-blue); font-size: 26px; font-variant-numeric: tabular-nums; }
.hz-ssl__quote del { display: block; margin: 4px 0; color: #798394; font-size: 12px; text-align: right; }
.hz-ssl__quote dl, .hz-ssl__preview dl { margin: 12px 0 0; font-size: 12px; }
.hz-ssl__quote dl > div, .hz-ssl__preview dl > div { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 7px; }
.hz-ssl__quote dd, .hz-ssl__preview dd { flex: 0 0 auto; margin: 0; white-space: nowrap; }
.hz-ssl__details { margin-top: 10px; }
.hz-ssl__preview { width: 320px; max-width: calc(100vw - 64px); overflow-wrap: anywhere; }
.hz-ssl__unavailable { margin-top: 12px; }
.hz-ssl__purchase-error { margin: 0 16px 16px; width: auto; }
.hz-ssl__feedback { animation: ssl-feedback-in var(--catalog-motion-fast, 140ms) ease both; }
.hz-ssl__buy { min-height: 44px; border-radius: 0 0 3px 3px; font-weight: 600; }
@keyframes ssl-panel-in {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
}
@keyframes ssl-config-in {
    from { opacity: .55; }
    to { opacity: 1; }
}
@keyframes ssl-feedback-in {
    from { opacity: .55; transform: translateY(4px); }
    to { opacity: 1; transform: translateY(0); }
}
@keyframes ssl-price-in {
    from { opacity: .8; transform: translateY(3px); }
    to { opacity: 1; transform: translateY(0); }
}
@media (max-width: 1100px) {
    .hz-ssl__layout { grid-template-columns: minmax(0, 1fr); }
    .hz-ssl__config-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 24px; }
}
@media (max-width: 640px) {
    .hz-ssl__filters { padding: 0 14px; }
    .hz-ssl__filter { flex-direction: column; align-items: flex-start; gap: 10px; padding: 14px 0; > span:first-child { flex-basis: auto; } }
    .hz-ssl__filter :deep(.arco-radio-button) { min-height: 40px; padding: 8px 14px; }
    .hz-ssl__table-hint { display: block; }
    .hz-ssl__config-fields { grid-template-columns: minmax(0, 1fr); }
    .hz-ssl__state { min-height: 220px; padding: 20px 14px; }
}
@media (prefers-reduced-motion: reduce) {
    .hz-ssl,
    .hz-ssl *,
    .hz-ssl :deep(*) {
        animation: none !important;
        transition: none !important;
    }
}
</style>
