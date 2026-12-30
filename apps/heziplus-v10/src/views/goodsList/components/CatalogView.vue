<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    Alert as AAlert, Button as AButton, Empty as AEmpty,
    Input as AInput, InputSearch as AInputSearch, Spin as ASpin,
} from '@arco-design/web-vue'
import { IconClose, IconDown, IconSearch, IconSwap } from '@arco-design/web-vue/es/icon'
import CatalogSidebar from './CatalogSidebar.vue'
import CategoryTile from '@/components/catalog/CategoryTile.vue'
import ProductCards from '@/components/catalog/ProductCards.vue'
import { useCatalogCommon } from '@/composables/catalog/useCatalogCommon.js'
import { useProductPages } from '@/composables/catalog/useProductPages.js'
import { migratedHref } from '@/views/clientarea/routes.js'
import { getFirstGroups, getSecondGroups, getOrderUrl, isOrdinaryGroup } from '../utils/catalog.js'
import { sanitizeDescriptionHtml } from '../utils/product-description.js'
import { useSidebarGroups } from '../utils/sidebar-groups.js'

const props = defineProps({ sidebar: Boolean })
const breakpoint = props.sidebar && window.matchMedia('(max-width: 768px)')
const mobile = ref(breakpoint && breakpoint.matches)
function resizeSidebar(event) {
    mobile.value = event.matches
}

const { t } = useI18n()
const {
    commonData, settingsLoading, settingsFailed, currency, navigationNames,
    countryFlag, hideCountryFlag, loadSettings,
} = useCatalogCommon()
const {
    products, productsLoading, productFailed, moreLoading, moreFailed,
    hasMore, resetProducts, loadNextPage: fetchNextPage, cancelProducts,
} = useProductPages()

const firstGroups = ref([])
const { entries, load: loadSidebarGroup } = useSidebarGroups(firstGroups)
const secondGroups = ref([])
const firstId = ref('')
const secondId = ref('')
const secondLoading = ref(false)
const categoryLoading = ref(true)
const categoryFailed = ref(false)
const initializing = ref(true)
const query = ref('')
const sort = ref('')
const searchRef = ref(null)
const catalogBody = ref(null)
const catalogStage = ref(null)
const filterOpen = ref(false)
let revealSelection = false
const loadMoreSentinel = ref(null)
const searchPending = ref(false)
const switchingSeries = ref(false)
let categoryController
let categoryRequestId = 0
let searchTimer
let scrollFrame = 0
let composingSearch = false
let destroyed = false

const selectedFirst = computed(() => firstGroups.value.find(group => String(group.id) === firstId.value))
const selectedSecond = computed(() => secondGroups.value.find(group => String(group.id) === secondId.value))
function noticeHtml(source) {
    if (typeof source !== 'string' || !source.trim()) return ''
    const html = sanitizeDescriptionHtml(source, migratedHref)
    const template = document.createElement('template')
    template.innerHTML = html
    const text = template.content.textContent.replace(/\u200b/g, '').trim()
    return text || template.content.querySelector('img[src]') ? html : ''
}
const cartNotice = computed(() => Number(commonData.value.cart_instruction) === 1
    ? noticeHtml(commonData.value.cart_instruction_content) : '')
const seriesNotice = computed(() => noticeHtml(selectedSecond.value?.description))
const specialGroup = computed(() => selectedSecond.value && !isOrdinaryGroup(selectedSecond.value))
const searchAll = computed(() => props.sidebar && !specialGroup.value && Boolean(query.value.trim()))
const panel = shallowRef(null)
const panelLoading = ref(false)
const panelFailed = ref(false)
watch(selectedSecond, async (group, previous, onCleanup) => {
    panel.value = null
    panelFailed.value = false
    panelLoading.value = group?.type === 'domain' || group?.type === 'ssl'
    if (!panelLoading.value) return

    let stale = false
    onCleanup(() => { stale = true })
    try {
        const module = group.type === 'domain' ? await import('./DomainCatalog.vue') : await import('./SslCatalog.vue')
        if (!stale) panel.value = { component: module.default, id: String(group.id), type: group.type, key: Symbol(group.type) }
    } catch {
        if (!stale) panelFailed.value = true
    } finally {
        // Sidebar panels signal readiness after their own first request finishes.
        if (!stale) panelLoading.value = switchingSeries.value && Boolean(panel.value)
    }
})
const loading = computed(() => settingsLoading.value || categoryLoading.value || productsLoading.value || panelLoading.value ||
    (searchPending.value && !products.value.length))
