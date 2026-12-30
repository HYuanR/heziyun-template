import { reactive } from 'vue'
import { settlePromises } from '@/utils/compat.js'
import { clientRequest, readClientToken } from '/api/clientarea.js'
import { getProductCommon } from '/api/product.js'
import i18n from '@/i18n/index.js'

const state = reactive({
    account: {}, commonData: {}, permissions: [], addons: [], menu: [],
    addonsLoaded: false, permissionsLoaded: false, menuLoaded: false, authenticated: false, loading: false, error: '', addonsError: '', menuError: '',
    hasAddon: name => state.addons.some(addon => (typeof addon === 'string' ? addon : addon.name) === name),
    can: rule => state.permissionsLoaded && (state.permissions === 'all' || state.permissions.some(item => typeof item === 'string' && item.includes(rule))),
    refresh, syncSession, expireSession,
})
let requestId = 0
let pending
let sessionToken = ''
let refreshController

function clearSession() {
    requestId++
    refreshController?.abort()
    pending = undefined
    Object.assign(state, {
        account: {}, permissions: [], menu: [], addons: [],
        authenticated: false, permissionsLoaded: false, addonsLoaded: false, menuLoaded: false, loading: false,
        error: '', menuError: '', addonsError: '',
    })
}

function expireSession() {
    try { localStorage.removeItem('jwt') } catch { /* Storage may be unavailable. */ }
    sessionToken = ''
    clearSession()
}

function syncSession() {
    const token = readClientToken()
    if (token === sessionToken) return
    if (token) return refresh({ force: true })
    expireSession()
}

export async function loadClientAddons(signal) {
    const parse = source => {
        const addons = JSON.parse(source || 'null')
        if (!Array.isArray(addons)) throw new Error('Plugin metadata could not load')
        return addons.filter(item => item && typeof item.name === 'string')
    }
    const source = document.querySelector('#addons_js')?.getAttribute('addons_js')
    if (source) {
        try { return parse(source) } catch { /* Static templates need the rendered server metadata. */ }
    }
    const controller = new AbortController()
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    const timeout = setTimeout(abort, 15000)
    try {
        const response = await fetch('/home.htm', { credentials: 'same-origin', signal: controller.signal })
        if (!response.ok) throw new Error('Plugin metadata could not load')
        return parse(new DOMParser().parseFromString(await response.text(), 'text/html').querySelector('#addons_js')?.getAttribute('addons_js'))
    } finally { clearTimeout(timeout); signal?.removeEventListener('abort', abort) }
}

async function refresh({ force = false } = {}) {
    const requestToken = readClientToken()
    if (sessionToken !== requestToken) {
        clearSession()
        sessionToken = requestToken
    }
    if (pending && !force) return pending
    refreshController?.abort()
    const controller = new AbortController()
    refreshController = controller
    const version = ++requestId
    const menuLanguage = i18n.global.locale.value
    const current = () => version === requestId && requestToken === readClientToken()
    state.loading = true; state.error = ''; state.addonsError = ''; state.menuError = ''; state.permissionsLoaded = false; state.permissions = []
    let metadataRequest
    const run = async () => {
        const accountRequest = clientRequest('/account', { signal: controller.signal })
        // Permissions only depend on account identity, so start that read without waiting for menu or plugin metadata.
        const permissionsRequest = accountRequest.then(({ account }) => {
            if (current() && account?.id && Number(account.customfield?.is_sub_account) === 1) {
                return clientRequest(`/sub_account/${encodeURIComponent(account.id)}/auth`, { signal: controller.signal })
            }
        })
        // Optional navigation and plugin metadata update independently of the business prerequisites.
        const menuRequest = clientRequest('/menu', { signal: controller.signal }).then(menu => {
            if (!current() || i18n.global.locale.value !== menuLanguage) return
            state.menuLoaded = Array.isArray(menu.menu)
            state.menu = state.menuLoaded ? menu.menu : []
        }, error => {
            if (current() && i18n.global.locale.value === menuLanguage && (requestToken || Number(error.status) !== 401)) state.menuError = error.message
        })
        const addonsRequest = loadClientAddons(controller.signal).then(addons => {
            if (!current()) return
            state.addons = addons; state.addonsLoaded = true
        }, error => {
            if (!current()) return
            state.addons = []; state.addonsLoaded = false; state.addonsError = error.message
        })
        metadataRequest = Promise.all([menuRequest, addonsRequest])
        const [common, account, permissions] = await settlePromises([getProductCommon({ force }), accountRequest, permissionsRequest])
        if (!current()) return
        if (common.status === 'fulfilled') state.commonData = common.value
        if (account.status === 'fulfilled' && account.value.account?.id) {
            state.account = account.value.account; state.authenticated = true
            if (Number(state.account.customfield?.is_sub_account) === 1) {
                if (permissions.status === 'fulfilled' && permissions.value) {
                    state.permissions = Array.isArray(permissions.value.rule) ? permissions.value.rule : []
                    state.permissionsLoaded = true
                } else if (permissions.status === 'rejected') {
                    state.error = permissions.reason.message
                }
            } else { state.permissions = 'all'; state.permissionsLoaded = true }
        } else {
            state.account = {}; state.permissions = []; state.authenticated = false
            if (account.status === 'rejected') {
                state.error = Number(account.reason.status) === 401 ? '' : account.reason.message
                if (Number(account.reason.status) === 401 && requestToken) expireSession()
            }
        }
        if (common.status === 'rejected') state.error = common.reason.message
    }
    pending = run()
    settlePromises([pending, metadataRequest]).then(() => {
        if (version === requestId) { state.loading = false; pending = null }
    })
    return pending
}

export function useClientareaContext() { return state }
