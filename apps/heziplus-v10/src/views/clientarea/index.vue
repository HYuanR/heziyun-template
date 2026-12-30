<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Drawer as ADrawer, Empty as AEmpty } from '@arco-design/web-vue'
import { clientSessionExpiredEvent, readClientToken } from '/api/clientarea.js'
import { fromEntries } from '@/utils/compat.js'
import { theme } from '@/theme/index.js'
import ClientSidebar from './components/ClientSidebar.vue'
import { visibleMenuLeaves } from './components/sidebar-navigation.js'
import ClientHeader from './components/ClientHeader.vue'
import ClientPageLoading from './components/ClientPageLoading.vue'
import { appearance } from './appearance.js'
import { useClientareaContext } from './context.js'
import { clientPageTitle, getSiteBranding } from './branding.js'
import { authViews, clientHref, commerceEntryPaths, currentClientView, guestPageAllowed, nativeTicketHref, pluginPagePath, productListViews, publicViews, registerClientNavigation } from './routes.js'
import messages from './locales.js'
import './styles.less'
import './dark.less'

const { t } = useI18n({ useScope: 'local', messages })
const context = useClientareaContext()
const currentUrl = ref(location.href)
const route = computed(() => new URL(currentUrl.value))
const view = computed(() => currentClientView(currentUrl.value) || 'NotFound')
const isCart = computed(() => view.value === 'cart')
const productView = computed(() => {
    if (productListViews.has(view.value)) return 'list'
    if (view.value === 'productdetail') return 'detail'
})
const returnUrl = computed(() => route.value.pathname + route.value.search)
const pageFiles = {
    ticket: 'TicketPage', ticketCreate: 'TicketPage', ticketDetail: 'TicketPage',
    home: 'HomePage', account: 'AccountPage', finance: 'FinancePage', orderDetail: 'OrderDetailPage', withdrawal: 'WithdrawalPage', transfer: 'TransferPage', agreement: 'AgreementPage', plugin: 'PluginPage',
    productList: 'ProductList', product: 'ProductModulePage', crossModule: 'ProductList', productdetail: 'ProductDetail', cart: 'CartPage', product_list: 'ProductBaidu',
    security: 'SecurityPage', security_ssh: 'SecurityPage', security_log: 'SecurityPage', security_group: 'SecurityPage', group_rules: 'SecurityRules',
    login: 'LoginPage', regist: 'RegisterPage', forget: 'ForgotPasswordPage', oauth: 'OAuthPage', newsView: 'NewsViewPage',
}
const pageModules = import.meta.glob('./pages/*.vue')
const loadedPages = new Map()
function loadPage(file) {
    if (!loadedPages.has(file)) {
        const entry = { component: null }
        entry.promise = pageModules[file]().then(module => {
            entry.component = module.default
            return module.default
        }).catch(error => {
            loadedPages.delete(file)
            throw error
        })
        loadedPages.set(file, entry)
    }
    return loadedPages.get(file)
}
const page = shallowRef(null)
const pageLoadFailed = ref(false)
const mobileMenu = ref(false)
const pageVersion = ref(0)
const pageSurface = ref(null)
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
const historyKey = 'heziClientareaEntry'
let entry = history.state?.[historyKey]
let navigationId = 0
let unregisterNavigation
let cancelDocumentExit
let scrollOnEnter = false
function pluginNavigated() { currentUrl.value = location.href }
const title = computed(() => {
    if (view.value === 'plugin') {
        const query = route.value.searchParams
        const menuId = query.get('menu'), path = pluginPagePath(query.get('page'))
        const items = visibleMenuLeaves(context)
        const match = menuId ? items.find(item => String(item.id) === menuId) : items.find(item => path && pluginPagePath(item.url) === path)
        if (match?.name) return match.name
        const addon = context.addons.find(item => String(item.id) === path.split('/')[2])
        if (addon?.title || addon?.display_name) return addon.title || addon.display_name
    }
    return t(`titles.${view.value}`)
})
const isPublic = computed(() => publicViews.has(view.value))
let guestRules = []
try { guestRules = JSON.parse(document.getElementById('addons_js')?.dataset.guestPages || '[]') } catch { /* No rendered rules in a static preview. */ }
const guestAllowed = computed(() => guestPageAllowed(route.value, guestRules))
const isAuth = computed(() => authViews.has(view.value))
const footerLogo = ref('')
const darkLogo = computed(() => theme.mode === 'dark' ? footerLogo.value : '')
let footerLogoRequest
watch([isAuth, () => theme.mode], ([auth, mode]) => {
    if (auth || mode !== 'dark' || footerLogoRequest) return
    footerLogoRequest = getSiteBranding()
        .then(({ logo }) => { footerLogo.value = typeof logo === 'string' ? logo : '' })
        .catch(() => { footerLogoRequest = undefined })
}, { immediate: true })
const showSidebar = computed(() => !isCart.value && currentClientView(currentUrl.value) !== null && !isPublic.value && context.authenticated)
const pageError = ref('')
const initialized = ref(false)
const requestedPageFile = computed(() => {
    if (view.value === 'product' && !route.value.searchParams.get('m')) return './pages/ProductList.vue'
    return `./pages/${pageFiles[view.value] || 'StatusPage'}.vue`
})
// Download the current route while identity, permissions and public configuration are checked.
watch(requestedPageFile, file => { loadPage(file).promise.catch(() => {}) }, { immediate: true })
const pageFile = computed(() => initialized.value && (context.authenticated || (!context.loading && guestAllowed.value)) ? requestedPageFile.value : null)
watch(pageFile, (file, _, onCleanup) => {
    const entry = file ? loadPage(file) : null
    page.value = entry?.component || null
    pageLoadFailed.value = false
    if (!entry || page.value) return

    let current = true
    onCleanup(() => { current = false })
    entry.promise.then(component => {
        if (current) page.value = component
    }).catch(() => {
        if (current) pageLoadFailed.value = true
    })
}, { flush: 'sync' })
watchEffect(() => { document.title = clientPageTitle(title.value, context.commonData.website_name) })
function recordVisit() {
    if (!context.authenticated || view.value === 'home' || (isPublic.value && !isCart.value)) return
    try {
        const allowed = view.value === 'plugin' ? ['menu', 'page'] : ['id', 'm', 'tab']
        const params = fromEntries([...route.value.searchParams].filter(([key]) => allowed.includes(key)))
        const url = clientHref(view.value, params)
        const stored = JSON.parse(localStorage.getItem('hezi.clientarea.recent.v1') || '[]')
        const previous = Array.isArray(stored) ? stored : []
        localStorage.setItem('hezi.clientarea.recent.v1', JSON.stringify([{ title: title.value, url }, ...previous.filter(item => item.url !== url)].slice(0, 10)))
    } catch { /* Visit history is optional. */ }
}

