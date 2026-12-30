import { sanitizeDescriptionHtml } from '@/views/goodsList/utils/product-description.js'

const markerPattern = /（([a-zA-Z][\w-]*)-([^（）]*(?:（[^（）]*）)*[^（）]*)）|\(([a-zA-Z][\w-]*)-([^()]*(?:\([^()]*\))*[^()]*)\)/g
const bannerStyles = new Set(['blue', 'blueGradient', 'blueLabel', 'deepBlue', 'hot', 'orange', 'redGradient'])

export function mapBannerMarkers(text, render) {
    return text.replace(markerPattern, (match, chPrefix, chContent, enPrefix, enContent) => {
        const prefix = chPrefix || enPrefix
        const content = chContent || enContent
        return prefix && content ? render(prefix, mapBannerMarkers(content, render), match) : match
    })
}

export function bannerRichText(value) {
    const html = mapBannerMarkers(String(value ?? ''), (prefix, content, original) => (
        bannerStyles.has(prefix) ? `<span class="Heziyun-${prefix}">${content}</span>` : original
    ))
    return sanitizeDescriptionHtml(html)
}

export function bannerPlainText(value) {
    const markup = document.createElement('template')
    markup.innerHTML = String(value ?? '')
    markup.content.querySelectorAll('script, style, template, noscript').forEach(node => node.remove())
    markup.content.querySelectorAll('br, div, p, li').forEach(node => node.after('\n'))
    const copy = mapBannerMarkers(markup.content.textContent, (prefix, content, original) => (
        bannerStyles.has(prefix) ? content : original
    ))
    return copy.replace(/[^\S\n]+/g, ' ').replace(/ *\n+ */g, '\n').trim()
}
