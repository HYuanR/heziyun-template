import { sanitizeDescriptionHtml } from '@/views/goodsList/utils/product-description.js'

const textStyles = new Set('color background-color text-decoration font-style font-weight font-size text-align white-space'.split(' '))

export function ticketFileUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return ''
    try {
        const url = new URL(value.trim(), location.origin)
        return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''
    } catch { return '' }
}

export function ticketAttachments(values) {
    if (!Array.isArray(values)) return []
    return values.flatMap(value => {
        const url = ticketFileUrl(typeof value === 'string' ? value : value?.url)
        if (!url) return []
        const path = new URL(url).pathname
        let filename = path.slice(path.lastIndexOf('/') + 1)
        try { filename = decodeURIComponent(filename) } catch { /* Preserve malformed server filenames as text. */ }
        const saveName = typeof value === 'object' && value.save_name || filename
        const name = typeof value === 'object' && value.name || filename.split('^').slice(1).join('^') || filename
        return [{ url, name, saveName, image: /\.(?:png|jpe?g|gif|webp|bmp|avif)$/i.test(name) }]
    })
}

export function ticketMessages(ticket) {
    const replies = Array.isArray(ticket?.replies) ? ticket.replies.slice() : []
    if (ticket && !replies.some(item => String(item.id) === '0')) {
        replies.push({ id: 0, content: ticket.content, content_format: ticket.content_format, attachment: ticket.attachment,
            create_time: ticket.create_time, type: 'Client', client_name: ticket.username })
    }
    return replies.sort((left, right) => Number(left.create_time || 0) - Number(right.create_time || 0) || Number(left.id || 0) - Number(right.id || 0))
}

export function ticketConversation(ticket) {
    const messages = ticketMessages(ticket).map(item => ({
        ...item, files: ticketAttachments(item.attachment), html: item.content_format === 'text' ? '' : ticketLegacyHtml(item.content),
    }))
    const byId = new Map()
    for (const item of messages) {
        const key = String(item.id)
        if (!byId.has(key)) byId.set(key, item)
    }
    // Only reuse previews within this response. A refresh may edit or delete a message.
    const previews = new Map()
    return messages.map(item => {
        if (!item.quote_reply_id) return item
        const linked = byId.get(String(item.quote_reply_id))
        const source = linked || item.quote_info
        if (!source || Number(source.is_deleted) === 1) return { ...item, quoted: null }
        if (!previews.has(source)) {
            const files = linked?.files || ticketAttachments(source.attachment)
            previews.set(source, {
                source, linked: Boolean(linked), text: ticketMessageText(source, linked?.html),
                fileNames: files.map(file => file.name),
            })
        }
        return { ...item, quoted: previews.get(source) }
    })
}

// Older editor documents may contain repeated entities and escaped document-level newlines.
export function normalizeTicketLegacy(value) {
    let html = String(value ?? '')
    const entities = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ' }
    for (let index = 0; index < 5; index++) {
        const decoded = html.replace(/&(lt|gt|amp|quot|apos|nbsp);/gi, (_, name) => entities[name.toLowerCase()])
        if (decoded === html) break
        html = decoded
    }
    if (/^\s*(?:<!doctype\s+html[^>]*>\s*(?:\\[rn]\s*)*|<html(?:\s|>))/i.test(html)) {
        html = html.replace(/\\r\\n|\\n|\\r/g, '\n').replace(/\\t/g, '\t').replace(/\\"/g, '"')
    }
    return html.replace(/<!doctype[^>]*>/gi, '').replace(/<head\b[^>]*>[\s\S]*?<\/head\s*>/gi, '').replace(/<\/?(?:html|body)\b[^>]*>/gi, '')
}

export function ticketLegacyHtml(value) {
    const clean = sanitizeDescriptionHtml(normalizeTicketLegacy(value))
    const parsed = new DOMParser().parseFromString(clean, 'text/html')
    for (const element of parsed.body.querySelectorAll('*')) {
        element.removeAttribute('class')
        const declarations = Array.from(element.style).filter(name => textStyles.has(name))
            .map(name => `${name}:${element.style.getPropertyValue(name)}`).join(';')
        if (declarations) element.setAttribute('style', declarations)
        else element.removeAttribute('style')
        if (element.tagName === 'A') {
            const source = element.getAttribute('href') || ''
            const url = /^(?:mailto|tel):/i.test(source) ? source : ticketFileUrl(source)
            if (url) {
                element.setAttribute('href', url)
                element.setAttribute('target', '_blank')
                element.setAttribute('rel', 'noopener noreferrer')
            } else element.removeAttribute('href')
        }
        if (element.tagName === 'IMG') {
            const source = element.getAttribute('src') || ''
            const safe = /^data:image\/(?:png|jpeg|gif|webp|avif);base64,[a-z\d+/=]+$/i.test(source) ? source : ticketFileUrl(source)
            if (safe) {
                element.setAttribute('src', safe)
                element.setAttribute('loading', 'lazy')
                element.setAttribute('referrerpolicy', 'no-referrer')
            } else element.remove()
        }
    }
    return parsed.body.innerHTML
}

export function ticketMessageText(item, sanitizedHtml) {
    if (!item) return ''
    if (item.content_format === 'text') return String(item.content ?? '')
    const parsed = new DOMParser().parseFromString(sanitizedHtml ?? ticketLegacyHtml(item.content), 'text/html')
    return parsed.body.textContent || ''
}
