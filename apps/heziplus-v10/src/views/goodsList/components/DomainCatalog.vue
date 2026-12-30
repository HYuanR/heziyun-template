<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    Alert as AAlert,
    Button as AButton,
    Checkbox as ACheckbox,
    Empty as AEmpty,
    Input as AInput,
    Modal as AModal,
    Select as ASelect,
    Spin as ASpin,
    Tag as ATag,
    Textarea as ATextarea,
} from '@arco-design/web-vue'
import { IconClose } from '@arco-design/web-vue/es/icon'
import { siteContext, useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { resultGroup, availableSuffixes, uniqueDomains } from '@/site-content/commerce/model.js'
import { useCommerceWords } from '@/site-content/commerce/words.js'
import { createQuoteQueue } from '@/views/commerce/quote-queue.js'
import { writeSession } from '@/views/commerce/utils.js'
import {
    productGoods, domainSuffix, domainSearch, domainPrice, domainWhois,
    domainBatch, domainSetting, getCart, addToCart, updateCart,
    deleteCart, deleteCartBatch,
} from '/api/product.js'

const props = defineProps({
    groupId: { type: [String, Number], required: true },
    currency: { type: String, default: '' },
    commonData: { type: Object, default: () => ({}) },
})
const { t } = useI18n()
const url = new URLSearchParams(location.search)
const hostId = Number(url.get('host_id')) || 0
const lifecycle = new AbortController()
const options = { signal: lifecycle.signal }
const runQuotes = createQuoteQueue()
const productId = ref('')
const emit = defineEmits(['ready'])
const initializing = ref(true)
watch(initializing, () => emit('ready'), { once: true })
const initError = ref('')
const suffixes = ref([])
const settings = ref({})
const suffix = ref('')
const domain = ref(url.get('domain') || '')
const bulkText = ref('')
const mode = ref('single')
const results = ref([])
const searched = ref(false)
const searching = ref(false)
const searchError = ref('')
const bulkSelection = ref([])
const selectedSuffixes = ref([])
const cart = ref([])
const cartSelection = ref([])
const cartBusy = ref(false)
const cartReady = ref(false)
const cartError = ref('')
const confirmClear = ref(false)
const clearTrigger = ref(null)
const clearDialog = ref(null)
const cartTitle = ref(null)
const whoisData = ref({})
const whoisBusy = ref('')
let searchController
let generation = 0
let composing = false
const domainInput = ref(null)
const standalone = siteContext() === 'web'
const guide = standalone ? useSiteSection('domainCatalog') : ref({})
const word = useCommerceWords()
const suffixNotes = computed(() => availableSuffixes(guide.value.items, suffixes.value))
const note = computed(() => mode.value === 'single' && suffixNotes.value.find(entry => entry.suffix === suffix.value))
const suffixGroups = computed(() => [...new Set(suffixNotes.value.map(row => row.group).filter(Boolean))])
const bulkGuide = computed(() => Boolean(guide.value.sample || suffixGroups.value.length))
const group = ref('all')
const groupCounts = computed(() => {
    const counts = { all: results.value.length, available: 0, inCart: 0, taken: 0, failed: 0 }
    for (const row of results.value) counts[resultGroup(row, inCart(row.name))]++
    return counts
})
function applySuffixGroup(name) {
    const choices = suffixNotes.value.filter(row => row.group === name)
    const input = uniqueDomains(bulkText.value || domain.value)
    bulkText.value = [...new Set(input.flatMap(value => choices.map(row => splitDomain(value).name + row.suffix)))].join('\n')
}
const maxDomains = computed(() => Math.max(1, Number(settings.value.number_limit) || 500))
const availableResults = computed(() => results.value.filter(row => Number(row.avail) === 1 && row.prices.length))
const cartNames = computed(() => new Set(cart.value.map(row => row.config_options?.domain)))
const addableResults = computed(() => availableResults.value.filter(row => !inCart(row.name)))
const longestSuffixFirst = computed(() => [...suffixes.value].sort((a, b) => b.suffix.length - a.suffix.length))
function resultSuffix(name) {
    return longestSuffixFirst.value
        .find(item => String(name).endsWith(item.suffix))?.suffix || String(name).slice(String(name).indexOf('.'))
}
const resultSuffixes = computed(() => [...new Set(results.value.map(row => resultSuffix(row.name)))])
const shownResults = computed(() => {
    if (mode.value === 'bulk' && standalone && group.value !== 'all') {
        return results.value.filter(row => resultGroup(row, inCart(row.name)) === group.value)
    }
    return mode.value === 'bulk' || !selectedSuffixes.value.length
        ? results.value : results.value.filter(row => selectedSuffixes.value.includes(resultSuffix(row.name)))
})
const selectedCart = computed(() => cart.value.filter(row => cartSelection.value.includes(row.position)))
const total = computed(() => {
    const prices = selectedCart.value.map(cartPrice)
    if (!prices.length || prices.some(value => value === null)) return null
    const firstSelected = cart.value.find(row => row.position === cartSelection.value[0])
    const discount = validPrice(firstSelected?.prices[0]?.discount) || 0
    return Math.max(0, prices.reduce((sum, amount) => sum + Math.round(amount * 100), 0) / 100 - discount).toFixed(2)
})
function message(error) { return error?.message || t('catalog.domain.error') }
function validPrice(value) {
    return value !== '' && value !== undefined && value !== null && Number.isFinite(Number(value)) && Number(value) >= 0
        ? Number(value) : null
}
function cartPrice(row) {
    return validPrice(row.prices.find(price => String(price.buyyear) === String(row.year))?.buyprice)
}
function inCart(name) { return cartNames.value.has(name) }
function splitDomain(value) {
    const input = value.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '')
    const dot = input.indexOf('.')
    return dot < 0 ? { name: input, suffix: '' } : { name: input.slice(0, dot), suffix: input.slice(dot) }
}
async function initialize() {
    initializing.value = true
    initError.value = ''
    try {
        const [products, suffixList, config] = await Promise.all([
            productGoods({ id: props.groupId, page: 1, limit: 12, keywords: '' }, options),
            domainSuffix(hostId, options), domainSetting(options),
        ])
        if (lifecycle.signal.aborted) return
        productId.value = products.list?.[0]?.id || ''
        if (!productId.value) throw new Error(t('catalog.domain.noProduct'))
        suffixes.value = Array.isArray(suffixList) ? suffixList : []
        settings.value = config
        const requestedSuffix = url.get('suffix') || config.default_search_domain
        suffix.value = suffixes.value.some(item => item.suffix === requestedSuffix)
            ? requestedSuffix : suffixes.value[0]?.suffix || ''
        if (!suffix.value) throw new Error(t('catalog.domain.noSuffix'))
    } catch (error) {
        if (!lifecycle.signal.aborted) initError.value = message(error)
    } finally {
        if (!lifecycle.signal.aborted) initializing.value = false
    }
    if (!initError.value && domain.value && url.has('suffix')) search()
}
async function loadCart() {
    cartBusy.value = true
    cartReady.value = false
    cartError.value = ''
    try {
        const data = await getCart(options)
        const previousNames = new Set(selectedCart.value.map(row => row.config_options.domain))
        const rows = (data.list || []).map((row, position) => ({ ...row, position, year: row.config_options?.year, prices: [], priceError: false }))
            .filter(row => Number(row.customfield?.is_domain) === 1)
        await runQuotes(rows, lifecycle.signal, async row => {
            try {
                const prices = await domainPrice({ name: row.config_options.domain, host_id: hostId }, options)
                row.prices = Array.isArray(prices) ? prices : []
            } catch { row.priceError = true }
        })
        if (lifecycle.signal.aborted) return
        cart.value = rows
        cartSelection.value = rows.filter(row => previousNames.has(row.config_options.domain)).map(row => row.position)
        cartReady.value = true
    } catch (error) {
        if (!lifecycle.signal.aborted) cartError.value = message(error)
    } finally {
        if (!lifecycle.signal.aborted) cartBusy.value = false
    }
}
async function search(retryOnly = false) {
    if (initializing.value || initError.value || composing) return
    const retry = standalone && mode.value === 'bulk' && retryOnly === true
    const values = retry ? results.value.filter(row => resultGroup(row, inCart(row.name)) === 'failed').map(row => row.name)
        : standalone ? uniqueDomains(bulkText.value) : bulkText.value.split(/[\r\n,]+/).map(value => value.trim()).filter(Boolean)
    if (mode.value === 'bulk' ? !values.length : !domain.value.trim()) {
        searchError.value = t('catalog.domain.required'); return
    }
    if (mode.value === 'bulk' && values.length > maxDomains.value) {
        searchError.value = t('catalog.domain.limit', { count: maxDomains.value }); return
    }
    searchController?.abort()
    searchController = new AbortController()
    const own = ++generation
    const searchOptions = { signal: searchController.signal }
    searching.value = true
    searchError.value = ''
    searched.value = true
    group.value = 'all'
    if (!retry) {
        results.value = []
        bulkSelection.value = []
        selectedSuffixes.value = []
        whoisData.value = {}
    }
    try {
        let list
        if (mode.value === 'bulk') {
            const data = await domainBatch({ domains: values.join(',') }, searchOptions)
            const rows = (entries, avail) => (entries || []).map(row => ({ ...(typeof row === 'string' ? { name: row } : row), avail }))
            list = [...rows(data.avail, 1), ...rows(data.unavail, 0), ...rows(data.fail, -1)]
            if (standalone) {
                const byName = new Map(list.filter(row => row.name).map(row => [row.name.toLowerCase(), row]))
                list = values.map(name => byName.get(name.toLowerCase()) || { name, avail: -1 })
            }
        } else {
            const input = splitDomain(domain.value)
            if (input.suffix && suffixes.value.some(row => row.suffix === input.suffix)) suffix.value = input.suffix
            const selected = suffixes.value.find(row => row.suffix === suffix.value)
            if (Number(selected?.allow_zh) === 0 && /[\u4e00-\u9fff]/.test(input.name)) throw new Error(t('catalog.domain.chinese'))
            list = await domainSearch({ domain: input.name, suffix: suffix.value, host_id: hostId }, searchOptions)
        }
        if (own !== generation || lifecycle.signal.aborted) return
        const fresh = (Array.isArray(list) ? list : []).map(row => ({ ...row, prices: [], priceLoading: Number(row.avail) === 1, priceError: false }))
        if (retry) {
            const replacements = new Map(fresh.map(row => [row.name.toLowerCase(), row]))
            results.value = results.value.map(row => replacements.get(row.name.toLowerCase()) || row)
        } else results.value = fresh
        await runQuotes(results.value.filter(row => row.priceLoading), searchOptions.signal, async row => {
            try {
                const prices = await domainPrice({ name: row.name, host_id: hostId }, searchOptions)
                if (own === generation) {
                    row.prices = Array.isArray(prices) ? prices : []
                    if (standalone) row.prices = row.prices.filter(price => validPrice(price.buyprice) !== null && Number(price.buyyear) > 0)
                }
            } catch {
                if (own === generation) row.priceError = true
            } finally { row.priceLoading = false }
        })
        if (standalone && own === generation) bulkSelection.value = bulkSelection.value.filter(name => addableResults.value.some(row => row.name === name))
    } catch (error) {
        if (own === generation && !searchController.signal.aborted && !lifecycle.signal.aborted) searchError.value = message(error)
    } finally {
        if (own === generation && !lifecycle.signal.aborted) searching.value = false
    }
}
function setMode(value) {
    mode.value = value
    generation++
    searchController?.abort()
    searching.value = false
    searched.value = false
    results.value = []
    searchError.value = ''
}
function clearDomain() {
    domain.value = ''
    generation++
    searchController?.abort()
    searching.value = false
    searched.value = false
    results.value = []
    searchError.value = ''
    domainInput.value?.focus()
}
function toggleAllResults(checked) { bulkSelection.value = checked ? addableResults.value.map(row => row.name) : [] }
function toggleAllCart(checked) { cartSelection.value = checked ? cart.value.map(row => row.position) : [] }
function cartPayload(row) {
    return { product_id: productId.value, qty: 1, config_options: { domain: row.name, year: row.prices[0].buyyear }, customfield: { is_domain: 1 } }
}
async function add(rows) {
    if (cartBusy.value || !cartReady.value || !productId.value) return
    const chosen = rows.filter(row => !inCart(row.name) && row.prices.length && validPrice(row.prices[0].buyprice) !== null)
    if (!chosen.length) { cartError.value = t('catalog.domain.choose'); return }
    cartBusy.value = true
    cartError.value = ''
    try {
        await addToCart(chosen.length === 1 ? cartPayload(chosen[0]) : { products: chosen.map(cartPayload) }, options)
        await loadCart()
        if (standalone && cartReady.value) bulkSelection.value = bulkSelection.value.filter(name => !inCart(name))
    } catch (error) {
        cartReady.value = false
        if (!lifecycle.signal.aborted) cartError.value = message(error)
    } finally { if (!lifecycle.signal.aborted) cartBusy.value = false }
}
async function changeYear(row, year) {
    if (cartBusy.value || !cartReady.value) return
    cartBusy.value = true
    cartError.value = ''
    try {
        await updateCart({ position: row.position, product_id: row.product_id, qty: 1, config_options: { domain: row.config_options.domain, year: Number(year) }, customfield: { is_domain: 1 } }, options)
        row.year = year
    } catch (error) {
        cartReady.value = false
        if (!lifecycle.signal.aborted) cartError.value = message(error)
    } finally { if (!lifecycle.signal.aborted) cartBusy.value = false }
}
async function remove(row) {
    if (cartBusy.value || !cartReady.value) return
    cartBusy.value = true
    cartError.value = ''
    try {
        await deleteCart({ position: row.position }, options)
        await loadCart()
    } catch (error) { cartReady.value = false; if (!lifecycle.signal.aborted) cartError.value = message(error) }
    finally { if (!lifecycle.signal.aborted) cartBusy.value = false }
}
async function clearCart() {
    if (cartBusy.value || !cartReady.value || !cart.value.length) return false
    cartBusy.value = true
    cartError.value = ''
    try {
        await deleteCartBatch({ positions: cart.value.map(row => row.position) }, options)
        await loadCart()
    } catch (error) { cartReady.value = false; if (!lifecycle.signal.aborted) cartError.value = message(error) }
    finally { if (!lifecycle.signal.aborted) cartBusy.value = false }
    return !cartError.value
}
function focusClearCancel() {
    clearDialog.value?.modalRef?.querySelector('[data-testid="domain-clear-cancel"]')?.focus()
}
function trapClearFocus(event) {
    if (event.key !== 'Tab') return
    const buttons = [...(clearDialog.value?.modalRef?.querySelectorAll('button:not(:disabled)') || [])]
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    if (!first) { event.preventDefault(); return }
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
}
function restoreClearFocus() {
    nextTick(() => {
        const trigger = clearTrigger.value?.$el
        if (trigger && !trigger.disabled) trigger.focus()
        else cartTitle.value?.focus()
    })
}
async function whois(row) {
    if (whoisBusy.value) return
    if (whoisData.value[row.name]) { delete whoisData.value[row.name]; return }
    whoisBusy.value = row.name
    try {
        const data = await domainWhois({ domain: row.name }, options)
        if (!lifecycle.signal.aborted) whoisData.value[row.name] = typeof data === 'string' ? data : JSON.stringify(data, null, 2)
    } catch (error) { if (!lifecycle.signal.aborted) whoisData.value[row.name] = message(error) }
    finally { if (!lifecycle.signal.aborted) whoisBusy.value = '' }
}
async function importFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!/\.txt$/i.test(file.name)) { searchError.value = t('catalog.domain.fileError'); return }
    try {
        const text = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => {
                try { resolve(new TextDecoder('utf-8', { fatal: true }).decode(reader.result)) }
                catch {
                    try { resolve(new TextDecoder('gb18030').decode(reader.result)) }
                    catch (error) { reject(error) }
                }
            }
            reader.onerror = reject
            reader.readAsArrayBuffer(file)
        })
        if (!lifecycle.signal.aborted) bulkText.value = text
    } catch { searchError.value = t('catalog.domain.fileError') }
    event.target.value = ''
}
async function checkout() {
    if (!selectedCart.value.length || total.value === null || cartBusy.value || !cartReady.value) return
    cartBusy.value = true
    cartError.value = ''
    try {
        // Both installed domain plugins read this exact session key on their next page.
        if (!writeSession('buyDomainPosition', cartSelection.value)) throw new Error(t('catalog.domain.saveFailed'))
        let pluginId = domainPluginId()
        if (!pluginId) {
            // The original theme owns plugin routing. Read its metadata without executing its scripts.
            try {
                const response = await fetch('/cart/goodsList.htm', {
                    credentials: 'same-origin', signal: lifecycle.signal,
                })
                if (response.ok) pluginId = domainPluginId(new DOMParser().parseFromString(await response.text(), 'text/html'))
            } catch { /* Fall back to the original theme when metadata is unavailable. */ }
        }
        if (lifecycle.signal.aborted) return
        if (pluginId) {
            location.href = `/plugin/${pluginId}/buyDomain.htm${hostId ? `?host_id=${hostId}` : ''}`
            return
        }
        const params = new URLSearchParams(location.search)
        params.set('spg_id', String(props.groupId))
        // The existing domain theme owns information templates, real-name checks and payment.
        location.href = `/cart/goodsList.htm?${params}`
    } catch (error) {
        if (!lifecycle.signal.aborted) cartError.value = message(error)
    } finally {
        if (!lifecycle.signal.aborted) cartBusy.value = false
    }
}
function domainPluginId(source = document) {
    try {
        const declared = source.querySelector('#addons_js')?.getAttribute('addons_js')
        const plugins = declared ? JSON.parse(declared) : []
        const id = Array.isArray(plugins) ? plugins.find(plugin => plugin.name === 'IdcsmartDomain')?.id : ''
        if (/^[1-9]\d*$/.test(String(id))) return String(id)
        const globalId = source === document && typeof window.getPluginId === 'function' ? window.getPluginId('IdcsmartDomain') : ''
        if (/^[1-9]\d*$/.test(String(globalId))) return String(globalId)
    } catch {
        // Public pages may not include the cart theme's plugin metadata.
    }
    return ''
}
onMounted(() => { initialize(); loadCart() })
onBeforeUnmount(() => { generation++; lifecycle.abort(); searchController?.abort() })
</script>