watch(loading, busy => { if (!busy) switchingSeries.value = false })
const failed = computed(() => settingsFailed.value || categoryFailed.value || productFailed.value || panelFailed.value)
const filteredProducts = computed(() => {
    if (!sort.value) return products.value
    return [...products.value].sort((a, b) => {
        const aPrice = a.price === '' ? Infinity : Number(a.price)
        const bPrice = b.price === '' ? Infinity : Number(b.price)
        if (!Number.isFinite(aPrice)) return Number.isFinite(bPrice) ? 1 : 0
        if (!Number.isFinite(bPrice)) return -1
        return sort.value === 'asc' ? aPrice - bPrice : bPrice - aPrice
    })
})
const specialUrl = computed(() => `/cart/goodsList.htm?${new URLSearchParams({
    fpg_id: firstId.value, spg_id: secondId.value,
})}`)

// Keep the last complete result on screen while a sidebar selection is in flight.
const stage = computed(previous => {
    if (switchingSeries.value && loading.value && previous && !previous.loading) return previous
    return {
        loading: loading.value, failed: failed.value, products: filteredProducts.value,
        panel: !loading.value && !failed.value ? panel.value : null, id: secondId.value, special: specialGroup.value,
        name: selectedSecond.value?.name, url: specialUrl.value,
        searchAll: searchAll.value, query: query.value.trim(), notice: seriesNotice.value,
    }
})
// Mount the next panel out of view, keeping the outgoing one in place until ready.
const mountedPanels = computed(() => [stage.value.panel, panelLoading.value && panel.value].filter(Boolean))

function panelReady(item) {
    if (item === panel.value) panelLoading.value = false
}

// Mixed groups can contain both ordinary products and dedicated domain/SSL series.
watch(() => products.value.length, (length, previous) => {
    if (!searchAll.value || length <= previous) return
    const ids = new Set(products.value.slice(previous).map(product => String(product.product_group_id_first)))
    for (const entry of entries.value) {
        if (ids.has(entry.id) && !entry.list && isOrdinaryGroup(entry.group)) loadSidebarGroup(entry.id)
    }
})

function searchOrderUrl(product, common) {
    const parent = entries.value.find(entry => entry.id === String(product.product_group_id_first))
    const series = parent?.list?.find(group => String(group.id) === String(product.product_group_id_second))
    if (Number(common.custom_fields?.before_settle) === 1 || (isOrdinaryGroup(parent?.group) && isOrdinaryGroup(series))) {
        return getOrderUrl(product, common)
    }
    // Open domain and certificate results in their dedicated selection panel.
    const url = new URL(location.href)
    url.searchParams.delete('keywords')
    url.searchParams.set('fpg_id', product.product_group_id_first)
    url.searchParams.set('spg_id', product.product_group_id_second)
    return url.pathname + url.search
}

function loadSeries() {
    if (searchAll.value) {
        return resetProducts([{ id: '', name: '' }], query.value)
    }
    return resetProducts(selectedSecond.value ? [selectedSecond.value] : [], query.value.trim())
}

function saveState() {
    if (initializing.value || destroyed) return
    const params = new URLSearchParams(location.search)
    params.delete('page')
    params.delete('cycle')
    const values = { fpg_id: firstId.value, spg_id: secondId.value,
        keywords: query.value.trim(), sort: sort.value }
    for (const [key, value] of Object.entries(values)) {
        if (value) params.set(key, value)
        else params.delete(key)
    }
    const search = params.toString()
    history.replaceState(null, '', `${location.pathname}${search ? `?${search}` : ''}${location.hash}`)
}

function beginCategoryRequest() {
    clearTimeout(searchTimer)
    searchPending.value = false
    cancelProducts()
    categoryController?.abort()
    categoryController = new AbortController()
    categoryLoading.value = true
    categoryFailed.value = false
    return ++categoryRequestId
}

function readSeries(id, signal) {
    if (props.sidebar) return loadSidebarGroup(String(id))
    return getSecondGroups(id, { signal }).then(result => result.list).catch(() => null)
}

