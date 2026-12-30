export function paymentUrl(value, base, image = false) {
    if (typeof value !== 'string' || !value.trim()) return ''
    if (image && /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z\d+/=\s]+$/i.test(value)) return value
    try {
        const url = new URL(value, base)
        return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''
    } catch {
        return ''
    }
}

// Gateway markup is data: retain instructions and payment fields without running gateway scripts.
export function readPaymentResponse(data, base, Parser = DOMParser) {
    const html = typeof data === 'string' ? data : String(data?.html || '')
    const doc = new Parser().parseFromString(html, 'text/html')
    const payload = typeof data === 'object' && data ? data : {}
    const image = [...doc.querySelectorAll('img')].map(node => paymentUrl(node.getAttribute('src'), base, true)).find(Boolean) || ''
    const directQr = [payload.qr_code, payload.code_url, payload.qr_url, payload.qrcode].find(value => typeof value === 'string' && value.trim()) || ''
    const formNode = doc.querySelector('form[action]')
    const action = paymentUrl(formNode?.getAttribute('action'), base)
    const form = action ? {
        action,
        method: formNode.getAttribute('method')?.toLowerCase() === 'post' ? 'post' : 'get',
        fields: [...formNode.querySelectorAll('input[name]')]
            .filter(node => node.getAttribute('type')?.toLowerCase() === 'hidden')
            .map(node => ({ name: node.getAttribute('name'), value: node.getAttribute('value') || '' })),
    } : null
    let link = [payload.url, payload.pay_url, payload.payment_url, payload.redirect_url,
        doc.querySelector('a[href]')?.getAttribute('href'), doc.querySelector('iframe[src]')?.getAttribute('src')]
        .map(value => paymentUrl(value, base)).find(Boolean) || ''
    if (!link) {
        const redirect = html.match(/(?:window\.|top\.)?location(?:\.href)?\s*=\s*(['"])(https?:\/\/[^'"<>\s]+)\1/)
        link = paymentUrl(redirect?.[2], base)
    }
    const allowed = new Set(['P', 'BR', 'DIV', 'SPAN', 'STRONG', 'B', 'EM', 'I', 'UL', 'OL', 'LI', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'H2', 'H3', 'H4', 'HR', 'A', 'IMG'])
    const blocked = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON', 'SVG', 'MATH', 'META', 'LINK', 'BASE'])
    function sanitize(node) {
        if (node.nodeType === 3) return doc.createTextNode(node.textContent)
        if (node.nodeType !== 1 || blocked.has(node.tagName)) return doc.createDocumentFragment()
        const clean = allowed.has(node.tagName) ? doc.createElement(node.tagName.toLowerCase()) : doc.createDocumentFragment()
        if (node.tagName === 'A') {
            const href = paymentUrl(node.getAttribute('href'), base)
            if (href) {
                clean.setAttribute('href', href)
                clean.setAttribute('target', '_blank')
                clean.setAttribute('rel', 'noopener noreferrer')
            }
        }
        if (node.tagName === 'IMG') {
            const src = paymentUrl(node.getAttribute('src'), base, true)
            if (!src) return doc.createDocumentFragment()
            clean.setAttribute('src', src)
            clean.setAttribute('alt', node.getAttribute('alt') || '')
            clean.setAttribute('referrerpolicy', 'no-referrer')
        }
        for (const child of node.childNodes) clean.append(sanitize(child))
        return clean
    }
    const instructions = doc.createElement('div')
    for (const child of doc.body.childNodes) instructions.append(sanitize(child))
    return { image, qr: directQr, form, link, instructions: instructions.innerHTML }
}
