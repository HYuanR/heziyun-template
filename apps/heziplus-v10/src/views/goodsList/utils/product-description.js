// JsonHtmlplus content follows the existing cart theme's two display variants.
// Convert configuration data to inert HTML before passing it to Vue's v-html.
export function decodeDescriptionText(value) {
    const decoder = document.createElement('textarea')
    return String(value ?? '').replace(
        /&(?:#\d+|#x[\da-f]+|[a-z][\da-z]*);/gi,
        (entity) => {
            decoder.innerHTML = entity
            return decoder.value
        },
    )
}

function escapeAttribute(value) {
    // Validated style and URL attributes must never be entity-decoded again.
    return String(value ?? '').replace(
        /[&<>"']/g,
        (character) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[character],
    )
}

function escapeHtml(value) {
    return escapeAttribute(decodeDescriptionText(value))
}

function contentUrl(value, image = false) {
    const source = String(value ?? '').trim()
    if (!source) return ''
    if (
        image &&
        /^data:image\/(?:png|jpeg|gif|webp|avif);base64,/i.test(source)
    )
        return source
    try {
        const protocol = new URL(source, window.location.href).protocol
        if (
            ['http:', 'https:'].includes(protocol) ||
            (!image && ['mailto:', 'tel:'].includes(protocol))
        )
            return source
    } catch {
        /* Invalid resource URLs are omitted. */
    }
    return ''
}

function color(value) {
    const source = String(value ?? '').trim()
    return source && CSS.supports('color', source) ? source : ''
}

function rows(value) {
    return Array.isArray(value)
        ? value.filter(
              (item) =>
                  item && typeof item === 'object' && !Array.isArray(item),
          )
        : []
}

export function renderJsonDescription(records) {
    return records
        .map((record) => {
            const theme = Number(record.theme) === 2 ? 2 : 1
            const blocks = []
            for (const label of rows(record.topLabel)) {
                const style = [
                    ['color', color(label.color)],
                    ['background-color', color(label.background)],
                    ['border-color', color(label.borderColor)],
                ]
                    .filter(([, value]) => value)
                    .map(([key, value]) => `${key}:${value}`)
                    .join(';')
                blocks.push(
                    `<div class="hz-product-top-label" style="${escapeAttribute(style)}"><strong style="font-weight:${Number(label.bold_title) === 1 ? 700 : 400}">${escapeHtml(label.title)}</strong><span style="font-weight:${Number(label.bold_text) === 1 ? 700 : 400}">${escapeHtml(label.text)}</span></div>`,
                )
            }
            const specifications = rows(record.toConfigure)
                .map((item) => {
                    const icon = contentUrl(decodeDescriptionText(item.title_icon), true)
                    const note =
                        theme === 2 && item.label
                            ? `<span class="hz-product-spec-note">${escapeHtml(item.label)}</span>`
                            : ''
                    return `<div class="hz-product-spec"><div class="hz-product-spec-title">${icon ? `<img src="${escapeAttribute(icon)}" alt="" loading="lazy">` : ''}<span>${escapeHtml(item.title)}</span></div><div class="hz-product-spec-value">${escapeHtml(item.value)}</div>${note}</div>`
                })
                .join('')
            if (specifications)
                blocks.push(
                    `<div class="hz-product-specs">${specifications}</div>`,
                )
            if (theme === 2) {
                const tags = rows(record.label)
                    .map((item) => `<span>${escapeHtml(item.title)}</span>`)
                    .join('')
                if (tags)
                    blocks.push(`<div class="hz-product-tags">${tags}</div>`)
            } else {
                const systems = rows(record.system)
                    .map(
                        (item) =>
                            `<div><span>${escapeHtml(item.title)}</span><span>${escapeHtml(item.value)}</span></div>`,
                    )
                    .join('')
                if (systems)
                    blocks.push(
                        `<div class="hz-product-systems">${systems}</div>`,
                    )
                if (record.horizontalBar)
                    blocks.push(
                        `<div class="hz-product-statement">${escapeHtml(record.horizontalBar)}</div>`,
                    )
            }
            const recommendation = contentUrl(decodeDescriptionText(record.recommend_img), true)
            if (Number(record.recommend) === 1 && recommendation) {
                const angle = Math.max(
                    -180,
                    Math.min(180, Number(record.recommend_rotate) || 0),
                )
                blocks.push(
                    `<div class="hz-product-recommendation" style="transform:rotate(${angle}deg)"><img src="${escapeAttribute(recommendation)}" alt="" loading="lazy"></div>`,
                )
            }
            return blocks.length
                ? `<div class="hz-product-description hz-product-description--theme-${theme}">${blocks.join('')}</div>`
                : ''
        })
        .join('')
}

const allowedTags = new Set(
    'div p span br hr h1 h2 h3 h4 h5 h6 blockquote ul ol li dl dt dd strong b em i u s del small sup sub mark pre code table thead tbody tfoot tr th td colgroup col caption img a figure figcaption font'.split(
        ' ',
    ),
)
const allowedAttributes = new Set(
    'class title alt width height colspan rowspan scope align color size face'.split(
        ' ',
    ),
)
const productTags = new Set([...allowedTags, 'main', 'section', 'article', 'header', 'footer', 'aside'])
const allowedStyles =
    'color background-color font-size font-weight font-family font-style line-height letter-spacing text-align text-decoration text-transform white-space word-break overflow-wrap vertical-align margin margin-top margin-right margin-bottom margin-left padding padding-top padding-right padding-bottom padding-left border border-width border-style border-color border-top border-right border-bottom border-left border-radius width height max-width max-height display gap align-items justify-content flex-wrap grid-template-columns'.split(
        ' ',
    )

const productStyles = [...allowedStyles, ...'flex flex-grow flex-shrink flex-basis flex-direction align-self row-gap column-gap grid-template-rows min-width min-height overflow overflow-x overflow-y text-overflow object-fit box-sizing box-shadow list-style-type border-collapse border-spacing font-variant-numeric'.split(' ')]

function declarationsFor(style, properties) {
    const product = properties === productStyles
    const names = product ? properties.concat(Array.from(style).filter(name => /^--[\w-]+$/.test(name))) : properties
    return names.flatMap(property => {
        let source = property
        // CSSOM leaves background-color empty for a shorthand containing var().
        if (product && property === 'background-color' && !style.getPropertyValue(property) &&
            CSS.supports('color', style.getPropertyValue('background'))) source = 'background'
        const value = style.getPropertyValue(source).trim()
        if (!value || /url\s*\(|expression\s*\(|@import|javascript:|[<>\\]/i.test(value)) return []
        if (property.startsWith('--') && (!/^[\w\s#.,()%/+*-]+$/.test(value) ||
            !(CSS.supports('color', value) || CSS.supports('margin', value)))) return []
        const important = product && style.getPropertyPriority(source)
        return [`${property}:${value}${important ? ' !important' : ''}`]
    }).join(';')
}

let descriptionId = 0
function scopedProductCss(parsed, scope) {
    // Parse without a browsing context. Only local style rules and presentation properties are copied.
    const inert = document.implementation.createHTMLDocument('')
    function withMedia(media, css) {
        if (!media || !css) return css
        return /^[\w\s():.,/-]+$/.test(media) ? `@media ${media}{${css}}` : ''
    }
    function copyRules(sheet) {
        const rules = []
        for (const rule of sheet?.cssRules || []) {
            if (rule.type === CSSRule.MEDIA_RULE) {
                rules.push(withMedia(rule.conditionText, copyRules(rule)))
                continue
            }
            if (rule.type !== CSSRule.STYLE_RULE || !/^[\w\s.*#,>:-]+$/.test(rule.selectorText)) continue
            const selectors = rule.selectorText.split(',').map(part => {
                const local = part.trim().replace(/^(?:html(?:\s*>\s*|\s+))?(?:html|body|:root)(?=$|[\s.>#:])/i, '[data-description-body]')
                    .replace(/#([\w-]+)/g, '[data-description-id="$1"]')
                return `${scope} ${local}`
            })
            const declarations = declarationsFor(rule.style, productStyles)
            if (declarations) rules.push(`${selectors.join(',')}{${declarations}}`)
        }
        return rules.join('\n')
    }
    return [...parsed.querySelectorAll('style')].map(block => {
        const sheet = inert.head.appendChild(block.cloneNode(true)).sheet
        return withMedia(block.media, copyRules(sheet))
    }).join('\n').trim()
}

export function sanitizeProductHtml(source) {
    return sanitizeDescriptionHtml(source, undefined, true)
}

export function sanitizeDescriptionHtml(source, mapLink, product = false) {
    const parsed = new DOMParser().parseFromString(
        String(source ?? ''),
        'text/html',
    )
    const scope = product && parsed.querySelector('style') ? `hz-description-${++descriptionId}` : ''
    const css = scope && scopedProductCss(parsed, `div[data-product-style="${scope}"]`)
    parsed
        .querySelectorAll(
            'script,style,link,meta,base,iframe,object,embed,template,form,input,button,textarea,select,svg,math',
        )
        .forEach((node) => node.remove())
    for (const element of [...parsed.body.querySelectorAll('*')]) {
        const tag = element.tagName.toLowerCase()
        if (!(product ? productTags : allowedTags).has(tag)) {
            element.replaceWith(...element.childNodes)
            continue
        }
        const declarations = declarationsFor(element.style, product ? productStyles : allowedStyles)
        const originalId = element.id
        for (const attribute of [...element.attributes]) {
            const name = attribute.name.toLowerCase()
            if (allowedAttributes.has(name)) continue
            if (
                (name === 'href' && tag === 'a') ||
                (name === 'src' && tag === 'img')
            ) {
                const mappedValue = name === 'href' && mapLink ? mapLink(attribute.value) : attribute.value
                const value = contentUrl(mappedValue, tag === 'img')
                if (value) element.setAttribute(name, value)
                else element.removeAttribute(name)
            } else if (
                name === 'target' &&
                tag === 'a' &&
                ['_blank', '_self'].includes(attribute.value)
            ) {
                continue
            } else {
                element.removeAttribute(name)
            }
        }
        if (declarations) element.setAttribute('style', declarations)
        if (css && originalId) element.setAttribute('data-description-id', originalId)
        if (element.getAttribute('target') === '_blank')
            element.setAttribute('rel', 'noopener noreferrer')
    }
    const html = parsed.body.innerHTML.trim()
    if (!product || !html) return html
    const bodyStyle = parsed.body.hasAttribute('style') && declarationsFor(parsed.body.style, productStyles)
    if (!css && !bodyStyle && !parsed.body.className) return html
    const body = parsed.createElement('div')
    if (bodyStyle) body.setAttribute('style', bodyStyle)
    if (parsed.body.className) body.className = parsed.body.className
    body.append(...parsed.body.childNodes)
    if (!css) return body.outerHTML
    // Keep the original body's classes inside the scope so its own selectors also match.
    body.dataset.descriptionBody = ''
    if (parsed.body.id) body.dataset.descriptionId = parsed.body.id
    const wrapper = parsed.createElement('div')
    wrapper.dataset.productStyle = scope
    wrapper.appendChild(parsed.createElement('style')).textContent = css
    wrapper.appendChild(body)
    return wrapper.outerHTML
}
