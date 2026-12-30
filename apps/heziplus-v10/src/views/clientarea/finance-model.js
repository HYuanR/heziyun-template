export function safeFinanceUrl(value) {
    if (!value || typeof value !== 'string') return ''
    try { const url = new URL(value, location.origin); return ['http:', 'https:'].includes(url.protocol) ? url.href : '' } catch { return '' }
}
export function orderNames(row) { return Array.isArray(row.product_names) ? row.product_names.join('、') : row.product_name || row.description || '—' }
export function validFinanceId(value) { return /^[1-9]\d*$/.test(String(value || '')) }
export function financeProofFiles(values) {
    if (!Array.isArray(values)) return []
    return values.flatMap(value => {
        const url = safeFinanceUrl(typeof value === 'string' ? value : value?.url || value?.image_url)
        if (!url) return []
        let filename = new URL(url).pathname.split('/').pop() || url
        try { filename = decodeURIComponent(filename) } catch { /* Keep a malformed server filename readable. */ }
        return [{ url, name: typeof value === 'object' && (value.name || value.save_name) || filename }]
    })
}
export function rechargeReward(offer, amount, limit) {
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) return null
    const maximum = limit === null || limit === undefined || limit === '' ? Infinity : Number(limit)
    const cap = award => Math.min(Math.max(0, Number(award) || 0), Number.isFinite(maximum) ? Math.max(0, maximum) : Infinity)
    if (offer.type === 'proportion') {
        const minimum = Number(offer.recharge_min) || 0
        const proportion = Number(offer.recharge_proportion) * .01 || 0
        return value >= minimum ? { award: cap(value * proportion) } : { award: 0, gap: minimum - value, nextAward: cap(minimum * proportion) }
    }
    if (offer.type !== 'gradient' || !Array.isArray(offer.return)) return null
    // Preserve stable-sort ties: the last eligible tier and the first higher tier win.
    let current, next
    for (const step of offer.return) {
        const threshold = Number(step.amount)
        if (!Number.isFinite(threshold)) continue
        if (threshold <= value) {
            if (!current || threshold >= Number(current.amount)) current = step
        } else if (!next || threshold < Number(next.amount)) next = step
    }
    if (!current && !next) return null
    return { award: cap(current?.award), ...(next ? { gap: Number(next.amount) - value, nextAward: cap(next.award) } : {}) }
}
export function withdrawalError(form, rule, available, bank, accountFields = true) {
    if (!rule.method?.some(method => String(method.id) === String(form.method_id))) return 'methodRequired'
    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0 || !/^\d+(\.\d{1,2})?$/.test(String(form.amount))) return 'amountRequired'
    if (Number(form.amount) > Number(available)) return 'insufficientBalance'
    if (Number(rule.min) > 0 && Number(form.amount) < Number(rule.min)) return 'belowMinimum'
    if (Number(rule.max) > 0 && Number(form.amount) > Number(rule.max)) return 'aboveMaximum'
    if (accountFields && bank && !form.card_number.trim()) return 'cardRequired'
    return ''
}
export function withdrawalAccountFields(method, value) { return Boolean(method && !method.no_account && Number(value) !== 0) }
export function voucherDetails(row) {
    return {
        products: (row.product || []).map(product => product.name).join('、'),
        requiredProducts: (row.product_need || []).map(product => product.name).join('、'),
        hosts: (row.host_ids || []).join('、'),
        cycles: (row.cycle || []).map(cycle => cycle.name || cycle).join('、'),
    }
}
function localeFormatter(Formatter, options) {
    const formats = new Map()
    return (value, locale) => {
        if (!formats.has(locale)) formats.set(locale, new Formatter(locale, options))
        return formats.get(locale).format(value)
    }
}
const formatAmount = localeFormatter(Intl.NumberFormat, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const dateOptions = { year: 'numeric', month: '2-digit', day: '2-digit' }
const formatDate = localeFormatter(Intl.DateTimeFormat, dateOptions)
const formatDateTime = localeFormatter(Intl.DateTimeFormat, { ...dateOptions, hour: '2-digit', minute: '2-digit' })

export function financeMoney(value, currency, locale = 'zh-CN') {
    if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return '—'
    return `${currency || ''}${formatAmount(Number(value), locale)}`
}
export function financeTime(value, locale = 'zh-CN', dateOnly = false) {
    if (!Number(value)) return '—'
    const date = new Date(Number(value) * 1000)
    if (Number.isNaN(date.getTime())) return '—'
    return dateOnly ? formatDate(date, locale) : formatDateTime(date, locale)
}
export function orderChargeRows(items) {
    const rows = []
    for (const item of Array.isArray(items) ? items : []) {
        const parts = item.charge_parts
        if (!Array.isArray(parts) || !parts.length || !parts.every(part => part?.label && part.amount != null && part.amount !== '' && Number.isFinite(Number(part.amount)))) {
            rows.push(item)
            continue
        }
        rows.push({ ...item, split: true })
        parts.forEach((part, index) => rows.push({
            id: `${item.id}-${part.code || index}`, description: part.label, amount: part.amount,
        }))
    }
    return rows
}

