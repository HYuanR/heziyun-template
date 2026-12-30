// Store only the successful input method, never an account identifier.
const preferenceKey = 'hezi.auth.method'
const methodPattern = /^(password|code):(email|phone)$/

export function readMethodPreference() {
    try {
        const value = localStorage.getItem(preferenceKey)
        return methodPattern.test(value || '') ? value : ''
    } catch { return '' }
}

export function saveMethodPreference(value) {
    try {
        if (methodPattern.test(value)) localStorage.setItem(preferenceKey, value)
        else localStorage.removeItem(preferenceKey)
    } catch { /* Sign-in also works with storage disabled. */ }
}

export function permittedPreference(value, settings) {
    if (!methodPattern.test(value)) return null
    const [method, kind] = value.split(':')
    return Number(settings[`login_${kind}_${method === 'code' ? 'verify' : 'password'}`]) === 1
        ? { method, kind } : null
}

export function maskedDestination(account) {
    const value = String(account || '').trim()
    if (value.includes('@')) {
        const [name, domain] = value.split('@')
        return name && domain ? name.slice(0, 1) + '***@' + domain : '***'
    }
    return /^\+?[\d\s-]+$/.test(value) ? '***' + (value.length > 3 ? value.slice(-3) : '') : value
}

export function promotionFor(page, defaults) {
    const choice = page.display && page.display !== 'inherit' ? page : defaults
    if (choice.display === 'hide') return null
    if (choice.display !== 'custom') return undefined
    // The public API excludes disabled and out-of-window items.
    return choice.offers?.find(item => item.headline || item.picture || item.description) || choice
}

export function checkoutInProgress(query, hash, origin) {
    if (!/^#checkout=[\w-]+$/.test(hash)) return false
    try {
        const target = new URL(query.get('returnUrl') || '', origin)
        return target.origin === origin && !target.username && !target.password &&
            (target.pathname === '/settlement.html' ||
             (target.pathname === '/clientarea.html' && target.searchParams.get('view') === 'cart'))
    } catch { return false }
}