<template>
    <section class="domain-catalog" :aria-label="t('catalog.domain.single')" :aria-busy="initializing">
        <div v-if="initializing" class="domain-state" role="status">
            <ASpin :size="24" /><span>{{ t('catalog.domain.loading') }}</span>
        </div>
        <div v-else-if="initError" class="domain-state" role="alert">
            <AAlert type="error">{{ initError }}</AAlert>
            <AButton @click="initialize">{{ t('catalog.domain.retry') }}</AButton>
        </div>
        <template v-else>
            <div class="domain-search-panel">
                <div class="domain-tabs" role="group" :aria-label="t('catalog.domain.search')">
                    <AButton type="outline" :class="{ 'is-selected': mode === 'single' }" :aria-pressed="mode === 'single'" @click="setMode('single')">{{ t('catalog.domain.single') }}</AButton>
                    <AButton v-if="Number(settings.batch_search_domain) === 1" type="outline" :class="{ 'is-selected': mode === 'bulk' }" :aria-pressed="mode === 'bulk'" @click="setMode('bulk')">{{ t('catalog.domain.bulk') }}</AButton>
                </div>
                <Transition name="domain-form">
                <form v-if="mode === 'single'" key="single" class="domain-search-form" novalidate @submit.prevent="search">
                    <AInput
                        ref="domainInput"
                        v-model="domain"
                        class="domain-input"
                        data-testid="domain-search"
                        type="search"
                        size="large"
                        :error="Boolean(searchError)"
                        :placeholder="t('catalog.domain.name')"
                        :input-attrs="{ 'aria-label': t('catalog.domain.name'), 'aria-describedby': searchError ? 'domain-search-error' : undefined }"
                        @compositionstart="composing = true"
                        @compositionend="composing = false"
                    >
                        <template #suffix><AButton v-if="domain" class="domain-clear" data-testid="domain-search-clear" type="text" size="mini" :aria-label="t('catalog.clear')" @click="clearDomain"><template #icon><IconClose /></template></AButton></template>
                    </AInput>
                    <ASelect
                        v-model="suffix"
                        class="domain-suffix"
                        data-testid="domain-suffix"
                        size="large"
                        popup-container=".Heziyun-goodsList"
                        :aria-label="t('catalog.domain.suffix')"
                        :options="suffixes.map(item => ({ label: item.suffix, value: item.suffix }))"
                    />
                    <AButton class="domain-search-submit" data-testid="domain-search-submit" type="primary" size="large" html-type="submit" :loading="searching">{{ t('catalog.domain.search') }}</AButton>
                </form>
                <form v-else key="bulk" class="domain-bulk-form" novalidate @submit.prevent="search">
                    <ATextarea v-model="bulkText" class="domain-bulk-input" data-testid="domain-bulk" :error="Boolean(searchError)" :auto-size="{ minRows: 5, maxRows: 10 }" :textarea-attrs="{ 'aria-label': t('catalog.domain.bulk'), 'aria-describedby': searchError ? 'domain-search-error' : undefined, style: 'resize: none' }" :placeholder="t('catalog.domain.bulkHint', { count: maxDomains })" />
                    <div class="domain-bulk-actions">
                        <label class="file-button">{{ t('catalog.domain.upload') }}<input type="file" accept=".txt,text/plain" @change="importFile" /></label>
                        <AButton data-testid="domain-bulk-submit" type="primary" html-type="submit" :loading="searching">{{ t('catalog.domain.search') }}</AButton>
                    </div>
                </form>
                </Transition>
                <div v-if="bulkGuide && mode === 'bulk'" class="domain-guidance">
                    <span>{{ word.duplicate }}</span>
                    <AButton v-for="name in suffixGroups" :key="name" size="small" :disabled="!bulkText.trim() && !domain.trim()" @click="applySuffixGroup(name)">{{ name }}</AButton>
                    <details v-if="guide.sample"><summary>{{ word.sample }}</summary><pre>{{ guide.sample }}</pre></details>
                </div>
                <div v-if="standalone && (guide.register || guide.renew || guide.identity || guide.template || note?.description || safeSiteUrl(note?.helpUrl))" class="domain-guidance">
                    <span v-if="guide.register">{{ word.register }} · {{ guide.register }}</span>
                    <span v-if="guide.renew">{{ word.renew }} · {{ guide.renew }}</span>
                    <span v-if="mode === 'single' && note?.description">{{ note.description }}</span>
                    <a v-if="mode === 'single' && safeSiteUrl(note?.helpUrl)" :href="safeSiteUrl(note.helpUrl)" target="_blank" rel="noopener noreferrer">{{ word.help }}</a>
                    <a v-if="safeSiteUrl(guide.identity)" :href="safeSiteUrl(guide.identity)" target="_blank" rel="noopener noreferrer">{{ word.identity }}</a>
                    <a v-if="safeSiteUrl(guide.template)" :href="safeSiteUrl(guide.template)" target="_blank" rel="noopener noreferrer">{{ word.template }}</a>
                </div>
                <Transition name="domain-status">
                    <AAlert v-if="searchError" id="domain-search-error" class="domain-error" type="error" role="alert">{{ searchError }}</AAlert>
                </Transition>
            </div>
            <div class="domain-layout">
                <section class="domain-results" :aria-busy="searching" :aria-label="t('catalog.domain.results')">
                    <h3>{{ t('catalog.domain.results') }}</h3>
                    <div v-if="standalone && mode === 'bulk' && results.length && (bulkGuide || groupCounts.failed || group !== 'all')" class="domain-guidance" role="group" :aria-label="t('catalog.domain.results')">
                        <AButton v-for="(count, key) in groupCounts" :key="key" size="small" :type="group === key ? 'primary' : 'outline'" :aria-pressed="group === key" @click="group = key">{{ word[key] }} ({{ count }})</AButton>
                        <AButton v-if="groupCounts.failed" size="small" :disabled="searching || cartBusy" @click="search(true)">{{ word.retry }}</AButton>
                    </div>
                    <div v-if="mode === 'single' && resultSuffixes.length > 1" class="domain-suffix-filter" role="group" :aria-label="t('catalog.domain.suffix')">
                        <ACheckbox v-for="item in resultSuffixes" :key="item" v-model="selectedSuffixes" :value="item">{{ item }}</ACheckbox>
                    </div>
                    <div v-if="searching && !results.length" class="domain-state" role="status"><ASpin :size="24" /><span>{{ t('catalog.domain.loading') }}</span></div>
                    <AEmpty v-else-if="!results.length" class="domain-state" :description="searched ? t('catalog.domain.noResults') : t('catalog.domain.empty')" />
                    <template v-else>
                        <article v-for="(row, index) in shownResults" :key="row.name" class="domain-result" :style="{ '--domain-row-delay': `${Math.min(index, 4) * 30}ms` }">
                            <div class="domain-result-main">
                                <ACheckbox v-if="mode === 'bulk' && Number(row.avail) === 1" v-model="bulkSelection" class="domain-name" :value="row.name" :disabled="!cartReady || !row.prices.length || inCart(row.name)">{{ row.name }}</ACheckbox>
                                <strong v-else class="domain-name">{{ row.name }}</strong>
                                <ATag :color="Number(row.avail) === 1 ? 'green' : 'gray'" size="small">{{ Number(row.avail) === 1 ? t('catalog.domain.available') : Number(row.avail) === 0 ? t('catalog.domain.registered') : t('catalog.domain.unavailable') }}</ATag>
                                <ATag v-if="row.type === 'premium'" color="orange" size="small">{{ t('catalog.domain.premium') }}</ATag>
                                <p v-if="row.description || row.reason" class="muted">{{ row.description || row.reason }}</p>
                            </div>
                            <div class="domain-result-actions">
                                <template v-if="Number(row.avail) === 1">
                                    <ASpin v-if="row.priceLoading" :size="18" :tip="t('catalog.domain.loading')" />
                                    <details v-else-if="row.prices.length" class="domain-prices">
                                        <summary>{{ currency }}{{ row.prices[0].buyprice }} / {{ t('catalog.domain.year', { count: row.prices[0].buyyear }) }}</summary>
                                        <div class="domain-price-list">
                                            <strong>{{ t('catalog.domain.prices') }}</strong>
                                            <div class="domain-price-row muted"><span></span><span>{{ t('catalog.domain.register') }}</span><span>{{ t('catalog.domain.renew') }}</span></div>
                                            <div v-for="price in row.prices" :key="price.buyyear" class="domain-price-row"><span>{{ t('catalog.domain.year', { count: price.buyyear }) }}</span><span>{{ currency }}{{ price.buyprice }}</span><span>{{ standalone && validPrice(price.renewprice) === null ? '—' : currency + price.renewprice }}</span></div>
                                        </div>
                                    </details>
                                    <span v-else class="muted">{{ t('catalog.domain.pricePending') }}</span>
                                    <AButton class="primary" type="primary" :disabled="!cartReady || cartBusy || !row.prices.length || inCart(row.name)" @click="add([row])">{{ inCart(row.name) ? t('catalog.domain.added') : t('catalog.domain.add') }}</AButton>
                                </template>
                                <AButton v-else-if="Number(row.avail) === 0" :loading="whoisBusy === row.name" @click="whois(row)">{{ whoisData[row.name] ? t('catalog.domain.close') : t('catalog.domain.whois') }}</AButton>
                            </div>
                            <Transition name="domain-disclosure"><pre v-if="whoisData[row.name]" class="domain-whois">{{ whoisData[row.name] }}</pre></Transition>
                        </article>
                        <div v-if="mode === 'bulk' && availableResults.length" class="domain-bulk-actions">
                            <ACheckbox :model-value="bulkSelection.length > 0 && bulkSelection.length === addableResults.length" :indeterminate="bulkSelection.length > 0 && bulkSelection.length < addableResults.length" :disabled="!cartReady || cartBusy" @change="toggleAllResults">{{ t('catalog.domain.all') }}</ACheckbox>
                            <AButton type="primary" :disabled="!cartReady || cartBusy || !bulkSelection.length" @click="add(availableResults.filter(row => bulkSelection.includes(row.name)))">{{ t('catalog.domain.addSelected') }}</AButton>
                        </div>
                    </template>
                </section>
                <ASpin class="domain-cart-spin" :loading="cartBusy" :size="22">
                    <aside class="domain-cart" :class="{ 'is-updating': cartBusy }" :aria-label="t('catalog.domain.cart')" :aria-busy="cartBusy">
                        <div class="domain-cart-heading">
                            <h3 ref="cartTitle" tabindex="-1">{{ t('catalog.domain.cart') }}</h3>
                            <AButton ref="clearTrigger" data-testid="domain-cart-clear" type="text" :disabled="!cartReady || cartBusy || !cart.length" @click="confirmClear = true">{{ t('catalog.domain.clear') }}</AButton>
                        </div>
                        <Transition name="domain-status"><AAlert v-if="cartError" class="domain-error" type="error" role="alert">
                            {{ cartError }}<AButton type="text" :disabled="cartBusy" @click="loadCart">{{ t('catalog.domain.retry') }}</AButton>
                        </AAlert></Transition>
                        <AEmpty v-if="!cart.length" class="domain-cart-empty" :description="t('catalog.domain.cartEmpty')" />
                        <article v-for="(row, index) in cart" :key="row.config_options.domain" class="domain-cart-item" :style="{ '--domain-row-delay': `${Math.min(index, 4) * 30}ms` }">
                            <div>
                                <ACheckbox v-model="cartSelection" class="domain-name" :value="row.position" :disabled="!cartReady || cartBusy">{{ row.config_options.domain }}</ACheckbox>
                                <AButton type="text" :disabled="!cartReady || cartBusy" @click="remove(row)">{{ t('catalog.domain.remove') }}</AButton>
                            </div>
                            <div>
                                <ASelect
                                    class="domain-cart-year"
                                    data-testid="domain-cart-year"
                                    :data-position="row.position"
                                    :model-value="String(row.year)"
                                    :disabled="!cartReady || cartBusy || !row.prices.length"
                                    :aria-label="row.config_options.domain + ' ' + t('catalog.domain.year', { count: '' })"
                                    :options="row.prices.map(price => ({ label: t('catalog.domain.year', { count: price.buyyear }), value: String(price.buyyear) }))"
                                    popup-container=".Heziyun-goodsList"
                                    @change="changeYear(row, $event)"
                                />
                                <strong :key="`${row.year}-${cartPrice(row)}`" class="domain-amount"><template v-if="cartPrice(row) !== null">{{ currency }}{{ cartPrice(row) }}</template><template v-else>{{ t('catalog.domain.pricePending') }}</template></strong>
                            </div>
                        </article>
                        <div class="domain-cart-total">
                            <ACheckbox :disabled="!cartReady || cartBusy || !cart.length" :model-value="cart.length > 0 && cartSelection.length === cart.length" :indeterminate="cartSelection.length > 0 && cartSelection.length < cart.length" @change="toggleAllCart">{{ t('catalog.domain.all') }}</ACheckbox>
                            <span>{{ t('catalog.domain.total') }} <strong :key="total" class="domain-total-value"><template v-if="total !== null">{{ currency }}{{ total }}</template><template v-else>&mdash;</template></strong></span>
                        </div>
                        <AButton class="domain-checkout" type="primary" size="large" long :disabled="!cartReady || cartBusy || !cartSelection.length || total === null" @click="checkout">{{ t('catalog.domain.checkout') }}</AButton>
                    </aside>
                </ASpin>
            </div>
        </template>
        <AModal
            ref="clearDialog"
            v-model:visible="confirmClear"
            popup-container=".Heziyun-goodsList"
            role="dialog"
            aria-modal="true"
            :aria-label="t('catalog.domain.confirmClear')"
            :title="t('catalog.domain.confirmClear')"
            title-align="start"
            :width="420"
            :modal-style="{ maxWidth: 'calc(100vw - 32px)', '--primary-6': '0, 82, 217' }"
            :closable="false"
            :mask-closable="false"
            :esc-to-close="!cartBusy"
            :cancel-text="t('catalog.domain.cancel')"
            :ok-text="t('catalog.domain.confirm')"
            :cancel-button-props="{ disabled: cartBusy, 'data-testid': 'domain-clear-cancel' }"
            :ok-button-props="{ status: 'danger', disabled: !cartReady, 'data-testid': 'domain-clear-confirm' }"
            :on-before-ok="clearCart"
            @keydown="trapClearFocus"
            @open="focusClearCancel"
            @close="restoreClearFocus"
        >
            <AAlert v-if="cartError" type="error">{{ cartError }}</AAlert>
            <p>{{ t('catalog.domain.confirmClear') }}</p>
        </AModal>
    </section>
