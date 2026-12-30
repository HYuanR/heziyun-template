import axios from 'axios'
import i18n from '@/i18n/index.js'

const client = axios.create({ baseURL: '/console/v1', timeout: 20000, withCredentials: true })
const pendingReads = new Map()
const maintenanceMessages = new Set(['维护中...', '維護中...', 'under maintenance...'])

export const clientSessionExpiredEvent = 'clientarea:session-expired'

export function readClientToken() {
    try { return localStorage.getItem('jwt') || '' } catch { return '' }
}

function requestErrorStatus(body, httpStatus, token) {
    const status = Number(body?.status) || httpStatus
    if (status === 401 && maintenanceMessages.has(body?.msg)) {
        window.dispatchEvent(new Event('heziplus:maintenance-check'))
        return 503
    }
    // An older request must never invalidate a session that has since changed.
    if (status === 401 && token && token === readClientToken()) window.dispatchEvent(new Event(clientSessionExpiredEvent))
    return status
}

export async function clientRequest(path, options = {}) {
    const jwt = readClientToken()
    const language = { 'zh-CN': 'zh-cn', 'en-US': 'en-us', 'zh-HK': 'zh-hk' }[i18n.global.locale.value] || 'zh-cn'
    if (['/account', '/menu'].includes(path) && Object.keys(options).every(key => key === 'signal')) {
        return sharedRead(path, options.signal, jwt, language)
    }
    if ((options.method || 'get').toLowerCase() === 'get') return send(path, options, jwt, language)
    // A read after a mutation must not join a request started before it.
    pendingReads.clear()
    try {
        return await send(path, options, jwt, language)
    } finally {
        pendingReads.clear()
    }
}

async function sharedRead(path, signal, jwt, language) {
    if (signal?.aborted) throw new axios.CanceledError()
    const key = JSON.stringify([path, jwt, language])
    let entry = pendingReads.get(key)
    if (!entry) {
        const controller = new AbortController()
        entry = { controller, readers: 0, promise: send(path, { signal: controller.signal }, jwt, language) }
        pendingReads.set(key, entry)
        const clear = () => { if (pendingReads.get(key) === entry) pendingReads.delete(key) }
        entry.promise.then(clear, clear)
    }
    entry.readers++
    let cancel
    try {
        const data = await new Promise((resolve, reject) => {
            cancel = () => {
                if (--entry.readers === 0) {
                    if (pendingReads.get(key) === entry) pendingReads.delete(key)
                    entry.controller.abort()
                }
                reject(new axios.CanceledError())
            }
            signal?.addEventListener('abort', cancel, { once: true })
            entry.promise.then(resolve, reject)
        })
        // Both endpoints return JSON. Page-local edits must not affect other readers.
        return JSON.parse(JSON.stringify(data))
    } finally {
        signal?.removeEventListener('abort', cancel)
    }
}

async function send(path, { rawBody = false, expectedEndpoint, ...config }, jwt, language) {
    let response
    try {
        response = await client.request({ url: path, method: 'get', ...config, headers: { language, ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}), ...config.headers } })
    } catch (cause) {
        cause.body = cause.data = cause.response?.data || {}
        if (cause.data?.msg) cause.message = cause.data.msg
        cause.status = requestErrorStatus(cause.data, cause.response?.status, jwt)
        throw cause
    }
    if (expectedEndpoint && response.request?.responseURL !== new URL(expectedEndpoint, location.origin).href) {
        throw new Error(i18n.global.t('request.failed'))
    }
    if (config.responseType === 'blob' && !String(response.headers['content-type']).includes('json')) return response.data
    const body = config.responseType === 'blob' ? JSON.parse(await response.data.text()) : response.data
    if (Number(body?.status) !== 200) {
        const error = new Error(body?.msg || body?.message || i18n.global.t('request.failed'))
        error.body = error.data = body
        error.status = requestErrorStatus(body, response.status, jwt)
        throw error
    }
    return rawBody ? body : body.data ?? body
}
