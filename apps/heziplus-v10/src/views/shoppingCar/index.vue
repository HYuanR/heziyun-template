<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    Alert as AAlert, Button as AButton, Checkbox as ACheckbox, Empty as AEmpty,
    Input as AInput, InputNumber as AInputNumber, InputSearch as AInputSearch,
    Message, Modal as AModal, Pagination as APagination, Popover as APopover, Select as ASelect, Spin as ASpin, Tag as ATag,
} from '@arco-design/web-vue'
import { IconDelete, IconInfoCircle } from '@arco-design/web-vue/es/icon'
import {
    getCart, calcPrice, batchProductQuotes, updateCart, updateCartQuantity, deleteCartItems,
    applyPromoCode, getEventPromotions,
} from '/api/commerce.js'
import CommercePage from '@/views/commerce/components/CommercePage.vue'
import { useCommerceCommon } from '@/views/commerce/useCommerceCommon.js'
import { createQuoteQueue } from '@/views/commerce/quote-queue.js'
import { createQuoteReader, hasPromotion } from '@/views/commerce/product-quotes.js'
import { formatMoney, writeSession, sameCartItem } from '@/views/commerce/utils.js'
import { saveCheckout } from '@/views/commerce/checkout-storage.js'
import { catalogHref, clientHref } from '@/views/clientarea/routes.js'
import messages from './locales.js'
import { siteContext } from '@/site-content/useSiteSection.js'
import { useCommerceWords } from '@/site-content/commerce/words.js'
import { boundQuantitiesMatch, cartPreviewRows, cartRows, loadCartAddons, stockLimit, validQuantity } from './utils.js'

const { t, locale } = useI18n({ useScope: 'local', messages })
const { commonData, currency, settingsLoading, settingsFailed, loadSettings } = useCommerceCommon()
const url = new URL(location.href)
const search = ref(url.searchParams.get('q') || '')
const items = ref([])
const standalone = siteContext() === 'web'
const word = useCommerceWords()
function linkedTarget(item) {
    const related = item.customfield.product_related_limit?.related
    if (!Array.isArray(related)) return
    const ids = new Set(related.map(String))
    return items.value.find(row => ids.has(String(row.product_id)))
}
async function checkPositions(positions) {
    const cart = await getCart({ signal: lifecycle.signal })
    if (!positions.every(position => sameCartItem(cart.list?.[position], items.value.find(item => item.position === position)))) {
        throw new Error(word.value.stale)
    }
}
const selection = ref([])
const loading = ref(true)
const busy = ref(false)
const ready = ref(false)
const loadError = ref('')
const operationError = ref('')
const addons = ref([])
const addonsError = ref(false)
const addonsLoading = ref(false)
const domainCount = ref(0)
const page = ref(1)
const pageSize = ref(10)
const deleteVisible = ref(false)
const deletePositions = ref([])
const checkoutLoading = ref(false)
const repricing = ref(false)
const selectionError = ref('')
let selectionController
const lifecycle = new AbortController()
const runQuotes = createQuoteQueue()
let loadController
let loadGeneration = 0

const filtered = computed(() => {
    const query = search.value.trim().toLocaleLowerCase(locale.value)
    return query ? items.value.filter(item => String(item.name).toLocaleLowerCase(locale.value).includes(query)) : items.value
})
const locked = computed(() => loading.value || busy.value || !ready.value)
const selectedPositions = computed(() => new Set(selection.value))
const selectedItems = computed(() => items.value.filter(item => selectedPositions.value.has(item.position)))
const totalPrice = computed(() => selectedItems.value.reduce((total, item) => total + Number(item.quote?.price_total ?? 0), 0))
const selectableResults = computed(() => filtered.value.filter(selectable))
const allSelected = computed(() => selectableResults.value.length > 0 && selectableResults.value.every(item => selectedPositions.value.has(item.position)))
const partiallySelected = computed(() => !allSelected.value && selectableResults.value.some(item => selectedPositions.value.has(item.position)))
const columns = ['product', 'unitPrice', 'quantity', 'subtotal', 'actions']
const discountFields = [
    ['levelDiscount', 'price_client_level_discount'],
    ['promoDiscount', 'price_promo_code_discount'],
    ['eventDiscount', 'price_event_promotion_discount'],
]
const visibleItems = computed(() => {
    const start = (page.value - 1) * pageSize.value
    return filtered.value.slice(start, start + pageSize.value)
})
const hasPromo = computed(() => addons.value.includes('PromoCode'))
const hasEvents = computed(() => addons.value.includes('EventPromotion'))

