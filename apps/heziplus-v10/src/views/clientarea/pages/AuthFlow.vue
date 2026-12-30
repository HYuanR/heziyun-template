<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    Alert as AAlert, Modal as AModal, Button as AButton, Checkbox as ACheckbox, Divider as ADivider, Dropdown as ADropdown, Doption as ADoption,
    Form as AForm, FormItem as AFormItem, Input as AInput, InputPassword as AInputPassword,
    Radio as ARadio, RadioGroup as ARadioGroup, Select as ASelect, Spin as ASpin, Textarea as ATextarea,
} from '@arco-design/web-vue'
import { IconLanguage, IconQrcode, IconDesktop, IconCheckCircleFill, IconCheckCircle } from '@arco-design/web-vue/es/icon'
import { languages } from '@/i18n/index.js'
import { readClientToken } from '/api/clientarea.js'
import { fromEntries } from '@/utils/compat.js'
import { siteLogo } from '@/theme/index.js'
import { checkoutReference, readCheckout } from '@/views/commerce/checkout-storage.js'
import { sanitizeDescriptionHtml, decodeDescriptionText } from '@/views/goodsList/utils/product-description.js'
import filingIcon from './auth-assets/filing.svg'
import { authViews, clientHref, currentClientView, migratedHref } from '../routes.js'
import { clientPageTitle } from '../branding.js'
import SlidingTabs from '../components/SlidingTabs.vue'
import { loadClientAddons } from '../context.js'
import AuthCaptcha from './AuthCaptcha.vue'
import AuthSecurity from './AuthSecurity.vue'
import { authApi, authErrorData, encryptLoginPassword, finishAuthentication, passwordChecks, safeAuthUrl, strongPassword } from './auth-api.js'
import { useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { checkoutInProgress, maskedDestination, permittedPreference, promotionFor, readMethodPreference, saveMethodPreference } from './auth-options.js'
import SiteContact from '@/site-content/contacts/SiteContact.vue'
import messages from './auth-locales.js'

const props = defineProps({ mode: { type: String, default: 'login' }, commonData: { type: Object, default: () => ({}) }, addons: { type: Array, default: () => [] }, context: Object })
const { t, locale } = useI18n({ useScope: 'local', messages })
const globalI18n = useI18n({ useScope: 'global' })
const formRef = ref(null)
const captcha = ref(null)
const security = ref(null)
const settings = ref({})
const branding = ref({})
const logoUrl = computed(() => safeAuthUrl(siteLogo(branding.value)) || safeAuthUrl(branding.value.logo1))
const brandingError = ref('')
const brandingLoading = ref(false)
const countries = ref([])
const fields = ref([])
const registrationAddons = ref([])
const selectedCountry = ref('')
const passwordFocused = ref(false)
const fieldPrefixes = reactive({})
const loading = ref(true)
const loadError = ref('')
const error = ref('')
const notice = ref('')
const busy = ref(false)
const sending = ref(false)
const oauthBusy = ref(false)
const kind = ref('email')
const method = ref('password')
const cooldowns = reactive({ email: 0, phone: 0 })
const cooldown = computed(() => cooldowns[kind.value])
const resetComplete = ref(false)
const registrationComplete = ref(false)
const showQr = ref(false)
const qrLoading = ref(false)
const qrData = ref(null)
const qrClients = ref([])
const selectedClient = ref('')
const qrExpired = ref(false)
const query = new URLSearchParams(location.search)
const form = reactive({ email: '', phone: '', phone_code: 86, password: '', confirm: '', code: '', accepted: false, hasSale: Boolean(query.get('sale_number')), sale: query.get('sale_number') || '', customFields: {} })
const isLogin = computed(() => props.mode === 'login')
const isRegister = computed(() => props.mode === 'regist')
const isReset = computed(() => props.mode === 'forget')
const isOauth = computed(() => props.mode === 'oauth')
const title = computed(() => t(`auth.${isRegister.value ? 'register' : isReset.value ? 'forget' : isOauth.value ? 'oauth' : 'login'}`))
const brandingHtml = computed(() => fromEntries(['login_tit', 'login_tips', 'copyright'].map(key => [key, sanitizeDescriptionHtml(decodeDescriptionText(branding.value[key] || ''))])))
const availableLanguages = computed(() => {
    const configured = settings.value.lang_list
    return Array.isArray(configured) ? languages.filter(item => configured.some(lang => String(lang.display_lang).toLowerCase() === item.value.toLowerCase())) : languages
})
const account = computed(() => form[kind.value].trim())
const bindingKey = computed(() => JSON.stringify([kind.value, account.value, kind.value === 'phone' ? String(form.phone_code) : '']))
const codeKinds = computed(() => ['email', 'phone'].filter(value => Number(settings.value[`login_${value}_verify`]) === 1))
const passwordShown = computed(() => isRegister.value || isReset.value || isLogin.value && method.value === 'password')
const codeRequired = computed(() => isReset.value ? !resetComplete.value : isOauth.value || isLogin.value && method.value === 'code' || isRegister.value && Number(settings.value[`code_client_${kind.value}_register`]) === 1)
const accountKinds = computed(() => {
    if (isRegister.value) return ['email', 'phone'].filter(value => Number(settings.value[`register_${value}`]) === 1)
    if (isLogin.value) return method.value === 'code' ? codeKinds.value
        : ['email', 'phone'].filter(value => Number(settings.value[`login_${value}_password`]) === 1)
    return ['email', 'phone']
})
const canPasswordLogin = computed(() => Number(settings.value.login_email_password) === 1 || Number(settings.value.login_phone_password) === 1)
const canCodeLogin = computed(() => codeKinds.value.length > 0)
const saleConfig = computed(() => settings.value.plugin_configuration?.idcsmart_sale || {})
const showSale = computed(() => isRegister.value && registrationAddons.value.some(item => item.name === 'IdcsmartSale') && Number(saleConfig.value.register_hide_sale) === 0)
const wxEnabled = computed(() => isLogin.value && Number(settings.value.plugin_configuration?.mp_weixin_notice?.scan_login) === 1)
const submitLabel = computed(() => t(`auth.${isRegister.value ? 'signUp' : isReset.value ? resetComplete.value ? 'continueLogin' : 'reset' : isOauth.value ? 'bind' : 'login'}`))
const countryOptions = computed(() => countries.value.map((item, index) => ({ value: String(item.iso || item.id || `country-${index}`), phoneCode: String(item.phone_code), label: `+${item.phone_code} ${item.name_zh || item.name_en || item.name}` })))
const passwordRequirements = computed(() => passwordChecks(form.password))
const imageUrl = computed(() => {
    const value = qrData.value?.img_url || ''
    return /^data:image\/(png|jpe?g|gif|webp);base64,[a-z\d+/=\s]+$/i.test(value) ? value : safeAuthUrl(value)
})
const authDefaults = useSiteSection('authCommon')
const pageOptions = useSiteSection(() => ({ login:'authLogin', regist:'authRegist', forget:'authForget', oauth:'authOauth' })[props.mode])
const promotion = computed(() => promotionFor(pageOptions.value, authDefaults.value))
const supportIds = computed(() => pageOptions.value.contacts?.length ? pageOptions.value.contacts : authDefaults.value.contacts || [])
const helpUrl = computed(() => safeSiteUrl(pageOptions.value.helpUrl || authDefaults.value.helpUrl))
const helpLabel = computed(() => pageOptions.value.helpLabel || authDefaults.value.helpLabel || t('auth.needHelp'))
const checkoutPending = checkoutInProgress(query, location.hash, location.origin) && Boolean(readCheckout(checkoutReference()))
const optionalExpanded = ref(false)
const optionalFields = computed(() => fields.value.filter(field => !Number(field.required)))
const collapseExtras = computed(() => isRegister.value && Number(pageOptions.value.collapseExtras) === 1 && fields.value.length > 2 && optionalFields.value.length)
const orderedFields = computed(() => collapseExtras.value
    ? [...fields.value.filter(field => Number(field.required)), ...optionalFields.value] : fields.value)
const examples = computed(() => new Map((pageOptions.value.fieldHelp || []).map(item => [item.title, item.example])))
const codeHelp = computed(() => {
    const key = kind.value === 'phone' ? 'phoneHelp' : 'emailHelp'
    return pageOptions.value[key] || authDefaults.value[key] || ''
})
const savedMethod = readMethodPreference()
const rememberMethod = ref(Boolean(savedMethod))
const rememberEnabled = computed(() => isLogin.value && Number(pageOptions.value.rememberMethod) === 1)
let usedForm = false
function applyMethodPreference() {
    if (usedForm || !rememberEnabled.value || loading.value || showQr.value) return
    const choice = permittedPreference(savedMethod, settings.value)
    if (!choice) return
    method.value = choice.method
    kind.value = choice.kind
}
watch([rememberEnabled, loading], applyMethodPreference)
function togglePreference(value) {
    rememberMethod.value = value
    if (!value) saveMethodPreference('')
}
const useStrongRule = computed(() => !isLogin.value && !resetComplete.value && Number(settings.value.client_strong_password_rule) === 1)
const showRequirements = computed(() => useStrongRule.value && passwordFocused.value)
const resetStep = computed(() => resetComplete.value ? 3 : (form.code || notice.value) ? 2 : 1)
const panel = ref(null)
const stage = ref(null)
const promoContent = ref(null)
const promoDialog = ref(null)
const showPromotion = ref(false)
const longPromotion = ref(false)

// Long promotional copy must not push the footer or the form out of view.
watch([stage, promoContent, showPromotion], ([frame, copy, expanded], _, cleanup) => {
    if (!frame || !copy || expanded || isOauth.value) return
    const measure = () => {
        longPromotion.value = window.innerWidth > 768 && copy.offsetHeight > frame.clientHeight
    }
    measure()
    if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(measure)
        observer.observe(frame)
        observer.observe(copy)
        cleanup(() => observer.disconnect())
    } else {
        window.addEventListener('resize', measure)
        cleanup(() => window.removeEventListener('resize', measure))
    }
}, { flush: 'post' })