function syncSession() {
    const signedOut = context.authenticated && !readClientToken()
    context.syncSession()?.catch(cause => { pageError.value = cause.message })
    if (signedOut) reloadGuestContext()
}

function reloadGuestContext() {
    if (!isAuth.value && !isCart.value && guestAllowed.value) context.refresh().catch(cause => { pageError.value = cause.message })
}

function sessionExpired() {
    context.expireSession()
    reloadGuestContext()
}

function scrollToPageStart() {
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0
}

function beforePageEnter(element) {
    if (!element.classList.contains('client-page-view')) return
    if (scrollOnEnter) scrollToPageStart()
    scrollOnEnter = false
}

function reloadPage() {
    location.reload()
}

function stopPageInteraction(element) {
    element.setAttribute('inert', '')
}

function resetDocumentExit() {
    cancelDocumentExit?.()
    cancelDocumentExit = undefined
}

function leaveForDocument(destination, replace) {
    const element = pageSurface.value
    if (!element || motionPreference.matches) return false

    resetDocumentExit()
    const duration = parseFloat(getComputedStyle(element).getPropertyValue('--client-page-exit-ms'))
    if (!(duration > 0)) return false

    function clear() {
        clearTimeout(timeout)
        element.removeEventListener('transitionend', onEnd)
    }
    function finish() {
        clear()
        if (replace) location.replace(destination.href)
        else location.assign(destination.href)
    }
    function onEnd(event) {
        if (event.target === element && event.propertyName === 'opacity') finish()
    }

    const timeout = setTimeout(finish, duration + 50)
    element.addEventListener('transitionend', onEnd)
    element.classList.add('client-page-exiting')
    stopPageInteraction(element)
    cancelDocumentExit = () => {
        clear()
        element.classList.remove('client-page-exiting')
        element.removeAttribute('inert')
    }
    return true
}

