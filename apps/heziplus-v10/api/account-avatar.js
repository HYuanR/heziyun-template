import { clientRequest, readClientToken } from './clientarea.js'

// The menu and profile often mount together. Keep one response for this login
// and give each Lottie instance its own mutable copy of the animation.
let cached
export function getAccountAvatar(accountId) {
    const token = readClientToken()
    if (!token || !accountId) return Promise.reject(new Error('Missing avatar account'))
    if (cached?.token === token && cached.accountId === accountId) return cached.request
    const entry = { token, accountId }
    cached = entry
    entry.request = clientRequest('/heziplus/account/avatar').then(({ id, animation }) => {
        if (readClientToken() !== token || !id || !Array.isArray(animation?.layers)) throw new Error('Avatar unavailable')
        return { id, json: JSON.stringify(animation) }
    }).catch(error => {
        if (cached === entry) cached = undefined
        throw error
    })
    return entry.request
}