watch([error, notice], ([message, success]) => {
    if ((message || success) && panel.value?.scrollTop) {
        panel.value.querySelector('.client-auth__alert')?.scrollIntoView({ block: 'nearest' })
    }
}, { flush: 'post' })
function highlightError({ errors }) {
    if (optionalFields.value.some(field => errors?.['customFields.' + field.id])) optionalExpanded.value = true
    nextTick(() => panel.value?.querySelector('.arco-form-item-error input, .arco-form-item-error textarea, .arco-form-item-error [tabindex="0"]')?.focus())
}
function pasteCode(event) {
    const digits = event.clipboardData?.getData('text')?.trim().replace(/[\s-]/g, '')
    if (!/^\d{6}$/.test(digits)) return
    event.preventDefault()
    form.code = digits
    formRef.value?.clearValidate('code')
}
function switchLoginMethod() {
    usedForm = true
    method.value = method.value === 'password' ? 'code' : 'password'
    if (!accountKinds.value.includes(kind.value)) kind.value = preferredLoginKind()
    form.password = ''
}
function revealField(event) {
    if (!event.target.matches('input,textarea')) return
    const input = event.target
    if (!isOauth.value && window.innerWidth > 768) {
        nextTick(() => {
            const box = panel.value
            if (!box || document.activeElement !== input) return
            const field = input.closest('.arco-form-item') || input
            const tip = field.querySelector('.client-auth__password-rules')
            const bottom = (tip || field).getBoundingClientRect().bottom
            const room = box.getBoundingClientRect()
            if (bottom > room.bottom) {
                box.scrollTop += Math.min(bottom - room.bottom + 12, input.getBoundingClientRect().top - room.top - 8)
            }
        })
        return
    }
    if (!window.visualViewport) return
    setTimeout(() => {
        if (stopped || document.activeElement !== input) return
        const rect = input.getBoundingClientRect()
        const { offsetTop, height } = window.visualViewport
        if (rect.top < offsetTop || rect.bottom > offsetTop + height - 16) input.scrollIntoView({ block: 'center' })
    }, 300)
}
let controller
let brandingController
let qrController
let qrVersion = 0
let qrTimer
let qrDeadline = 0
let cooldownTimer
let popupTimer
let stopped = false
let version = 0
let submitting = false
let requestingCode = false
let oauthCaptcha = {}
const loginCaptchaRetries = new Set()

