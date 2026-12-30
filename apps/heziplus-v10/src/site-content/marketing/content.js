import { safeSiteUrl } from '@/site-content/useSiteSection.js'

import { catalogHref } from '@/views/clientarea/routes.js'

export function categoryHref(row) {
    return /^\d+$/.test(row?.category) && /^\d+$/.test(row?.categoryParent)
        ? catalogHref({ fpg_id: row.categoryParent, spg_id: row.category }) : ''
}

export function itemHref(item) {
    const direct = safeSiteUrl(item?.url) || safeSiteUrl(item?.article)
    return direct
}

export function heroStyle(page) {
    const image = safeSiteUrl(page?.banner)
    return image ? { backgroundImage: 'url(' + JSON.stringify(image) + ')' } : undefined
}
