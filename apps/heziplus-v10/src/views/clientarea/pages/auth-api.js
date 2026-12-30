import axios from 'axios'
import CryptoJS from 'crypto-js/core.js'
import AES from 'crypto-js/aes.js'
import i18n from '@/i18n/index.js'
import { clientRequest } from '/api/clientarea.js'
import { clientHref, migratedHref } from '../routes.js'
import { getSiteBranding } from '../branding.js'
import { checkoutReference, clearCheckout, clearLegacyCheckout, readCheckout, saveCheckout } from '../../commerce/checkout-storage.js'

export const authApi = {
    branding: getSiteBranding,
    common: (account, options = {}) => clientRequest('/common', { ...options, params: account ? { account } : {} }),
    countries: options => clientRequest('/country', options),
    fields: options => clientRequest('/register/custom_field', options),
    captcha: options => clientRequest('/captcha', { ...options, expectedEndpoint: '/console/v1/captcha' }),
    login: data => clientRequest('/login', { method: 'post', data }),
    register: data => clientRequest('/register', { method: 'post', data }),
    reset: data => clientRequest('/account/password_reset', { method: 'post', data }),
    sendCode: (kind, data) => clientRequest(`/${kind}/code`, { method: 'post', data }),
    oauthUrl: name => clientRequest(`/oauth/${encodeURIComponent(name)}`),
    oauthToken: options => clientRequest('/oauth/token', options),
    bind: data => clientRequest('/oauth/client/bind', { method: 'post', data }),
    wxQr: options => clientRequest('/mp_weixin_notice/qrcode', options),
    wxStatus: (params, options = {}) => clientRequest('/mp_weixin_notice/qrcode/status', { ...options, params }),
    wxBind: data => clientRequest('/mp_weixin_notice/qrcode/bind_client', { method: 'post', data }),
    wxSelect: data => clientRequest('/mp_weixin_notice/qrcode/select_client_login', { method: 'post', data }),
    certification: data => clientRequest('/login/exception/certification/create', { method: 'post', data }),
    certificationStatus: (params, options = {}) => clientRequest('/login/exception/certification/status', { ...options, params }),
}

export function encryptLoginPassword(value) {
    return AES.encrypt(value, CryptoJS.enc.Utf8.parse('idcsmart.finance'), {
        iv: CryptoJS.enc.Utf8.parse('9311019310287172'), mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7,
    }).toString()
}

export function passwordChecks(value) {
    const special = "]!@#$%^&*()-_=+[{}|;:'\",./<>?`~\\"
    let sequence = true
    for (let i = 0; i < value.length - 2; i++) {
        const [a, b, c] = [value.charCodeAt(i), value.charCodeAt(i + 1), value.charCodeAt(i + 2)]
        if (a === b && b === c || b - a === 1 && c - b === 1 || a - b === 1 && b - c === 1) sequence = false
    }
    return { length: value.length >= 8, composition: /\d/.test(value) && /[a-zA-Z]/.test(value) && [...value].some(character => special.includes(character)), sequence }
}
export function strongPassword(value) { return Object.values(passwordChecks(value)).every(Boolean) }

export function safeAuthUrl(value, sameOrigin = false) {
    if (typeof value !== 'string' || !value.trim()) return ''
    try {
        const url = new URL(value, location.origin)
        return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && (!sameOrigin || url.origin === location.origin) ? url.href : ''
    } catch { return '' }
}

export function authErrorData(error) { return (error.body || error.data || error.response?.data)?.data || {} }

export async function finishAuthentication(data, failureMessage = 'Authentication response did not include a token') {
    if (typeof data?.jwt !== 'string' || !data.jwt) throw new Error(failureMessage)
    const oldToken = localStorage.getItem('jwt')
    const reference = checkoutReference()
    const query = new URLSearchParams(location.search)
    let requested = query.get('returnUrl')
    try {
        if (!requested) requested = sessionStorage.getItem('redirectUrl')
    } catch { /* A supplied returnUrl also works without session storage. */ }
    let destination = safeAuthUrl(requested, true)
    let replacement = ''
    if (reference && destination) {
        const target = new URL(destination)
        if (target.pathname === '/settlement.html' || (target.pathname === '/clientarea.html' && target.searchParams.get('view') === 'cart')) {
            // The secret stays in the fragment on both sides of the login redirect.
            const pending = !oldToken && readCheckout(reference)
            if (pending) {
                replacement = saveCheckout(pending, data.jwt)
                if (!replacement) throw new Error(i18n.global.t('request.checkoutStorageFailed'))
            }
            target.hash = replacement || '#checkout=' + reference
            destination = target.href
        }
    }
    if (oldToken !== data.jwt) clearLegacyCheckout()
    localStorage.setItem('jwt', data.jwt)
    try {
        const result = await clientRequest('/menu')
        if (localStorage.getItem('jwt') === data.jwt) localStorage.setItem('frontMenus', JSON.stringify(result.menu || []))
    } catch { /* Authentication succeeded; navigation can refresh menu data. */ }
    if (localStorage.getItem('jwt') !== data.jwt) {
        if (replacement) clearCheckout(checkoutReference(replacement))
        return
    }
    if (replacement) clearCheckout(reference)
    try { sessionStorage.removeItem('redirectUrl') } catch { /* The supplied return URL still works. */ }
    location.assign(migratedHref(destination) || clientHref('home'))
}

const imageCaptchaVerifyPath = '/captcha/tp_captcha/index/verify'

export function parseCaptcha(data) {
    const html = typeof data?.html === 'string' ? data.html : ''
    if (html.trim() && !html.includes(imageCaptchaVerifyPath)) return { html }
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const source = doc.querySelector('#captcha-img')?.getAttribute('src') || data?.base64 || ''
    const token = data?.token || html.match(/\b(?:var|let|const)\s+tokenTag\s*=\s*['"]([^'"]+)['"]/)?.[1] || ''
    const image = /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z\d+/=\s]+$/i.test(source) ? source : safeAuthUrl(source)
    if (!image || !token) throw new Error('Captcha format is not supported')
    return { image, token }
}

export async function verifyCaptcha(captcha, token, signal) {
    const response = await axios.post(imageCaptchaVerifyPath, new URLSearchParams({ captcha, token }), {
        signal, timeout: 20000, withCredentials: true, headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    if (Number(response.data?.status) !== 200) throw new Error(response.data?.msg || 'Captcha verification failed')
    return { captcha, token }
}
