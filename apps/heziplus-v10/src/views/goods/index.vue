<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Drawer as ADrawer, Empty as AEmpty, InputSearch as AInputSearch, Modal as AModal, Select as ASelect, Spin as ASpin, Table as ATable } from '@arco-design/web-vue'
import { addToCart, calcPrice, getCart, getProductDetail, updateCart } from '/api/commerce.js'
import { orderFrameToken, productGoods, productGroupSecond } from '/api/product.js'
import CommercePage from '@/views/commerce/components/CommercePage.vue'
import ModuleConfiguration from '@/views/commerce/components/ModuleConfiguration.vue'
import { useCommerceCommon } from '@/views/commerce/useCommerceCommon.js'
import { formatMoney, readSession, sameCartItem } from '@/views/commerce/utils.js'
import { saveCheckout } from '@/views/commerce/checkout-storage.js'
import { catalogHref } from '@/views/clientarea/routes.js'
import messages from './locales.js'
import { siteContext } from '@/site-content/useSiteSection.js'

const props = defineProps({ embedded: Boolean })
const { t } = useI18n({ useScope: 'local', messages })
const { commonData, currency, settingsLoading, settingsFailed, loadSettings } = useCommerceCommon()
const query = new URLSearchParams(location.search)
const productId = query.get('id') || ''
const editing = query.get('change') === 'true'
const standalone = !props.embedded && !orderFrameToken && siteContext() === 'web'
const snapshot = orderFrameToken ? null : readSession('product_information')
let urlConfig = null
try { urlConfig = JSON.parse(query.get('config') || 'null') } catch { /* The backend validates the selected configuration. */ }
const configuration = computed(() => urlConfig || (String(snapshot?.product_id ?? snapshot?.id) === productId ? snapshot : null))
const module = ref(null)
const ready = ref(false)
const product = ref(null)
const loading = ref(Boolean(productId))
const error = ref('')
const actionError = ref('')
const pending = ref('')
const added = ref(false)
const drawer = ref(false)
const groups = ref([])
const selectedGroup = ref('')
const keywords = ref('')
const options = ref([])
const optionsLoading = ref(false)
const optionsError = ref('')
const page = ref(1)
const total = ref(0)
let controller
let optionController
let requestId = 0
let stopped = false
const blocked = computed(() => !ready.value || Boolean(pending.value) || settingsLoading.value || settingsFailed.value)
const columns = computed(() => [{ title: t('product'), dataIndex: 'name' }, { title: t('price'), slotName: 'price', width: 120 }, { title: '', slotName: 'action', width: 90 }])

