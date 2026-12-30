<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Spin as ASpin } from '@arco-design/web-vue'
import { withTraditional } from '../../../i18n/traditional.js'
import { theme } from '@/theme/index.js'
import { orderFrameMobile, orderFrameToken } from '/api/product.js'
import { readSession, writeSession } from '../utils.js'
import themeVariables from '@/theme/base.less?inline'
import moduleTheme from '@/theme/module.less?inline'
import { commerceEntryPaths, migratedHref } from '@/views/clientarea/routes.js'

const props = defineProps({ productId: { type: [String, Number], required: true }, configuration: { type: Object, default: null }, commonData: { type: Object, default: () => ({}) } })
const emit = defineEmits(['ready'])
const { t } = useI18n({ useScope: 'local', messages: withTraditional({
    'zh-CN': { title: '商品配置', loading: '正在加载商品配置…', failed: '商品配置未能加载', hint: '请重试，或打开原配置页继续。', retry: '重新加载', original: '打开原配置页', invalid: '请检查并完成商品配置后重试。' },
    'en-US': { title: 'Product configuration', loading: 'Loading product configuration…', failed: 'Product configuration could not load', hint: 'Try again or continue on the original configuration page.', retry: 'Reload', original: 'Open original configuration', invalid: 'Complete and check the product configuration, then try again.' },
}) })
const frame = ref(null)
const ready = ref(false)
const error = ref('')
const height = ref(640)
const generation = ref(0)
let resizeObserver
let mutationObserver
let readinessTimer
let deadline
let pending
const source = computed(() => {
    const query = new URLSearchParams({ id: String(props.productId) })
    if (orderFrameMobile === '0' || orderFrameMobile === '1') query.set('admin_order_mobile', orderFrameMobile)
    if (orderFrameToken) query.set('iframe_token', orderFrameToken)
    if (props.configuration?.config_options) query.set('change', 'true')
    return `/cart/goods_iframe.htm?${query}`
})

