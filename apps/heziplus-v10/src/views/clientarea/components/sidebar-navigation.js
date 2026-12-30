import { clientHref, migratedHref, nativeTicketHref, pluginPagePath } from '../routes.js'

export function visibleMenuItems(items, context) {
    return (items || []).filter(item => !item.plugin || context.hasAddon(item.plugin))
}

export function visibleMenuLeaves(context) {
    return visibleMenuItems(context.menu, context).flatMap(item => {
        const children = visibleMenuItems(item.child, context)
        return children.length ? children : [item]
    })
}

export function safeSidebarUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return ''
    try {
        const url = new URL(value.trim(), location.origin)
        return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''
    } catch { return '' }
}

export function embeddedMenuTarget(item) {
    const menu = safeSidebarUrl(item?.url)
    if (!menu) return ''
    const url = new URL(menu)
    if (url.origin !== location.origin) {
        // The menu API can omit the addon name while keeping the menu type.
        const isPlugin = item.menu_type === 'plugin' || item.plugin || /^\/plugin\/[1-9]\d*\/[\w-]+\.htm$/.test(url.pathname)
        return isPlugin ? url.href : ''
    }
    if (url.pathname !== '/custom_iframe.htm') return ''
    // The backend appends the original URL verbatim, including its query and fragment.
    const prefix = '?iframe_url='
    if (!url.search.startsWith(prefix)) return ''
    let target = url.search.slice(prefix.length) + url.hash
    if (/^(?:https?%3a|%2f)/i.test(target)) {
        try { target = decodeURIComponent(target) } catch { return '' }
    }
    return safeSidebarUrl(target)
}

export function sidebarMenuLink(item, context = {}) {
    const original = typeof item.url === 'string' ? item.url.trim() : ''
    const safe = safeSidebarUrl(original)
    if (!safe) return { href: '', target: undefined, rel: undefined }
    const external = new URL(safe).origin !== location.origin
    const ticket = nativeTicketHref(original, context.addons)
    if (ticket) return { href: ticket }
    if (embeddedMenuTarget(item) && item.id != null) {
        const href = external && Number(item.second_reminder) === 1
            ? clientHref('transfer', { target: original, menu:item.id }) : clientHref('plugin', { menu:item.id })
        return { href }
    }
    if (!external && new URL(safe).pathname === '/custom_iframe.htm') return { href:'' }
    return {
        href: external && Number(item.second_reminder) === 1
            ? clientHref('transfer', { target: original })
            : migratedHref(original),
        target: external ? '_blank' : undefined,
        rel: external ? 'noopener noreferrer' : undefined,
    }
}

export function sidebarSelectedKeys(groups, current = location.href) {
    const url = new URL(current, location.origin)
    if (url.pathname !== '/clientarea.html') return []
    const view = url.searchParams.get('view') || 'home'
    const related = { productdetail:['crossModule','productList','product'],orderDetail:['finance'],withdrawal:['finance'],group_rules:['security_group'],ticketCreate:['ticket'],ticketDetail:['ticket'] }
    const leaves = groups.flat().flatMap(item => item.child?.length ? item.child : [item])
    const candidates = leaves.flatMap(item => {
        if (!item.href) return []
        try {
            const target = new URL(item.href, location.origin)
            if (target.origin !== url.origin || target.pathname !== '/clientarea.html') return []
            if (view === 'plugin' && url.searchParams.has('menu') && url.searchParams.get('menu') === target.searchParams.get('menu')) {
                return [{ key:item.key, view, score:2 }]
            }
            if (view === 'plugin' && target.searchParams.get('view') === 'plugin') {
                const active = pluginPagePath(url.searchParams.get('page')), entry = pluginPagePath(target.searchParams.get('page'))
                if (active && entry && active.split('/')[2] === entry.split('/')[2]) {
                    const samePage = new URL(active, url.origin).pathname === new URL(entry, url.origin).pathname
                    return [{ key:item.key, view, score: active === entry ? 3 : samePage ? 2 : 0 }]
                }
            }
            const params = [...target.searchParams].filter(([key]) => key !== 'view')
            if (!params.every(([key,value]) => url.searchParams.get(key) === value)) return []
            return [{key:item.key,view:target.searchParams.get('view') || 'home',score:params.length}]
        } catch { return [] }
    })
    for (const activeViews of [[view],related[view] || []]) {
        const matches = candidates.filter(item => activeViews.includes(item.view)).sort((a,b) => b.score - a.score || activeViews.indexOf(a.view) - activeViews.indexOf(b.view))
        if (matches.length) return [matches[0].key]
    }
    return []
}

export function sidebarLogo(common = {}, darkLogo) {
    const configured = safeSidebarUrl(common.clientarea_logo_url)
    const newTab = Number(common.clientarea_logo_url_blank) === 1
    return {
        href: configured ? migratedHref(configured) : clientHref('home'),
        target: newTab ? '_blank' : undefined,
        rel: newTab ? 'noopener noreferrer' : undefined,
        image: safeSidebarUrl(darkLogo) || safeSidebarUrl(common.system_logo),
    }
}