const rules = computed(() => {
    const result = {
        [kind.value]: [{ required: true, message: t('auth.required') }, { validator(value, callback) {
            if (kind.value === 'email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) : !/^\d+$/.test(value.trim())) callback(t(kind.value === 'email' ? 'auth.emailInvalid' : 'auth.phoneInvalid'))
        } }],
    }
    if (passwordShown.value) result.password = [{ required: true, message: t('auth.required') }, { validator(value, callback) {
        if (!isLogin.value && (value.length < 6 || value.length > 32)) callback(t('auth.passwordLength'))
        else if (!isLogin.value && Number(settings.value.client_strong_password_rule) === 1 && !strongPassword(value)) callback(t('auth.strongRule'))
    } }]
    if (passwordShown.value && !isLogin.value && !resetComplete.value) result.confirm = [{ required: true, message: t('auth.required') }, { validator(value, callback) { if (value !== form.password) callback(t('auth.passwordMismatch')) } }]
    if (codeRequired.value) result.code = [{ required: true, message: t('auth.required') }, { validator(value, callback) { if (!/^\d{6}$/.test(value)) callback(t('auth.codeInvalid')) } }]
    if (isRegister.value && showSale.value && form.hasSale) result.sale = [{ required: true, message: t('auth.required') }]
    for (const field of fields.value) result[`customFields.${field.id}`] = [{ validator(value, callback) {
        if (Number(field.required) === 1 && (value === '' || value === undefined || value === null || field.type === 'tickbox' && String(value) !== '1')) return callback(t('auth.required'))
        if (value && field.regexpr && !['dropdown', 'tickbox'].includes(field.type)) {
            try { if (!new RegExp(field.regexpr.replace(/^\/|\/$/g, '')).test(value)) callback(field.description || t('auth.required')) }
            catch { callback(t('auth.failed')) }
        }
        if (value && field.type === 'link' && !safeAuthUrl(value)) callback(t('auth.required'))
    } }]
    return result
})
function stopQr() { ++qrVersion; clearTimeout(qrTimer); qrController?.abort() }
function complete(data) { return finishAuthentication(data, t('auth.failed')) }
function preventComposingSubmit(event) { if (event.isComposing || event.keyCode === 229) event.preventDefault() }
function selectCountry(value) {
    const country = countryOptions.value.find(item => item.value === value)
    if (country) { selectedCountry.value = country.value; form.phone_code = country.phoneCode }
}
async function configuration(part, request) {
    try { return await request() }
    catch (cause) {
        if (controller?.signal.aborted) throw cause
        throw new Error(t('auth.configFailed', { part: t(`auth.${part}`), message: cause.message || t('auth.failed') }))
    }
}
function changeLanguage(value) {
    if (busy.value || sending.value || !availableLanguages.value.some(item => item.value === value)) return
    globalI18n.locale.value = value
    const serverLanguage = value.toLowerCase()
    try { localStorage.setItem('arco-locale', value); localStorage.setItem('lang', serverLanguage); sessionStorage.setItem('brow_lang', serverLanguage) } catch { /* The current page still changes language. */ }
    loadBranding()
    initialize()
}
async function loadBranding() {
    brandingController?.abort()
    const own = new AbortController()
    brandingController = own
    brandingLoading.value = true
    brandingError.value = ''
    try {
        const result = await authApi.branding({ signal: own.signal, headers: { language: locale.value.toLowerCase() } })
        if (!stopped && !own.signal.aborted) branding.value = result
    } catch (cause) { if (!stopped && !own.signal.aborted) brandingError.value = t('auth.brandingFailed') }
    finally { if (!stopped && !own.signal.aborted) brandingLoading.value = false }
}
function routeUrl(value) {
    const safe = safeAuthUrl(value)
    if (!safe) throw new Error(t('auth.failed'))
    if (new URL(safe).origin === location.origin) {
        const href = migratedHref(safe)
        if (authViews.has(currentClientView(href))) return href
    }
    return safe
}
function checkoutAuthLink(href) {
    const returnUrl = query.get('returnUrl')
    if (!returnUrl || !/^#checkout=[\w-]+$/.test(location.hash) || !safeAuthUrl(returnUrl, true)) return href
    const next = new URL(href, location.origin)
    if (next.origin !== location.origin || !authViews.has(currentClientView(next.href))) return href
    next.searchParams.set('returnUrl', returnUrl)
    next.hash = location.hash
    return next.pathname + next.search + next.hash
}
function setFields(list, preserve = false) {
    const previous = preserve ? { ...form.customFields } : {}
    const prefixes = preserve ? { ...fieldPrefixes } : {}
    form.customFields = {}
    for (const key of Object.keys(fieldPrefixes)) delete fieldPrefixes[key]
    fields.value = list.map(field => ({ ...field, options: Array.isArray(field.options) ? field.options : String(field.options || '').split(',') }))
    for (const field of fields.value) {
        form.customFields[field.id] = previous[field.id] ?? (field.type === 'tickbox' ? '0' : '')
        if (field.type === 'dropdown_text') fieldPrefixes[field.id] = field.options.includes(prefixes[field.id]) ? prefixes[field.id] : field.options[0] || ''
    }
}
function registrationData() {
    const values = { ...form.customFields }
    for (const field of fields.value) if (field.type === 'dropdown_text') values[field.id] = `${fieldPrefixes[field.id]}|${values[field.id]}`
    return { addon_client_custom_field: values }
}
function preferredLoginKind() {
    const preferred = method.value === 'code' || settings.value.first_password_login_method === 'phone' ? 'phone' : 'email'
    return accountKinds.value.includes(preferred) ? preferred : accountKinds.value[0] || 'email'
}
async function initialize() {
    const own = ++version
    controller?.abort()
    controller = new AbortController()
    loading.value = true
    loadError.value = ''
    try {
        const [common, country] = await Promise.all([
            configuration('commonConfig', () => authApi.common(undefined, { signal: controller.signal })),
            configuration('countryConfig', () => authApi.countries({ signal: controller.signal })),
        ])
        if (stopped || own !== version) return
        if (!common || typeof common !== 'object' || !['register_email', 'register_phone', 'login_email_password', 'login_phone_password', 'login_email_verify', 'login_phone_verify'].some(key => Object.prototype.hasOwnProperty.call(common, key))) throw new Error(t('auth.invalidCommon'))
        if (!Array.isArray(country.list)) throw new Error(t('auth.invalidCountries'))
        settings.value = common
        countries.value = country.list.filter(item => /^\d+$/.test(String(item.phone_code)))
        const preferredCountry = countryOptions.value.find(item => item.value === selectedCountry.value) || countryOptions.value.find(item => item.phoneCode === String(form.phone_code)) || countryOptions.value[0]
        if (preferredCountry) selectCountry(preferredCountry.value)
        try { localStorage.setItem('common_set_before', JSON.stringify(common)) } catch { /* The live response remains available. */ }
        if (isLogin.value) method.value = common.first_login_method === 'password' && canPasswordLogin.value || !canCodeLogin.value ? 'password' : 'code'
        kind.value = isLogin.value ? preferredLoginKind() : accountKinds.value[0] || 'email'
        setFields([])
        if (isRegister.value) {
            registrationAddons.value = await configuration('registerConfig', () => props.context?.addonsLoaded || props.addons.length ? Promise.resolve(props.addons) : loadClientAddons(controller.signal))
            if (stopped || own !== version) return
            if (registrationAddons.value.some(item => item.name === 'ClientCustomField')) {
                const result = await configuration('fieldConfig', () => authApi.fields({ signal: controller.signal }))
                if (stopped || own !== version) return
                if (!Array.isArray(result.list)) throw new Error(t('auth.invalidFields'))
                setFields(result.list)
            }
        }
        showQr.value = wxEnabled.value && common.first_login_type === 'mp_weixin_notice'
    } catch (cause) { if (!stopped && own === version && !controller.signal.aborted) loadError.value = cause.message || t('auth.failed') }
    finally { if (!stopped && own === version) loading.value = false }
}
async function challenge(flag) { return Number(flag) === 1 ? captcha.value.open() : {} }
function startCooldown(channel) {
    cooldowns[channel] = 60
    clearInterval(cooldownTimer)
    cooldownTimer = setInterval(() => {
        for (const channel of ['email', 'phone']) if (cooldowns[channel]) cooldowns[channel]--
        if (!cooldowns.email && !cooldowns.phone) clearInterval(cooldownTimer)
    }, 1000)
}
async function sendCode() {
    if (requestingCode || sending.value || busy.value || cooldown.value) return
    requestingCode = true
    try {
        const invalid = await formRef.value.validateField(kind.value)
        if (invalid) { highlightError({errors: invalid}); requestingCode = false; return }
    } catch (cause) { requestingCode = false; error.value = cause.message || t('auth.failed'); return }
    sending.value = true
    error.value = ''
    notice.value = ''
    try {
        const action = isRegister.value ? 'register' : isReset.value ? 'password_reset' : isOauth.value ? 'oauth' : 'login'
        const verification = await challenge(settings.value[`captcha_client_${action}`])
        const target = account.value
        const channel = kind.value
        const targetKey = bindingKey.value
        if (isOauth.value) oauthCaptcha = verification
        await authApi.sendCode(kind.value, { action, ...(kind.value === 'email' ? { email: account.value } : { phone: account.value, phone_code: String(form.phone_code) }), ...verification })
        if (stopped) return
        if (bindingKey.value === targetKey) notice.value = t('auth.sentTo', { target: maskedDestination(target) })
        startCooldown(channel)
    } catch (cause) { if (!cause.cancelled && !stopped) error.value = isReset.value ? t('auth.codeFailed') : cause.message || t('auth.failed') }
    finally { requestingCode = false; if (!stopped) sending.value = false }
}
async function login() {
    const type = isLogin.value ? method.value : 'password'
    const key = `${type}:${bindingKey.value.toLowerCase()}`
    const config = settings.value
    const needsCaptcha = loginCaptchaRetries.has(key) || Number(config.captcha_client_login) === 1 &&
        (Number(config.captcha_client_login_error ?? 0) === 0 || Number(config.captcha_client_login_error_3_times) === 1)
    const params = {
        type, account: account.value,
        phone_code: isLogin.value && method.value === 'code' && kind.value === 'email' ? undefined : String(form.phone_code),
        code: isLogin.value && method.value === 'code' ? form.code : '', password: passwordShown.value ? encryptLoginPassword(form.password) : '', remember_password: '0',
        ...await challenge(needsCaptcha ? 1 : 0),
    }
    for (let attempt = 0; attempt < 4; attempt++) {
        try { return await authApi.login(params) }
        catch (cause) {
            if (stopped) throw cause
            const details = authErrorData(cause)
            if (Number(details.captcha) === 1) {
                loginCaptchaRetries.add(key)
                Object.assign(params, await captcha.value.open())
                continue
            }
            if (details.need_security_verify && details.available_methods?.length) {
                Object.assign(params, await security.value.open(details.available_methods)); continue
            }
            if (details.ip_exception_verify?.includes('operate_password')) {
                const verified = await security.value.open([{ value: 'operate_password' }])
                Object.assign(params, verified, { client_operate_password: verified.security_verify_value }); continue
            }
            try {
                // The failure threshold belongs to the submitted account, not the whole form.
                const { captcha_client_login_error_3_times: threshold, ...common } = await authApi.common(params.account, { signal: controller.signal })
                Object.assign(settings.value, common)
                if (Number(common.captcha_client_login) === 0) loginCaptchaRetries.clear()
                else if (Number(settings.value.captcha_client_login) === 1 && Number(threshold) === 1) loginCaptchaRetries.add(key)
            } catch { /* Show the original authentication failure. */ }
            if (type === 'password' && Number(settings.value.captcha_client_login) === 1 && [400, 401].includes(cause.status)) {
                loginCaptchaRetries.add(key)
            }
            throw cause
        }
    }
    throw new Error(t('auth.failed'))
}
async function bindAccount(base) {
    const requestedAccount = bindingKey.value
    if (Number(settings.value.captcha_client_login) === 1 && !oauthCaptcha.captcha) oauthCaptcha = await captcha.value.open()
    const params = { ...base, captcha: '', token: '', ...oauthCaptcha }
    const wechat = query.get('ticket') && query.get('token')
    if (wechat) {
        Object.assign(params, { ticket: query.get('ticket'), token: query.get('token') })
        if (fields.value.length) params.customfield = registrationData()
    }
    for (let attempt = 0; attempt < 3; attempt++) {
        try { return await (wechat ? authApi.wxBind(params) : authApi.bind(params)) }
        catch (cause) {
            const details = authErrorData(cause)
            if (wechat && Array.isArray(details.registration_fields) && details.registration_fields.length) {
                if (!stopped && requestedAccount === bindingKey.value) setFields(details.registration_fields, true)
                throw cause
            }
            if (Number(details.captcha) !== 1) throw cause
            Object.assign(params, await captcha.value.open())
            if (wechat) params.token = query.get('token')
        }
    }
    throw new Error(t('auth.failed'))
}
async function submit() {
    if (submitting || busy.value || sending.value || loading.value || !accountKinds.value.length) return
    submitting = true
    try {
        if (await formRef.value.validate()) { submitting = false; return }
    } catch (cause) { submitting = false; error.value = cause.message || t('auth.failed'); return }
    if (!form.accepted) {
        submitting = false
        error.value = t('auth.agreementRequired')
        panel.value?.querySelector('.client-auth__agreement input')?.focus()
        return
    }
    busy.value = true
    error.value = ''
    notice.value = ''
    try {
        const base = { type: kind.value, account: account.value, phone_code: String(form.phone_code), code: form.code }
        let result
        if (isRegister.value) {
            const customfield = registrationData()
            if (form.hasSale && (showSale.value || query.get('sale_number'))) customfield.sale_number = form.sale
            result = await authApi.register({ ...base, username: '', password: form.password, re_password: form.confirm, customfield })
        } else if (isOauth.value) {
            result = await bindAccount(base)
        } else {
            if (isReset.value && !resetComplete.value) {
                await authApi.reset({ ...base, password: form.password, re_password: form.confirm })
                resetComplete.value = true
                form.code = form.confirm = ''
                notice.value = t('auth.retryLogin')
            }
            result = await login()
        }
        if (stopped) return
        if (rememberEnabled.value && rememberMethod.value && result?.jwt) saveMethodPreference(method.value + ':' + kind.value)
        if (isRegister.value && !result?.jwt) {
            notice.value = t('auth.registered')
            registrationComplete.value = true
            form.password = form.confirm = form.code = ''
            return
        }
        await complete(result)
    } catch (cause) {
        if (!cause.cancelled && !stopped) error.value = isReset.value && !resetComplete.value ? t('auth.resetFailed') : cause.message || t('auth.failed')
    }
    finally { submitting = false; if (!stopped) busy.value = false }
}
async function oauth(item) {
    if (oauthBusy.value || busy.value) return
    const popup = window.open('about:blank', 'clientarea-oauth', 'width=800,height=800')
    if (!popup) { error.value = t('auth.popupBlocked'); return }
    popup.opener = null
    oauthBusy.value = true
    error.value = ''
    try {
        const result = await authApi.oauthUrl(item.name)
        popup.location.href = routeUrl(result.url)
        clearInterval(popupTimer)
        const end = Date.now() + 300000
        popupTimer = setInterval(async () => {
            if (stopped || Date.now() > end) {
                clearInterval(popupTimer)
                oauthBusy.value = false
                if (!stopped) error.value = t('auth.oauthExpired')
                return
            }
            if (!popup.closed) return
            clearInterval(popupTimer)
            try {
                const data = await authApi.oauthToken({ signal: controller.signal })
                if (stopped) return
                if (data.jwt) await complete(data)
                else if (data.url) location.assign(checkoutAuthLink(routeUrl(data.url)))
                else error.value = t('auth.oauthIncomplete')
            } catch (cause) { if (!stopped) error.value = cause.message || t('auth.failed') }
            finally { oauthBusy.value = false }
        }, 500)
    } catch (cause) { popup.close(); oauthBusy.value = false; error.value = cause.message || t('auth.failed') }
}
async function pollQr(own) {
    if (stopped || !showQr.value || own !== qrVersion) return
    try {
        const data = await authApi.wxStatus({ ticket: qrData.value.ticket, token: qrData.value.token }, { signal: qrController.signal })
        if (stopped || !showQr.value || own !== qrVersion) return
        if (data.status === 'Success') return await complete(data)
        if (data.status === 'WaitBind') return location.assign(checkoutAuthLink(clientHref('oauth', { ticket: qrData.value.ticket, token: qrData.value.token })))
        if (data.status === 'SelectClient') {
            qrClients.value = data.client || []
            selectedClient.value = qrClients.value.find(client => Number(client.status) === 1)?.id || ''
            return
        }
        if (data.status === 'Expired' || Date.now() > qrDeadline) { qrExpired.value = true; return }
        qrTimer = setTimeout(() => pollQr(own), 800)
    } catch (cause) { if (own === qrVersion && !qrController.signal.aborted) error.value = cause.message || t('auth.failed') }
}
async function refreshQr() {
    stopQr()
    const own = qrVersion
    qrController = new AbortController()
    qrLoading.value = true
    qrExpired.value = false
    qrData.value = null
    selectedClient.value = ''
    qrClients.value = []
    error.value = ''
    try {
        const data = await authApi.wxQr({ signal: qrController.signal })
        if (stopped || own !== qrVersion || !showQr.value) return
        qrData.value = data
        qrDeadline = Date.now() + 300000
        pollQr(own)
    } catch (cause) { if (own === qrVersion && !qrController.signal.aborted) error.value = cause.message || t('auth.failed') }
    finally { if (own === qrVersion) qrLoading.value = false }
}
async function selectQrClient() {
    if (busy.value || !selectedClient.value) return
    const own = qrVersion
    busy.value = true
    try {
        const result = await authApi.wxSelect({ ticket: qrData.value.ticket, token: qrData.value.token, client_id: selectedClient.value })
        if (!stopped && own === qrVersion) await complete(result)
    }
    catch (cause) { if (!stopped && own === qrVersion) error.value = cause.message || t('auth.failed') }
    finally { busy.value = false }
}
watch(showQr, value => { if (value) refreshQr(); else stopQr() })
watch([kind, method], () => { form.code = ''; oauthCaptcha = {}; formRef.value?.clearValidate(); error.value = ''; notice.value = '' })
watch(bindingKey, (_, previous) => {
    form.code = ''
    notice.value = error.value = ''
    oauthCaptcha = {}
    if (isOauth.value && fields.value.length) setFields([])
    if (isLogin.value && previous && JSON.parse(previous)[1] && !loading.value) form.password = ''
})
watch([title, () => settings.value.website_name], ([value, website]) => { document.title = clientPageTitle(value, website) }, { immediate: true })
function restoreLogin(event) {
    // A cached document may retain an unfinished captcha or provider callback.
    if (isLogin.value && event.persisted) location.reload()
}
onMounted(() => {
    window.addEventListener('pageshow', restoreLogin)
    loadBranding()
    if (readClientToken() && (isLogin.value || isOauth.value)) location.replace(clientHref('home'))
    else initialize()
})
onBeforeUnmount(() => { window.removeEventListener('pageshow', restoreLogin); stopped = true; ++version; controller?.abort(); brandingController?.abort(); stopQr(); clearInterval(cooldownTimer); clearInterval(popupTimer) })
</script>

<template>
    <section class="client-auth" :class="{ 'client-auth--screen': !isOauth }" :aria-busy="loading || busy">
        <a href="/" class="client-auth__logo" :aria-label="t('auth.home')"><img v-if="logoUrl" :src="logoUrl" alt="" /></a>
        <div ref="stage" class="client-auth__stage" :class="{ 'client-auth__stage--solo': promotion === null }">
        <div ref="panel" class="client-auth__panel" @input.capture="usedForm = true" @click.capture="usedForm = true" @focusin="revealField">
            <a v-if="isLogin" :href="checkoutAuthLink(clientHref('forget'))" class="client-auth__forgot">{{ t('auth.forgotLink') }}</a>
            <ADropdown v-if="Number(settings.lang_home_open) !== 0 && availableLanguages.length > 1" trigger="click" position="br" :disabled="busy || sending" @select="changeLanguage"><AButton class="client-auth__language" type="text" :disabled="busy || sending" :aria-label="t('auth.language')"><IconLanguage /></AButton><template #content><ADoption v-for="item in availableLanguages" :key="item.value" :value="item.value">{{ item.label }}</ADoption></template></ADropdown>
            <header class="client-auth__heading"><h1>{{ title }}</h1><p v-if="isLogin && (Number(settings.register_email) === 1 || Number(settings.register_phone) === 1)">{{ t('auth.noAccount') }} <a :href="checkoutAuthLink(clientHref('regist'))">{{ t('auth.registerLink') }}</a></p><template v-else-if="isOauth"><p>{{ t('auth.oauthExisting') }}</p><p class="client-auth__oauth-hint">{{ t('auth.oauthCreate') }}</p><a v-if="error" :href="checkoutAuthLink(clientHref('login'))">{{ t('auth.backLogin') }}</a></template><p v-else-if="!isLogin">{{ t('auth.haveAccount') }} <a :href="checkoutAuthLink(clientHref('login'))">{{ t('auth.loginLink') }}</a></p></header>
            <p v-if="checkoutPending" class="client-auth__info">{{ t('auth.resumeCheckout') }}</p>
            <p v-if="pageOptions.intro" class="client-auth__info">{{ pageOptions.intro }}</p>
            <div v-if="loading" class="client-auth__state"><ASpin :size="28" /><p>{{ t('auth.loading') }}</p></div>
            <template v-else-if="loadError"><AAlert type="error">{{ loadError }}</AAlert><AButton type="primary" @click="initialize">{{ t('auth.reload') }}</AButton></template>
            <template v-else>
                <AAlert v-if="error" type="error" class="client-auth__alert" role="alert">{{ error }}</AAlert>
                <AAlert v-if="notice" type="success" class="client-auth__alert" role="status">{{ notice }}</AAlert>
                <a v-if="registrationComplete" class="client-auth__redirect" :href="checkoutAuthLink(clientHref('login'))">{{ t('auth.loginLink') }}</a>
                <div v-else-if="showQr" class="client-auth__qr">
                    <ASpin v-if="qrLoading" :size="32" />
                    <template v-else-if="qrClients.length"><h2>{{ t('auth.selectAccount') }}</h2><ARadioGroup v-model="selectedClient" direction="vertical"><ARadio v-for="client in qrClients" :key="client.id" :value="client.id" :disabled="Number(client.status) !== 1">{{ maskedDestination(client.username) }}</ARadio></ARadioGroup><AButton type="primary" long :loading="busy" :disabled="!selectedClient" @click="selectQrClient">{{ t('auth.continue') }}</AButton></template>
                    <template v-else><img v-if="imageUrl && !qrExpired" :src="imageUrl" :alt="t('auth.qrHint')" /><p>{{ t(qrExpired ? 'auth.qrExpired' : 'auth.qrHint') }}</p><p v-if="pageOptions.qrHelp">{{ pageOptions.qrHelp }}</p><AButton @click="refreshQr">{{ t('auth.refreshQr') }}</AButton></template>
                </div>
                <AForm v-else-if="accountKinds.length" ref="formRef" :model="form" :rules="rules" layout="vertical" novalidate :disabled="busy || sending" :scroll-to-first-error="true" @keydown.enter.capture="preventComposingSubmit" @submit-success="submit" @submit-failed="highlightError">
                    <ol v-if="isReset && Number(pageOptions.showSteps) === 1" class="client-auth__steps" :aria-label="t('auth.forget')">
                        <li v-for="(name, index) in ['receiver','setPassword','result']" :key="name" :aria-current="resetStep === index + 1 ? 'step' : undefined">
                            <span>{{ index + 1 }}</span>{{ t(`auth.${name}`) }}
                        </li>
                    </ol>
                    <SlidingTabs v-if="accountKinds.length > 1 && !resetComplete" v-model="kind" class="client-auth__tabs" :label="t('auth.verifyMethod')" :options="accountKinds.map(value => ({ value, label: t(`auth.${value}`), disabled: busy || sending }))" />
                    <AFormItem :field="kind" :label="t(`auth.${kind}`)" class="client-auth__field">
                        <div class="client-auth__account" :class="{ 'is-phone': kind === 'phone' }"><ASelect v-if="kind === 'phone'" :model-value="selectedCountry" :options="countryOptions" :aria-label="t('auth.phoneCode')" allow-search :filter-option="true" :trigger-props="{ position: 'bl', autoFitPosition: true, contentClass: 'client-auth-country-popup', contentStyle: { minWidth: '220px', maxWidth: 'calc(100vw - 32px)' } }" class="client-auth__country" :disabled="resetComplete || sending || busy" @change="selectCountry"><template #label="{ data }">+{{ data.phoneCode }}</template></ASelect><AInput v-model="form[kind]" :disabled="resetComplete || sending || busy" :type="kind === 'email' ? 'email' : 'tel'" :autocomplete="kind === 'email' ? 'username' : 'tel-national'" :placeholder="t(`auth.${kind}`)" :input-attrs="{ 'aria-label': t(`auth.${kind}`) }" allow-clear /></div>
                    </AFormItem>
                    <AFormItem v-if="codeRequired" field="code" :label="t('auth.code')" class="client-auth__field"><div class="client-auth__code client-auth__verification" @paste.capture="pasteCode"><AInput v-model="form.code" autocomplete="one-time-code" :placeholder="t('auth.code')" :max-length="6" :input-attrs="{ inputmode: 'numeric', 'aria-label': t('auth.code') }" /><AButton type="primary" class="client-auth__send-code" :loading="sending" :disabled="busy || sending || cooldown > 0" @click="sendCode">{{ cooldown ? t('auth.resend', { seconds: cooldown }) : t('auth.sendCode') }}</AButton></div></AFormItem>
                    <details v-if="codeRequired && (codeHelp || (isReset && (pageOptions.missingCodeHelp || safeSiteUrl(pageOptions.appealUrl))))" class="client-auth__assistance">
                        <summary>{{ t('auth.missingCode') }}</summary>
                        <p v-if="isReset && pageOptions.missingCodeHelp">{{ pageOptions.missingCodeHelp }}</p>
                        <p v-if="codeHelp">{{ codeHelp }}</p>
                        <a v-if="isReset && safeSiteUrl(pageOptions.appealUrl)" :href="safeSiteUrl(pageOptions.appealUrl)" target="_blank" rel="noopener noreferrer">{{ t('auth.appeal') }}</a>
                    </details>
                    <AFormItem v-if="passwordShown" field="password" :label="t(isReset && !resetComplete ? 'auth.newPassword' : 'auth.password')" class="client-auth__field client-auth__password-field"><AInputPassword v-model="form.password" :autocomplete="isLogin || resetComplete ? 'current-password' : 'new-password'" :placeholder="t(isLogin || resetComplete ? 'auth.password' : useStrongRule ? 'auth.strongPlaceholder' : 'auth.passwordPlaceholder')" :input-attrs="{ 'aria-label': t('auth.password') }" @focus="passwordFocused = true" @blur="passwordFocused = false" /><div v-if="showRequirements" class="client-auth__password-rules" role="status"><strong>{{ t('auth.passwordRules') }}</strong><span v-for="(passed, rule) in passwordRequirements" :key="rule" :class="{ 'is-passed': passed }"><IconCheckCircleFill v-if="passed" /><IconCheckCircle v-else />{{ t(`auth.passwordRule_${rule}`) }}</span></div></AFormItem>
                    <AFormItem v-if="passwordShown && !isLogin && !resetComplete" field="confirm" :label="t('auth.confirmPassword')" :validate-trigger="['input','blur']" class="client-auth__field"><AInputPassword v-model="form.confirm" autocomplete="new-password" :placeholder="t('auth.confirmPassword')" :input-attrs="{ 'aria-label': t('auth.confirmPassword') }" /></AFormItem>
                    <p v-if="isLogin && method === 'password' && pageOptions.passwordHelp" class="client-auth__info">{{ pageOptions.passwordHelp }}</p>
                    <p v-if="isOauth && account" class="client-auth__info">{{ t('auth.bindTarget', { target: maskedDestination(account) }) }}</p>
                    <template v-if="isRegister || isOauth">
                        <template v-for="field in orderedFields" :key="field.id">
                        <AButton v-if="collapseExtras && field === optionalFields[0]" class="client-auth__optional" type="text" :aria-expanded="Boolean(optionalExpanded)" @click="optionalExpanded = !optionalExpanded">{{ t(optionalExpanded ? 'auth.lessFields' : 'auth.moreFields', { count: optionalFields.length }) }}</AButton>
                        <AFormItem v-show="!collapseExtras || Number(field.required) || optionalExpanded" :field="`customFields.${field.id}`" :label="field.name" :extra="[field.description, examples.get(field.name)].filter(Boolean).join(' · ')">
                            <ASelect v-if="field.type === 'dropdown'" v-model="form.customFields[field.id]" :options="field.options.map(value => ({ value, label: value }))" :aria-label="field.name" />
                            <ACheckbox v-else-if="field.type === 'tickbox'" :model-value="String(form.customFields[field.id]) === '1'" @change="form.customFields[field.id] = $event ? '1' : '0'">{{ field.description || field.name }}</ACheckbox>
                            <div v-else-if="field.type === 'dropdown_text'" class="client-auth__code"><ASelect v-model="fieldPrefixes[field.id]" :options="field.options.map(value => ({ value, label: value }))" :aria-label="field.name" /><AInput v-model="form.customFields[field.id]" :input-attrs="{ 'aria-label': field.name }" /></div>
                            <ATextarea v-else-if="field.type === 'textarea'" v-model="form.customFields[field.id]" :auto-size="{ minRows: 3, maxRows: 8 }" :style="{ resize: 'none' }" :aria-label="field.name" />
                            <AInput v-else v-model="form.customFields[field.id]" :input-attrs="{ 'aria-label': field.name }" />
                        </AFormItem>
                        </template>
                    </template>
                    <ACheckbox v-if="rememberEnabled" :model-value="rememberMethod" class="client-auth__remember" @change="togglePreference">{{ t('auth.rememberMethod') }}</ACheckbox>
                    <div class="client-auth__agreement"><ACheckbox v-model="form.accepted">{{ t(isRegister ? 'auth.registerAgreement' : 'auth.agreement') }}<a v-if="safeAuthUrl(settings.terms_service_url)" :href="safeAuthUrl(settings.terms_service_url)" target="_blank" rel="noopener noreferrer" @click.stop>{{ t('auth.terms') }}</a><span v-else>{{ t('auth.terms') }}</span>{{ t('auth.and') }}<a v-if="safeAuthUrl(settings.terms_privacy_url)" :href="safeAuthUrl(settings.terms_privacy_url)" target="_blank" rel="noopener noreferrer" @click.stop>{{ t('auth.privacy') }}</a><span v-else>{{ t('auth.privacy') }}</span></ACheckbox></div>
                        <ACheckbox v-if="showSale" v-model="form.hasSale" class="client-auth__sale">{{ t('auth.sale') }}</ACheckbox>
                        <AFormItem v-if="showSale && form.hasSale" field="sale" :label="t('auth.saleNumber')"><AInput v-if="Number(saleConfig.register_select_sale) === 0" v-model="form.sale" /><ASelect v-else v-model="form.sale" :options="(saleConfig.sales || []).map(item => ({ value: item.sale_number, label: item.name }))" :placeholder="t('auth.chooseSale')" allow-search /></AFormItem>
                    <AButton type="primary" html-type="submit" long :loading="busy" :disabled="busy || sending || oauthBusy">{{ submitLabel }}</AButton>
                </AForm>
                <AAlert v-else type="warning">{{ t('auth.noMethods') }}</AAlert>
                <div v-if="isLogin" class="client-auth__switch"><AButton v-if="canPasswordLogin && canCodeLogin && !showQr" long :disabled="busy || sending" @click="switchLoginMethod">{{ t(method === 'password' ? 'auth.codeLogin' : 'auth.passwordLogin') }}</AButton><AButton v-if="wxEnabled" class="client-auth__qr-toggle" type="text" :disabled="busy || sending" :aria-label="t(showQr ? 'auth.normalLogin' : 'auth.qrLogin')" @click="showQr = !showQr"><IconDesktop v-if="showQr" /><IconQrcode v-else /></AButton></div>
                <template v-if="isLogin && settings.oauth?.length"><ADivider>{{ t('auth.thirdParty') }}</ADivider><div class="client-auth__providers"><AButton v-for="provider in settings.oauth" :key="provider.name" :disabled="oauthBusy || busy || sending" @click="oauth(provider)"><img v-if="safeAuthUrl(provider.img)" :src="safeAuthUrl(provider.img)" alt="" />{{ provider.title || provider.name }}</AButton></div></template>
                <p v-if="isOauth && error && pageOptions.providerHelp" class="client-auth__info">{{ pageOptions.providerHelp }}</p>
                <div v-if="helpUrl || supportIds.length" class="client-auth__help">
                    <a v-if="helpUrl" :href="helpUrl" target="_blank" rel="noopener noreferrer">{{ helpLabel }}</a>
                    <SiteContact v-if="supportIds.length" :ids="supportIds" />
                </div>
                <a v-if="settings.login_register_redirect_show && safeAuthUrl(settings.login_register_redirect_url)" class="client-auth__redirect" :href="safeAuthUrl(settings.login_register_redirect_url)" :target="settings.login_register_redirect_blank ? '_blank' : '_self'" rel="noopener noreferrer">{{ settings.login_register_redirect_text }}</a>
            </template>
            <AuthCaptcha ref="captcha" />
        </div>
        <aside v-if="promotion !== null" class="client-auth__promotion" :aria-busy="brandingLoading">
            <div class="client-auth__preview" :inert="longPromotion">
            <Teleport :to="promoDialog || 'body'" :disabled="!showPromotion || !promoDialog">
            <div ref="promoContent" class="client-auth__promotion-content">
            <template v-if="promotion">
                <img v-if="safeSiteUrl(promotion.picture)" class="client-auth__art" :src="safeSiteUrl(promotion.picture)" alt="" @error="$event.target.hidden = true" :key="promotion.picture" />
                <div v-if="promotion.headline" class="client-auth__promotion-title">{{ promotion.headline }}</div>
                <div v-if="promotion.description" class="client-auth__promotion-text client-auth__custom-text">{{ promotion.description }}</div>
                <a v-if="promotion.button && safeSiteUrl(promotion.link)" class="client-auth__promotion-link" :href="safeSiteUrl(promotion.link)" target="_blank" rel="noopener noreferrer">{{ promotion.button }}</a>
            </template>
            <template v-else-if="brandingError"><AAlert type="warning">{{ brandingError }}<AButton type="text" :loading="brandingLoading" @click="loadBranding">{{ t('auth.retry') }}</AButton></AAlert></template>
            <template v-else>
                <div v-if="brandingHtml.login_tit" class="client-auth__promotion-title" v-html="brandingHtml.login_tit" />
                <div v-if="brandingHtml.login_tips" class="client-auth__promotion-text" v-html="brandingHtml.login_tips" />
                <a v-if="branding.login_urlname && safeAuthUrl(branding.login_url)" :href="safeAuthUrl(branding.login_url)" class="client-auth__promotion-link">{{ branding.login_urlname }}</a>
            </template>
            </div>
            </Teleport>
            </div>
            <AButton v-if="longPromotion" type="text" @click="showPromotion = true">{{ globalI18n.t('index.viewAll') }}</AButton>
            <AModal v-if="longPromotion" v-model:visible="showPromotion" :title="globalI18n.t('index.bannerButton')"
                :footer="false" :body-style="{ maxHeight:'70vh', overflowY:'auto' }">
                <div ref="promoDialog" class="client-auth__full-promotion"></div>
            </AModal>
        </aside>
        </div>
        <footer class="client-auth__footer"><a v-if="branding.icp" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer"><img :src="filingIcon" alt="" />{{ branding.icp }}</a><a v-if="branding.police" href="https://beian.mps.gov.cn/#/query/webSearch" target="_blank" rel="noopener noreferrer"><img :src="filingIcon" alt="" />{{ branding.police }}</a><div v-if="brandingHtml.copyright" v-html="brandingHtml.copyright" /></footer>
    </section>
    <AuthSecurity ref="security" :common-data="settings" />
</template>

<style scoped>
@font-face{font-family:HeziAuth;src:url('./auth-assets/harmony-bold.woff2') format('woff2');font-weight:400 700;font-display:swap}
.client-auth{--primary-6:0,86,255;--auth-unit:75px;position:relative;min-height:var(--client-content-height, 100vh);width:100%;padding:84px 32px 0;display:grid;grid-template-rows:1fr auto;gap:24px;background:#eceef2 url('./auth-assets/background.jpg') center/cover no-repeat;color:#1e2736;font-family:HeziAuth,'Microsoft YaHei',sans-serif;box-sizing:border-box;font-size:14.5px}
.client-auth :deep(*){box-sizing:border-box;border-radius:0;font-family:inherit}.client-auth__stage{display:grid;grid-template-columns:392px minmax(0,450px);gap:88px;align-items:center;align-self:center;justify-self:center;max-width:100%;width:930px}
.client-auth__logo{position:absolute;top:20px;left:20px;display:flex;align-items:center;height:70px;color:#0052d9;font-size:24px}.client-auth__logo img{height:70px;width:200px;object-fit:contain}.client-auth__panel{position:relative;padding:calc(.7 * var(--auth-unit));background:#fff;min-width:0}.client-auth__heading h1{font-size:26px;font-size:clamp(26px,calc(.28 * var(--auth-unit)),28px);line-height:1.35;margin:0;font-weight:400}.client-auth__heading p{margin:18px 0 0;font-size:14.5px;line-height:1.6}.client-auth__heading{margin-bottom:calc(.6 * var(--auth-unit))}
.client-auth__language.arco-btn{position:absolute;right:10px;top:10px;width:30px;height:30px;padding:5px;background:#f0f0f0;color:#444}.client-auth__language :deep(svg){width:20px;height:20px;transition:transform var(--client-motion-hover,300ms ease)}.client-auth__language:hover :deep(svg){transform:rotate(180deg)}.client-auth__forgot{position:absolute;top:0;left:0;padding:6px 28px 6px 10px;clip-path:polygon(0 0,100% 0,78% 100%,0 100%);font-size:13.5px;background:#0056ff4d;color:#003cabcc!important}.client-auth__forgot:hover{background:#0055ff26}
.client-auth__state{text-align:center;padding:50px 0}.client-auth__alert{margin-bottom:18px}.client-auth__tabs{margin-bottom:24px}.client-auth__tabs :deep(.client-tabs){padding:6px 8px;background:#eee;gap:10px}.client-auth__tabs :deep(.client-tabs__slider){top:6px;bottom:6px;box-shadow:none}.client-auth__tabs :deep(button){height:30px;padding:0 14px;color:#606266;font-size:14.5px}.client-auth__tabs :deep(button[aria-selected=true]){color:#1e2736}
.client-auth__account,.client-auth__code{display:flex;width:100%;gap:10px;min-width:0}.client-auth__country{width:100px;flex-shrink:0}.client-auth__account>.arco-input-wrapper,.client-auth__code>.arco-input-wrapper{min-width:0}.client-auth__code>.arco-btn{flex-shrink:0}.client-auth__code>.arco-select{width:110px;flex-shrink:0}.client-auth__panel :deep(.arco-form-item){margin-bottom:20px}.client-auth__field :deep(.arco-form-item-label-col){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.client-auth__panel :deep(.arco-input-wrapper),.client-auth__panel :deep(.arco-select-view-single),.client-auth__panel :deep(.arco-textarea-wrapper){background:#f2f3f5;border:1px solid transparent;box-shadow:none}.client-auth__panel :deep(.arco-input-wrapper),.client-auth__panel :deep(.arco-select-view-single){min-height:46px}.client-auth__panel :deep(.arco-input-wrapper:hover),.client-auth__panel :deep(.arco-input-focus),.client-auth__panel :deep(.arco-select-view-focus){border-color:#0056ff;background:#fff}.client-auth__panel :deep(.arco-btn){min-height:44px}.client-auth__panel :deep(.arco-btn-primary){font-size:16px;box-shadow:none}.client-auth__panel :deep(.arco-checkbox-icon){border-radius:0}.client-auth__panel :deep(.arco-divider-text){color:#999;font-size:14.5px}
.client-auth__agreement{display:flex;flex-wrap:wrap;align-items:center;gap:2px 5px;margin:0 0 22px;font-size:12.5px;line-height:1.8}.client-auth__agreement :deep(.arco-checkbox-label){font-size:12.5px}.client-auth a{color:#0052d9;text-decoration:none}.client-auth a:hover,.client-auth a:focus-visible{text-decoration:none}.client-auth__switch{margin-top:14px}.client-auth__switch>.arco-btn{background:#fff;border:1px solid #dcdfe6;color:#606266}.client-auth__switch>.client-auth__qr-toggle{position:absolute;right:calc(.7 * var(--auth-unit));top:calc(.7 * var(--auth-unit));width:42px;height:42px;min-height:0;padding:0;border:0;color:#0056ff;background:transparent}.client-auth__qr-toggle :deep(svg){width:40px;height:40px}.client-auth__providers{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}.client-auth__providers img{width:32px;height:32px;object-fit:contain;margin-right:6px}.client-auth__providers :deep(.arco-btn){padding:6px;background:transparent}.client-auth__redirect{display:block;text-align:center;font-size:13.5px;margin-top:18px}.client-auth__sale{margin-bottom:14px}
.client-auth__promotion{display:flex;flex-direction:column;align-items:flex-start;gap:30px;min-width:0;overflow-wrap:anywhere}.client-auth__promotion-title{font-size:28px;line-height:1.5}.client-auth__promotion-text{font-size:14.5px;line-height:1.9}.client-auth__promotion :deep(p){margin:0}.client-auth__promotion-link{font-size:15.5px;padding:10px 20px;border:1px solid #0052d9;background:#fff}.client-auth__promotion-link:hover{background:#ecf2fe;text-decoration:none!important}.client-auth__footer{position:absolute;left:0;bottom:0;width:100%;min-height:60px;padding:12px 20px;display:flex;align-items:center;justify-content:center;gap:8px 20px;flex-wrap:wrap;background:#ffffff5e;backdrop-filter:blur(10px);font-size:12.5px;line-height:1.6;color:#777}.client-auth__footer>a{display:flex;align-items:center;gap:5px;font-size:13.5px;color:#777}.client-auth__footer img{width:15px;height:15px}.client-auth__footer :deep(p){margin:0}
.client-auth__qr{display:flex;flex-direction:column;align-items:center;gap:18px;min-height:290px;text-align:center}.client-auth__qr>img{width:210px;height:210px;object-fit:contain}.client-auth__qr p{color:#86909c;font-size:13.5px}.client-auth__qr h2{font-size:18px}
.client-auth__panel :deep(.arco-input-wrapper .arco-input),
.client-auth__panel :deep(.arco-select-view-single),
.client-auth__panel :deep(.arco-form-item-label) { font-size: 14.5px; }
.client-auth__panel :deep(.arco-form-item-message),
.client-auth__panel :deep(.arco-form-item-extra) { font-size: 12.5px; }
.client-auth__panel>.client-auth__language.arco-btn{min-height:30px}
.client-auth__promotion-title{font-size:24px}.client-auth__promotion-text,.client-auth__promotion-link,.client-auth__panel :deep(.arco-btn-primary){font-size:14.5px}.client-auth__qr h2{font-size:16px}
.client-auth__promotion :deep(h1),.client-auth__promotion :deep(h2),.client-auth__promotion :deep(h3),.client-auth__promotion :deep(h4),.client-auth__promotion :deep(h5),.client-auth__promotion :deep(h6){font-size:inherit;line-height:inherit;margin:0}.client-auth__promotion-link{max-width:100%;overflow-wrap:anywhere}.client-auth__panel :deep(.arco-form-item-label){white-space:normal;overflow-wrap:anywhere}.client-auth__providers :deep(.arco-btn){max-width:100%;height:auto;white-space:normal;overflow-wrap:anywhere;min-width:0}
.client-auth__footer{overflow-wrap:anywhere}.client-auth__footer>div{min-width:0;max-width:100%}
.client-auth__logo{top:16px;height:56px}.client-auth__logo img{width:180px;height:56px}.client-auth__panel{padding:44px 40px 36px}.client-auth__heading{margin-bottom:32px}.client-auth__heading p{margin-top:12px}.client-auth__tabs{margin-bottom:18px}.client-auth__panel :deep(.arco-form-item){margin-bottom:16px}.client-auth__panel :deep(.arco-input-wrapper),.client-auth__panel :deep(.arco-select-view-single){min-height:40px}.client-auth__panel :deep(.arco-btn){min-height:40px}.client-auth__agreement{margin-bottom:18px}.client-auth__switch{margin-top:10px}.client-auth__switch>.client-auth__qr-toggle{top:44px;right:40px;width:34px;height:34px;min-height:0}.client-auth__qr-toggle :deep(svg){width:32px;height:32px}.client-auth__promotion{gap:24px}.client-auth__promotion-link{padding:8px 16px}.client-auth__footer{position:static;width:calc(100% + 64px);margin-left:-32px;min-height:52px;padding:10px 20px}.client-auth__qr{min-height:250px;gap:14px}.client-auth__qr>img{width:180px;height:180px}
.client-auth__tabs :deep(.client-tabs){padding:6px;background:#f1f2f5;gap:0}.client-auth__tabs :deep(button){height:32px;padding:0 12px;color:#16181d}.client-auth__tabs :deep(button[aria-selected=true]){color:#2766ff}
/* Original auth links: 500ms navigation/ribbon feedback; 300ms promotion/language feedback. */
.client-auth__heading a{transition:opacity .5s cubic-bezier(.49,0,.01,1)}.client-auth__heading a:hover{opacity:.7}.client-auth__forgot{transition:background-color .5s cubic-bezier(.49,0,.01,1)}.client-auth__promotion-link{transition:background-color var(--client-motion-hover,300ms ease),border-color var(--client-motion-hover,300ms ease),color var(--client-motion-hover,300ms ease)}.client-auth__language.arco-btn{transition:background-color var(--client-motion-hover,300ms ease)}.client-auth__language.arco-btn:hover:not(:disabled){background:#afafaf}.client-auth__footer>a:hover{color:#0058ff}
@media(max-width:1100px) and (min-width:769px){.client-auth{padding-left:24px;padding-right:24px}.client-auth__stage{gap:40px;grid-template-columns:376px minmax(0,1fr)}.client-auth__promotion-title{font-size:24px}.client-auth__footer{width:calc(100% + 48px);margin-left:-24px}}
@media(max-height:700px) and (min-width:769px){.client-auth{padding-top:64px;gap:12px}.client-auth__logo{top:10px;height:44px}.client-auth__logo img{width:160px;height:44px}.client-auth__panel{padding:32px 36px 24px}.client-auth__heading{margin-bottom:24px}.client-auth__heading p{margin-top:8px}.client-auth__tabs{margin-bottom:14px}.client-auth__panel :deep(.arco-form-item){margin-bottom:14px}.client-auth__agreement{margin-bottom:14px}.client-auth__switch{margin-top:8px}.client-auth__switch>.client-auth__qr-toggle{top:32px;right:36px}.client-auth__footer{min-height:44px;padding:8px 16px}}
@supports(width:clamp(72px,5.208333vw,100px)){.client-auth{--auth-unit:clamp(72px,5.208333vw,100px)}}
@media(max-width:768px){.client-auth{display:block;padding:0 3vw 40px;background:#fff url('./auth-assets/mobile-background.svg') top/cover no-repeat}.client-auth__stage{display:block;width:100%;max-width:520px;margin:auto}.client-auth__logo{position:static;width:100%;max-width:520px;margin:auto;height:20vw;min-height:90px;padding:10px 5vw;box-sizing:border-box}.client-auth__logo img{width:40vw;max-width:180px;height:18vw;max-height:80px}.client-auth__panel{padding:5vw;background:transparent}.client-auth__heading{margin-bottom:44px}.client-auth__heading h1{font-size:28px}.client-auth__heading p{font-size:13.5px;margin-top:14px}.client-auth__language.arco-btn{top:0;right:3vw;width:32px;height:32px;min-height:0}.client-auth__forgot{top:0}.client-auth__heading{padding-top:20px}.client-auth__panel :deep(.arco-input-wrapper),.client-auth__panel :deep(.arco-select-view-single){background:#fff;min-height:44px;border-color:#e4e7ed}.client-auth__panel :deep(.arco-btn){min-height:40px}.client-auth__country{width:88px}.client-auth__code{gap:7px}.client-auth__code>.arco-btn{padding:0 10px}.client-auth__panel :deep(.arco-btn-primary){font-size:14.5px}.client-auth__switch>.client-auth__qr-toggle{top:26px;right:5vw;min-height:0}.client-auth__promotion,.client-auth__footer{display:none}}
@media(max-width:768px){.client-auth{padding-bottom:24px}.client-auth__stage,.client-auth__logo{max-width:480px}.client-auth__logo{height:84px;min-height:84px;padding:8px 20px}.client-auth__logo img{width:160px;height:56px;max-height:56px}.client-auth__panel{padding:20px}.client-auth__heading{padding-top:16px;margin-bottom:28px}.client-auth__heading p{margin-top:12px}.client-auth__panel :deep(.arco-input-wrapper),.client-auth__panel :deep(.arco-select-view-single){min-height:40px}.client-auth__switch>.client-auth__qr-toggle{top:34px;right:20px}.client-auth__panel>.client-auth__language.arco-btn{min-height:30px}}
@media(max-width:390px){.client-auth__panel{padding:18px}.client-auth__logo{height:80px;min-height:80px;padding-left:18px}.client-auth__switch>.client-auth__qr-toggle{right:18px}}
/* Original field groups: country prefix inside the phone row; verification action joined on the right. */
.client-auth{grid-template-columns:minmax(0,1fr)}
.client-auth__account :deep(.client-auth__country){flex:0 0 84px;width:84px}
.client-auth .client-auth__panel .client-auth__account.is-phone :deep(.arco-input-wrapper),.client-auth .client-auth__panel .client-auth__account.is-phone :deep(.arco-select-view-single){height:38px;min-height:38px;border:0;background:transparent;box-shadow:none}
.client-auth__account :deep(.arco-input-wrapper){flex:1;min-width:0}
.client-auth__stage{width:1018px;grid-template-columns:480px minmax(0,450px)}.client-auth__account.is-phone{gap:0;height:40px;min-width:0;border:1px solid transparent;background:var(--color-fill-2,#f2f3f5)}.client-auth__account.is-phone:hover{border-color:#0056ff}.client-auth__account.is-phone:focus-within{border-color:#0056ff;background:var(--color-bg-2,#fff)}.client-auth__account.is-phone>.arco-input-wrapper{height:38px;min-height:38px;border:0;background:transparent;box-shadow:none}.client-auth__account.is-phone :deep(.arco-select-view-single){height:38px;min-height:38px;border:0;background:transparent;box-shadow:none}.client-auth__country{width:84px}.client-auth__verification{gap:0}.client-auth__verification>.arco-input-wrapper{flex:1}.client-auth__verification>.client-auth__send-code{margin:0;padding:0 14px;min-height:40px;font-size:13.5px;box-shadow:none}
.client-auth__agreement > .arco-checkbox { display: flex; align-items: flex-start; min-width: 0; font: inherit; white-space: normal; }
.client-auth__agreement :deep(.arco-checkbox-icon-hover) { display: inline-flex; align-items: center; flex: none; height: 1lh; line-height: inherit; }
.client-auth__agreement :deep(.arco-checkbox-label) { min-width: 0; white-space: normal; }
.client-auth__agreement a { margin: 0 2px; }
.client-auth__heading .client-auth__oauth-hint{margin-top:6px;font-size:13.5px}.client-auth a,.client-auth a:hover,.client-auth a:focus,.client-auth a:focus-visible{text-decoration:none!important}
.client-auth__password-field :deep(.arco-form-item-content){position:relative}.client-auth__password-rules{position:absolute;z-index:20;top:calc(100% + 8px);left:0;width:100%;padding:12px 14px;border:1px solid var(--color-border-2,#e5e8ef);background:var(--color-bg-2,#fff);box-shadow:0 5px 16px #00000012;color:var(--color-text-2,#606266);font-size:12.5px;line-height:20px}.client-auth__password-rules>strong{display:block;font-size:13.5px;margin-bottom:6px}.client-auth__password-rules>span{display:flex;align-items:flex-start;gap:6px;margin-top:3px}.client-auth__password-rules svg{flex:none;margin-top:3px}.client-auth__password-rules .is-passed{color:#21ba45}
@media(max-width:1100px) and (min-width:769px){.client-auth__stage{grid-template-columns:440px minmax(0,1fr)}}
@media(max-width:768px){.client-auth__stage{width:100%}.client-auth__account :deep(.client-auth__country){flex-basis:76px;width:76px}}
@media(max-width:768px){.client-auth__forgot,.client-auth__forgot:hover,.client-auth__forgot:focus-visible,.client-auth__forgot:active{background:transparent;color:rgb(var(--primary-6))!important;clip-path:none;padding:6px 10px}}
@media(prefers-reduced-motion:reduce) { .client-auth :deep(*) { animation:none!important;transition:none!important; }.client-auth__language :deep(svg){transform:none!important} }
.client-auth__preview { width:100%; min-width:0 }
.client-auth__promotion-content { display:flex; flex-direction:column; align-items:flex-start; gap:24px; overflow-wrap:anywhere }
.client-auth__promotion-content :deep(p) { margin:0 }
.client-auth__promotion-content :deep(:is(h1,h2,h3,h4,h5,h6)) { font-size:inherit; line-height:inherit; margin:0 }
@media(min-width:769px) {
    .client-auth--screen {
        height:var(--client-content-height, 100vh);
        min-height:0;
        grid-template-rows:minmax(0,1fr) auto;
    }
    .client-auth--screen .client-auth__stage {
        align-self:stretch;
        grid-template-rows:minmax(0,1fr);
        min-height:0;
    }
    .client-auth--screen .client-auth__panel {
        min-height:0;
        max-height:100%;
        overflow-y:auto;
        overscroll-behavior-y:contain;
    }
    .client-auth--screen .client-auth__promotion { min-height:0; max-height:100%; }
    .client-auth--screen .client-auth__preview { min-height:0; overflow:clip }
    .client-auth__preview[inert] { mask-image:linear-gradient(black 85%, transparent) }
    .client-auth__promotion > .arco-btn { flex:none }
}
.client-auth__stage--solo { grid-template-columns:minmax(0,480px); justify-content:center }
.client-auth__info, .client-auth__assistance, .client-auth__steps, .client-auth__help, .client-auth__remember { color:var(--color-text-2,#414b60); font-size:13px; line-height:1.65; overflow-wrap:anywhere; margin:0 0 14px }
.client-auth__steps { padding:0; display:flex; gap:8px; list-style:none; justify-content:space-between }
.client-auth__steps li { display:flex; align-items:baseline; gap:5px; min-width:0; color:var(--color-text-2,#414b60); line-height:1.45 }
.client-auth__steps span { flex:none; width:19px; line-height:19px; text-align:center; background:var(--color-fill-2,#f2f3f5) }
.client-auth__steps [aria-current] { color:rgb(var(--primary-6)) }
.client-auth__steps [aria-current] span { background:rgb(var(--primary-6)); color:#fff }
.client-auth__assistance { margin-top:-8px }
.client-auth__assistance summary { cursor:pointer; color:var(--color-text-2,#414b60); width:fit-content; padding-block:3px }
.client-auth__assistance p { margin:6px 0; white-space:pre-wrap }
.client-auth__optional.arco-btn { margin:0 0 8px; padding:0; min-height:32px }
.client-auth__art { display:block; max-width:100%; height:auto; max-height:224px; object-fit:contain }
.client-auth__art[hidden] { display:none }
.client-auth__custom-text { white-space:pre-wrap }
.client-auth__help { display:flex; gap:12px; flex-wrap:wrap; align-items:center; justify-content:center; margin:16px 0 0 }
.client-auth__help>* { min-width:0; max-width:100% }
.client-auth__panel :deep(input), .client-auth__panel :deep(textarea) { scroll-margin-block:70px }
.client-auth__panel :deep(.arco-form-item-extra), .client-auth__panel :deep(.arco-alert-content) { overflow-wrap:anywhere }
@media(max-width:768px) {
    .client-auth__steps { font-size:12px; gap:6px }
    .client-auth__assistance summary { min-height:36px; display:flex; align-items:center; color:rgb(var(--primary-6)) }
    .client-auth__heading { overflow-wrap:anywhere }
}
</style>
