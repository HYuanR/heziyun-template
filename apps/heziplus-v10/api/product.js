import axios from 'axios'
import i18n from '@/i18n/index.js'
import SHA256 from 'crypto-js/sha256'
import { effectScope, ref, shallowRef, watch } from 'vue'

const client = axios.create({
    baseURL: '/console/v1',
    timeout: 20000,
    withCredentials: true,
})

// An admin order belongs to the customer selected in the parent frame.
const orderQuery = typeof window !== 'undefined' && window.self !== window.top &&
    window.location.pathname.endsWith('/goods_iframe.html') ? new URLSearchParams(window.location.search) : null
export const orderFrameToken = orderQuery?.get('iframe_token') || ''
export const orderFrameMobile = orderQuery?.get('admin_order_mobile')

function readStorage(key) {
    try {
        return localStorage.getItem(key) || ''
    } catch {
        return ''
    }
}

export async function productRequest(path, options = {}, requestHeaders) {
    const { allowText = false, returnBody = false, ...config } = options
    const jwt = orderFrameToken || readStorage('jwt')
    const headers = requestHeaders || (jwt
        ? { Authorization: `Bearer ${jwt}` }
        : {
              language:
                  readStorage('lang') ||
                  (i18n.global.locale.value === 'en-US' ? 'en-us' : 'zh-cn'),
          })
    const response = await client.request({
        url: path,
        method: 'get',
        ...config,
        headers,
    })
    const body = response.data
    if (
        Number(body?.status) !== 200 ||
        (!returnBody && (options.method || 'get') === 'get' &&
            (!body.data || typeof body.data !== 'object') &&
            !(allowText && typeof body.data === 'string'))
    ) {
        const error = new Error(
            body?.msg || body?.message || i18n.global.t('request.failed'),
        )
        error.status = Number(body?.status) || response.status
        error.reason = body?.data?.reason
        throw error
    }
    return returnBody ? body : body.data ?? {}
}

const request = productRequest

export function productGroupFirst(options = {}) {
    return request('/product/group/first', options)
}

export function productGroupSecond(id, options = {}) {
    return request('/product/group/second', { ...options, params: { id } })
}

export function productGoods(params, options = {}) {
    return request('/product', { ...options, params })
}

let countryRequest

export function getCountry() {
    if (!countryRequest) {
        countryRequest = request('/country').then(data => {
            if (!Array.isArray(data.list)) throw new Error(i18n.global.t('request.failed'))
            return data.list
        }).catch(error => {
            countryRequest = null
            throw error
        })
    }
    return countryRequest
}

export const commonConfig = shallowRef({})
export const commonReady = ref(false)
export const commonLoading = ref(false)
export const commonError = shallowRef(null)

const COMMON_CACHE_KEY = 'heziplus.product-common.v1'
const COMMON_REFRESH_MS = 5 * 60 * 1000
const COMMON_CACHE_MS = 30 * 60 * 1000
const commonEntries = new Map()
let activeCommon = null
let commonConsumers = 0
let commonTimer = null
let stopCommonLocale = null

function validCommon(data) {
    if (!data || Object.prototype.toString.call(data) !== '[object Object]') return false
    const prototype = Object.getPrototypeOf(data)
    return (prototype === null || Object.getPrototypeOf(prototype) === null) &&
        (typeof data.currency_prefix === 'string' ||
            (typeof data.currency_code === 'string' && data.currency_code.trim() !== ''))
}

function commonContext() {
    const jwt = orderFrameToken || readStorage('jwt')
    const language = (readStorage('lang') || i18n.global.locale.value || 'zh-CN').toLowerCase()
    return {
        scope: JSON.stringify([language, jwt ? SHA256(jwt).toString() : 'guest']),
        headers: jwt ? { language, Authorization: `Bearer ${jwt}` } : { language },
    }
}

function selectCommon(context) {
    let entry = commonEntries.get(context.scope)
    if (!entry) {
        entry = { scope: context.scope, data: {}, savedAt: 0, verifiedAt: 0, attemptedAt: 0, error: null, promise: null }
        try {
            const cached = !orderFrameToken && JSON.parse(readStorage(COMMON_CACHE_KEY))
            const age = Date.now() - cached?.savedAt
            if (cached?.version === 1 && cached.scope === context.scope &&
                Number.isFinite(cached.savedAt) && age >= 0 && age < COMMON_CACHE_MS && validCommon(cached.data)) {
                entry.data = cached.data
                entry.savedAt = cached.savedAt
            }
        } catch { /* Storage is optional; the request remains authoritative. */ }
        commonEntries.set(context.scope, entry)
    }
    if (entry !== activeCommon) {
        activeCommon = entry
        commonConfig.value = Date.now() - entry.savedAt < COMMON_CACHE_MS ? entry.data : {}
        commonReady.value = !entry.error && entry.verifiedAt > 0 && Date.now() - entry.verifiedAt < COMMON_REFRESH_MS
        commonLoading.value = Boolean(entry.promise)
        commonError.value = entry.error
    }
    return entry
}

function isCurrentCommon(entry) {
    return selectCommon(commonContext()) === entry
}

