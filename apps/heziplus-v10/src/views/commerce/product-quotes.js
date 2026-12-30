export function hasPromotion(item) {
    return Boolean(item.customfield?.promo_code || item.customfield?.event_promotion)
}

function quoteParams(item) {
    return {
        qty: Number(item.qty),
        config_options: {
            ...item.config_options,
            promo_code: item.customfield?.promo_code,
            event_promotion: item.customfield?.event_promotion,
        },
    }
}

// Only rows sharing a checkout may share a quota. Match by row, never by product ID.
export function createQuoteReader(items, single, batch, signal) {
    const promoted = items.filter(hasPromotion)
    let pending
    async function loadBatch() {
        const products = promoted.map(item => ({ product_id: item.product_id, ...quoteParams(item) }))
        try {
            const result = await batch(products, { signal })
            if (!Array.isArray(result?.list) || result.list.length !== products.length) throw new Error()
            return result.list
        } catch (error) {
            // Only legacy servers lacking the route may fall back to per-item pricing.
            if ([404, 405].includes(error.response?.status) && !error.response?.data?.status) return null
            throw error
        }
    }
    return async item => {
        if (promoted.length > 1 && hasPromotion(item)) {
            const rows = await (pending ||= loadBatch())
            if (rows) {
                const row = rows[promoted.indexOf(item)]
                if (Number(row?.status) !== 200) throw new Error(row?.msg || row?.message || '')
                return row.data
            }
        }
        return single({ id: item.product_id, ...quoteParams(item) }, { signal })
    }
}
