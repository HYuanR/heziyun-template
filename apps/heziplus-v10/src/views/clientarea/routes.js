export const CLIENT_ENTRY = '/clientarea.html'
export const publicViews = new Set(['login', 'regist', 'forget', 'oauth', 'agreement', 'newsView', 'cart', '404', 'NotFound', 'networkErro', 'noPermissions'])
export const migratedViews = new Set(['home', 'account', 'finance', 'orderDetail', 'withdrawal', 'transfer', 'plugin', 'ticket', 'ticketCreate', 'ticketDetail', 'productList', 'product_list', 'product', 'productdetail', 'crossModule', 'security', 'security_group', 'security_ssh', 'security_log', 'group_rules', ...publicViews])
export const authViews = new Set(['login', 'regist', 'forget', 'oauth'])
export const commerceEntryPaths = new Set(['/goodsList.html', '/goods.html', '/shoppingCar.html', '/settlement.html'])
export const migratedPages = { views: [...migratedViews], commerce: [...commerceEntryPaths] }
export const productListViews = new Set(['productList', 'crossModule', 'product'])

let handleNavigation

export function registerClientNavigation(handler) {
    handleNavigation = handler
    return () => { if (handleNavigation === handler) handleNavigation = undefined }
}

export function navigateClient(value, { replace = false } = {}) {
    const destination = new URL(value, location.href)
    if (handleNavigation?.(destination, replace)) return
    if (replace) location.replace(destination.href)
    else location.assign(destination.href)
}

export function clientHref(view = 'home', params = {}) {
    const query = new URLSearchParams({ view: migratedViews.has(view) ? view : 'NotFound' })
    for (const [key, value] of Object.entries(params)) if (key !== 'view' && value !== undefined && value !== null && value !== '') query.set(key, String(value))
    return `${CLIENT_ENTRY}?${query}`
}

export function catalogHref(params = {}) {
    const query = new URLSearchParams(params)
    query.delete('view')
    const setting = typeof document === 'undefined' ? '' : document.querySelector('meta[name="hezi-cart-url"]')?.content
    // The embedded catalog must stay inside its existing document.
    const embedded = typeof window !== 'undefined' && window.frameElement?.classList.contains('client-cart-catalog')
    const entry = String(setting || '').trim() === '1' && !embedded ? clientHref('cart') : '/goodsList.html'
    const search = query.toString()
    return entry + (search ? (entry.includes('?') ? '&' : '?') + search : '')
}

export function productListReturnHref(value) {
    if (!value) return ''
    try {
        const href = migratedHref(value)
        if (!href) return ''
        const url = new URL(href, location.origin)
        if (url.origin !== location.origin || url.username || url.password || url.pathname !== CLIENT_ENTRY ||
            !productListViews.has(url.searchParams.get('view'))) return ''
        url.searchParams.delete('returnUrl')
        return url.pathname + url.search + url.hash
    } catch { return '' }
}

export function productDetailBackHref(query) {
    const originalList = productListReturnHref(query.get('returnUrl'))
    if (originalList) return originalList
    const menuId = query.get('m') || ''
    return /^[1-9]\d*$/.test(menuId) && Number.isSafeInteger(Number(menuId))
        ? clientHref('product', { m: menuId })
        : clientHref('productList', { tab: 'all' })
}

export function currentClientView(url = location.href) {
    const value = new URL(url, location.origin)
    if (value.pathname !== CLIENT_ENTRY) return null
    const view = value.searchParams.get('view') || 'home'
    return migratedViews.has(view) ? view : 'NotFound'
}

// The backend's guest rules refer to legacy page paths. Match each SPA view
// against its own path so a rule for one screen cannot open its neighbours.
export function guestPageAllowed(url, configured = []) {
    const view = currentClientView(url.href)
    if (!view) return false
    if (publicViews.has(view)) return true
    let path = `/${view}.htm`
    if (view === 'plugin') {
        if (url.searchParams.has('menu')) return false
        const page = pluginPagePath(url.searchParams.get('page'))
        if (!page) return false
        path = new URL(page, url.origin).pathname
    }
    const filename = path.split('/').pop()
    if (['source.htm', 'news_detail.htm', 'helpTotal.htm', 'userStatus.htm'].includes(filename)) return true
    return Array.isArray(configured) && configured.some(rule => {
        if (typeof rule !== 'string' || !rule.trim()) return false
        if (/^\/?(?:[\w-]+\/)*[\w-]+\.htm$/.test(rule)) {
            return rule === filename || rule === path || rule === path.slice(1)
        }
        try { return new RegExp(rule).test(path) } catch { return false }
    })
}

