<script setup>
import ClientPageLoading from '../components/ClientPageLoading.vue'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import messages from '../locales.js'
import { clientHref, commerceEntryPaths, navigateClient } from '../routes.js'
import frameCss from '../cart-frame.css?inline'
import { useListedPromotions } from '../cart-catalog.js'
import { checkoutReference, clearCheckout, readCheckout, saveCheckout, sessionAvailable, syncLegacyCheckoutOwner } from '../../commerce/checkout-storage.js'
import { readSession } from '../../commerce/utils.js'

defineOptions({ inheritAttrs: false })

const { t } = useI18n({ useScope: 'local', messages })
const nativeCartAvailable = sessionAvailable()
if (nativeCartAvailable) syncLegacyCheckoutOwner()
const catalogPage = nativeCartAvailable ? '/cart/goodsList.htm' : '/goodsList.html'
const settlementPage = '/cart/settlement.htm'
const commercePaths = new Set([...commerceEntryPaths].map(path => path.toLowerCase()))
const connectedDocuments = new WeakSet()
const cartFrame = ref(null)
const frameReady = ref(false)
const frameHeight = ref(320)
let lastPage = ''
let restoring = false
let stopMeasuring
let nativeBackup = ''

function checkoutReturnPath(selection) {
    if (!selection) return ''
    const reference = checkoutReference()
    if (reference) {
        const saved = readCheckout(reference)
        if (!saved) return ''
        const hash = location.hash
        if (selection === 'cart') return saved.shoppingCartList?.length ? '/settlement.html?cart=1' + hash : ''
        const id = String(saved.product_information?.product_id || saved.product_information?.id || '')
        return id && (selection === 'direct' || selection === id) ? '/settlement.html?id=' + encodeURIComponent(id) + hash : ''
    }
    try {
        if (selection === 'cart') {
            const positions = readSession('shoppingCartList')
            return Array.isArray(positions) && positions.length ? settlementPage + '?cart=1' : ''
        }
        const item = readSession('settleItem')
        const productId = String(item?.product_id || item?.id || '')
        if (!/^[1-9]\d*$/.test(productId)) return ''
        if (selection === 'direct') return settlementPage
        return productId === selection ? settlementPage + '?id=' + productId : ''
    } catch {
        return ''
    }
}

const catalogQuery = new URLSearchParams(location.search)
catalogQuery.delete('view')
catalogQuery.delete('checkout')
const catalogSearch = catalogQuery.toString()
const initialPage = checkoutReturnPath(new URLSearchParams(location.search).get('checkout')) ||
    catalogPage + (catalogSearch ? '?' + catalogSearch : '') + location.hash

function receiveCheckoutMessage(event) {
    const frame = cartFrame.value
    if (!frame || event.origin !== location.origin || event.source !== frame.contentWindow) return

    const checkout = frame.contentDocument?.location
    if (!checkout) return
    const path = checkout.pathname.toLowerCase()
    if (path === '/shoppingcar.html' && event.data?.type === 'hezi-cart-login' && typeof event.data.checkout === 'string') {
        const reference = checkoutReference(event.data.checkout)
        if (readCheckout(reference)?.shoppingCartList?.length) {
            location.assign(clientHref('login', { returnUrl: clientHref('cart', { checkout: 'cart' }) }) + '#checkout=' + reference)
        }
        return
    }
    if (path !== settlementPage && path !== '/settlement.html') return

    if (event.data?.type === 'hezi-cart-paid') {
        clearCheckout(checkoutReference(nativeBackup))
        navigateClient(clientHref('finance', { tab: 'orders', page: 1 }))
    } else if (event.data?.type === 'hezi-cart-login') {
        const query = new URLSearchParams(checkout.search)
        // SSL purchases use a saved configuration and have no id in the checkout URL.
        const selection = query.get('cart') ? 'cart' : query.get('id') || 'direct'
        const hash = path === settlementPage ? nativeBackup || snapshotNativeCheckout(new URL(checkout.href)) : event.data.checkout
        if (typeof hash !== 'string' || (checkout.hash && checkout.hash !== hash)) return
        const reference = checkoutReference(hash)
        const saved = readCheckout(reference)
        if (!saved) return
        if (selection === 'cart' ? !saved.shoppingCartList?.length : !saved.product_information) return
        const returnUrl = clientHref('cart', { checkout: selection })
        location.assign(clientHref('login', { returnUrl }) + '#checkout=' + reference)
    }
}

