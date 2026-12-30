import CryptoJS from 'crypto-js/core.js'
import AES from 'crypto-js/aes.js'
import SHA256 from 'crypto-js/sha256.js'

const prefix = 'heziplus.checkout.'
const lifetime = 24 * 60 * 60 * 1000
const referencePattern = /^([0-9a-z]+)-[0-9a-f]{32}$/

function storage(name) {
    try { return window[name] } catch { return null }
}

export function checkoutOwner() {
    try {
        const token = storage('localStorage')?.getItem('jwt')
        return token ? SHA256(token).toString() : 'guest'
    } catch { return 'guest' }
}

const legacyKeys = ['product_information', 'settleItem', 'shoppingCartList', 'shoppingCartSnapshot', 'buyDomainPosition']

export function clearLegacyCheckout() {
    const session = storage('sessionStorage')
    for (const key of legacyKeys) remove(session, key)
}

export function syncLegacyCheckoutOwner() {
    const session = storage('sessionStorage')
    const key = 'heziplus.legacyCheckoutOwner'
    try {
        const previous = session.getItem(key)
        const current = checkoutOwner()
        if (previous === current) return true
        if (previous !== null) clearLegacyCheckout()
        return write(session, key, current)
    } catch { return false }
}

function write(store, key, value) {
    try {
        store.setItem(key, value)
        return store.getItem(key) === value
    } catch { return false }
}

function remove(store, key) {
    try { store?.removeItem(key) } catch { /* The other storage may still be accessible. */ }
}

function packetKey(reference) {
    const match = referencePattern.exec(reference || '')
    return match ? prefix + match[1] + '.' + SHA256(reference).toString() : ''
}

function prune(store) {
    try {
        for (let i = store.length - 1; i >= 0; i--) {
            const key = store.key(i)
            if (key?.startsWith(prefix) && parseInt(key.slice(prefix.length).split('.')[0], 36) < Date.now() - lifetime) remove(store, key)
        }
    } catch { /* A disabled storage cannot be pruned. */ }
}

export function checkoutReference(hash = location.hash) {
    return new URLSearchParams(hash.slice(1)).get('checkout') || ''
}

export function saveCheckout(values, authenticatedToken) {
    try {
        const reference = Date.now().toString(36) + '-' + CryptoJS.lib.WordArray.random(16).toString()
        const key = packetKey(reference)
        const session = storage('sessionStorage')
        const local = storage('localStorage')
        prune(session)
        prune(local)
        // The decryption key travels only in the fragment. Stored copies contain no plaintext configuration.
        const owner = authenticatedToken ? SHA256(authenticatedToken).toString() : checkoutOwner()
        const encrypted = AES.encrypt(JSON.stringify({ owner, values }), reference).toString()
        const inSession = write(session, key, encrypted)
        const inLocal = write(local, key, encrypted)
        return inSession || inLocal ? '#checkout=' + reference : ''
    } catch { return '' }
}

export function readCheckout(reference) {
    const key = packetKey(reference)
    if (!key) return null
    if (parseInt(reference.split('-')[0], 36) < Date.now() - lifetime) {
        clearCheckout(reference)
        return null
    }
    const current = checkoutOwner()
    for (const store of [storage('localStorage'), storage('sessionStorage')]) {
        try {
            const encrypted = store?.getItem(key)
            if (!encrypted) continue
            const data = JSON.parse(AES.decrypt(encrypted, reference).toString(CryptoJS.enc.Utf8))
            if (data.owner !== current) return null
            return data.values
        } catch { /* Try the other verified copy. */ }
    }
    return null
}

export function clearCheckout(reference) {
    const key = packetKey(reference)
    if (!key) return
    remove(storage('sessionStorage'), key)
    remove(storage('localStorage'), key)
}

export function sessionAvailable() {
    const session = storage('sessionStorage')
    const key = prefix + 'probe'
    const ok = write(session, key, '1')
    remove(session, key)
    return ok
}