function money(value) {
    return settingsLoading.value || settingsFailed.value || value === undefined || value === null || !Number.isFinite(Number(value)) ? '—' : `${currency.value}${formatMoney(value)}`
}
function selectable(item) {
    return Boolean(item.quote) && !item.quoteError && validQuantity(item, item.qty)
}
function selectItem(item, checked) {
    if (locked.value || !selectable(item)) return
    selection.value = checked ? [...new Set([...selection.value, item.position])] : selection.value.filter(position => position !== item.position)
}
function selectAll(checked) {
    if (locked.value) return
    const positions = new Set(selectableResults.value.map(item => item.position))
    selection.value = checked ? [...new Set([...selection.value, ...positions])] : selection.value.filter(position => !positions.has(position))
}
function priceValid(value) {
    return value !== '' && value !== undefined && value !== null && Number.isFinite(Number(value)) && Number(value) >= 0
}
async function priceItem(item, signal, readQuote) {
    try {
        const result = await readQuote(item)
        if (!priceValid(result.price) || !priceValid(result.price_total)) throw new Error(t('cart.quoteFailed'))
        item.quote = result
        if (hasPromotion(item)) item.individualQuote = result
        item.preview = cartPreviewRows(result)
    } catch (failure) {
        if (!signal.aborted) item.quoteError = failure.message || t('cart.quoteFailed')
    }
}
async function quoteSelection() {
    selectionController?.abort()
    selectionError.value = ''
    repricing.value = false
    for (const item of items.value) {
        if (item.individualQuote && item.quote !== item.individualQuote) {
            item.quote = item.individualQuote
            item.preview = cartPreviewRows(item.quote)
        }
    }
    // Match the original checkout position order, including selections made across pages.
    const byPosition = new Map(selectedItems.value.map(row => [row.position, row]))
    const rows = selection.value.map(position => byPosition.get(position)).filter(item => item && hasPromotion(item))
    if (rows.length < 2) return
    selectionController = new AbortController()
    const { signal } = selectionController
    repricing.value = true
    try {
        const readQuote = createQuoteReader(rows, calcPrice, batchProductQuotes, signal)
        const prices = await Promise.all(rows.map(readQuote))
        if (signal.aborted) return
        if (!prices.every(quote => priceValid(quote?.price) && priceValid(quote?.price_total))) throw new Error()
        rows.forEach((row, index) => {
            row.quote = prices[index]
            row.preview = cartPreviewRows(row.quote)
        })
    } catch (failure) {
        if (!signal.aborted) selectionError.value = failure.response?.data?.msg || failure.message || t('cart.quoteFailed')
    } finally {
        if (!signal.aborted) repricing.value = false
    }
}
watch(selection, quoteSelection, { flush: 'sync' })
async function promotionOptions(item, signal) {
    if (!item.quote || !hasEvents.value || !item.quote.duration) return
    try {
        const result = await getEventPromotions({
            id: item.product_id, qty: Number(item.qty), amount: item.quote.price, billing_cycle_time: item.quote.duration,
        }, { signal })
        if (!Array.isArray(result.list)) throw new Error(t('cart.promotionFailed'))
        const options = result.list.map(event => ({ ...event, id: String(event.id) }))
        const none = { id: '', type: 'no' }
        item.promotions = result.addon_event_promotion_does_not_participate === 'top' ? [none, ...options] : [...options, none]
    } catch (failure) {
        if (!signal.aborted) item.promotionError = failure.message || t('cart.promotionFailed')
    }
}
async function refreshCart() {
    const ownGeneration = ++loadGeneration
    loadController?.abort()
    loadController = new AbortController()
    const signal = loadController.signal
    loading.value = true
    ready.value = false
    loadError.value = ''
    selection.value = []
    page.value = 1
    try {
        const response = await getCart({ signal })
        if (!Array.isArray(response.list)) throw new Error(t('cart.loadFailed'))
        const rows = cartRows(response.list)
        const readQuote = createQuoteReader([], calcPrice, batchProductQuotes, signal)
        await runQuotes(rows, signal, item => priceItem(item, signal, readQuote))
        if (hasEvents.value) await runQuotes(rows, signal, promotionOptions)
        if (signal.aborted || ownGeneration !== loadGeneration) return false
        items.value = rows
        domainCount.value = response.list.length - rows.length
        ready.value = true
        return true
    } catch (failure) {
        if (!signal.aborted && ownGeneration === loadGeneration) loadError.value = failure.message || t('cart.loadFailed')
        return false
    } finally {
        if (ownGeneration === loadGeneration) loading.value = false
    }
}
async function loadAddons() {
    if (addonsLoading.value) return
    addonsLoading.value = true
    addonsError.value = false
    try {
        addons.value = await loadCartAddons(lifecycle.signal)
        // Refresh option lists after metadata arrives; this never updates the cart.
        if (ready.value && !busy.value && hasEvents.value) await runQuotes(items.value, loadController.signal, promotionOptions)
    } catch {
        if (!lifecycle.signal.aborted) addonsError.value = true
    } finally {
        addonsLoading.value = false
    }
}
async function mutate(action, successMessage) {
    if (locked.value) return false
    busy.value = true
    operationError.value = ''
    let succeeded = false
    try {
        await action()
        succeeded = true
    } catch (failure) {
        operationError.value = failure.message || t('cart.mutationFailed')
    }
    if (lifecycle.signal.aborted) return false
    // Even a failed or timed-out write may have reached the server.
    const refreshed = await refreshCart()
    busy.value = false
    if (succeeded && refreshed) Message.success(successMessage)
    return succeeded && refreshed
}
function updatePayload(item, customfield = item.customfield) {
    return {
        position: item.position, product_id: item.product_id, config_options: item.config_options,
        qty: Number(item.qty), customfield, self_defined_field: item.self_defined_field,
    }
}
function linkedQuantityChanges(item, quantity) {
    const related = item.customfield.product_related_limit?.related
    if (!Array.isArray(related) || !related.length) return []
    const relatedIds = new Set(related.map(String))
    const relatedItems = items.value.filter(row => relatedIds.has(String(row.product_id)))
    if (!relatedItems.length) return []
    const currentCount = items.value.filter(row => String(row.product_id) === String(item.product_id))
        .reduce((sum, row) => sum + (row.position === item.position ? quantity : Number(row.qty)), 0)
    const relatedCount = relatedItems.reduce((sum, row) => sum + Number(row.qty), 0)
    if (currentCount === relatedCount) return []
    const target = relatedItems[0]
    const targetQty = Math.max(1, Number(target.qty) + currentCount - relatedCount)
    if (!validQuantity(target, targetQty)) throw new Error(t('cart.relatedStock'))
    return [{ position: target.position, qty: targetQty }]
}
async function changeQuantity(item, value) {
    if (locked.value || Number(value) === Number(item.qty)) return
    if (!validQuantity(item, value)) {
        Message.warning(t('cart.invalidQty', { count: stockLimit(item) }))
        return
    }
    let related
    try { related = linkedQuantityChanges(item, Number(value)) }
    catch (failure) { operationError.value = failure.message; return }
    await mutate(async () => {
        if (standalone) await checkPositions([item.position, ...related.map(row => row.position)])
        await updateCartQuantity(item.position, Number(value))
        for (const change of related) await updateCartQuantity(change.position, change.qty)
    }, related.length ? t('cart.linkedUpdated') : t('cart.updated'))
}
async function changePromo(item, remove = false) {
    const code = remove ? '' : item.promoInput.trim()
    if (locked.value || !item.quote) return
    if (!remove && !code) { Message.warning(t('cart.promoRequired')); return }
    const succeeded = await mutate(async () => {
        if (code) {
            const result = await applyPromoCode({
                scene: 'new', product_id: item.product_id, qty: Number(item.qty),
                amount: Number(item.quote.price) / Number(item.qty), billing_cycle_time: item.quote.duration, promo_code: code,
            }, { signal: lifecycle.signal })
            if (lifecycle.signal.aborted) return
            if (Number(result.exclude_with_client_level) === 1) Message.info(t('cart.promoExclusion'))
        }
        await updateCart(updatePayload(item, { ...item.customfield, promo_code: code }))
    }, remove ? t('cart.updated') : t('cart.promoApplied'))
    if (!succeeded && !remove) {
        const current = items.value.find(row => row.position === item.position && row.product_id === item.product_id)
        if (current) current.promoInput = code
    }
}
async function changePromotion(item, value) {
    if (locked.value || String(item.customfield.event_promotion || '') === String(value)) return
    const event = item.promotions.find(option => option.id === value)
    await mutate(async () => {
        await updateCart(updatePayload(item, { ...item.customfield, event_promotion: value }))
    }, t('cart.updated'))
    if (Number(event?.exclude_with_client_level) === 1) Message.info(t('cart.promotionExclusion'))
}
function promotionLabel(event) {
    return event.type === 'percent' ? t('cart.percent', { value: event.value })
        : event.type === 'reduce' ? t('cart.reduction', { full: event.full, value: event.value }) : t('cart.noPromotion')
}
function editProduct(item) {
    if (locked.value) return
    if (item.quote && !writeSession('product_information', {
        product_id: item.product_id, name: item.name, config_options: item.config_options, position: item.position, qty: Number(item.qty),
        customfield: item.customfield, self_defined_field: item.self_defined_field,
    })) {
        operationError.value = t('cart.storageFailed')
        return
    }
    const params = new URLSearchParams({ id: item.product_id, name: item.name })
    if (item.quote) params.set('change', 'true')
    location.href = `/goods.html?${params}`
}
function requestDelete(positions) {
    if (locked.value || !positions.length) return
    deletePositions.value = [...positions]
    deleteVisible.value = true
}
async function confirmDelete() {
    if (locked.value) return false
    const positions = [...deletePositions.value]
    deleteVisible.value = false
    await mutate(async () => {
        if (standalone) await checkPositions(positions)
        return deleteCartItems(positions)
    }, t('cart.deleted'))
    deletePositions.value = []
    return true
}
function checkout() {
    if (locked.value || repricing.value || selectionError.value || checkoutLoading.value || settingsLoading.value || settingsFailed.value) return
    operationError.value = ''
    if (!selection.value.length) { Message.warning(t('cart.chooseItems')); return }
    if (!boundQuantitiesMatch(selectedItems.value)) { operationError.value = t('cart.relatedMismatch'); return }
    let loggedIn = false
    try { loggedIn = Boolean(localStorage.getItem('jwt')) } catch { /* Treat inaccessible credentials as signed out. */ }
    if (loggedIn && Number(commonData.value.custom_fields?.before_settle) === 1) {
        location.href = '/clientarea.html?view=account'
        return
    }
    const saved = saveCheckout({
        shoppingCartList: selection.value,
        shoppingCartSnapshot: selectedItems.value.map(item => updatePayload(item)),
    })
    if (!saved) {
        operationError.value = t('cart.storageFailed')
        return
    }
    checkoutLoading.value = true
    if (!loggedIn) {
        if (window.name === 'hezi-member-cart' && window.parent !== window) {
            window.parent.postMessage({ type: 'hezi-cart-login', checkout: saved }, location.origin)
        } else {
            location.href = clientHref('login', { returnUrl: '/settlement.html?cart=1' }) + saved
        }
        return
    }
    location.href = '/settlement.html?cart=1' + saved
}
watch(search, value => {
    selection.value = []
    page.value = 1
    const current = new URL(location.href)
    if (value) current.searchParams.set('q', value)
    else current.searchParams.delete('q')
    history.replaceState(history.state, '', current)
})
watch(locale, () => { if (!busy.value) refreshCart() })
function retrySettings() { loadSettings(true).catch(() => {}) }
onMounted(() => { loadSettings().catch(() => {}); loadAddons(); refreshCart() })
onBeforeUnmount(() => { loadGeneration++; lifecycle.abort(); loadController?.abort(); selectionController?.abort() })
</script>

