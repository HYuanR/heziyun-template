export function imageUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return ''
    if (/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z\d+/=]+$/i.test(value)) return value
    try {
        const url = new URL(value.trim(), location.origin)
        return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''
    } catch { return '' }
}