async function load() {
    if (!productId) return
    controller?.abort()
    controller = new AbortController()
    loading.value = true; error.value = ''
    try {
        const result = await getProductDetail(productId, { signal: controller.signal })
        if (stopped) return
        product.value = result.product
        if (!product.value) throw new Error(t('failed'))
    } catch (cause) { if (!controller.signal.aborted) error.value = cause.message || t('failed') }
    finally { if (!stopped) loading.value = false }
}
async function loadOptions(reset = false) {
    const ownId = ++requestId
    optionController?.abort(); optionController = new AbortController()
    if (reset) page.value = 1
    optionsLoading.value = true; optionsError.value = ''
    try {
        const result = await productGoods({ id: selectedGroup.value, page: page.value, limit: 20, keywords: keywords.value.trim() }, { signal: optionController.signal })
        if (ownId !== requestId || stopped) return
        options.value = Array.isArray(result.list) ? result.list : []
        total.value = Number(result.count) || 0
    } catch (cause) { if (ownId === requestId && !optionController.signal.aborted) optionsError.value = cause.message }
    finally { if (ownId === requestId) optionsLoading.value = false }
}
async function openSwitcher() {
    drawer.value = true; optionsError.value = ''
    try {
        const result = await productGroupSecond(product.value.product_group_id_first)
        if (stopped) return
        groups.value = (result.list || []).filter(group => !group.type || group.type === 'normal')
        selectedGroup.value = groups.value.find(group => String(group.id) === String(product.value.product_group_id_second))?.id ?? groups.value[0]?.id ?? ''
        if (selectedGroup.value) await loadOptions(true)
    } catch (cause) { optionsError.value = cause.message }
}
async function act(action) {
    if (blocked.value) return
    actionError.value = ''
    if (Number(commonData.value.custom_fields?.before_settle) === 1) {
        actionError.value = t('account'); return
    }
    pending.value = action
    try {
        const params = await module.value.requestConfiguration()
        if (stopped) return
        if (action === 'add') {
            await addToCart(params)
            if (!stopped) added.value = true
        } else if (action === 'save') {
            if (!configuration.value || !Number.isInteger(Number(configuration.value.position))) throw new Error(t('storage'))
            const cart = await getCart()
            if (!sameCartItem(cart.list?.[configuration.value.position], configuration.value)) throw new Error(t('cartChanged'))
            await updateCart({ ...params, position: configuration.value.position })
            if (!stopped) location.href = '/shoppingCar.html'
        } else {
            const saved = saveCheckout({ product_information: params })
            if (!saved) throw new Error(t('storage'))
            location.href = `/settlement.html?id=${encodeURIComponent(productId)}${saved}`
        }
    } catch (cause) {
        if (!stopped) {
            actionError.value = cause.message || t('failed')
            if (standalone) {
                // Respect the module's own validation. Only reveal errors it has already marked.
                try {
                    const field = module.value?.$el?.querySelector('iframe')?.contentDocument?.querySelector('.el-form-item.is-error, [aria-invalid="true"]')
                    field?.scrollIntoView({ block: 'center' })
                    field?.querySelector('input, textarea, button')?.focus({ preventScroll: true })
                } catch { /* A cross-origin module keeps control of its own focus. */ }
            }
        }
    }
    finally { if (!stopped) pending.value = '' }
}
async function embeddedPurchase(event) {
    if (!props.embedded || event.source !== window.parent || event.origin !== location.origin || event.data?.type !== 'iframeBuy' || pending.value) return
    pending.value = 'embed'
    try {
        const params = await module.value.requestConfiguration()
        const quote = await calcPrice({ id: params.product_id, qty: params.qty, config_options: { ...params.config_options, promo_code: params.customfield?.promo_code, event_promotion: params.customfield?.event_promotion } })
        if (!stopped) window.parent.postMessage({ type: 'iframeBuy', params, price: quote.price_total ?? quote.price }, event.origin)
    } catch (cause) {
        actionError.value = cause.message
        if (!stopped) window.parent.postMessage({ type: 'iframeError', message: cause.message }, event.origin)
    } finally { if (!stopped) pending.value = '' }
}
onMounted(() => { load(); window.addEventListener('message', embeddedPurchase) })
onBeforeUnmount(() => { stopped = true; controller?.abort(); optionController?.abort(); window.removeEventListener('message', embeddedPurchase) })
</script>