<template>
    <CommercePage :title="t('cart.title')" :subtitle="t('cart.subtitle')">
        <section class="cart-panel commerce-panel" data-testid="shopping-cart">
            <div class="cart-toolbar">
                <AInputSearch v-model="search" allow-clear :placeholder="t('cart.search')" :input-attrs="{ 'aria-label': t('cart.search') }" data-testid="cart-search" />
                <AButton :loading="loading" :disabled="busy" @click="refreshCart">{{ t('cart.refresh') }}</AButton>
            </div>
            <div class="cart-alerts" aria-live="polite">
                <AAlert v-if="loadError" type="error">{{ loadError }} {{ t('cart.stale') }}</AAlert>
                <AAlert v-if="operationError" type="error" closable @close="operationError = ''">{{ operationError }}</AAlert>
                <AAlert v-if="settingsFailed" type="warning">
                    {{ t('cart.settingsFailed') }} <AButton type="text" size="mini" :loading="settingsLoading" @click="retrySettings">{{ t('cart.retry') }}</AButton>
                </AAlert>
                <AAlert v-if="addonsError" type="info">
                    {{ t('cart.addonFailed') }} <AButton type="text" size="mini" :loading="addonsLoading" @click="loadAddons">{{ t('cart.retry') }}</AButton>
                </AAlert>
                <AAlert v-if="domainCount" type="info">{{ t('cart.domainNotice') }} <a :href="catalogHref()">{{ t('cart.browse') }}</a></AAlert>
            </div>
            <p v-if="visibleItems.length" class="cart-scroll-hint">{{ t('cart.scrollHint') }}</p>
            <ASpin :loading="loading" :tip="t('cart.loading')" class="cart-spinner">
                <div v-if="visibleItems.length" class="cart-products" data-testid="cart-table">
                    <article v-for="record in visibleItems" :key="record.position" class="cart-product">
                        <div class="cart-product-heading">
                            <h2>
                                <ACheckbox :model-value="selectedPositions.has(record.position)" :disabled="locked || !selectable(record)" :data-testid="`cart-select-${record.position}`" @change="selectItem(record, $event)">
                                    <span :id="`cart-product-${record.position}`" class="cart-product-name">{{ record.name }}</span>
                                </ACheckbox>
                            </h2>
                            <AButton v-if="record.quote" class="cart-edit" type="text" size="small" :disabled="locked" @click="editProduct(record)">{{ t('cart.edit') }}</AButton>
                        </div>
                        <template v-if="standalone">
                            <p v-if="linkedTarget(record)" class="cart-guide-note">{{ word.related }} · {{ linkedTarget(record).name }} × {{ linkedTarget(record).qty }}</p>
                            <p v-if="!selectable(record)" class="cart-guide-note">
                                {{ word.invalid }}
                            </p>
                        </template>
                        <div class="cart-product-table" role="region" :aria-labelledby="`cart-product-${record.position}`" tabindex="0">
                            <table>
                                <colgroup><col v-for="column in columns" :key="column" :class="`cart-col-${column}`" /></colgroup>
                                <thead>
                                    <tr><th v-for="column in columns" :key="column" scope="col">{{ t(`cart.${column}`) }}</th></tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <template v-if="record.quote">
                                            <td class="cart-config">
                                                <div v-for="(preview, index) in record.preview" :key="index" class="cart-config-line">
                                                    <div class="cart-config-content" :class="{ 'cart-config-rich': preview.rich }">
                                                        <span v-if="preview.name" class="cart-config-label">{{ preview.name }}：</span>
                                                        <div class="cart-config-value" :class="{ 'hz-catalog__rich-content': preview.rich }" v-html="preview.html"></div>
                                                    </div>
                                                    <span v-if="preview.price !== undefined && preview.price !== null" class="cart-config-price">{{ money(preview.price) }}</span>
                                                </div>
                                                <span v-if="!record.preview.length">—</span>
                                            </td>
                                            <td>
                                                <template v-if="record.quote.host_billing_cycle === 'on_demand' && !settingsLoading && !settingsFailed">
                                                    <div>{{ money(record.quote.base_price) }} <span class="cart-muted">{{ t('cart.onDemandInitial') }}</span></div>
                                                    <div>{{ currency }}{{ Number(record.quote.base_renew_price || 0).toFixed(4) }} <span class="cart-muted">/ {{ t('cart.onDemandHour') }}</span></div>
                                                    <div v-if="Number(record.quote.base_on_demand_flow_price)">{{ currency }}{{ Number(record.quote.base_on_demand_flow_price).toFixed(4) }} <span class="cart-muted">/ GB</span></div>
                                                </template>
                                                <template v-else>
                                                    {{ money(Number(record.quote.price) / Number(record.qty)) }}
                                                    <span v-if="record.quote.customfield?.multi_language?.billing_cycle || record.quote.billing_cycle" class="cart-muted">
                                                        / {{ record.quote.customfield?.multi_language?.billing_cycle || record.quote.billing_cycle }}
                                                    </span>
                                                </template>
                                            </td>
                                            <td>
                                                <AInputNumber class="cart-quantity" mode="button" size="small" :model-value="Number(record.qty)" :min="1" :max="Math.max(1, stockLimit(record))" :precision="0" :disabled="locked || stockLimit(record) === 0" :input-attrs="{ 'aria-label': `${record.name} ${t('cart.quantity')}` }" :data-testid="`cart-quantity-${record.position}`" @change="changeQuantity(record, $event)" />
                                                <div v-if="Number(record.stock_control) === 1" class="cart-stock" :class="{ 'cart-item-error': stockLimit(record) === 0 }">{{ t('cart.stock', { count: stockLimit(record) }) }}</div>
                                                <ATag v-if="stockLimit(record) === 0" color="red" size="small">{{ t('cart.soldOut') }}</ATag>
                                                <div v-else-if="!validQuantity(record, record.qty)" class="cart-item-error">{{ t('cart.stockExceeded') }}</div>
                                            </td>
                                            <td>
                                                <div class="cart-price-line">
                                                    <strong class="cart-subtotal" :data-testid="`cart-subtotal-${record.position}`">{{ (repricing || selectionError) && selectedPositions.has(record.position) && hasPromotion(record) ? '—' : money(record.quote.price_total) }}</strong>
                                                    <APopover v-if="!repricing && !selectionError && discountFields.some(([, field]) => Number(record.quote[field]) > 0)" :trigger="['hover', 'click']" position="tl" :title="t('cart.discountDetails')">
                                                        <AButton class="cart-discount-trigger" type="text" size="mini" :aria-label="t('cart.discountDetails')">
                                                            <template #icon><IconInfoCircle /></template>
                                                        </AButton>
                                                        <template #content>
                                                            <dl class="cart-discount-details">
                                                                <template v-for="[label, field] in discountFields" :key="field">
                                                                    <div v-if="Number(record.quote[field]) > 0"><dt>{{ t(`cart.${label}`) }}</dt><dd>−{{ money(record.quote[field]) }}</dd></div>
                                                                </template>
                                                            </dl>
                                                        </template>
                                                    </APopover>
                                                </div>
                                                <del v-if="Number(record.quote.price_total) !== Number(record.quote.price)" class="cart-muted" :aria-label="t('cart.originalPrice')">{{ money(record.quote.price) }}</del>
                                                <div v-if="hasPromo || record.customfield.promo_code" class="cart-promo">
                                                    <template v-if="record.customfield.promo_code">
                                                        <ATag color="arcoblue">{{ record.customfield.promo_code }}</ATag>
                                                        <AButton type="text" size="mini" :disabled="locked" :aria-label="t('cart.removePromo', { code: record.customfield.promo_code })" @click="changePromo(record, true)">{{ t('cart.remove') }}</AButton>
                                                    </template>
                                                    <form v-else class="cart-promo-form" novalidate @submit.prevent="changePromo(record)">
                                                        <AInput v-model="record.promoInput" allow-clear :max-length="9" size="small" :disabled="locked" :placeholder="t('cart.promoPlaceholder')" :input-attrs="{ 'aria-label': `${record.name} ${t('cart.promoCode')}` }" />
                                                        <AButton html-type="submit" type="outline" size="small" :disabled="locked || !record.promoInput.trim()">{{ t('cart.apply') }}</AButton>
                                                    </form>
                                                </div>
                                                <div v-if="record.promotions.length > 1" class="cart-promotion">
                                                    <ASelect :model-value="String(record.customfield.event_promotion || '')" :disabled="locked" :placeholder="t('cart.choosePromotion')" :aria-label="`${record.name} ${t('cart.promotion')}`" size="small" :options="record.promotions.map(event => ({ value: event.id, label: promotionLabel(event) }))" @change="changePromotion(record, $event)" />
                                                </div>
                                                <AButton v-else-if="record.customfield.event_promotion" type="text" size="mini" :disabled="locked" @click="changePromotion(record, '')">{{ t('cart.remove') }} {{ t('cart.promotion') }}</AButton>
                                                <div v-if="record.promotionError" class="cart-item-error">{{ t('cart.promotionFailed') }}</div>
                                            </td>
                                        </template>
                                        <template v-else>
                                            <td colspan="4">
                                                <div class="cart-unavailable">
                                                    <span class="cart-item-error" role="status">{{ record.quoteError || t('cart.quoteFailed') }}</span>
                                                    <AButton type="outline" size="small" :disabled="locked" @click="editProduct(record)">{{ t('cart.repurchase') }}</AButton>
                                                </div>
                                            </td>
                                        </template>
                                        <td>
                                            <AButton class="cart-delete" type="text" status="danger" size="small" :title="t('cart.delete')" :aria-label="t('cart.delete')" :disabled="locked" :data-testid="`cart-delete-${record.position}`" @click="requestDelete([record.position])">
                                                <template #icon><IconDelete /></template>
                                            </AButton>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </article>
                </div>
                <AEmpty v-else-if="!loading" class="cart-empty" :description="search ? t('cart.noResults') : t('cart.empty')">
                    <AButton v-if="!search && !loadError" type="primary" :href="catalogHref()">{{ t('cart.browse') }}</AButton>
                </AEmpty>
                <APagination v-if="filtered.length" class="cart-pagination" :current="page" :page-size="pageSize" :page-size-options="[10, 20, 50]" :total="filtered.length" show-total show-page-size @change="page = $event" @page-size-change="pageSize = $event; page = 1" />
            </ASpin>
        </section>
        <section class="cart-summary commerce-panel" :aria-label="t('cart.total')">
            <div class="cart-summary-selection">
                <ACheckbox :model-value="allSelected" :indeterminate="partiallySelected" :disabled="locked || !selectableResults.length" @change="selectAll">{{ search ? t('cart.selectResults') : t('cart.selectAll') }}</ACheckbox>
                <AButton type="text" status="danger" :disabled="locked || !selection.length" data-testid="cart-delete-selected" @click="requestDelete(selection)">{{ t('cart.deleteSelected') }}</AButton>
                <span class="cart-muted">{{ t('cart.selected', { count: selection.length }) }}</span>
            </div>
            <div class="cart-summary-checkout">
                <span v-if="selectionError" class="cart-item-error" role="alert">{{ selectionError }} <AButton type="text" size="small" @click="quoteSelection">{{ t('cart.retry') }}</AButton></span>
                <div class="cart-total" aria-live="polite">{{ t('cart.total') }} <strong data-testid="cart-total">{{ repricing || selectionError ? '—' : money(totalPrice) }}</strong></div>
                <AButton type="primary" size="large" :loading="checkoutLoading || repricing" :disabled="locked || repricing || Boolean(selectionError) || settingsLoading || settingsFailed || !selection.length" data-testid="cart-checkout" @click="checkout">{{ t('cart.checkout') }}</AButton>
            </div>
        </section>
        <AModal v-model:visible="deleteVisible" :title="t('cart.confirmDelete')" :ok-text="t('cart.delete')" :cancel-text="t('cart.cancel')" :ok-button-props="{ status: 'danger' }" :mask-closable="false" :on-before-ok="confirmDelete" :width="440" :modal-style="{ maxWidth: 'calc(100vw - 32px)' }">
            {{ t('cart.deleteDescription', { count: deletePositions.length }) }}
        </AModal>
    </CommercePage>