onMounted(() => window.addEventListener('message', receiveCheckoutMessage))
onBeforeUnmount(() => {
    window.removeEventListener('message', receiveCheckoutMessage)
    stopMeasuring?.()
})

function measureDocument(doc) {
    stopMeasuring?.()
    const frameWindow = doc.defaultView
    let pending
    function measure() {
        pending = undefined
        if (cartFrame.value?.contentDocument !== doc) return
        // The document viewport cannot shrink; measure the natural body instead.
        frameHeight.value = Math.max(320, Math.ceil(Math.max(doc.body.scrollHeight, doc.body.getBoundingClientRect().height)))
    }
    function schedule() {
        if (pending === undefined) pending = requestAnimationFrame(measure)
    }
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
    resize?.observe(doc.body)
    const mutations = new MutationObserver(schedule)
    mutations.observe(doc.body, { childList: true, subtree: true, attributes: true, characterData: true })
    doc.addEventListener('load', schedule, true)
    frameWindow.addEventListener('resize', schedule)
    stopMeasuring = () => {
        if (pending !== undefined) cancelAnimationFrame(pending)
        resize?.disconnect()
        mutations.disconnect()
        doc.removeEventListener('load', schedule, true)
        frameWindow.removeEventListener('resize', schedule)
    }
    measure()
}

function embeddedHref(value, base = location.origin) {
    if (!value) return ''
    try {
        const url = new URL(value, base)
        if (url.origin !== location.origin || url.username || url.password) return ''

        const path = url.pathname.toLowerCase().replace(/^\/cart\/([\w-]+)\.htm$/, '/$1.html')
        if (!nativeCartAvailable && commercePaths.has(path) && url.pathname.startsWith('/cart/')) {
            url.pathname = [...commerceEntryPaths].find(entry => entry.toLowerCase() === path)
        }
        return path === '/home.htm' || commercePaths.has(path) ? url.href : ''
    } catch {
        return ''
    }
}

function snapshotNativeCheckout(url, doc = cartFrame.value?.contentDocument) {
    if (url.searchParams.get('cart')) {
        const positions = readSession('shoppingCartList')
        const cart = doc?.querySelector('.template')?.__vue__?.shoppingList
        if (!Array.isArray(positions) || !positions.length || !Array.isArray(cart)) return ''
        const snapshot = []
        for (const position of positions) {
            const item = cart[position]
            if (!item?.product_id) return ''
            const { product_id, config_options, customfield, self_defined_field, qty } = item
            snapshot.push({ position, product_id, config_options, customfield, self_defined_field, qty })
        }
        return saveCheckout({ shoppingCartList: positions, shoppingCartSnapshot: snapshot })
    }
    const id = url.searchParams.get('id')
    const sources = [readSession('product_information')]
    if (doc?.location.pathname === settlementPage) sources.push(readSession('settleItem'))
    const item = sources.find(value => {
        const productId = value?.product_id || value?.id
        return productId && (!id || String(productId) === id)
    })
    return item ? saveCheckout({ product_information: item }) : ''
}