<template>
    <CommercePage :title="product?.name || t('title')" :subtitle="t('subtitle')" :embedded="props.embedded">
        <div v-if="!productId" class="commerce-panel commerce-state"><AEmpty :description="t('missing')" /><AButton :href="catalogHref()" type="primary">{{ t('browse') }}</AButton></div>
        <div v-else-if="loading" class="commerce-panel commerce-state" role="status"><ASpin :size="28" />{{ t('loading') }}</div>
        <div v-else-if="error" class="commerce-panel commerce-state"><AAlert type="error" :title="t('failed')">{{ error }}</AAlert><AButton type="primary" @click="load">{{ t('retry') }}</AButton></div>
        <template v-else>
            <section class="commerce-panel product-configuration">
                <div class="product-configuration__heading"><h2>{{ t('configure') }}</h2><AButton v-if="Number(commonData.cart_change_product) === 1" @click="openSwitcher">{{ t('switch') }}</AButton></div>
                <div v-if="settingsLoading" class="commerce-state" role="status"><ASpin :size="28" />{{ t('loading') }}</div>
                <ModuleConfiguration v-else-if="!settingsFailed" ref="module" :product-id="productId" :configuration="configuration" :common-data="commonData" @ready="ready = $event" />
            </section>
            <div v-if="!props.embedded" class="commerce-panel product-configuration__footer" :aria-busy="Boolean(pending)">
                <div><p>{{ pending ? t('busy') : t('configHint') }}</p><AAlert v-if="actionError" type="error">{{ actionError }} <a v-if="Number(commonData.custom_fields?.before_settle) === 1" href="/clientarea.html?view=account">{{ t('accountAction') }}</a></AAlert><AAlert v-if="settingsFailed" type="error"><AButton type="text" @click="loadSettings(true).catch(() => {})">{{ t('retry') }}</AButton></AAlert></div>
                <div class="product-configuration__actions"><AButton v-if="editing" type="primary" :disabled="blocked" :loading="pending === 'save'" @click="act('save')">{{ t('save') }}</AButton><template v-else><AButton :disabled="blocked" :loading="pending === 'add'" @click="act('add')">{{ t('add') }}</AButton><AButton type="primary" :disabled="blocked" :loading="pending === 'buy'" @click="act('buy')">{{ t('buy') }}</AButton></template></div>
            </div>
        </template>
        <AModal v-model:visible="added" :title="t('added')" :footer="false" :width="420"><div class="product-configuration__actions"><AButton @click="added = false">{{ t('continue') }}</AButton><AButton type="primary" href="/shoppingCar.html">{{ t('cart') }}</AButton></div></AModal>
        <ADrawer v-model:visible="drawer" :title="t('switch')" :width="720" :footer="false" :drawer-style="{ maxWidth: '100vw' }">
            <div class="product-switcher">
                <ASelect v-model="selectedGroup" :aria-label="t('group')" :options="groups.map(group => ({ value: group.id, label: group.name }))" @change="loadOptions(true)" />
                <AInputSearch v-model="keywords" :placeholder="t('search')" :aria-label="t('search')" allow-clear
                    @press-enter="!$event.isComposing && loadOptions(true)" @search="loadOptions(true)" @clear="loadOptions(true)" />
            </div>
            <AAlert v-if="optionsError" type="error">{{ optionsError }}<template #action><AButton @click="openSwitcher">{{ t('retry') }}</AButton></template></AAlert>
            <ATable :columns="columns" :data="options" :loading="optionsLoading" :pagination="{ current: page, pageSize: 20, total }" row-key="id" @page-change="page = $event; loadOptions()"><template #price="{ record }">{{ currency }}{{ formatMoney(record.price) }}</template><template #action="{ record }"><AButton type="text" :href="`/goods.html?id=${encodeURIComponent(record.id)}`">{{ t('choose') }}</AButton></template></ATable>
        </ADrawer>
    </CommercePage>
</template>

<style scoped>
.product-configuration { padding: 20px; }
.product-configuration__heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
.product-configuration__heading h2 { margin: 0; }
.product-configuration__footer { position: sticky; bottom: 16px; display: flex; justify-content: space-between; align-items: center; gap: 24px; z-index: 5; }
.product-configuration__footer p { margin: 0; color: var(--commerce-muted); }
.product-configuration__actions { display: flex; justify-content: flex-end; gap: 12px; flex-shrink: 0; }
.product-switcher { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
@media(max-width:768px) { .product-configuration { padding: 16px 8px; } .product-configuration__footer { position: static; flex-direction: column; align-items: stretch; gap: 16px; } .product-configuration__actions .arco-btn { flex: 1; } .product-switcher { grid-template-columns: 1fr; } }
</style>
