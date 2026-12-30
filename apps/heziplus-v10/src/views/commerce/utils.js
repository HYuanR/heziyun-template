import { fromEntries } from '../../utils/compat.js'
import { syncLegacyCheckoutOwner } from './checkout-storage.js'

export function readSession(key, fallback = null) {
    if (!syncLegacyCheckoutOwner()) return fallback
    try { return JSON.parse(sessionStorage.getItem(key)) ?? fallback } catch { return fallback }
}

export function writeSession(key, value) {
    if (!syncLegacyCheckoutOwner()) return false
    try {
        const saved = JSON.stringify(value)
        sessionStorage.setItem(key, saved)
        return sessionStorage.getItem(key) === saved
    } catch { return false }
}

export function formatMoney(value) {
    return value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value))
        ? Number(value).toFixed(2) : '—'
}

export function safeLink(value) {
    try {
        const url = new URL(value, window.location.origin)
        return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
    } catch { return '' }
}

export function sameCartItem(left, right) {
    const ordered = value => Array.isArray(value) ? value.map(ordered)
        : value && typeof value === 'object' ? fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])])) : value
    const identity = item => item && ordered({
        product_id: String(item.product_id ?? item.id ?? ''), qty: Number(item.qty),
        config_options: item.config_options || {}, customfield: item.customfield || {}, self_defined_field: item.self_defined_field || {},
    })
    return Boolean(left && right) && JSON.stringify(identity(left)) === JSON.stringify(identity(right))
}

export function quotePreviews(quote) {
    return [
        ...(Array.isArray(quote?.preview) ? quote.preview : []),
        ...(Array.isArray(quote?.other?.son_previews) ? quote.other.son_previews.flat() : []),
        ...(Array.isArray(quote?.sub_host) ? quote.sub_host.flatMap(host => Array.isArray(host?.preview) ? host.preview : []) : []),
    ]
}