async function selectFirst(id, restoreSecond = '', initialSeries) {
    const ownRequest = initialSeries ? categoryRequestId : beginCategoryRequest()
    const signal = categoryController.signal
    firstId.value = String(id)
    secondId.value = ''
    secondGroups.value = []
    secondLoading.value = true
    try {
        const groups = await (initialSeries || readSeries(id, signal))
        if (destroyed || ownRequest !== categoryRequestId || signal.aborted) return
        if (!groups) {
            categoryFailed.value = true
            return
        }
        const list = groups.filter(group => group.parent_id == null || String(group.parent_id) === firstId.value)
        secondGroups.value = list
        const selected = list.find(group => String(group.id) === restoreSecond) || list[0]
        secondId.value = String(selected?.id ?? '')
        secondLoading.value = false
        await loadSeries()
        if (ownRequest === categoryRequestId) saveState()
    } catch {
        if (!destroyed && ownRequest === categoryRequestId && !signal.aborted) categoryFailed.value = true
    } finally {
        if (ownRequest === categoryRequestId) {
            categoryLoading.value = false
            secondLoading.value = false
        }
    }
}

async function initialize() {
    initializing.value = true
    const params = new URLSearchParams(location.search)
    query.value = params.get('keywords') || ''
    sort.value = ['asc', 'desc'].includes(params.get('sort')) ? params.get('sort') : ''
    const ownRequest = beginCategoryRequest()
    const signal = categoryController.signal
    try {
        // Direct links can read both group levels in parallel. Use the result only for a visible parent.
        const requested = params.get('fpg_id')
        const pending = /^[1-9]\d*$/.test(requested) ? readSeries(requested, signal) : null
        const result = await getFirstGroups({ signal })
        if (destroyed || ownRequest !== categoryRequestId || signal.aborted) return
        firstGroups.value = result.list
        if (!result.list.length) {
            await resetProducts([])
            return
        }
        const id = result.list.some(group => String(group.id) === requested) ? requested : String(result.list[0].id)
        await selectFirst(id, params.get('spg_id') || '', id === requested ? pending : null)
    } catch {
        if (!destroyed && ownRequest === categoryRequestId && !signal.aborted) categoryFailed.value = true
    } finally {
        if (ownRequest === categoryRequestId) categoryLoading.value = false
        if (!destroyed) {
            initializing.value = false
            saveState()
        }
    }
}

function restartProducts() {
    clearTimeout(searchTimer)
    searchPending.value = false
    const request = loadSeries()
    saveState()
    return request
}

function selectSecond(id) {
    if (secondId.value === String(id)) return
    secondId.value = String(id)
    restartProducts()
}

function setFilterOpen(open) {
    filterOpen.value = open
    if (open) revealSelection = false
}

// The drawer unlocks scrolling on close. The selected series may finish before or after that.
watch([filterOpen, loading, mobile], async ([open, busy, isMobile]) => {
    if (!isMobile) revealSelection = false
    if (!revealSelection || open || busy) return
    // Wait for v-show to expose domain/SSL panels before measuring the scroll range.
    await nextTick()
    if (!revealSelection || filterOpen.value || loading.value) return
    revealSelection = false
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    catalogStage.value?.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
})

function selectSidebarSeries(parentId, id) {
    const searching = Boolean(query.value)
    if (mobile.value) revealSelection = true
    else if (catalogBody.value.getBoundingClientRect().top < 0) catalogBody.value.scrollIntoView({ block: 'start' })
    if (!searching && firstId.value === parentId && secondId.value === id) return
    switchingSeries.value = true
    query.value = ''
    if (firstId.value !== parentId) selectFirst(parentId, id)
    else if (secondId.value !== id) selectSecond(id)
    else restartProducts()
}

function retry() {
    // A failed module URL can stay cached until navigation. The URL already contains the selected series.
    if (panelFailed.value) return window.location.reload()
    if (settingsFailed.value) loadSettings(true)
    if (categoryFailed.value || productFailed.value) {
        if (firstGroups.value.length) selectFirst(firstId.value, secondId.value)
        else initialize()
    }
}

function clearSearch() {
    composingSearch = false
    query.value = ''
    submitSearch()
    nextTick(() => searchRef.value?.focus())
}

function scheduleSearch() {
    clearTimeout(searchTimer)
    if (composingSearch || secondLoading.value || !selectedFirst.value || specialGroup.value) return
    cancelProducts()
    searchPending.value = true
    searchTimer = setTimeout(restartProducts, 250)
}

function submitSearch(event) {
    if (composingSearch || event?.isComposing) return
    event?.preventDefault()
    clearTimeout(searchTimer)
    if (!secondLoading.value && selectedFirst.value && !specialGroup.value) restartProducts()
}