function setRoute(resetScroll = false) {
    resetDocumentExit()
    syncSession()
    entry = history.state?.[historyKey]
    currentUrl.value = location.href
    scrollOnEnter = resetScroll && Boolean(pageSurface.value)
    if (resetScroll && !scrollOnEnter) scrollToPageStart()
    pageVersion.value++
    mobileMenu.value = false
    recordVisit()
}

function goTo(destination, replace = false) {
    const ticket = nativeTicketHref(destination.href, context.addons)
    if (ticket) destination = new URL(ticket, location.origin)
    const nextView = currentClientView(destination.href)
    if (destination.origin !== location.origin || destination.username || destination.password) return false
    if (!nextView) return commerceEntryPaths.has(destination.pathname) && leaveForDocument(destination, replace)
    if (isAuth.value || authViews.has(nextView) || isCart.value || nextView === 'cart') {
        if (destination.href === location.href || (destination.search === location.search && destination.hash)) return false
        return leaveForDocument(destination, replace)
    }
    if (destination.href === location.href) {
        syncSession()
        mobileMenu.value = false
        return true
    }
    if (destination.search === location.search && destination.hash) return false
    const state = { ...(replace ? history.state : {}), [historyKey]: `${Date.now()}-${++navigationId}` }
    if (replace) history.replaceState(state, '', destination.href)
    else history.pushState(state, '', destination.href)
    setRoute(true)
    return true
}

function onLinkClick(event) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const anchor = event.target.closest?.('a[href]')
    if (!anchor || anchor.hasAttribute('download') || anchor.getAttribute('aria-disabled') === 'true' ||
        (anchor.target && anchor.target !== '_self')) return
    if (goTo(new URL(anchor.href, location.href))) event.preventDefault()
}

function onPopState(event) {
    if (event.state?.[historyKey] !== entry) setRoute()
    else {
        // Plugin iframe history may change while the member view stays mounted.
        resetDocumentExit()
        currentUrl.value = location.href
        syncSession()
    }
}

function onPageShow(event) {
    if (event.persisted) resetDocumentExit()
    syncSession()
}

function onStorage(event) {
    if ((event.key === 'jwt' || event.key === null) && (!event.storageArea || event.storageArea === localStorage)) syncSession()
}

watch([currentUrl, () => context.addonsLoaded, () => context.menu], () => {
    if (!context.addonsLoaded) return
    let target = nativeTicketHref(currentUrl.value, context.addons)
    const url = new URL(currentUrl.value)
    if (!target && url.searchParams.get('view') === 'plugin' && url.searchParams.has('menu')) {
        const item = visibleMenuLeaves(context).find(item => String(item.id) === url.searchParams.get('menu'))
        if (item) target = nativeTicketHref(item.url, context.addons)
    }
    if (target) goTo(new URL(target, location.origin), true)
}, { immediate: true, flush: 'sync' })