function stopObservers() {
    resizeObserver?.disconnect()
    mutationObserver?.disconnect()
    clearTimeout(readinessTimer)
    clearTimeout(deadline)
}
function settle(error, value) {
    if (!pending) return
    clearTimeout(pending.timer)
    clearTimeout(pending.validationTimer)
    const request = pending
    pending = null
    error ? request.reject(error) : request.resolve(value)
}
function fail() {
    stopObservers()
    ready.value = false
    error.value = t('hint')
    emit('ready', false)
    settle(new Error(t('hint')))
}
function reload() {
    stopObservers()
    settle(new Error(t('invalid')))
    ready.value = false
    error.value = ''
    try {
        if (!orderFrameToken) localStorage.setItem('common_set_before', JSON.stringify(props.commonData))
    } catch { /* The legacy module reports inaccessible storage itself. */ }
    try {
        // Original modules support session backfill; keep passwords/configuration out of URLs.
        if (props.configuration?.config_options) {
            if (!writeSession('product_information', props.configuration)) throw new Error()
        } else if (!orderFrameToken && readSession('product_information') !== null) {
            sessionStorage.removeItem('product_information')
            if (readSession('product_information') !== null) throw new Error()
        }
    } catch { error.value = t('hint'); return }
    generation.value++
    emit('ready', false)
    deadline = setTimeout(fail, 30000)
}
function measure() {
    const content = frame.value?.contentDocument?.querySelector('.template')
    if (content) height.value = Math.max(360, Math.min(30000, content.scrollHeight + content.offsetTop + 24))
}
function applyFrameTheme() {
    const document = frame.value?.contentDocument
    if (!document?.head || !document.querySelector('.goods')) return
    document.documentElement.dataset.theme = theme.mode
    document.documentElement.style.colorScheme = theme.mode
    document.body?.setAttribute('arco-theme', theme.mode)
    if (!document.querySelector('style[data-hezi-theme]')) {
        const style = document.createElement('style')
        style.dataset.heziTheme = ''
        style.textContent = themeVariables + '\n' + moduleTheme
        document.head.append(style)
    }
}
function frameLoaded() {
    if (error.value) return
    try {
        const document = frame.value.contentDocument
        if (!document?.querySelector('.goods')) return fail()
        // Keep server-module Vue 2 and CSS in their own document; Vue 3 owns navigation and actions.
        const style = document.createElement('style')
        style.textContent = 'html,body{min-width:0!important;background:var(--hz-surface,#fff)!important;}body{margin:0!important;} .f-btn,.ifram-hiden,.cart-dialog,.aside,.top-menu{display:none!important;} .config-box,.goods,.template{min-width:0!important;min-height:0!important;} .goods{padding:0!important;} .template{margin:0!important;height:auto!important;} .common-box{gap:24px!important;} @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;}}'
        document.head.append(style)
        applyFrameTheme()
        document.addEventListener('click', event => {
            const anchor = event.target.closest?.('a[href]')
            if (!anchor || event.defaultPrevented || anchor.hasAttribute('download')) return
            const url = new URL(migratedHref(anchor.href), location.origin)
            if (url.origin !== location.origin || !commerceEntryPaths.has(url.pathname)) return
            event.preventDefault()
            if (anchor.target === '_blank' || event.ctrlKey || event.metaKey || event.shiftKey) window.open(url.href, '_blank', 'noopener')
            else location.assign(url.href)
        })
        const check = () => {
            const module = document.querySelector('.template')
            if (module?.__vue__ && frame.value.contentWindow.getComputedStyle(module).display !== 'none') {
                ready.value = true
                clearTimeout(deadline)
                emit('ready', true)
                if (typeof ResizeObserver === 'function') { resizeObserver = new ResizeObserver(measure); resizeObserver.observe(module) }
                mutationObserver = new MutationObserver(measure)
                mutationObserver.observe(document.body, { childList: true, subtree: true, attributes: true })
                measure()
            } else readinessTimer = setTimeout(check, 150)
        }
        check()
    } catch { fail() }
}
function receive(event) {
    if (event.origin !== location.origin || event.source !== frame.value?.contentWindow || event.data?.type !== 'iframeBuy' || !pending) return
    const params = event.data.params
    if (!params || String(params.product_id) !== String(props.productId) || !params.config_options ||
        !Number.isInteger(Number(params.qty)) || Number(params.qty) < 1) return settle(new Error(t('invalid')))
    settle(null, params)
}
function requestConfiguration() {
    if (!ready.value || pending) return Promise.reject(new Error(t('invalid')))
    return new Promise((resolve, reject) => {
        pending = { resolve, reject, timer: setTimeout(() => {
            settle(new Error(t('invalid')))
        }, 20000) }
        const checkValidation = () => {
            if (!pending) return
            const invalid = frame.value?.contentDocument?.querySelector('.el-form-item__error')
            if (invalid?.textContent.trim()) {
                invalid.closest('.el-form-item')?.querySelector('input,select,textarea,button')?.focus()
                settle(new Error(t('invalid')))
            } else pending.validationTimer = setTimeout(checkValidation, 300)
        }
        pending.validationTimer = setTimeout(checkValidation, 300)
        frame.value.contentWindow.postMessage({ type: 'iframeBuy' }, location.origin)
    })
}
window.addEventListener('message', receive)
window.addEventListener('resize', measure)
watch(() => theme.mode, applyFrameTheme)
watch(() => [props.productId, props.configuration], reload, { immediate: true })
onBeforeUnmount(() => { stopObservers(); settle(new Error(t('invalid'))); window.removeEventListener('message', receive); window.removeEventListener('resize', measure) })
defineExpose({ requestConfiguration, reload })
</script>

<template>
    <div class="module-configuration" :aria-busy="!ready && !error">
        <div v-if="error" class="commerce-state">
            <AAlert type="error" :title="t('failed')">{{ error }}</AAlert>
            <div class="module-configuration__actions"><AButton type="primary" @click="reload">{{ t('retry') }}</AButton><a :href="`/cart/goods.htm?id=${encodeURIComponent(productId)}`" target="_blank" rel="noopener">{{ t('original') }}</a></div>
        </div>
        <div v-else-if="!ready" class="commerce-state" role="status"><ASpin :size="28" />{{ t('loading') }}</div>
        <iframe v-if="!error" :key="generation" ref="frame" :src="source" :title="t('title')" :style="{ height: `${height}px`, visibility: ready ? 'visible' : 'hidden', position: ready ? 'static' : 'absolute' }"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups" @load="frameLoaded" @error="fail" />
    </div>
</template>

<style scoped>
.module-configuration { position: relative; min-width: 0; }
iframe { display: block; border: 0; width: 100%; min-width: 0; }
.module-configuration__actions { display: flex; align-items: center; flex-wrap: wrap; gap: 16px; }
</style>