function startSearchComposition() {
    composingSearch = true
    clearTimeout(searchTimer)
}

function finishSearchComposition(event) {
    composingSearch = false
    query.value = event.target.value
    scheduleSearch()
}

function loadNextPage() {
    if (searchPending.value || categoryLoading.value || specialGroup.value) return
    return fetchNextPage()
}

function queueLoadMore() {
    if (destroyed || scrollFrame) return
    scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0
        if (loading.value || failed.value || initializing.value || searchPending.value || moreLoading.value || moreFailed.value ||
            specialGroup.value || !hasMore.value) return
        const sentinel = loadMoreSentinel.value
        if (sentinel && sentinel.getBoundingClientRect().top <= window.innerHeight + 200) loadNextPage()
    })
}

watch(query, () => { scheduleSearch(); saveState() }, { flush: 'sync' })
watch([secondId, sort], saveState)
watch([filteredProducts, loading, failed, initializing, moreLoading, loadMoreSentinel],
    () => nextTick(queueLoadMore), { flush: 'post' })
onMounted(() => {
    initialize()
    if (breakpoint) breakpoint.addListener(resizeSidebar)
    window.addEventListener('scroll', queueLoadMore, { passive: true })
    window.addEventListener('resize', queueLoadMore, { passive: true })
})
onBeforeUnmount(() => {
    destroyed = true
    if (breakpoint) breakpoint.removeListener(resizeSidebar)
    categoryRequestId++
    categoryController?.abort()
    clearTimeout(searchTimer)
    if (scrollFrame) cancelAnimationFrame(scrollFrame)
    window.removeEventListener('scroll', queueLoadMore)
    window.removeEventListener('resize', queueLoadMore)
})
</script>

