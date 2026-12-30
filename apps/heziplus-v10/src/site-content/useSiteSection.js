import { computed, effectScope, onScopeDispose, shallowRef, toValue, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const empty = Object.freeze({})
const content = shallowRef(empty)
let loadedFor = ''
let requestNo = 0
let timer
let readers = 0
let languageScope
let pending

// Public pages and the four auth screens only. Shared member and admin frames
// retain the original data, even when they load a storefront template.
export function siteContext(win = typeof window === 'undefined' ? null : window) {
    if (!win || win.top !== win.self) return ''
    const { pathname, search } = win.location
    if (/\/(?:product-module|goods_iframe)\.html$/i.test(pathname)) return ''
    if (/\/clientarea\.html$/i.test(pathname)) {
        return ['login', 'regist', 'forget', 'oauth'].includes(new URLSearchParams(search).get('view')) ? 'auth' : ''
    }
    return 'web'
}

export function safeSiteUrl(value, fallback = '') {
    if (typeof value !== 'string') return fallback
    const url = value.trim()
    if (!url || /[\u0000-\u001f\\\u007f]/.test(url) || url.startsWith('//')) return fallback
    if (/^\/(?!\/)|^#|^\?/.test(url)) return url
    if (/^(?:mailto:[^<>\s@]+@[^<>\s@]+|tel:\+?[\d ()-]+|https?:\/\/[^<>\s]+)$/i.test(url)) return url
    if (/^[\w.-]+\.html?(?:[?#].*)?$/i.test(url)) return '/' + url
    return fallback
}

function snapshot() {
    const tag = document.getElementById('huixin-site-content')
    if (tag?.type !== 'application/json') return
    try { return JSON.parse(tag.textContent) } catch { return empty }
}

function load(locale, refresh = false) {
    const scope = siteContext()
    if (!scope) return
    const key = scope + ':' + locale
    if (!refresh && loadedFor === key) return
    clearTimeout(timer)
    pending?.abort()
    if (loadedFor !== key) content.value = empty
    loadedFor = key
    const serial = ++requestNo
    const inline = snapshot()
    if (inline) { content.value = inline; return }
    const controller = new AbortController()
    pending = controller
    const timeout = setTimeout(() => controller.abort(), 8000)
    fetch('/console/v1/huixin/siteContent?scope=' + scope + '&lang=' + encodeURIComponent(locale), {
        signal: controller.signal, credentials: 'same-origin', cache: 'no-store',
    }).then(response => response.ok ? response.json() : null).then(body => {
        if (serial !== requestNo || scope !== siteContext() || Number(body?.status) !== 200) return
        if (!body.data || typeof body.data !== 'object') return
        content.value = body.data
        if (body.refreshAfter > 0 && readers) {
            timer = setTimeout(() => {
                if (serial === requestNo && readers) load(locale, true)
            }, Math.max(1, Math.min(86400, body.refreshAfter)) * 1000)
        }
    }).catch(() => {
        if (serial === requestNo && refresh) content.value = empty
    }).finally(() => {
        clearTimeout(timeout)
        if (pending === controller) pending = undefined
    })
}

// A missing list means the operator has only switched on the editor.
// A saved [] means the operator explicitly cleared it, or no rows are active.
export function sectionForDisplay(key, section) {
    if (!section) return empty
    let result = section
    for (const flag of Object.keys(section)) {
        if (!flag.startsWith('custom') || !section[flag]) continue
        const suffix = flag.slice(6)
        const list = suffix ? suffix[0].toLowerCase() + suffix.slice(1)
            : key === 'siteFooter' || key === 'siteNavigation' ? 'groups'
            : key === 'footerContacts' ? 'placements' : 'items'
        if (Array.isArray(section[list])) continue
        if (key === 'footerContacts' && (section.heading || section.caption)) continue
        if (result === section) result = { ...section }
        result[flag] = false
    }
    return result
}

export function useSiteSection(key) {
    // Header, body and footer mount separately but share the global locale and one data feed.
    if (!readers) {
        const { locale } = useI18n({ useScope: 'global' })
        languageScope = effectScope(true)
        languageScope.run(() => watch(locale, lang => load(String(lang || 'zh-CN').toLowerCase()), { immediate: true }))
    }
    readers++
    onScopeDispose(() => {
        if (--readers === 0) {
            languageScope.stop()
            pending?.abort()
            clearTimeout(timer)
            loadedFor = ''
            requestNo++
            content.value = empty
        }
    })
    return computed(() => {
        const name = toValue(key)
        return siteContext() ? sectionForDisplay(name, content.value[name]) : empty
    })
}