function prepareDocument(doc, showPage) {
    const frameWindow = doc.defaultView
    if (frameWindow.location.pathname === catalogPage) useListedPromotions(doc)
    const style = doc.createElement('style')
    style.textContent = frameCss
    doc.documentElement.classList.add('hezi-cart-frame')
    doc.head.append(style)
    if (commercePaths.has(doc.location.pathname.toLowerCase())) {
        doc.documentElement.classList.add('hezi-migrated-cart-frame')
    }

    function navigateInFrame(href) {
        if (!href) return null
        if (href.split('#')[0] !== doc.URL.split('#')[0]) frameReady.value = false
        frameWindow.location.assign(href)
        return frameWindow
    }

    frameWindow.open = value => navigateInFrame(embeddedHref(value, doc.baseURI))

    function followLink(event) {
        if (event.defaultPrevented) return
        const link = event.target?.closest?.('a[href]')
        if (!link) return

        const href = embeddedHref(link.href, doc.baseURI)
        if (!href || link.getAttribute('aria-disabled') === 'true') {
            event.preventDefault()
            return
        }
        if (link.hasAttribute('download') || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return

        event.preventDefault()
        navigateInFrame(href)
    }

    doc.addEventListener('click', followLink)
    doc.addEventListener('auxclick', followLink)
    doc.addEventListener('submit', event => {
        const action = event.submitter?.getAttribute('formaction') ?? event.target.getAttribute('action')
        if (!embeddedHref(action || doc.URL, doc.baseURI)) event.preventDefault()
    })

    frameWindow.navigation?.addEventListener('navigate', event => {
        if (!embeddedHref(event.destination.url) && event.cancelable) {
            event.preventDefault()
            return
        }
        if (!event.destination.sameDocument) {
            frameReady.value = false
            const target = new URL(event.destination.url)
            if (target.origin === location.origin && target.pathname === settlementPage && doc.location.pathname !== settlementPage) {
                nativeBackup = snapshotNativeCheckout(target, doc)
            }
        }
    })
    frameWindow.addEventListener('pageshow', showPage)
    frameWindow.addEventListener('pagehide', () => {
        if (nativeBackup) return
        const page = doc.location.pathname
        if (page !== '/cart/shoppingCar.htm' && page !== '/cart/goods.htm' && page !== '/cart/goodsList.htm') return
        const target = new URL(settlementPage, location.origin)
        if (page === '/cart/shoppingCar.htm') target.searchParams.set('cart', '1')
        else if (page === '/cart/goods.htm') target.search = doc.location.search
        nativeBackup = snapshotNativeCheckout(target, doc)
    }, { once: true })
}

function connectFrame({ currentTarget: frame }) {
    const doc = frame.contentDocument
    const href = embeddedHref(doc?.URL)
    if (!href) {
        if (doc?.URL === 'about:blank' && !lastPage) return
        frameReady.value = false
        // Restore the frame when a redirect or a browser without the Navigation API has already navigated.
        if (!restoring) {
            restoring = true
            frame.contentWindow.location.replace(lastPage || initialPage)
        }
        return
    }

    if (doc.location.pathname === settlementPage && nativeBackup) {
        const saved = readCheckout(checkoutReference(nativeBackup))
        const primary = saved?.shoppingCartList ? readSession('shoppingCartList') : readSession('settleItem') || readSession('product_information')
        if (saved && !primary) {
            frame.contentWindow.location.replace('/settlement.html' + doc.location.search + nativeBackup)
            return
        }
    }
    if (doc.location.pathname !== settlementPage && doc.location.pathname !== '/settlement.html' && nativeBackup) {
        clearCheckout(checkoutReference(nativeBackup))
        nativeBackup = ''
    }
    const showPage = () => {
        if (frame.contentDocument !== doc) return
        measureDocument(doc)
        lastPage = embeddedHref(doc.URL) || href
        restoring = false
        frameReady.value = true
    }
    if (!connectedDocuments.has(doc)) {
        connectedDocuments.add(doc)
        prepareDocument(doc, showPage)
    }
    showPage()
}
</script>

<template>
    <ClientPageLoading v-if="!frameReady">{{ t('pageLoading') }}</ClientPageLoading>
    <iframe
        ref="cartFrame" class="client-cart-catalog"
        :class="{ 'is-ready': frameReady }"
        name="hezi-member-cart"
        scrolling="no"
        :src="initialPage"
        :style="{ height: frameHeight + 'px' }"
        :title="t('titles.cart')"
        sandbox="allow-same-origin allow-scripts allow-forms allow-downloads"
        @load="connectFrame"
    />
</template>

<style scoped>
.client-cart-catalog {
    display: block;
    width: 100%;
    min-height: 320px;
    transition: none;
    border: 0;
    visibility: hidden;
    background: var(--hz-surface, #fff);
}

.client-cart-catalog.is-ready {
    visibility: visible;
}
</style>