<template>
    <section class="hz-catalog is-full-page" :class="{ 'is-sidebar': sidebar }" :aria-label="t('catalog.table')">
        <CatalogSidebar v-if="sidebar" :mobile="mobile" :entries="entries" :first-id="firstId" :second-id="secondId"
            :load-group="loadSidebarGroup"
            :current-name="selectedSecond?.name || selectedFirst?.name" :country-flag="countryFlag"
            @flag-error="hideCountryFlag" @select="selectSidebarSeries" @filter-visible="setFilterOpen" @retry="retry">
            <AInput v-if="!specialGroup" ref="searchRef" v-model="query" data-testid="catalog-search" type="search"
                size="large" allow-clear :placeholder="t('catalog.searchAll')" @press-enter="submitSearch"
                :input-attrs="{ 'aria-label': t('catalog.searchAll'), autocomplete: 'off',
                    onCompositionstart: startSearchComposition, onCompositionend: finishSearchComposition }"
                @clear="clearSearch">
                <template #prefix><button type="button" :aria-label="t('catalog.searchAll')" @click="submitSearch"><IconSearch /></button></template>
            </AInput>
        </CatalogSidebar>
        <div v-if="cartNotice" class="hz-catalog__notice hz-catalog__notice--cart" v-html="cartNotice"></div>
        <div v-if="!sidebar" class="hz-catalog__filters">
            <div class="hz-catalog__filter-row hz-catalog__primary">
                <span class="hz-catalog__filter-label">{{ navigationNames.first }}</span>
                <div class="hz-catalog__regions" role="group" :aria-label="navigationNames.first">
                    <CategoryTile v-for="group in firstGroups" :key="group.id" :group="group"
                        :flag-src="countryFlag(group)" :selected="firstId === String(group.id)"
                        @select="selectFirst" @flag-error="hideCountryFlag" />
                    <span v-if="!firstGroups.length && !loading">{{ t('catalog.groupEmpty') }}</span>
                </div>
            </div>
            <div class="hz-catalog__filter-row">
                <span class="hz-catalog__filter-label">{{ navigationNames.second }}</span>
                <div class="hz-catalog__series-list" role="group" :aria-label="navigationNames.second" :aria-busy="secondLoading">
                    <span v-if="secondLoading" role="status">{{ t('catalog.seriesLoading') }}</span>
                    <template v-else>
                        <CategoryTile v-for="group in secondGroups" :key="group.id" size="small" class="hz-catalog__series"
                            :group="group" :flag-src="countryFlag(group)" :selected="secondId === String(group.id)"
                            @select="selectSecond" @flag-error="hideCountryFlag" />
                        <div v-if="seriesNotice" class="hz-catalog__notice hz-catalog__notice--series" v-html="seriesNotice"></div>
                    </template>
                </div>
            </div>
        </div>

        <div ref="catalogBody" class="hz-catalog__body" :aria-busy="loading || moreLoading">
            <div v-if="sidebar && !stage.searchAll && stage.notice" class="hz-catalog__notice hz-catalog__notice--series" v-html="stage.notice"></div>
            <div v-if="!stage.special" class="hz-catalog__overview">
                <div v-if="!sidebar" class="hz-catalog__search">
                    <AInputSearch ref="searchRef" v-model="query" data-testid="catalog-search" type="search" size="large"
                        search-button :placeholder="t('catalog.search')" :button-props="{ 'aria-label': t('catalog.search') }"
                        :input-attrs="{ 'aria-label': t('catalog.search'), autocomplete: 'off',
                            onCompositionstart: startSearchComposition, onCompositionend: finishSearchComposition }"
                        @press-enter="submitSearch" @search="(_value, event) => submitSearch(event)">
                        <template #suffix>
                            <AButton v-if="query" type="text" size="mini" :aria-label="t('catalog.clear')" @click="clearSearch">
                                <template #icon><IconClose /></template>
                            </AButton>
                        </template>
                    </AInputSearch>
                </div>
                <div class="hz-catalog__sort" role="group" :aria-label="t('catalog.priceSort')">
                    <AButton type="text" :aria-pressed="sort === ''" @click="sort = ''">{{ t('catalog.defaultSort') }}</AButton>
                    <AButton type="text" :aria-label="sort === 'asc' ? t('catalog.priceDesc') : t('catalog.priceAsc')"
                        :aria-pressed="Boolean(sort)" @click="sort = sort === 'asc' ? 'desc' : 'asc'">
                        {{ t(hasMore ? 'catalog.priceLoaded' : 'catalog.price') }}<IconSwap />
                    </AButton>
                </div>
            </div>
            <div ref="catalogStage" class="hz-catalog__stage" :inert="loading && !stage.loading">
                <component v-for="item in mountedPanels" :key="item.key" v-show="item === stage.panel" :is="item.component"
                    v-bind="item.type === 'ssl' ? { compactNames: mobile } : {}"
                    :group-id="item.id" :currency="currency" :common-data="commonData" @ready="panelReady(item)" />
                <div v-if="stage.loading" v-show="!switchingSeries" key="loading" class="hz-catalog__state" role="status">
                    <ASpin :size="28" aria-hidden="true" />{{ t('catalog.loading') }}
                </div>
                <div v-else-if="stage.failed" key="failed" class="hz-catalog__state" role="alert">
                    <AAlert type="error" :title="t('catalog.failed')" class="hz-catalog__error">
                        {{ t('catalog.failedHint') }}
                        <template #action><AButton type="primary" @click="retry">{{ t('catalog.retry') }}</AButton></template>
                    </AAlert>
                </div>
                <div v-else-if="stage.special && !stage.panel" :key="`special-${stage.id}`" class="hz-catalog__state">
                    <strong>{{ stage.name }}</strong><p>{{ t('catalog.special') }}</p>
                    <a class="hz-catalog__primary-button" :href="stage.url">{{ t('catalog.specialLink') }}</a>
                </div>
                <div v-else-if="!stage.panel && !stage.products.length" key="empty" class="hz-catalog__state" role="status">
                    <AEmpty :description="stage.query ? t('catalog.noResults') : t('catalog.empty')" />
                    <p>{{ t('catalog.emptyHint') }}</p>
                    <AButton v-if="stage.query" type="primary" class="hz-catalog__primary-button" @click="clearSearch">{{ t('catalog.reset') }}</AButton>
                </div>
                <ProductCards v-else-if="!stage.panel" key="products" :products="stage.products" :currency="currency" :common-data="commonData"
                    :resolve-order-url="stage.searchAll ? searchOrderUrl : getOrderUrl" />
            </div>
            <div class="hz-catalog__load-slot" :class="{ 'is-active': !loading && !failed && !specialGroup && (hasMore || moreLoading || moreFailed) }">
                <Transition name="catalog-loading">
                    <div v-if="!loading && !failed && !specialGroup && (moreLoading || moreFailed)" key="status"
                        class="hz-catalog__append-status" :role="moreFailed ? 'alert' : 'status'" aria-live="polite">
                        <template v-if="moreLoading"><ASpin :size="18" aria-hidden="true" /><span>{{ t('catalog.loading') }}</span></template>
                        <template v-else><span>{{ t('catalog.failed') }}</span><AButton type="text" class="hz-catalog__more-retry" @click="loadNextPage()">{{ t('catalog.retry') }}</AButton></template>
                    </div>
                    <p v-else-if="!loading && !failed && !specialGroup && hasMore" key="hint" class="hz-catalog__more-hint">
                        <IconDown aria-hidden="true" />{{ t('catalog.scrollMore') }}
                    </p>
                </Transition>
            </div>
            <div v-if="!loading && !failed && !specialGroup && hasMore" ref="loadMoreSentinel" class="hz-catalog__sentinel" aria-hidden="true"></div>
        </div>
    </section>
