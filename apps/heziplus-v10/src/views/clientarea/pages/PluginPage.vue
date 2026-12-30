<script setup>
import ClientPageLoading from '../components/ClientPageLoading.vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton } from '@arco-design/web-vue'
import { theme } from '@/theme/index.js'
import themeCss from '@/theme/base.less?inline'
import interactionsCss from '../../migrated-interactions.less?inline'
import pluginCss from '../plugin-frame.less?inline'
import { clientHref, migratedHref, navigateClient, pluginPagePath } from '../routes.js'
import { embeddedMenuTarget, visibleMenuLeaves } from '../components/sidebar-navigation.js'
import { preparePluginStartup } from '../plugin-startup.js'
import messages from '../locales.js'

const props = defineProps({ context: { type: Object, required: true } })
const { t } = useI18n({ useScope: 'local', messages })
const query = new URLSearchParams(location.search)
const requested = pluginPagePath(query.get('page'))
const menuId = query.get('menu')
const menu = computed(() => visibleMenuLeaves(props.context))
const source = computed(() => {
    if (menuId) {
        const entry = menu.value.find(item => String(item.id) === menuId)
        const target = embeddedMenuTarget(entry)
        if (!target) return ''
        const url = new URL(target)
        if (url.pathname === '/clientarea.html' && url.origin === location.origin) return ''
        return target
    }
    if (!requested) return ''
    const pluginId = requested.split('/')[2]
    return props.context.addons.some(addon => String(addon.id) === pluginId) ||
        menu.value.some(item => pluginPagePath(item.url).split('/')[2] === pluginId) ? requested : ''
})
const frame = ref(null), attempt = ref(0), state = ref('loading')
let deadline, stopStartup
function clearStartup() {
    clearTimeout(deadline)
    stopStartup?.()
    stopStartup = undefined
}
function start() {
    clearStartup()
    state.value = 'loading'
    if (source.value) deadline = setTimeout(failed, 30000)
}
function failed() { clearStartup(); state.value = 'failed' }
watch(source, start, { immediate: true })
watch([frame, source], ([node, url]) => {
    if (node && pluginPagePath(url) && state.value === 'loading') stopStartup = preparePluginStartup(node)
}, { flush: 'post' })
onBeforeUnmount(clearStartup)
function retry() { attempt.value++; start() }
function syncTheme() {
    if (menuId && !pluginPagePath(source.value)) return
    const doc = frame.value?.contentDocument
    if (doc?.documentElement) doc.documentElement.dataset.theme = theme.mode
}
watch(() => theme.mode, syncTheme)
function loaded() {
    clearStartup()
    const doc = frame.value?.contentDocument
    // Third-party embedded menu entries own their document and its theme.
    if (menuId && !pluginPagePath(source.value)) { state.value = 'ready'; return }
    if (!doc?.body || doc.URL === 'about:blank') { state.value = 'failed'; return }
    const current = pluginPagePath(doc.URL)
    if (!current) {
        const href = migratedHref(doc.URL)
        if (href.startsWith('/clientarea.html?')) {
            const target = new URL(href, location.origin)
            if (target.searchParams.get('view') === 'login') target.searchParams.set('returnUrl', location.pathname + location.search)
            navigateClient(target.href, { replace: true })
        } else { state.value = 'failed' }
        return
    }
    const style = doc.createElement('style')
    style.textContent = themeCss + interactionsCss + pluginCss
    doc.head.append(style)
    doc.documentElement.classList.add('hezi-plugin-frame')
    doc.body.classList.add('hezi-migrated')
    syncTheme()
    // Script-driven navigation (including back/forward) also gets a bookmarkable URL.
    if (!menuId && current !== new URLSearchParams(location.search).get('page')) {
        history.replaceState(history.state, '', clientHref('plugin', { page: current }))
        window.dispatchEvent(new Event('hezi-plugin-navigation'))
    }
    doc.addEventListener('click', event => {
        const link = event.target.closest?.('a[href]')
        if (!link || link.hasAttribute('download') || event.defaultPrevented || link.getAttribute('href')?.startsWith('#')) return
        const raw = new URL(link.href, doc.baseURI)
        if (raw.origin !== location.origin) return
        const href = migratedHref(raw.href)
        if (!/^\/(?:clientarea|goodsList|goods|shoppingCar|settlement)\.html(?:[?#]|$)/.test(href)) return
        event.preventDefault()
        if (link.target === '_blank' || event.ctrlKey || event.metaKey || event.shiftKey) window.open(href, '_blank', 'noopener')
        else navigateClient(href)
    })
    state.value = 'ready'
}
</script>

<template>
    <section class="client-plugin-page">
        <AAlert v-if="!source" type="warning">{{ t('pluginUnavailable') }}</AAlert>
        <template v-else>
            <div v-if="menuId" class="plugin-original"><AButton type="text" :href="source" target="_blank" rel="noopener noreferrer">{{ t('pluginOpen') }}</AButton></div>
            <ClientPageLoading v-if="state === 'loading'" class="plugin-loading">{{ t('pluginLoading') }}</ClientPageLoading>
            <AAlert v-if="state === 'failed'" type="error">{{ t('pluginLoadError') }}<template #action><AButton @click="retry">{{ t('retry') }}</AButton></template></AAlert>
            <iframe v-if="state !== 'failed'" :key="attempt" ref="frame" :src="source" :title="t('titles.plugin')"
                :class="{ 'is-loaded': state === 'ready' }"
                :style="{visibility:state === 'ready' ? 'visible' : 'hidden'}" sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-downloads allow-modals"
                @load="loaded" @error="failed" />
        </template>
    </section>
</template>

<style scoped>
.client-plugin-page{position:relative;min-width:0}
.client-plugin-page iframe{display:block;width:100%;height:var(--client-page-height);border:0;background:var(--hz-surface)}
.plugin-original{display:flex;justify-content:flex-end}
.plugin-original~iframe{height:calc(var(--client-page-height) - 36px)}
</style>