// Match the server's member plugin route and template-name rules.
export function pluginPagePath(value) {
    try {
        const url = new URL(value, location.origin)
        return url.origin === location.origin && !url.username && !url.password && /^\/plugin\/[1-9]\d*\/[\w-]+\.htm$/.test(url.pathname)
            ? url.pathname + url.search + url.hash : ''
    } catch { return '' }
}

export function nativeTicketHref(value, addons = []) {
    const addon = addons.find(item => item?.name === 'IdcsmartTicket' && /^[1-9]\d*$/.test(String(item.id)))
    if (!addon) return ''
    try {
        let url = new URL(value, location.origin)
        if (url.origin !== location.origin || url.username || url.password) return ''
        if (url.pathname === CLIENT_ENTRY && url.searchParams.get('view') === 'plugin') {
            const page = pluginPagePath(url.searchParams.get('page'))
            if (!page) return ''
            url = new URL(page, location.origin)
        }
        const match = /^\/plugin\/([1-9]\d*)\/(ticket|addTicket|ticketDetails)\.htm$/i.exec(url.pathname)
        if (!match || match[1] !== String(addon.id)) return ''
        const view = { ticket: 'ticket', addticket: 'ticketCreate', ticketdetails: 'ticketDetail' }[match[2].toLowerCase()]
        const query = new URLSearchParams({ view })
        for (const [key, value] of url.searchParams) if (key !== 'view') query.append(key, value)
        return `${CLIENT_ENTRY}?${query}${url.hash}`
    } catch { return '' }
}

// Also runs in the isolated product document, with its own origin and route list.
export function migratedPageHref(url, { origin, views, commerce }, pluginPath) {
    if (url.origin !== origin || url.username || url.password) return ''
    const { pathname, search, hash } = url
    if (pathname === '/clientarea.html' || commerce.includes(pathname)) return pathname + search + hash

    const page = pluginPath(url.href)
    if (page) return `/clientarea.html?${new URLSearchParams({ view: 'plugin', page })}`

    const match = pathname.match(/^\/(?:(cart|clientarea)\/)?([\w-]+)\.(htm|html|php)$/)
    if (!match) return ''
    const [, directory, name, extension] = match
    const shopPath = `/${name}.html`
    if (directory !== 'clientarea' && commerce.includes(shopPath)) return shopPath + search + hash
    if (directory === 'cart' || extension === 'html') return ''
    if (!directory && name === 'clientarea') return '/clientarea.html' + search + hash
    if (!views.includes(name)) return ''

    const query = new URLSearchParams({ view: name })
    for (const [key, value] of url.searchParams) {
        if (key !== 'view') query.append(key, value)
    }
    return `/clientarea.html?${query}${hash}`
}

export function migratedHref(value) {
    if (typeof value !== 'string' || !value.trim()) return ''
    const href = value.trim()
    if (/^[#?]/.test(href)) return href
    try {
        const url = new URL(href, location.origin)
        if (url.username || url.password) return ''
        if (['mailto:', 'tel:'].includes(url.protocol)) return url.href
        if (!['http:', 'https:'].includes(url.protocol)) return ''
        if (url.origin !== location.origin) return url.href
        const targetHref = migratedPageHref(url, { ...migratedPages, origin: location.origin }, pluginPagePath) ||
            url.pathname + url.search + url.hash
        const destination = new URL(targetHref, location.origin)
        if (destination.pathname === '/goodsList.html' ||
            (destination.pathname === CLIENT_ENTRY && destination.searchParams.get('view') === 'cart' && !destination.searchParams.has('checkout'))) {
            return catalogHref(destination.searchParams) + destination.hash
        }
        return targetHref
    } catch { return '' }
}
