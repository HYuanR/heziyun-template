// Older Hezi cart templates request each card's promotions immediately after
// reading a page of products. 10.7.5 includes those same lists in the response.
export function useListedPromotions(doc) {
    const frame = doc.defaultView
    if (!Array.from(doc.scripts).some(script => {
        if (!script.src) return false
        const url = new URL(script.src, doc.baseURI)
        return url.origin === location.origin && /^\/cart\/template\/pc\/Hezi(?:Plus)?\/api\/goodsList\.js$/.test(url.pathname)
    })) return
    const readProducts = frame.productGoods
    const readPromotion = frame.eventPromotion
    if (typeof readProducts !== 'function' || typeof readPromotion !== 'function') return

    const listed = new Map()
    frame.productGoods = async function (...args) {
        const response = await readProducts.apply(this, args)
        const rows = response.data?.data?.list
        if (Array.isArray(rows)) {
            for (const row of rows) {
                if (Array.isArray(row.event_promotions)) listed.set(String(row.id), row.event_promotions)
            }
            // The legacy list consumes the batch in its next promise callback.
            frame.setTimeout(() => {
                for (const row of rows) {
                    if (listed.get(String(row.id)) === row.event_promotions) listed.delete(String(row.id))
                }
            }, 0)
        }
        return response
    }
    frame.eventPromotion = function (params) {
        const id = String(params?.id)
        if (params?.id != null && Object.keys(params).length === 1 && listed.has(id)) {
            return Promise.resolve({ data: { status: 200, list: listed.get(id) } })
        }
        return readPromotion.apply(this, arguments)
    }
}