</template>

<style scoped lang="less">
@import '@/components/catalog/catalog-shell.less';
.hz-catalog__notice {
    min-width: 0;
    max-width: 100%;
    padding: 10px 14px;
    overflow: auto;
    overflow-wrap: anywhere;
    border: 1px solid var(--hz-border, #e5e9f0);
    background: var(--hz-soft, #f4f6fa);
    color: var(--hz-text, #1d2536);
    :deep(p:first-child) { margin-top: 0; }
    :deep(p:last-child) { margin-bottom: 0; }
    :deep(img) { max-width: 100% !important; height: auto; }
    :deep(a) { color: var(--hz-primary, var(--catalog-blue)); }
}
.hz-catalog__notice--cart {
    margin-bottom: 12px;
    padding: 20px;
    border: 0;
    background: var(--hz-surface, #fff);
    box-shadow: 0 0 15px rgb(0 0 0 / 4%);

    :deep(.tips-container) {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    :deep(.tip-horizontal), :deep(.tip-vertical) {
        display: flex;
        gap: 8px;
    }
    :deep(.tip-horizontal) { align-items: center; }
    :deep(.tip-horizontal p) {
        margin: 0;
        color: var(--hz-muted, #5b6678);
        line-height: 1.4;
    }
    :deep(.tip-horizontal a) {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-inline-start: 4px;
        text-decoration: none;
    }
    :deep(.tip-horizontal a img), :deep(.tip-vertical img) {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
    }
    :deep(.label) {
        flex-shrink: 0;
        padding: 2px 8px;
        border-radius: 2px;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
    }
    :deep(.label-default) { color: #a02800; background: #ffe8d5; }
    :deep(.label-red) { color: #fff; background: #b92e00; }
    :deep(.label-green) { color: #fff; background: #168600; }
    :deep(.tip-vertical) {
        align-items: flex-start;
        padding: 12px;
        border-radius: 4px;
    }
    :deep(.tip-vertical img) { margin-top: 2px; }
    :deep(.tip-vertical p) { margin: 0; line-height: 1.7; }
    :deep(.tip-vertical.green) {
        color: var(--catalog-tip-success, #008201);
        background: rgba(0, 203, 64, .12);
    }
    :deep(.tip-vertical.red) {
        color: var(--catalog-tip-error, #820000);
        background: rgba(203, 0, 0, .12);
    }
    :deep(a:hover) { text-decoration: underline; }
}
:global(html[data-theme='dark'] .hz-catalog__notice--cart) {
    --catalog-tip-success: #8bde9d;
    --catalog-tip-error: #fbb1ad;
}
@media (max-width: 768px) {
    .hz-catalog__notice--cart {
        padding: 5vw;
        :deep(.tip-horizontal) {
            flex-direction: column;
            align-items: flex-start;
        }
        :deep(.label) { padding-block: 4px; }
        :deep(p) { font-size: 14px; }
    }
}
.hz-catalog__notice--series { grid-column: 1 / -1; }
.hz-catalog.is-sidebar {
    display: grid;
    grid-template-columns: 250px minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    grid-template-areas: 'sidebar notice' 'sidebar body';
    column-gap: 18px;
    min-height: calc(100vh - 3.6rem);
    min-height: calc(100dvh - 3.6rem);
    padding-right: 18px;

    .hz-catalog__notice--cart {
        grid-area: notice;
        margin: 30px 0 0;
    }
    .hz-catalog__body { grid-area: body; min-width: 0; padding-bottom: 30px; scroll-margin-top: 3.6rem; }
    .hz-catalog__notice--series { margin-top: 14px; }
    .hz-catalog__overview { justify-content: flex-end; min-height: 0; padding: 6px 0 0; }
    .hz-catalog__stage {
        min-width: 0;
        transition: opacity 180ms ease;
        &[inert] { opacity: .65; pointer-events: none; }
    }

    @media (min-width: 1101px) and (max-width: 1440px) {
        :deep(.hz-catalog__cards) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 1280px) {
        grid-template-columns: 214px minmax(0, 1fr);
        :deep(.hz-ssl__layout), :deep(.domain-layout) { grid-template-columns: minmax(0, 1fr); }
    }
    @media (max-width: 768px) {
        --catalog-toolbar-height: 68px;
        display: block;
        min-height: calc(100vh - var(--catalog-header-height));
        min-height: calc(100dvh - var(--catalog-header-height));
        padding-right: 0;
        .hz-catalog__notice--cart { margin-top: 0; }
        .hz-catalog__body { padding: 0 5vw 28px; }
        .hz-catalog__body, .hz-catalog__stage {
            scroll-margin-top: var(--catalog-sort-top);
        }
        .hz-catalog__overview + .hz-catalog__stage {
            scroll-margin-top: calc(var(--catalog-sort-top) + var(--catalog-sort-height));
        }
    }
}
@media (max-width: 768px) {
    .hz-catalog.is-full-page {
        --catalog-header-height: max(45px, 15vw);
        --catalog-sort-top: calc(var(--catalog-header-height) + var(--catalog-toolbar-height, 0px));
        --catalog-sort-height: 44px;

        // 排序栏跟随整个商品列表吸顶，主题 1 的搜索框仍随页面滚动。
        .hz-catalog__overview { display: contents; }
        .hz-catalog__search { width: 100%; margin-top: 18px; }
        .hz-catalog__sort {
            position: sticky;
            top: var(--catalog-sort-top);
            z-index: 5;
            height: var(--catalog-sort-height);
            justify-content: flex-end;
            background: var(--hz-bg, #f7f7f9);
        }

        :deep(.hz-catalog__card > .hz-catalog__rich-content),
        :deep(.hz-catalog__card > .hz-catalog__fallback) {
            height: auto;
            overflow-x: auto;
        }
    }
}
.hz-catalog__series:not(.hz-catalog__region)[aria-pressed='true'] {
    color: var(--catalog-blue);
    border-color: var(--catalog-blue);
    background: #edf4ff;
    font-weight: 600;
}
.hz-catalog__filters { animation: catalog-surface-in var(--catalog-motion-slow, 360ms) var(--catalog-motion-ease, ease) 80ms both; }
.hz-catalog__overview {
    animation: catalog-surface-in var(--catalog-motion-slow, 360ms) var(--catalog-motion-ease, ease) 120ms both;
}
.hz-catalog__stage { min-height: 340px; transition: none; }
.hz-catalog__stage:first-child { margin-top: 16px; }
.hz-catalog__stage > * { animation: catalog-content-in var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, ease) both; }
.hz-catalog__load-slot { min-height: 0; position: relative; overflow: hidden; transition: min-height var(--catalog-motion-fast, 140ms) ease; }
.hz-catalog__load-slot.is-active { min-height: 52px; }
.hz-catalog__more-hint { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; margin: 0; color: var(--catalog-muted); font-size: 12px; }
.hz-catalog__append-status { min-height: 52px; border: 0; background: transparent; }
.catalog-loading-leave-active { position: absolute; top: 0; right: 0; bottom: 0; left: 0; width: 100%; pointer-events: none; }
:deep(.arco-btn), .hz-catalog__primary-button { transition: background-color var(--catalog-motion-fast, 140ms) ease, border-color var(--catalog-motion-fast, 140ms) ease, color var(--catalog-motion-fast, 140ms) ease, transform var(--catalog-motion-fast, 140ms) ease; }
:deep(.arco-btn:active:not(:disabled)), .hz-catalog__primary-button:active:not(:disabled) { transform: translateY(1px); }
@keyframes catalog-surface-in { from { opacity: 0; transform: translate3d(0, 8px, 0); } to { opacity: 1; transform: none; } }
@keyframes catalog-content-in { from { opacity: .45; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
    .hz-catalog, .hz-catalog *, .hz-catalog :deep(*) { transition: none !important; animation: none !important; }
}
</style>
