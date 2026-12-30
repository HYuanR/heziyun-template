export function suffixKey(value) {
    return String(value || '').trim().toLowerCase().replace(/^\./, '')
}
export function availableSuffixes(entries, actual) {
    const live = new Map(actual.map(item => [suffixKey(item.suffix), item]))
    const options = []
    for (const entry of entries || []) {
        const key = suffixKey(entry.suffix)
        if (!key || !live.has(key)) continue
        options.push({ ...entry, suffix: live.get(key).suffix })
        live.delete(key)
    }
    return options
}

export function uniqueDomains(input) {
    return [...new Set(input.split(/[\r\n,]+/).map(value => value.trim().toLowerCase()).filter(Boolean))]
}

export function resultGroup(row, inCart) {
    if (inCart) return 'inCart'
    if (Number(row.avail) === 0) return 'taken'
    if (Number(row.avail) !== 1 || row.priceError || (!row.priceLoading && !row.prices?.length)) return 'failed'
    return 'available'
}