</template>

<style scoped lang="less">
@import '../goodsList/styles/product-description.less';
.cart-guide-note { margin: 6px 0 12px; color: var(--commerce-muted); line-height:1.7; overflow-wrap:anywhere }
.cart-panel, .cart-summary {
    --commerce-radius: 0;
    --border-radius-small: 0;
    --border-radius-medium: 0;
}
.cart-panel { padding: 16px 0 0; border: 0; }
.cart-toolbar { display: flex; align-items: center; justify-content: flex-end; gap: 12px; margin-bottom: 16px; }
.cart-toolbar :deep(.arco-input-search) { flex: 1; min-width: 0; max-width: 320px; }
.cart-toolbar :deep(.arco-btn) { flex: none; }
.cart-alerts { display: grid; gap: 12px; }
.cart-alerts:not(:empty) { margin-bottom: 16px; }
.cart-spinner { display: block; width: 100%; min-height: 220px; }
.cart-products { display: grid; gap: 30px; }
.cart-product { min-width: 0; }
.cart-product-heading { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-bottom: 10px; }
.cart-product-heading h2 { min-width: 0; margin: 0; font-size: 16px; }
.cart-product-heading :deep(.arco-checkbox) { margin: 0; padding-left: 0; white-space: normal; }
.cart-product-heading :deep(.arco-checkbox-icon-hover) { flex: none; }
.cart-panel :deep(.arco-checkbox-icon), .cart-summary :deep(.arco-checkbox-icon) { border-radius: 0; }
.cart-product-name { color: var(--hz-text); font-size: 16px; font-weight: 600; overflow-wrap: anywhere; }
.cart-product-table { min-width: 0; overflow-x: auto; border: 1px solid var(--commerce-line); }
.cart-product-table:focus-visible { box-shadow: inset 0 0 0 1px var(--commerce-blue); }
.cart-product-table table { width: 100%; min-width: 880px; margin: 0; border-collapse: collapse; table-layout: fixed; }
.cart-col-product { width: 35%; }
.cart-col-unitPrice { width: 22%; }
.cart-col-quantity { width: 16%; }
.cart-col-subtotal { width: 19%; }
.cart-col-actions { width: 8%; }
.cart-product-table th,
.cart-product-table td { padding-inline: 16px; text-align: start; }
.cart-product-table th {
    height: 42px;
    border-bottom: 1px solid var(--commerce-line);
    background: rgb(var(--primary-1));
    color: var(--hz-muted);
    font-weight: 500;
}
.cart-product-table td { padding-block: 20px; color: var(--hz-text); vertical-align: top; overflow-wrap: anywhere; }
.cart-product-table tr > :last-child { text-align: center; }
.cart-config { font-size: 13px; }
.cart-config-line { display: flex; justify-content: space-between; gap: 12px; }
.cart-config-line + .cart-config-line { margin-top: 6px; }
.cart-config-content { min-width: 0; overflow-wrap: anywhere; }
.cart-config-label { color: var(--hz-muted); }
.cart-config-value { display: inline; }
.cart-config-rich { flex: 1; }
.cart-config-rich .cart-config-value { display: block; }
.cart-config-value :deep(img) { max-width: 100%; height: auto; }
.cart-config-value :deep(p) { margin-block: 0 6px; }
.cart-config-price { flex: none; max-width: 45%; text-align: right; font-variant-numeric: tabular-nums; }
.cart-quantity { width: 116px; max-width: 100%; }
.cart-muted, .cart-stock { color: var(--hz-muted); font-size: 12px; }
.cart-stock { margin: 7px 0; }
.cart-item-error { margin-top: 6px; color: #cb272d; font-size: 12px; }
.cart-price-line, .cart-unavailable { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.cart-subtotal { color: var(--hz-text); font-weight: 600; font-variant-numeric: tabular-nums; }
.cart-discount-trigger { font-size: 15px; }
.cart-discount-details { min-width: 164px; margin: 0; }
.cart-discount-details > div { display: flex; justify-content: space-between; gap: 16px; padding-block: 6px; }
.cart-discount-details > div + div { border-top: 1px solid var(--hz-border); }
.cart-discount-details dd { margin: 0; white-space: nowrap; font-variant-numeric: tabular-nums; }
.cart-promo, .cart-promotion { margin-top: 8px; }
.cart-promo-form { display: flex; gap: 6px; }
.cart-promo-form :deep(.arco-input-wrapper) { min-width: 0; }
.cart-promo-form :deep(.arco-btn) { flex: none; }
.cart-promotion :deep(.arco-select) { width: 100%; }
.cart-delete { font-size: 17px; }
.cart-empty { padding-block: 46px; }
.cart-pagination { justify-content: flex-end; margin-top: 16px; }
.cart-scroll-hint { display: none; margin: 0 0 10px; color: var(--hz-muted); font-size: 12px; }
.cart-summary { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 16px 20px; margin-top: 16px; }
.cart-summary-selection { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; min-width: 0; }
.cart-summary-checkout { display: flex; align-items: center; gap: 16px; min-width: 0; }
.cart-summary-checkout :deep(.arco-btn) { flex: none; min-width: 104px; }
.cart-total { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; min-width: 0; color: var(--hz-muted); }
.cart-total strong { color: var(--commerce-blue); font-size: 24px; font-weight: 600; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
@media (max-width: 960px) {
    .cart-scroll-hint { display: block; }
    .cart-summary { align-items: stretch; flex-direction: column; }
    .cart-summary-checkout { justify-content: space-between; padding-top: 12px; border-top: 1px solid var(--commerce-line); }
}
@media (max-width: 640px) {
    .cart-toolbar { gap: 8px; }
    .cart-products { gap: 22px; }
    .cart-product-table td { padding-block: 16px; }
    .cart-summary { padding: 14px; gap: 12px; }
    .cart-summary-checkout { gap: 12px; flex-wrap: wrap; }
    .cart-total strong { font-size: 22px; }
    :deep(.arco-pagination) { flex-wrap: wrap; gap: 8px; }
}
</style>