onMounted(async () => {
    if (!entry) {
        entry = `${Date.now()}-${++navigationId}`
        history.replaceState({ ...history.state, [historyKey]: entry }, '', location.href)
    }
    unregisterNavigation = registerClientNavigation(goTo)
    document.addEventListener('click', onLinkClick)
    window.addEventListener('popstate', onPopState)
    window.addEventListener('storage', onStorage)
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('focus', syncSession)
    window.addEventListener(clientSessionExpiredEvent, sessionExpired)
    window.addEventListener('hezi-plugin-navigation', pluginNavigated)
    if (!isCart.value) {
        document.body.classList.add('hezi-clientarea')
        document.documentElement.classList.add('hezi-clientarea')
    }
    try { if ((!isAuth.value && !isCart.value) || readClientToken()) await context.refresh() } catch (cause) { pageError.value = cause.message }
    initialized.value = true
    recordVisit()
})
onBeforeUnmount(() => {
    resetDocumentExit()
    unregisterNavigation?.()
    document.removeEventListener('click', onLinkClick)
    window.removeEventListener('popstate', onPopState)
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('pageshow', onPageShow)
    window.removeEventListener('focus', syncSession)
    window.removeEventListener(clientSessionExpiredEvent, sessionExpired)
    window.removeEventListener('hezi-plugin-navigation', pluginNavigated)
    document.body.classList.remove('hezi-clientarea')
    document.documentElement.classList.remove('hezi-clientarea')
})
</script>
<template>
    <div :class="isCart ? 'client-cart-layout' : ['clientarea-app', { 'without-sidebar': !showSidebar, 'is-auth': isAuth, 'is-collapsed': appearance.collapsed, 'is-compact': appearance.density === 'compact' }]" data-clientarea-migration="true">
        <ClientHeader v-if="!isAuth && !isCart" :key="context.account.id || 'guest'" :title="title" :show-menu="showSidebar" :dark-logo="darkLogo" @menu="mobileMenu = true" />
        <ClientSidebar v-if="showSidebar" :current-url="currentUrl" />
        <div :class="isCart ? 'Heziyun-defaultWidth' : 'client-stage'">
            <main :class="isCart ? 'site-cart-content' : ['client-content', { 'client-content-flush': isAuth || view === 'account' || productView === 'detail' }]" :data-product-view="productView" :aria-busy="context.loading">
                <ClientPageLoading v-if="!initialized || (context.loading && !context.authenticated)" class="client-loading">{{ t('loading') }}</ClientPageLoading>
                <div v-else-if="!guestAllowed && !context.authenticated" class="client-loading"><AEmpty :description="t('guest')" /><AAlert v-if="context.error || pageError" type="warning">{{ context.error || pageError }}</AAlert><div><AButton type="primary" :href="clientHref('login', { returnUrl })">{{ t('login') }}</AButton><AButton @click="context.refresh({ force: true })">{{ t('retry') }}</AButton></div></div>
                <template v-else>
                    <AAlert v-if="context.addonsError || context.menuError || context.error" type="warning" class="client-page-alert">
                        {{ context.addonsError ? t('pluginFailure') : context.menuError ? t('menuFailure') : context.error }}
                        <template #action><AButton :loading="context.loading" @click="context.refresh({ force: true })">{{ t('retry') }}</AButton></template>
                    </AAlert>
                    <Transition name="client-page" mode="out-in" appear
                        @before-enter="beforePageEnter" @before-appear="beforePageEnter" @before-leave="stopPageInteraction">
                        <div v-if="page" :key="pageVersion" ref="pageSurface" class="client-page-view">
                            <component :is="page" :view="view" :context="context" :account="context.account" :common-data="context.commonData" :permissions="context.permissions" :addons="context.addons" />
                        </div>
                        <AAlert v-else-if="pageLoadFailed" class="client-page-alert" type="error">
                            {{ t('pageLoadFailed') }}<template #action><AButton @click="reloadPage">{{ t('retry') }}</AButton></template>
                        </AAlert>
                        <ClientPageLoading v-else class="client-loading client-route-loading">{{ t('pageLoading') }}</ClientPageLoading>
                    </Transition>
                </template>
            </main>
        </div>
        <ADrawer v-model:visible="mobileMenu" placement="left" :width="250" :footer="false" :header="false" :body-style="{ padding: 0 }"><ClientSidebar v-if="showSidebar" mobile :current-url="currentUrl" :dark-logo="darkLogo" @navigate="mobileMenu = false" /></ADrawer>
    </div>
</template>

<style scoped>
.client-cart-layout {
    --cart-header-height: 3.6rem;
    margin-top: var(--cart-header-height);
    background: var(--hz-bg, #f5f7fa);
    color: var(--hz-text, #1d2129);
    font: 400 14px/1.5 Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
.client-cart-layout > .Heziyun-defaultWidth { width: auto; height: auto; }
.site-cart-content { min-width: 0; }
@media (max-width: 768px) {
    .client-cart-layout {
        --cart-header-height: 15vw;
        padding-bottom: 28px;
    }
}
</style>