function scheduleCommonRefresh() {
    clearTimeout(commonTimer)
    commonTimer = null
    if (!commonConsumers || document.visibilityState === 'hidden') return
    const entry = selectCommon(commonContext())
    const checkedAt = entry.verifiedAt || entry.attemptedAt
    commonTimer = setTimeout(() => {
        commonTimer = null
        refreshCommon()
    }, Math.max(0, COMMON_REFRESH_MS - (Date.now() - checkedAt)))
}

export function getProductCommon({ force = false, signal, ...options } = {}) {
    const context = commonContext()
    const entry = selectCommon(context)
    if (entry.promise) return entry.promise
    if (!force && !entry.error && entry.verifiedAt > 0 && Date.now() - entry.verifiedAt < COMMON_REFRESH_MS) {
        commonConfig.value = entry.data
        commonReady.value = true
        scheduleCommonRefresh()
        return Promise.resolve(entry.data)
    }
    entry.attemptedAt = Date.now()
    entry.error = null
    commonLoading.value = true
    commonError.value = null
    const promise = request('/common', { ...options, method: 'get' }, context.headers)
        .then(data => {
            if (!validCommon(data)) throw new Error(i18n.global.t('request.failed'))
            entry.data = data
            entry.savedAt = entry.verifiedAt = Date.now()
            entry.error = null
            if (isCurrentCommon(entry)) {
                commonConfig.value = data
                commonReady.value = true
                try {
                    if (!orderFrameToken) localStorage.setItem(COMMON_CACHE_KEY, JSON.stringify({
                        version: 1, scope: entry.scope, savedAt: entry.savedAt, data,
                    }))
                } catch { /* Quota or disabled storage must not fail a valid response. */ }
            }
            return data
        })
        .catch(error => {
            entry.error = error
            entry.verifiedAt = 0
            if (isCurrentCommon(entry)) {
                commonReady.value = false
                commonError.value = error
            }
            throw error
        })
        .finally(() => {
            entry.promise = null
            if (isCurrentCommon(entry)) commonLoading.value = false
            scheduleCommonRefresh()
        })
    entry.promise = promise
    return promise
}

function refreshCommon() {
    getProductCommon().catch(() => {})
}

export function syncProductCommonContext() {
    if (commonConsumers && commonContext().scope !== activeCommon?.scope) refreshCommon()
}

function commonVisibilityChanged() {
    if (document.visibilityState === 'hidden') {
        clearTimeout(commonTimer)
        commonTimer = null
    } else {
        refreshCommon()
    }
}

function commonStorageChanged(event) {
    if (event.key === null || ['jwt', 'lang', 'arco-locale'].includes(event.key)) refreshCommon()
}

export function retainProductCommon() {
    commonConsumers += 1
    if (commonConsumers === 1) {
        window.addEventListener('storage', commonStorageChanged)
        document.addEventListener('visibilitychange', commonVisibilityChanged)
        const watcherScope = effectScope(true)
        watcherScope.run(() => watch(i18n.global.locale, refreshCommon))
        stopCommonLocale = () => watcherScope.stop()
        refreshCommon()
    }
    let released = false
    return () => {
        if (released) return
        released = true
        commonConsumers -= 1
        if (commonConsumers) return
        clearTimeout(commonTimer)
        commonTimer = null
        window.removeEventListener('storage', commonStorageChanged)
        document.removeEventListener('visibilitychange', commonVisibilityChanged)
        stopCommonLocale?.()
        stopCommonLocale = null
    }
}

export function domainSuffix(hostId = 0, options = {}) {
    return request('/idcsmart_domain/domain_suffix', {
        ...options, params: { host_id: hostId },
    })
}

export function domainSearch(params, options = {}) {
    return request('/idcsmart_domain/check_domain', { ...options, params })
}

export function domainPrice(params, options = {}) {
    return request('/idcsmart_domain/get_price', { ...options, params })
}

export function domainWhois(params, options = {}) {
    return request('/idcsmart_domain/whois', { ...options, params, allowText: true })
}

export function domainBatch(params, options = {}) {
    return request('/idcsmart_domain/bulk_check', {
        timeout: 1000 * 60 * 20, ...options, params,
    })
}

export function domainSetting(options = {}) {
    return request('/idcsmart_domain/config', options)
}

export function getCart(options = {}) {
    return request('/cart', options)
}

export function addToCart(data, options = {}) {
    return request('/cart', {
        timeout: 1000 * 60 * 20, ...options, method: 'post', data,
    })
}

export function updateCart(data, options = {}) {
    return request(`/cart/${encodeURIComponent(data.position)}`, {
        ...options, method: 'put', data,
    })
}

export function deleteCart(params, options = {}) {
    return request(`/cart/${encodeURIComponent(params.position)}`, {
        ...options, method: 'delete',
    })
}

export function deleteCartBatch(params, options = {}) {
    return request('/cart/batch', { ...options, method: 'delete', params })
}

export function cartCheckout(data, options = {}) {
    return request('/cart/settle', { ...options, method: 'post', data })
}

export function brandList(params = {}, options = {}) {
    return request('/idcsmart_ssl/brand', { ...options, params })
}

export function sslProductList(params, options = {}) {
    return request('/idcsmart_ssl/product', { ...options, params })
}

export function calcPrice(data, options = {}) {
    return request(`/product/${encodeURIComponent(data.id)}/config_option`, {
        ...options, method: 'post', data,
    })
}
