import { parseDescription } from '../goodsList/utils/catalog.js'
import { sanitizeDescriptionHtml, sanitizeProductHtml } from '../goodsList/utils/product-description.js'

function descriptionHtml(description) {
    if (!description || (Array.isArray(description) && !description.length)) return ''
    return parseDescription(typeof description === 'string' ? description : JSON.stringify(description)).html
}

function previewContainer(source) {
    if (typeof source !== 'string') return source
    const text = source.trim()
    const candidates = [text]
    if (text.startsWith('<') && /[\[{]/.test(text)) {
        const body = text.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i)?.[1]
        if (body) candidates.push(body.trim())
        candidates.push(new DOMParser().parseFromString(text, 'text/html').body.textContent.trim())
    }
    for (const candidate of candidates) {
        if (!/^[\[{]/.test(candidate)) continue
        try { return JSON.parse(candidate) } catch { /* Keep ordinary text or HTML. */ }
    }
    return text
}

function previewValue(value) {
    if (Array.isArray(value)) return value.map(previewValue).filter(Boolean).join('<br>')
    return typeof value === 'string' || typeof value === 'number' ? sanitizeDescriptionHtml(value) : ''
}

function listValues(value) {
    if (Array.isArray(value)) return value
    if (value && typeof value === 'object' && Object.keys(value).every(key => /^\d+$/.test(key))) return Object.values(value)
    return null
}

export function cartPreviewRows(quote) {
    const rows = []
    function add(source, standalone = true) {
        const value = previewContainer(source)
        const entries = listValues(value)
        if (entries) {
            entries.forEach(entry => add(entry, false))
            return
        }
        if (value && typeof value === 'object') {
            const name = typeof value.name === 'string' ? value.name : ''
            const html = previewValue(value.value ?? value.html)
            if (name || html) rows.push({ name, html, price: value.price })
            else if (['toConfigure', 'topLabel', 'label', 'system', 'horizontalBar'].some(key => key in value)) {
                rows.push({ html: descriptionHtml(value) })
            }
            return
        }
        const rich = standalone && typeof value === 'string'
        const html = rich ? sanitizeProductHtml(value) : previewValue(value)
        if (html) rows.push({ html, rich })
    }
    add(quote?.preview)
    add(quote?.other?.son_previews)
    for (const child of listValues(previewContainer(quote?.sub_host)) || []) add(child?.preview)
    return rows
}

export function cartRows(list) {
    if (!Array.isArray(list)) throw new Error('Invalid cart response')
    // Positions belong to the unfiltered server cart, including domain products.
    return list.map((item, position) => ({
        ...item,
        position,
        customfield: item.customfield || {},
        quote: null,
        quoteError: '',
        preview: [],
        promoInput: item.customfield?.promo_code || '',
        promotions: [],
        promotionError: '',
    })).filter(item => Number(item.customfield.is_domain) !== 1)
}

export function stockLimit(item) {
    return Number(item.stock_control) === 1
        ? Math.max(0, Math.floor(Number(item.stock_qty) || 0)) : 99999
}

export function validQuantity(item, quantity) {
    return Number.isInteger(Number(quantity)) && Number(quantity) >= 1 && Number(quantity) <= stockLimit(item)
}

export function boundQuantitiesMatch(items) {
    return items.every(item => {
        const related = item.customfield?.product_related_limit?.related
        if (!Array.isArray(related) || !related.length) return true
        const ids = related.map(String)
        const relatedCount = items.filter(row => ids.includes(String(row.product_id)))
            .reduce((sum, row) => sum + Number(row.qty), 0)
        const productCount = items.filter(row => String(row.product_id) === String(item.product_id))
            .reduce((sum, row) => sum + Number(row.qty), 0)
        return relatedCount === productCount
    })
}

function declaredAddons(source) {
    const value = source.querySelector('#addons_js')?.getAttribute('addons_js')
    if (!value) return null
    const addons = JSON.parse(value)
    if (!Array.isArray(addons)) throw new Error('Invalid addon metadata')
    return addons.map(item => item.name)
}

export async function loadCartAddons(signal) {
    const local = declaredAddons(document)
    if (local) return local
    const controller = new AbortController()
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    const timeout = setTimeout(abort, 15000)
    try {
        const response = await fetch('/cart/shoppingCar.htm', {
            credentials: 'same-origin', signal: controller.signal,
        })
        if (!response.ok) throw new Error('Addon metadata unavailable')
        // Only inspect JSON metadata; never run the legacy theme's scripts.
        const source = new DOMParser().parseFromString(await response.text(), 'text/html')
        const addons = declaredAddons(source)
        if (!addons) throw new Error('Addon metadata unavailable')
        return addons
    } finally {
        clearTimeout(timeout)
        signal?.removeEventListener('abort', abort)
    }
}