</template>

<style scoped lang="less">
.domain-guidance { display:flex; align-items:center; gap:8px 14px; flex-wrap:wrap; margin:12px 0; color:var(--color-text-2,#46556e); font-size:14px; line-height:1.7; overflow-wrap:anywhere }
.domain-guidance a, .domain-guidance summary { color:var(--hz-primary,#0052d9); cursor:pointer }
.domain-guidance pre { white-space:pre-wrap }
.domain-catalog { color: #27334d; font-size: 14px; line-height: 1.6; }
.domain-input :deep(input::-webkit-search-cancel-button) { display: none; }
.domain-catalog *, .domain-catalog *::before, .domain-catalog *::after { box-sizing: border-box; }
.domain-catalog h3 { margin: 0 0 12px; color: #17233b; font-size: 17px; }
.domain-search-panel, .domain-results, .domain-cart { min-width: 0; border: 1px solid #e5e9f0; border-radius: 4px; background: #fff; padding: 22px; }
.domain-tabs { display: flex; gap: 10px; margin-bottom: 18px; }
.domain-tabs .is-selected { color: rgb(var(--primary-6)); background: rgb(var(--primary-1)); border-color: rgb(var(--primary-6)); font-weight: 600; }
.domain-search-form { display: grid; grid-template-columns: minmax(0, 1fr) 120px auto; gap: 10px; align-items: start; }
.domain-input { min-width: 0; }
.domain-clear { flex-shrink: 0; }
.domain-suffix { width: 100%; }
.domain-search-submit { min-width: 120px; }
.domain-bulk-input { width: 100%; }
.domain-bulk-input :deep(textarea) { resize: none; }
.domain-bulk-actions { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-top: 14px; flex-wrap: wrap; }
.file-button { display: inline-flex; padding: 6px 0; color: #0052d9; cursor: pointer; }
.file-button input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.file-button:focus-within { color: #003fa8; background:var(--hz-soft,#edf4ff); }
.domain-layout { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 18px; margin-top: 18px; align-items: start; }
.domain-state { display: flex; justify-content: center; align-items: center; flex-direction: column; gap: 14px; min-height: 180px; padding: 24px; color: #798394; text-align: center; background: #fff; }
.domain-result { display: flex; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: 18px 0; border-top: 1px solid #e8edf4; }
.domain-suffix-filter { display: flex; flex-wrap: wrap; gap: 8px 20px; padding: 0 0 12px; color: #53627b; }
.domain-result-main { min-width: 0; flex: 1 1 180px; }
.domain-name { min-width: 0; font-weight: 600; color: #17233b; overflow-wrap: anywhere; }
.domain-name :deep(.arco-checkbox-label) { min-width: 0; overflow-wrap: anywhere; }
.domain-result-main > .arco-tag { margin-left: 10px; vertical-align: baseline; }
.domain-result-main p { margin: 4px 0 0; font-size: 12px; }
.muted { color: #798394; }
.domain-result-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.domain-prices summary { cursor: pointer; color: #0052d9; }
.domain-prices summary:focus-visible { outline: none; color: #003fa8; background:var(--hz-soft,#edf4ff); }
.domain-price-list { margin-top: 10px; padding: 12px; background: #f7f9fc; border: 1px solid #e5e9f0; }
.domain-price-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 5px; font-size: 12px; }
.domain-whois { width: 100%; margin: 0; padding: 12px; white-space: pre-wrap; overflow-wrap: anywhere; font: 12px/1.7 monospace; color: #53627b; background: #f7f9fc; }
.domain-error { margin-top: 14px; overflow-wrap: anywhere; }
.domain-cart-spin { display: block; width: 100%; min-width: 0; }
.domain-cart-heading, .domain-cart-item > div, .domain-cart-total { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.domain-cart-heading h3 { margin: 0; }
.domain-cart-heading .arco-btn, .domain-cart-item .arco-btn { flex-shrink: 0; }
.domain-cart-empty { padding: 30px 0; }
.domain-cart-item { padding: 16px 0; border-bottom: 1px solid #e8edf4; }
.domain-cart-item > div { margin: 5px 0; }
.domain-cart-year { width: 120px; max-width: 48%; }
.domain-amount, .domain-cart-total strong { color: #0052d9; font-variant-numeric: tabular-nums; }
.domain-cart-total { padding: 20px 0; }
.domain-cart-total strong { font-size: 22px; }
.domain-form-enter-active,
.domain-status-enter-active {
    transition:
        opacity var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, cubic-bezier(.22, 1, .36, 1)),
        transform var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, cubic-bezier(.22, 1, .36, 1));
}
.domain-form-enter-from,
.domain-status-enter-from { opacity: 0; transform: translateY(6px); }
// Remove old controls immediately so a switch never leaves a stale form or cart action available.
.domain-form-leave-active,
.domain-status-leave-active { display: none; transition: none !important; animation: none !important; pointer-events: none; }
.domain-result,
.domain-cart-item {
    animation: domain-row-in var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, cubic-bezier(.22, 1, .36, 1)) var(--domain-row-delay, 0ms) backwards;
    transition:
        opacity var(--catalog-motion-fast, 140ms) ease,
        background-color var(--catalog-motion-fast, 140ms) ease,
        border-color var(--catalog-motion-fast, 140ms) ease;
}
.domain-cart-item { animation-name: domain-cart-in; }
.domain-cart.is-updating .domain-cart-item { opacity: .58; }
.domain-state,
.domain-cart-empty { animation: domain-status-in var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, cubic-bezier(.22, 1, .36, 1)); }
.domain-amount,
.domain-total-value { display: inline-block; animation: domain-price-in var(--catalog-motion-fast, 140ms) ease-out; }
.domain-price-list { animation: domain-status-in var(--catalog-motion-fast, 140ms) ease-out; }
.domain-disclosure-enter-active,
.domain-disclosure-leave-active { transition: opacity var(--catalog-motion-fast, 140ms) ease, transform var(--catalog-motion-fast, 140ms) ease; }
.domain-disclosure-enter-from,
.domain-disclosure-leave-to { opacity: 0; transform: translateY(-4px); }
.domain-disclosure-leave-active { pointer-events: none; }
@keyframes domain-row-in {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
}
@keyframes domain-cart-in {
    from { opacity: 0; }
    to { opacity: 1; }
}
@keyframes domain-status-in {
    from { opacity: 0; transform: translateY(4px); }
    to { opacity: 1; transform: translateY(0); }
}
@keyframes domain-price-in {
    from { opacity: .65; transform: translateY(2px); }
    to { opacity: 1; transform: translateY(0); }
}
@media (hover: hover) and (pointer: fine) {
    .domain-result:hover,
    .domain-cart-item:hover { background-color: #f8fbff; border-color: #d8e6fb; }
}
@media (max-width: 1000px) { .domain-layout { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) {
    .domain-search-panel, .domain-results, .domain-cart { padding: 16px; }
    .domain-search-form { grid-template-columns: minmax(0, 1fr) 100px; }
    .domain-search-submit { grid-column: 1 / -1; width: 100%; }
    .domain-result-actions { width: 100%; justify-content: space-between; }
    .domain-prices { max-width: 100%; }
    .domain-cart-total strong { font-size: 20px; }
}
@media (prefers-reduced-motion: reduce) {
    .domain-catalog,
    .domain-catalog *,
    .domain-catalog :deep(*) {
        animation: none !important;
        transition: none !important;
        scroll-behavior: auto !important;
    }
    .domain-form-enter-from,
    .domain-status-enter-from,
    .domain-disclosure-enter-from,
    .domain-disclosure-leave-to { opacity: 1; transform: none; }
}
</style>
