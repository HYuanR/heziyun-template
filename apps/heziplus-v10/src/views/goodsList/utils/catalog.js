import i18n from '@/i18n/index.js'
import {
    decodeDescriptionText,
    renderJsonDescription,
    sanitizeProductHtml,
} from './product-description.js'
import {
    productGroupFirst,
    productGroupSecond,
    productGoods,
} from '/api/product.js'

function listResponse(data) {
    if (!Array.isArray(data.list))
        throw new Error(i18n.global.t('request.failed'))
    const count = Number(data.count)
    return {
        list: data.list,
        count: Number.isFinite(count) && count >= 0 ? count : data.list.length,
    }
}

export async function getFirstGroups(options = {}) {
    const result = listResponse(await productGroupFirst(options))
    return { ...result, list: result.list.map(normalizeGroup) }
}

export async function getSecondGroups(firstId, options = {}) {
    const result = listResponse(await productGroupSecond(firstId, options))
    return { ...result, list: result.list.map(normalizeGroup) }
}

export async function getProducts(
    { id = '', keywords = '', page = 1, limit = 12 } = {},
    options = {},
) {
    const result = listResponse(
        await productGoods({ id, keywords, page, limit }, options),
    )
    return { ...result, list: result.list.map(normalizeProduct) }
}

export function isOrdinaryGroup(group) {
    return !group?.type || group.type === 'normal'
}

function plainText(value) {
    return decodeDescriptionText(value).replace(/\s+/g, ' ').trim()
}

export function displayName(value) {
    return plainText(value)
        .replace(/（[^）]*）|\([^)]*\)/g, '')
        .replace(/\s+/g, ' ')
        .trim()
}

function normalizeGroup(group) {
    const originalName = plainText(group.name)
    const metadata = (originalName.match(/（[^（）]*）|\([^()]*\)/g) || [])
        .map(part => part.slice(1, -1).trim())
    return {
        ...group,
        name: displayName(originalName),
        countryName: (metadata[0] || '').replace(/^Hui-/i, '').trim(),
        navigationLabels: [...new Set((metadata[1] || '').split(/[,，、;；|]/).map(label => label.trim()).filter(Boolean))],
        navigationDescription: (metadata[2] || '').replace(/^Hui-/i, '').trim(),
    }
}

function descriptionBody(source) {
    const document = new DOMParser().parseFromString(source, 'text/html')
    document
        .querySelectorAll('script, style, template')
        .forEach((node) => node.remove())
    document.body
        .querySelectorAll('br')
        .forEach((node) => node.replaceWith('\n'))
    document.body
        .querySelectorAll('p, div, li, tr, h1, h2, h3, h4')
        .forEach((node) => node.append('\n'))
    return document.body.textContent.trim()
}

// Ordinary descriptions can contain the existing JsonHtmlplus array inside a full HTML document.
// Convert these records to the original theme's markup; ordinary HTML keeps its formatting.
export function parseDescription(description) {
    const source = Array.isArray(description)
        ? (description.length ? JSON.stringify(description) : '')
        : String(description ?? '').trim()
    const text = descriptionBody(source)
    const body = source
        .match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i)?.[1]
        ?.trim()
    let records = null
    for (const candidate of [source, body, text].filter(
        (value) => typeof value === 'string' && /^[\[{]/.test(value),
    )) {
        try {
            // The rich-text editor inserts nonbreaking spaces between JSON tokens.
            const json = candidate.replace(
                /"(?:[^"\\]|\\[\s\S])*"|\u00a0|&nbsp;|&#0*160;|&#x0*a0;/gi,
                (token) => token[0] === '"' ? token : ' ',
            )
            const parsed = JSON.parse(json)
            const rows = Array.isArray(parsed) ? parsed : [parsed]
            if (
                rows.length &&
                rows.every(
                    (row) =>
                        row && typeof row === 'object' && !Array.isArray(row),
                ) &&
                rows.some((row) =>
                    [
                        'toConfigure',
                        'topLabel',
                        'label',
                        'system',
                        'horizontalBar',
                    ].some((key) => key in row),
                )
            ) {
                records = rows
                break
            }
        } catch {
            // An ordinary HTML or plain text description is a valid fallback.
        }
    }
    if (!records)
        return {
            specs: [],
            labels: [],
            systems: [],
            note: '',
            text,
            html: sanitizeProductHtml(source),
        }

    const specs = []
    const labels = []
    const systems = []
    const notes = []
    for (const record of records) {
        const configuration = Array.isArray(record.toConfigure)
            ? record.toConfigure
            : []
        const topLabels = Array.isArray(record.topLabel) ? record.topLabel : []
        for (const item of configuration.length ? configuration : topLabels) {
            const label = plainText(item?.title)
            const value = plainText(item?.value ?? item?.text).replace(
                /^[：:]\s*/,
                '',
            )
            if (label && value)
                specs.push({ label, value, note: plainText(item?.label) })
        }
        for (const item of Array.isArray(record.label) ? record.label : []) {
            const title = plainText(item?.title)
            if (title && !labels.includes(title)) labels.push(title)
        }
        for (const item of Array.isArray(record.system) ? record.system : []) {
            const label = plainText(item?.title)
            const value = plainText(item?.value)
            if (label && value) systems.push({ label, value })
        }
        const note = plainText(record.horizontalBar)
        if (note && !notes.includes(note)) notes.push(note)
    }
    const html = renderJsonDescription(records)
    return {
        specs,
        labels,
        systems,
        note: notes.join(' · '),
        text: descriptionBody(html),
        html,
    }
}

function estimateDailyPrice(price, cycle) {
    if (
        price === undefined ||
        price === null ||
        price === '' ||
        !/^(月|月付|month|monthly)$/i.test(cycle)
    )
        return ''
    const amount = Number(price)
    // The displayed approximation uses the supplied monthly-price / 30 rule.
    return Number.isFinite(amount) && amount >= 0
        ? (amount / 30).toFixed(2)
        : ''
}

export function normalizeProduct(product) {
    const description = parseDescription(product.description)
    const cycle = plainText(product.cycle)
    const discounted =
        product.price_discounted !== undefined &&
        product.price_discounted !== null &&
        product.price_discounted !== ''
    const price = discounted ? product.price_discounted : product.price
    return {
        ...product,
        id: String(product.id ?? ''),
        name: displayName(product.name),
        price:
            price === undefined || price === null || price === ''
                ? ''
                : String(price),
        originalPrice:
            discounted &&
            Number(product.price_discounted) !== Number(product.price)
                ? String(product.price ?? '')
                : '',
        cycle,
        dailyPrice: estimateDailyPrice(price, cycle),
        promotions: Array.isArray(product.event_promotions)
            ? product.event_promotions.filter(promotion => promotion?.name)
            : [],
        soldOut:
            Number(product.stock_control) === 1 && Number(product.qty) <= 0,
        specs: description.specs,
        labels: description.labels,
        systems: description.systems,
        descriptionText: description.text,
        descriptionHtml: description.html,
        note: description.note,
    }
}

export function getOrderUrl(product, common = {}) {
    if (Number(common.custom_fields?.before_settle) === 1) return '/clientarea.html?view=account'
    return product?.id
        ? `/goods.html?id=${encodeURIComponent(product.id)}`
        : ''
}
