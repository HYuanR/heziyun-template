<script setup>
import ClientPageLoading from '../components/ClientPageLoading.vue'
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Avatar as AAvatar, Button as AButton, Card as ACard, Empty as AEmpty, Form as AForm, FormItem as AFormItem, InputNumber as AInputNumber, Modal as AModal, Popover as APopover, Spin as ASpin, Switch as ASwitch, Table as ATable, Tabs as ATabs, TabPane as ATabPane, Tag as ATag, Tooltip as ATooltip, Message } from '@arco-design/web-vue'
import { IconEye, IconEyeInvisible, IconCopy, IconArrowRight, IconInfoCircle, IconClose, IconCaretUp, IconCaretDown } from '@arco-design/web-vue/es/icon'
import { clientRequest } from '/api/clientarea.js'
import axios from 'axios'
import AccountAvatar from '@/components/AccountAvatar.vue'
import { imageUrl } from '@/utils/imageUrl.js'
import { useClientareaContext } from '../context.js'
import { CLIENT_ENTRY, catalogHref, clientHref, migratedHref } from '../routes.js'
import { useProductTable } from '../product-api.js'
import RechargeDialog from './finance/RechargeDialog.vue'
import messages from '../home-locales.js'
import { sanitizeDescriptionHtml } from '@/views/goodsList/utils/product-description.js'
import noHistoryImage from './home/assets/wujilu.webp'
import noDataImage from './home/assets/currentlyUnavailable.webp'
import referralImage from './home/assets/recommend.png'
import invitationImage from './home/assets/yaoqing.webp'
import wechatIcon from './home/assets/wechat.svg'
import heziWechatIcon from './home/hezi-assets/wx.svg'

const { t, locale } = useI18n({ useScope: 'local', messages })
const context = useClientareaContext()
const previewTheme = import.meta.env.DEV ? new URLSearchParams(location.search).get('homeTheme') : null
const developmentTheme = import.meta.env.DEV && document.querySelector('meta[name="hezi-client-url"]')?.content
const fallbackTheme = previewTheme === '0' || previewTheme === '1' ? previewTheme : developmentTheme || document.getElementById('addons_js')?.dataset.homeTheme
const homeTheme = context.commonData.home_theme
const heziHome = homeTheme === 'Hezi' || (homeTheme !== 'HeziPlus' && fallbackTheme === '0')
const HeziHomeProfile = defineAsyncComponent(() => import('./home/HeziHomeProfile.vue'))
const HeziHomeCards = defineAsyncComponent(() => import('./home/HeziHomeCards.vue'))
const HeziHomeDetails = defineAsyncComponent(() => import('./home/HeziHomeDetails.vue'))
const heziReferralText = {
    'zh-CN': '您将开启推介计划，请确认是否继续',
    'zh-HK': '您將開啟推廣計劃，請確認是否繼續',
    'en-US': 'Please confirm that you want to open the referral program.',
}
const account = ref({})
const { rows: products, meta: productMeta, loading: productsLoading, error: productsError, query: productQuery, load: loadProducts } = useProductTable(
    heziHome ? '/index/host' : '/client/host',
    () => heziHome ? {} : { status: 'Active' },
)
Object.assign(productQuery, heziHome ? { limit: 10 } : { limit: 5, orderby: 'due_time', sort: 'asc' })
const tickets = ref([])
const ticketStats = ref(null)
const memberLevels = ref([])
const notices = ref([])
const news = ref([])
const logs = ref([])
const certification = ref(null)
const credit = ref(null)
const coin = ref(null)
const voucherCount = ref(null)
const voucherAvailable = ref(false)
const promoter = ref(null)
const aboutUs = ref({})
const wechat = ref(null)
const wechatQr = ref('')
const wechatLoading = ref(false)
const wechatError = ref('')
const loading = ref(true)
const error = ref('')
const pluginError = ref(false)
const showMoney = ref(true)
const activeTab = ref('resource')
const newsTab = ref('news')
const hiddenHint = ref(false)
const recent = ref([])
const referralVisible = ref(false)
const referralBusy = ref(false)
const referralError = ref('')
const rechargeVisible = ref(false)
const reminderVisible = ref(false)
const reminderLoading = ref(false)
const reminderReady = ref(false)
const reminderBusy = ref(false)
const reminderError = ref('')
const reminder = reactive({ credit_remind: 0, credit_remind_amount: 0 })
let controller
let version = 0
let overviewVersion = 0
const profile = computed(() => ({ ...context.account, ...account.value }))
const latestActivity = computed(() => context.can('LogController::list') ? logs.value[0] : null)
const columns = computed(() => [
    { title: t('product'), dataIndex: 'product_name', width: 150 },
    { title: t('ip'), dataIndex: 'ip', width: 140 },
    { title: t('hostname'), slotName: 'host', width: 150 },
    { title: t('due'), titleSlotName: 'dueSort', slotName: 'due', width: 150 },
    { title: t('status'), slotName: 'status', width: 100 },
    { title: t('note'), dataIndex: 'client_notes', width: 120 },
])
const productPagination = computed(() => ({
    current: productQuery.page,
    pageSize: productQuery.limit,
    total: Number(productMeta.value.count) || 0,
    size: 'mini',
    hideOnSinglePage: true,
}))
const currency = computed(() => context.commonData.currency_prefix || '')
function hasPlugin(name) { return context.addonsLoaded && context.hasAddon(name) }
const referralAllowed = computed(() => hasPlugin('IdcsmartRecommend') && Number(promoter.value?.promoter?.permission) === 1)
const ticketEnabled = computed(() => hasPlugin('IdcsmartTicket') && context.can('TicketController::ticketList'))
const pendingTickets = computed(() => {
    const count = Number(ticketStats.value?.[1])
    return Number.isInteger(count) && count >= 0 ? count : null
})
const capabilities = computed(() => context.loading ? null : JSON.stringify([
    context.addonsLoaded ? context.addons.map(item => typeof item === 'string' ? item : item.name).sort() : null,
    context.permissionsLoaded ? context.can('LogController::list') : null,
    ...(heziHome ? [ticketEnabled.value, context.can('TicketController::statistic')] : []),
]))
const certified = computed(() => Number(certification.value?.is_certification) === 1 || Number(certification.value?.person?.status) === 1 || Number(certification.value?.company?.status) === 1)
const certificationHintHref = computed(() => hasPlugin('IdcsmartCertification') && Number(certification.value?.certification_open) === 1 && !certified.value && !hiddenHint.value
    ? pluginHref('IdcsmartCertification', 'authentication_select.htm') : '')
const security = computed(() => {
    const score = (Number(profile.value.credit) > 0 ? 10 : 0) + (profile.value.email ? 25 : 0) + (profile.value.phone ? 25 : 0) + (certified.value ? 40 : 0)
    return { score, label: t(score >= 80 ? 'safe' : score >= 40 ? 'medium' : 'low'), color: score >= 80 ? '#0cbf5b' : score >= 40 ? '#ff8a00' : '#f64041' }
})
const securityArcLength = Math.PI * 68
const contactTips = computed(() => ['tips1', 'tips2', 'tips3'].map(key => sanitizeDescriptionHtml(aboutUs.value[key] || '')).filter(Boolean))
const contactImage = computed(() => imageUrl(aboutUs.value.img))
const newsTabs = computed(() => [{ value: 'news', label: t('newsCenter'), addon: 'IdcsmartNews' }, { value: 'notices', label: t('noticeCenter'), addon: 'IdcsmartAnnouncement' }].filter(item => hasPlugin(item.addon)))
const stats = computed(() => [
    { label: t('using'), value: profile.value.host_active_num, href: clientHref('productList', { status: 'Active' }) },
    { label: t('all'), value: profile.value.host_num, href: clientHref('productList') },
    { label: t('unpaid'), value: profile.value.unpaid_order, href: clientHref('finance', { order_status: 'Unpaid' }) },
])
function money(value) { return showMoney.value ? value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value)) ? `${currency.value}${Number(value).toFixed(2)}` : '—' : '••••••' }
function date(value) { return Number(value) > 0 ? new Date(Number(value) * 1000).toLocaleString(locale.value) : '—' }
function newsDate(value) {
    const day = new Date(Number(value) * 1000)
    return Number(value) > 0 && Number.isFinite(day.getTime())
        ? [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(part => String(part).padStart(2, '0')).join('-')
        : ''
}
function sortProducts() {
    productQuery.sort = productQuery.sort === 'asc' ? 'desc' : 'asc'
    loadProducts(true)
}
function changeProductPage(page) {
    productQuery.page = page
    loadProducts()
}
function status(value) { return ({ Active: ['active', 'green'], Suspended: ['suspended', 'orange'], Pending: ['pending', 'arcoblue'], Cancelled: ['cancelled', 'gray'], Failed: ['error', 'red'] })[value] || [null, 'gray'] }
function pluginHref(name, page) { const plugin = context.addons.find(item => item.name === name); return /^[1-9]\d*$/.test(String(plugin?.id)) ? migratedHref(`/plugin/${plugin.id}/${page}`) : '' }
async function loadHuixin(path, signal) {
    let token = ''
    try { token = localStorage.getItem('jwt') || '' } catch { /* Guest metadata may still be available. */ }
    const { data } = await axios.get(`/console/v1${path}`, { signal, timeout: 20000, withCredentials: true, headers: token ? { Authorization: `Bearer ${token}` } : {} })
    if ((data.status !== undefined && Number(data.status) !== 200) || (data.code !== undefined && ![0, 200].includes(Number(data.code))) || !data.data || typeof data.data !== 'object' || Array.isArray(data.data)) throw new Error(data.msg || t('contactFailed'))
    return data.data
}
function dismissHint() { hiddenHint.value = true; try { localStorage.setItem('tips', 'true') } catch { /* Hiding remains valid for this page. */ } }
function loadRecent() {
    try {
        hiddenHint.value = ['true', '1'].includes(localStorage.getItem('tips'))
        showMoney.value = !['true', '1'].includes(localStorage.getItem('isHidden'))
        const stored = JSON.parse(localStorage.getItem('hezi.clientarea.recent.v1') || localStorage.getItem('page_visit_history') || '[]')
        recent.value = Array.isArray(stored) ? stored.flatMap(item => {
            const href = item?.url && migratedHref(item.url)
            if (!item?.title || !href) return []
            const url = new URL(href, location.origin)
            const internal = url.origin === location.origin && url.pathname === CLIENT_ENTRY
            return [{ ...item, href, target: internal ? undefined : '_blank' }]
        }).slice(0, 10) : []
    } catch { recent.value = [] }
}
async function loadOverview(options) {
    const request = ++overviewVersion
    const current = () => request === overviewVersion && !options.signal.aborted
    try {
        const data = await clientRequest('/index', options)
        if (current()) account.value = data.account || {}
    } catch (cause) {
        if (current()) error.value = cause.message
    }
}

async function load() {
    const current = ++version
    controller?.abort(); controller = new AbortController()
    loading.value = true; error.value = ''; pluginError.value = false
    certification.value = null; credit.value = null; coin.value = null; voucherCount.value = null; promoter.value = null; referralVisible.value = false; wechat.value = null
    voucherAvailable.value = false; ticketStats.value = null
    const options = { signal: controller.signal }
    loadProducts()
    const widgets = [
        [aboutUs, true, '/huixin/getMy'],
        [memberLevels, heziHome, '/huixin/getVipLevel'],
        [news, hasPlugin('IdcsmartNews'), '/news/index', heziHome ? 3 : 4],
        [notices, !heziHome && hasPlugin('IdcsmartAnnouncement'), '/announcement', 5],
        [tickets, ticketEnabled.value, '/ticket', 3],
        [ticketStats, heziHome && ticketEnabled.value && context.can('TicketController::statistic'), '/ticket/statistic'],
        [wechat, hasPlugin('MpWeixinNotice'), '/mp_weixin_notice/client'],
        [certification, hasPlugin('IdcsmartCertification'), '/certification/info'],
        [credit, !heziHome && hasPlugin('CreditLimit'), '/credit_limit'],
        [coin, !heziHome && hasPlugin('Coin'), '/coin/client/coupon'],
        [voucherCount, !heziHome && hasPlugin('IdcsmartVoucher'), '/voucher/mine', 1],
        [voucherAvailable, heziHome && hasPlugin('IdcsmartVoucher'), '/voucher', 999],
        [promoter, hasPlugin('IdcsmartRecommend'), '/recommend/promoter'],
        [logs, context.can('LogController::list'), '/log', 5],
    ]
    await Promise.all([
        loadOverview(options),
        ...widgets.filter(([, enabled]) => enabled).map(async ([target, , path, limit]) => {
            try {
                const value = target === aboutUs || target === memberLevels
                    ? await loadHuixin(path, options.signal)
                    : await clientRequest(path, { ...options, params: limit ? { page: 1, limit } : undefined })
                if (current !== version) return
                if (target === voucherCount) {
                    const count = Number(value.count)
                    target.value = Number.isInteger(count) && count >= 0 ? count : null
                } else if (target === voucherAvailable) {
                    target.value = Array.isArray(value.list) && value.list.some(item => item && !Number(item.is_get))
                } else if (target === memberLevels) {
                    target.value = Array.isArray(value.list) ? value.list : []
                } else {
                    target.value = limit ? (Array.isArray(value.list) ? value.list : []) : value
                }
            } catch {
                if (current === version && target !== promoter && target !== memberLevels) pluginError.value = true
            }
        }),
    ])
    if (current === version) loading.value = false
}
async function copy(value) {
    try {
        await navigator.clipboard.writeText(String(value))
        Message.success(t('copied'))
        return true
    } catch {
        Message.warning(t('copyFailed'))
        return false
    }
}
async function loadWechatQr(visible) {
    if (!visible || wechatLoading.value || wechatQr.value || !hasPlugin('MpWeixinNotice') || Number(wechat.value?.is_subscribe) !== 0) return
    wechatLoading.value = true; wechatError.value = ''
    try {
        const data = await clientRequest('/mp_weixin_notice/qrcode', { signal: controller?.signal })
        wechatQr.value = imageUrl(data.img_url)
        if (!wechatQr.value) throw new Error(t('wechatFailed'))
    } catch (cause) { if (!controller?.signal.aborted) wechatError.value = cause.message }
    finally { wechatLoading.value = false }
}
async function startReferral() {
    if (referralBusy.value || !referralAllowed.value || promoter.value?.promoter?.url) return false
    referralBusy.value = true; referralError.value = ''
    try { await clientRequest('/recommend/promoter', { method: 'post' }); promoter.value = await clientRequest('/recommend/promoter'); return true }
    catch (cause) { referralError.value = cause.message; return false }
    finally { referralBusy.value = false }
}
async function openReminder() {
    if (reminderLoading.value || reminderBusy.value) return
    reminderVisible.value = true; reminderLoading.value = true; reminderReady.value = false; reminderError.value = ''
    try {
        const data = await clientRequest('/account', { signal: controller?.signal })
        reminder.credit_remind = Number(data.account?.credit_remind) === 1 ? 1 : 0
        reminder.credit_remind_amount = Number(data.account?.credit_remind_amount) || 0
        reminderReady.value = true
    } catch (cause) { reminderError.value = cause.message }
    finally { reminderLoading.value = false }
}
async function saveReminder() {
    if (!reminderReady.value || reminderLoading.value || reminderBusy.value) return false
    const amount = Number(reminder.credit_remind_amount)
    if (reminder.credit_remind_amount === null || reminder.credit_remind_amount === undefined || !Number.isFinite(amount) || amount < 0) {
        reminderError.value = t('reminderInvalid'); return false
    }
    reminderBusy.value = true; reminderError.value = ''
    const signal = controller?.signal
    try {
        await clientRequest('/account/credit/remind', { method: 'post', data: { credit_remind: reminder.credit_remind, credit_remind_amount: amount } })
        if (signal && !signal.aborted) await loadOverview({ signal })
        Message.success(t('reminderSaved'))
        return true
    } catch (cause) { reminderError.value = cause.message; return false }
    finally { reminderBusy.value = false }
}
watch(capabilities, value => { if (value !== null) load() })
watch(newsTabs, tabs => { if (!tabs.some(item => item.value === newsTab.value)) newsTab.value = tabs[0]?.value || 'news' })
watch(showMoney, value => { try { localStorage.setItem('isHidden', JSON.stringify(!value)) } catch { /* The current page still hides amounts. */ } })
onMounted(() => { loadRecent(); load() })
onBeforeUnmount(() => { version++; controller?.abort() })
</script>
<template>
    <div class="client-home" :class="heziHome ? 'hezi-home' : 'hp-home'">
        <AAlert v-if="error" type="error" class="client-page-alert">{{ error }}<template #action><AButton @click="load">{{ t('retry') }}</AButton></template></AAlert>
        <AAlert v-if="!heziHome && certificationHintHref" type="info" class="hp-certification-hint client-page-alert">
            <template #icon><IconInfoCircle /></template>
            <i18n-t keypath="certificationHint" tag="span">
                <template #requirement><strong>{{ t('certificationRequirement') }}</strong></template>
            </i18n-t>
            <a :href="certificationHintHref">{{ t('certificationAction') }}&gt;</a>
            <template #action>
                <AButton type="text" size="mini" :title="t('dismissHint')" :aria-label="t('dismissHint')" @click="dismissHint"><IconClose /></AButton>
            </template>
        </AAlert>
        <ClientPageLoading v-if="loading && !Object.keys(profile).length" class="client-loading">{{ t('loading') }}</ClientPageLoading>
        <div v-else-if="heziHome" class="hezi-home-layout">
            <HeziHomeProfile
                class="hezi-home-enter"
                :profile="profile" :certification="certification" :activity="latestActivity"
                :certification-href="pluginHref('IdcsmartCertification', 'authentication_select.htm')" :date="date" :labels="t" @copy="copy"
            />
            <div class="hezi-home-content">
                <HeziHomeCards
                    class="hezi-home-enter hezi-home-enter-cards"
                    :profile="profile" :tickets="tickets" :news="news" :pending-tickets="pendingTickets" :ticket-enabled="ticketEnabled"
                    :member-levels="memberLevels" :voucher-available="voucherAvailable" :recharge-enabled="Number(context.commonData.recharge_open) === 1"
                    :money="money" :news-date="newsDate" :labels="t" @recharge="rechargeVisible = true" @reminder="openReminder"
                />
                <HeziHomeDetails
                    class="hezi-home-enter hezi-home-enter-details"
                    :products="products" :products-loading="productsLoading" :products-error="productsError"
                    :contact="aboutUs" :contact-image="contactImage" :contact-tips="contactTips"
                    :referral-allowed="referralAllowed" :promoter="promoter?.promoter" :referral-href="pluginHref('IdcsmartRecommend', 'recommend.htm')"
                    :money="money" :date="date" :labels="t" :copy-link="copy" @reload-products="loadProducts()" @start-referral="referralVisible = true"
                />
            </div>
        </div>
        <div v-else class="hp-columns">
            <main class="hp-left">
                <ACard class="hp-card hp-products" :bordered="false">
                    <div class="hp-small-title">{{ t('recent') }}</div>
                    <div class="hp-recent">
                        <a v-for="item in recent" :key="item.url" :href="item.href" :title="item.title" :target="item.target" rel="noopener">{{ item.title }}</a>
                        <div v-if="!recent.length" class="hp-history-empty"><img :src="noHistoryImage" alt="" /><span>{{ t('noRecent') }}</span></div>
                    </div>
                    <ATabs type="text" v-model:active-key="activeTab" class="hp-product-tabs"><ATabPane key="resource" :title="t('products')">
                        <AAlert v-if="productsError" type="error" class="hp-products-error">{{ productsError }}<template #action><AButton type="text" size="mini" @click="loadProducts()">{{ t('retry') }}</AButton></template></AAlert>
                        <ATable v-if="products.length || productsLoading" :columns="columns" :data="products" :loading="productsLoading" size="small" :pagination="productPagination" :scroll="{ x: 810 }" row-key="id" @page-change="changeProductPage">
                            <template #dueSort>
                                <AButton class="hp-due-sort" type="text" size="mini" :aria-label="t(productQuery.sort === 'asc' ? 'sortDueDescending' : 'sortDueAscending')" @click="sortProducts">
                                    {{ t('due') }}
                                    <span class="hp-sort-icons" aria-hidden="true">
                                        <IconCaretUp :class="{ 'is-active': productQuery.sort === 'asc' }" />
                                        <IconCaretDown :class="{ 'is-active': productQuery.sort === 'desc' }" />
                                    </span>
                                </AButton>
                            </template>
                            <template #host="{ record }"><a :href="clientHref('productdetail', { id: record.id })">{{ record.name || record.product_name || '—' }}</a></template>
                            <template #due="{ record }"><span :class="{ 'hp-due-soon': Number(record.due_time) > 0 && Number(record.due_time) - Date.now() / 1000 <= 864000 }">{{ date(record.due_time) }}</span></template>
                            <template #status="{ record }"><ATag :color="status(record.status)[1]">{{ status(record.status)[0] ? t(status(record.status)[0]) : record.status }}</ATag></template>
                        </ATable>
                        <div v-else-if="!productsError" class="hp-empty"><img :src="noDataImage" alt="" /><p>{{ t('noProducts') }}</p><AButton :href="catalogHref()" type="primary">{{ t('buy') }}</AButton></div>
                    </ATabPane><template #extra><a :href="clientHref('productList')" class="hp-view-all">{{ t('viewAll') }} <IconArrowRight /></a></template></ATabs>
                </ACard>
                <div class="hp-middle">
                    <ACard class="hp-card hp-security" :bordered="false">
                        <div class="hp-security-heading"><h2>{{ t('security') }}</h2><APopover trigger="click" position="top" content-class="hp-security-popover" :title="t('securityLevel')"><AButton class="hp-security-help" type="text" :aria-label="t('securityBands')"><IconInfoCircle /></AButton><template #content>{{ t('securityBands') }}</template></APopover></div>
                        <div class="hp-security-main">
                            <div class="hp-security-meter" role="meter" :aria-label="t('security')" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="security.score" :aria-valuetext="`${t('securityScore', { score: security.score })} / 100 · ${security.label}`">
                                <svg class="hp-gauge" viewBox="0 0 180 104" aria-hidden="true">
                                    <path class="hp-gauge-track" d="M22 82 A68 68 0 0 1 158 82" fill="none" stroke-width="10" />
                                    <path class="hp-gauge-progress" d="M22 82 A68 68 0 0 1 158 82" fill="none" :stroke="security.color" stroke-width="10" :stroke-dasharray="securityArcLength" :stroke-dashoffset="securityArcLength * (1 - security.score / 100)" />
                                    <text x="22" y="101" text-anchor="middle">0</text><text x="158" y="101" text-anchor="middle">100</text>
                                </svg>
                                <div class="hp-security-reading" aria-hidden="true"><strong class="hp-security-score">{{ security.score }}</strong><span class="hp-security-level"><i :style="{ background: security.color }" />{{ security.label }}</span></div>
                            </div>
                        </div>
                        <p class="hp-security-guide"><a :href="clientHref('security')">{{ t('securityCenter') }} <IconArrowRight /></a></p>
                    </ACard>
                    <ACard class="hp-card hp-tickets" :bordered="false">
                        <div class="hp-finance-heading"><h2>{{ t('tickets') }}</h2><a v-if="hasPlugin('IdcsmartTicket') && context.can('TicketController::ticketList')" class="hp-view-all" :href="clientHref('ticket')">{{ t('viewAll') }} <IconArrowRight /></a></div>
                        <div v-if="tickets.length && hasPlugin('IdcsmartTicket')" class="hp-ticket-list">
                            <a v-for="ticket in tickets" :key="ticket.id" :href="clientHref('ticketDetail', { id: ticket.id })">
                                <span class="hp-ticket-subject">
                                    <ATag class="hp-ticket-status" :style="{ '--ticket-color': ticket.color }">{{ ticket.status || '—' }}</ATag>
                                    <span class="hp-ticket-title" :title="ticket.title">#{{ ticket.ticket_num || ticket.id }} - {{ ticket.title || '—' }}</span>
                                </span>
                                <span :title="ticket.name">{{ t('ticketType') }}{{ t('labelSeparator') }}{{ ticket.name || '—' }}</span>
                                <span :title="date(ticket.last_reply_time)">{{ t('lastReply') }}{{ t('labelSeparator') }}{{ date(ticket.last_reply_time) }}</span>
                                <span :title="date(ticket.last_urge_time)">{{ t('lastUrge') }}{{ t('labelSeparator') }}{{ date(ticket.last_urge_time) }}</span>
                            </a>
                        </div>
                        <div v-else class="hp-empty hp-ticket-empty"><img :src="noDataImage" alt="" /><span>{{ t('noTickets') }}</span></div>
                    </ACard>
                </div>
                <div class="hp-bottom">
                    <ACard v-if="referralAllowed" class="hp-card hp-referral client-home-referral" :bordered="false"><h2>{{ t('referral') }}</h2><template v-if="promoter?.promoter?.url"><div class="hp-referral-intro"><div><h3>{{ t('referralTitle') }}</h3><p>{{ t('referralDescription') }}</p><a :href="pluginHref('IdcsmartRecommend', 'recommend.htm')">{{ t('referralDetails') }} ›</a></div><img :src="invitationImage" alt="" /></div><div class="hp-referral-url"><a :href="migratedHref(promoter.promoter.url)" target="_blank" rel="noopener" :title="promoter.promoter.url">{{ promoter.promoter.url }}</a><AButton type="primary" @click="copy(promoter.promoter.url)">{{ t('copy') }}</AButton></div><div class="hp-referral-stats"><div><strong>{{ money(promoter.promoter.withdrawable_amount) }}</strong><span>{{ t('withdrawable') }}</span></div><div><strong>{{ money(promoter.promoter.pending_amount) }}</strong><span>{{ t('pendingReferral') }}</span></div></div></template><div v-else class="hp-referral-closed"><img :src="referralImage" alt="" /><div><h3>{{ t('referralTitle') }}</h3><p>{{ t('referralDescription') }}</p><AButton type="outline" @click="referralVisible = true">{{ t('referralStart') }}</AButton></div></div></ACard>
                    <ACard class="hp-card hp-contact" :bordered="false"><h2><span>{{ t('contact') }}</span>{{ t('contactSuffix') }}</h2><div v-if="Object.keys(aboutUs).length" class="hp-contact-content"><div v-if="contactImage" class="hp-contact-qr"><img :src="contactImage" :alt="t('contactQr')" referrerpolicy="no-referrer" /><span class="hp-contact-label">{{ t('contactQr') }}</span><small>{{ aboutUs.introduce }}</small></div><div class="hp-contact-text"><div v-for="(tip, index) in contactTips" :key="index" v-html="tip"></div><div v-if="aboutUs.commitment" class="hp-commitment"><strong>{{ t('commitment') }}</strong><p>{{ aboutUs.commitment }}</p></div><p v-if="!contactImage && !contactTips.length && !aboutUs.commitment">{{ t('noContact') }}</p></div></div><AEmpty v-else :description="t('noContact')" /></ACard>
                </div>
            </main>
            <aside class="hp-right">
                <ACard class="hp-card hp-profile" :bordered="false"><div class="hp-profile-top"><AAvatar class="account-avatar-frame" :auto-fix-font-size="false" :size="60" shape="square"><AccountAvatar :account="profile" /></AAvatar><div class="hp-profile-details"><div class="hp-profile-name"><strong>{{ profile.username || profile.email || '—' }}</strong><AButton type="text" size="mini" :aria-label="t('copyName')" @click="copy(profile.username)"><IconCopy /></AButton></div><dl><div><dt>{{ t('accountId') }}</dt><dd>{{ profile.id }}<AButton type="text" size="mini" :aria-label="t('copyId')" @click="copy(profile.id)"><IconCopy /></AButton></dd></div></dl></div><div v-if="hasPlugin('IdcsmartCertification')" class="hp-certifications"><ATooltip :content="t(certified ? 'certified' : 'unverifiedIdentity')"><a :href="pluginHref('IdcsmartCertification', 'authentication_select.htm')" :class="{ 'is-certified': certified }" :aria-label="t('certification')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6zM8 12l3 3 5-6" /></svg></a></ATooltip><ATooltip :content="t(Number(certification?.company?.status) === 1 ? 'companyCertified' : 'companyUnverified')"><a :href="pluginHref('IdcsmartCertification', 'authentication_select.htm')" :class="{ 'is-certified': Number(certification?.company?.status) === 1 }" :aria-label="t('companyIdentity')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V6l7-3 7 3v15M2 21h20M9 8h1m4 0h1m-6 4h1m4 0h1m-6 4h1m4 0h1" /></svg></a></ATooltip></div></div><dl class="hp-profile-grid"><div><dt>{{ t('email') }}</dt><dd :title="profile.email">{{ profile.email || '—' }}<AButton v-if="profile.email" type="text" size="mini" :aria-label="t('copyEmail')" @click="copy(profile.email)"><IconCopy /></AButton></dd></div><div><dt>{{ t('phone') }}</dt><dd>{{ profile.phone || '—' }}<AButton v-if="profile.phone" type="text" size="mini" :aria-label="t('copyPhone')" @click="copy(profile.phone)"><IconCopy /></AButton></dd></div><div><dt>{{ t('lastActivity') }}</dt><dd>{{ date(latestActivity?.create_time) }}</dd></div><div><dt>{{ t('activityIp') }}</dt><dd>{{ latestActivity?.ip || '—' }}</dd></div></dl></ACard>
                <ACard class="hp-card hp-finance" :bordered="false"><div class="hp-finance-heading"><h2>{{ t('finance') }}</h2><div class="hp-finance-links client-home-finance-links"><a :href="clientHref('finance')">{{ t('orders') }}</a><a :href="clientHref('finance', { tab: 'transactions' })">{{ t('transactions') }}</a><a :href="clientHref('finance', { tab: 'balance' })">{{ t('credit') }}</a><a v-if="hasPlugin('IdcsmartWithdraw')" :href="clientHref('withdrawal')">{{ t('withdraw') }}</a></div></div><div class="hp-balance-row"><div><div class="hp-balance-label">{{ t('balance') }}<AButton type="text" size="mini" :aria-label="t(showMoney ? 'hide' : 'show')" @click="showMoney = !showMoney"><IconEye v-if="showMoney" /><IconEyeInvisible v-else /></AButton><AButton type="text" size="mini" @click="openReminder">{{ t('balanceReminder') }}</AButton></div><div class="hp-balance-value">{{ money(profile.credit) }}</div></div><AButton v-if="Number(context.commonData.recharge_open) === 1" type="primary" @click="rechargeVisible = true">{{ t('recharge') }}</AButton></div><div class="hp-finance-metrics"><a v-if="hasPlugin('IdcsmartVoucher')" class="hp-voucher-tile client-home-vouchers" :href="clientHref('finance', { tab: 'vouchers' })"><span>{{ t('vouchers') }}</span><strong>{{ voucherCount === null ? '—' : voucherCount }}</strong><small>{{ t('voucherUnit') }}</small></a><div class="hp-spend-tile"><span>{{ t('spending') }}</span><dl><div><dt>{{ t('month') }}</dt><dd>{{ money(profile.this_month_consume) }}</dd></div><div><dt>{{ t('consuming') }}</dt><dd>{{ money(profile.consume) }}</dd></div></dl></div></div><div v-if="credit?.credit_limit" class="hp-plugin-balance"><span>{{ t('available') }}</span><strong>{{ money(credit.credit_limit.remaining_amount) }}</strong></div><a v-if="hasPlugin('Coin')" class="hp-plugin-balance client-home-coin" :href="clientHref('finance', { tab: 'coin' })"><span>{{ coin?.name || t('platformCoin') }}</span><strong>{{ money(coin?.leave_amount) }}</strong></a><div class="hp-finance-stats"><a v-for="(stat, index) in stats" :key="stat.label" :href="stat.href"><span>{{ stat.label }} <i>（<strong>{{ stat.value ?? '—' }}</strong>）</i></span><small>{{ t(index === 2 ? 'payNow' : 'goView') }} <IconArrowRight /></small></a></div></ACard>
                <ACard v-if="newsTabs.length" class="hp-card hp-news" :bordered="false">
                    <ATabs type="text" v-model:active-key="newsTab">
                        <ATabPane v-for="tab in newsTabs" :key="tab.value" :title="tab.label">
                            <div class="hp-news-list">
                                <a v-for="item in tab.value === 'news' ? news : notices" :key="item.id" :href="(tab.value === 'news' ? '/news/' : '/announcement/') + encodeURIComponent(item.id) + '.html'" target="_blank" rel="noopener">
                                    <div>
                                        <span v-if="tab.value === 'news'" class="hp-news-type">{{ item.type || t('newsBadge') }}</span>
                                        <strong>{{ item.title }}</strong>
                                    </div>
                                    <time :datetime="newsDate(item.create_time) || undefined">{{ newsDate(item.create_time) || '—' }}</time>
                                </a>
                                <AEmpty v-if="!(tab.value === 'news' ? news : notices).length" />
                            </div>
                        </ATabPane>
                        <template #extra>
                            <a v-if="pluginHref('IdcsmartNews', 'source.htm')" :href="pluginHref('IdcsmartNews', 'source.htm')" class="hp-news-more">{{ t('newsMore') }} <IconArrowRight /></a>
                        </template>
                    </ATabs>
                </ACard>
            </aside>
        </div>
        <APopover v-if="hasPlugin('MpWeixinNotice') && Number(wechat?.is_subscribe) === 0" :position="heziHome ? 'top' : 'left'" :trigger="heziHome ? 'click' : 'hover'" @popup-visible-change="loadWechatQr">
            <button type="button" class="hp-wechat" :aria-label="t('wechatFollow')">
                <img :src="heziHome ? heziWechatIcon : wechatIcon" alt="" />
                <span v-if="heziHome" class="hezi-wechat-label">{{ t('wechatFollow') }}</span>
            </button>
            <template #content><div class="hp-wechat-content"><p>{{ t('wechatFollow') }}</p><ASpin v-if="wechatLoading" /><img v-else-if="wechatQr" :src="wechatQr" :alt="t('wechatFollow')" referrerpolicy="no-referrer" /><AAlert v-else-if="wechatError" type="error">{{ wechatError }}<template #action><AButton @click="loadWechatQr(true)">{{ t('retry') }}</AButton></template></AAlert></div></template>
        </APopover>
        <p v-if="pluginError" class="client-muted hp-load-note" role="status">{{ t('pluginFailed') }} <AButton type="text" @click="load">{{ t('retry') }}</AButton></p>
        <AModal modal-class="hp-referral-modal" v-model:visible="referralVisible" :title="t('referralConfirm')" :ok-text="t('confirm')" :cancel-text="t('cancel')" :on-before-ok="startReferral" :mask-closable="!referralBusy" :cancel-button-props="{ disabled: referralBusy }">
            <p v-if="heziHome">{{ heziReferralText[locale] || heziReferralText['zh-CN'] }}</p>
            <AAlert v-if="referralError" type="error">{{ referralError }}</AAlert>
        </AModal>
        <AModal v-model:visible="reminderVisible" :title="t('balanceReminder')" :ok-text="t('save')" :cancel-text="t('cancel')" :on-before-ok="saveReminder" :ok-button-props="{ disabled: !reminderReady || reminderLoading, loading: reminderBusy }" :mask-closable="!reminderBusy" :esc-to-close="!reminderBusy" :cancel-button-props="{ disabled: reminderBusy }" modal-class="client-balance-reminder">
            <ASpin :loading="reminderLoading" style="width:100%"><AAlert v-if="reminderError" type="error">{{ reminderError }}<template v-if="!reminderReady" #action><AButton :loading="reminderLoading" @click="openReminder">{{ t('retry') }}</AButton></template></AAlert><AForm :model="reminder" layout="vertical" :disabled="reminderBusy || reminderLoading || !reminderReady"><AFormItem :label="t('reminderEnabled')"><ASwitch :model-value="reminder.credit_remind === 1" :aria-label="t('reminderEnabled')" @change="reminder.credit_remind = $event ? 1 : 0" /></AFormItem><AFormItem :label="t('reminderAmount')"><AInputNumber v-model="reminder.credit_remind_amount" :min="0" :precision="2" :step="0.01" :input-attrs="{ 'aria-label': t('reminderAmount') }" /></AFormItem></AForm></ASpin>
        </AModal>
        <RechargeDialog v-model:visible="rechargeVisible" @success="load" />
    </div>
</template>
<style scoped>
.hezi-home {
    --hezi-home-inset: clamp(12px, 2.2vw, 50px);
    --hezi-home-font-scale: 1;
    --hezi-home-gap: clamp(12px, 1.05vw, 24px);
    --hezi-home-motion: 180ms cubic-bezier(.2, .7, .25, 1);
}
@media (min-width: 1024px) and (pointer: fine) {
    .hezi-home {
        --hezi-home-font-scale: .84;
    }
}
.hezi-home-layout {
    margin: calc(0px - var(--client-content-default-padding, 0px));
    min-width: 0;
    background: var(--client-panel, #fff);
}
.hezi-home-content {
    display: grid;
    min-width: 0;
    gap: var(--hezi-home-gap);
    padding: var(--hezi-home-gap) var(--hezi-home-inset) clamp(24px, 1.76vw, 40px);
    padding-bottom: max(clamp(24px, 1.76vw, 40px), env(safe-area-inset-bottom));
}
.hezi-home .hp-wechat { right: 8px; width: 60px; height: 60px; transform: translateY(-50%); }
.hezi-home .hp-wechat img { width: 100%; height: 100%; }
.hezi-home .hp-wechat:focus-visible { outline: 2px solid rgb(var(--primary-6)); outline-offset: 3px; }
.hezi-wechat-label { display: none; }
@media (prefers-reduced-motion: no-preference) {
    .hezi-home-enter { animation: hezi-home-arrive 280ms cubic-bezier(.2, .75, .25, 1) backwards; }
    .hezi-home-enter-cards { animation-delay: 45ms; }
    .hezi-home-enter-details { animation-delay: 90ms; }
    .hezi-home .hp-wechat img { transition: transform var(--hezi-home-motion); }
    .hezi-home .hp-wechat:active img { transform: scale(.94); }
    @media (hover: hover) {
        .hezi-home .hp-wechat:hover:not(:active) img { transform: translateY(-2px); }
    }
}
@keyframes hezi-home-arrive {
    from { opacity: .6; transform: translateY(8px); }
    to { opacity: 1; transform: none; }
}
@media (hover: hover) {
    .hezi-home .hp-wechat:hover img { content: url('./home/hezi-assets/wx_hover.svg'); }
}
@media (max-width: 768px) {
    .hezi-home {
        --hezi-home-inset: max(clamp(12px, 3.5vw, 22px), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px));
        --hezi-home-gap: clamp(12px, 3.5vw, 16px);
    }
    .hezi-home .hp-wechat {
        position: static;
        transform: none;
        display: flex;
        align-items: center;
        gap: 8px;
        width: auto;
        height: auto;
        min-height: 44px;
        margin: 12px 0 12px auto;
        padding: 8px 12px;
        color: inherit;
    }
    .hezi-home .hp-wechat img { width: 24px; height: 24px; }
    .hezi-wechat-label { display: inline; }
}
.hp-home{font-size:12.5px;color:#000000e6;--hp-blue:#0052d9;--hp-muted:#8692a6}.hp-home :deep(*),:global(.client-balance-reminder),:global(.client-balance-reminder *),:global(.hp-referral-modal),:global(.hp-referral-modal *){border-radius:0!important}.hp-home a:where(:not(.arco-btn-primary)){text-decoration:none;color:inherit}.hp-home a:where(:not(.arco-btn-primary)):hover{color:var(--hp-blue)}.hp-home h2,.hp-home h3,.hp-home p,.hp-home dl,.hp-home dd{margin:0}.hp-home h2{font-size:16px;font-weight:600;line-height:24px}.hp-home h3{font-size:15px;font-weight:500;line-height:24px}.hp-home :deep(.arco-btn){font-size:12.5px}.hp-home :deep(.arco-tag){font-size:11.5px}.hp-columns{display:grid;grid-template-columns:minmax(0,65fr) minmax(320px,35fr);gap:15px;align-items:start}.hp-left,.hp-right{display:flex;flex-direction:column;gap:15px;min-width:0}.hp-card{background:#fff;border:0;box-shadow:none;font-size:var(--client-font-size)}.hp-card :deep(.arco-card-body){padding:18px}.hp-small-title{color:#000000b3;margin-bottom:6px}.hp-recent{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.hp-recent>a{min-width:0;background:#f1f3f7;padding:4px 7px;font-size:12px;line-height:20px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.hp-history-empty{grid-column:1/-1;width:100%;display:flex;flex-direction:column;align-items:center;gap:8px;color:#0000004d}.hp-history-empty img{width:75px;height:75px;object-fit:contain}.hp-product-tabs{margin-top:12px}.hp-product-tabs :deep(.arco-tabs-nav){margin-bottom:10px}.hp-home :deep(.arco-tabs-tab){font-size:16px;padding:10px 0}.hp-home :deep(.arco-tabs-content){padding-top:0}.hp-view-all{font-size:12.5px;display:inline-flex;gap:5px;align-items:center;color:var(--hp-blue)!important}.hp-products :deep(.arco-table-th){font-size:12.5px;font-weight:400;color:#000000b3;background:#f7f8fb}.hp-products :deep(.arco-table-td){font-size:12.5px;height:40px}.hp-products :deep(.arco-table-cell){padding:8px}.hp-products :deep(.arco-table-container){border:0}.hp-products :deep(.arco-table){min-width:0}.hp-due-soon{color:#f64041}.hp-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--hp-muted);min-height:120px}.hp-empty img{width:72px;height:72px;object-fit:contain}.hp-middle{display:grid;grid-template-columns:minmax(195px,3fr) minmax(0,7fr);grid-auto-rows:1fr;gap:15px}.hp-security,.hp-tickets{height:auto;min-height:168px}.hp-security :deep(.arco-card-body),.hp-tickets :deep(.arco-card-body){box-sizing:border-box}.hp-security-guide a{color:var(--hp-blue);white-space:nowrap}.hp-ticket-empty{min-height:104px}.hp-ticket-empty img{width:64px;height:64px}.hp-bottom{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:15px;align-items:start}.hp-bottom>.hp-card:only-child{grid-column:1/-1}.hp-referral,.hp-contact{min-height:0}.hp-referral-intro{display:flex;justify-content:space-between;align-items:center;min-height:96px;gap:5px}.hp-referral-intro p,.hp-referral-closed p{font-size:12.5px;line-height:1.8;color:#8692a6;margin:5px 0 10px}.hp-referral-intro a{color:var(--hp-blue)}.hp-referral-intro img{width:100px;height:100px;object-fit:contain}.hp-referral-url{display:flex;min-width:0;background:#f7f8fb;margin-top:12px;height:32px}.hp-referral-url>a{padding:0 10px;display:block;line-height:32px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.hp-referral-url :deep(.arco-btn){height:32px}.hp-referral-stats{display:grid;grid-template-columns:1fr 1fr;gap:15px;margin-top:15px}.hp-referral-stats>div{padding:15px;background:#f7f8fb}.hp-referral-stats strong{display:block;font-size:21px;font-weight:400}.hp-referral-stats span{display:block;margin-top:5px;color:#8692a6}.hp-referral-closed{display:flex;align-items:center;gap:10px;min-height:128px}.hp-referral-closed>img{width:45%;max-width:140px;object-fit:contain}.hp-referral-closed :deep(.arco-btn){white-space:normal;height:auto;min-height:32px}.hp-contact h2>span{color:var(--hp-blue)}.hp-contact-content{display:flex;gap:15px;margin-top:12px;align-items:start}.hp-contact-qr{display:flex;flex-direction:column;align-items:center;gap:6px;max-width:130px;flex-shrink:0}.hp-contact-qr>img{width:108px;height:108px;object-fit:contain}.hp-contact-qr small{color:#6b7280;font-size:11.5px;text-align:center;overflow-wrap:anywhere}.hp-contact-label{display:block;background:#3b82f6;color:#fff;font-size:11.5px;padding:5px 8px;text-align:center}.hp-contact-text{font-size:12.5px;line-height:1.8;min-width:0;overflow-wrap:anywhere}.hp-contact-text>div{margin-bottom:6px}.hp-contact-text :deep(p){margin:0}.hp-contact-text :deep(img){max-width:100%;height:auto}.hp-commitment{background:#f2f4f8;padding:10px}.hp-commitment strong{display:block;font-size:14px;font-weight:500}.hp-contact :deep(.arco-empty){padding:24px 0}.hp-profile{position:relative;background:linear-gradient(270deg,rgba(255,187,0,.025),rgba(249,96,187,.025),rgba(119,121,255,.025),rgba(0,158,255,.025)),#fff}.hp-profile:before{content:'';position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,#fff,#5498ff,#7c74ff,#f16f9e,#fff);opacity:.3}.hp-profile-top{display:flex;gap:15px;align-items:start}.hp-profile-details{min-width:0;flex:1;padding-right:60px}.hp-profile-name{display:flex;align-items:center;gap:4px;min-height:25px;overflow-wrap:anywhere}.hp-profile-name>strong{font-size:16px;font-weight:500}.hp-profile dl>div{display:flex;align-items:center;gap:10px;color:#000000b3;font-size:12.5px}.hp-profile dl dt{flex-shrink:0}.hp-profile dl dd{display:flex;align-items:center;min-width:0;overflow-wrap:anywhere}.hp-profile-details dl{margin-top:9px}.hp-profile-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 15px;margin-top:17px!important}.hp-profile-grid>div{align-items:start!important;flex-direction:column;gap:2px!important}.hp-profile-grid dt{color:#8692a6}.hp-profile-grid dd{font-size:12.5px;min-height:22px}.hp-certifications{position:absolute;top:20px;right:20px;display:flex;gap:5px}.hp-certifications a{display:flex;width:25px;height:25px;align-items:center;justify-content:center;background:#f2f4f8;color:#a2aab7}.hp-certifications svg{width:18px;height:18px;stroke:currentColor;stroke-width:1.6;fill:none}.hp-certifications .is-certified{color:#0cbf5b}.hp-finance-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.hp-finance-links{display:flex;flex-wrap:wrap;font-size:11.5px;gap:0;margin:0}.hp-finance-links a{padding:2px 7px}.hp-finance-links a+a{border-left:1px solid #e9ecf1}.hp-balance-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:16px 0}.hp-balance-label{display:flex;align-items:center;gap:4px;font-size:13.5px}.hp-balance-label :deep(.arco-btn){padding:0 3px}.hp-balance-value{font-size:28px;color:#000000e6;line-height:1.3;margin-top:7px;font-weight:400}.hp-balance-row>:deep(.arco-btn){min-width:96px;height:32px}.hp-finance-metrics{display:grid;grid-template-columns:1fr 1fr;gap:16px}.hp-finance-metrics>div,.hp-finance-metrics>a{padding:14px;background:#f7f8fb;min-height:88px;box-sizing:border-box}.hp-finance-metrics>.hp-spend-tile:only-child{grid-column:1/-1}.hp-finance-metrics>*>span{display:block;color:#000000b3;margin-bottom:10px}.hp-voucher-tile strong{font-size:28px;font-weight:400}.hp-voucher-tile small{font-size:12.5px;margin-left:5px}.hp-spend-tile dl>div{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;color:#8c95a5;line-height:1.8}.hp-spend-tile dd{font-variant-numeric:tabular-nums}.hp-plugin-balance{display:flex;justify-content:space-between;gap:10px;margin-top:12px;font-size:12.5px}.hp-plugin-balance strong{font-weight:400}.hp-finance-stats{display:flex;flex-direction:column;gap:8px;margin-top:12px}.hp-finance-stats>a{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid #e6e9ef;padding:8px 12px;min-height:34px;box-sizing:border-box}.hp-finance-stats i{font-style:normal}.hp-finance-stats strong{font-weight:400}.hp-finance-stats small{display:flex;align-items:center;gap:4px;color:#999;white-space:nowrap;font-size:11.5px}.hp-load-note{margin-top:12px!important}
@media(max-width:1250px){.hp-columns{grid-template-columns:minmax(0,62fr) minmax(300px,38fr)}.hp-middle{grid-template-columns:1fr 1.6fr}.hp-contact-content{flex-wrap:wrap}.hp-profile-grid{grid-template-columns:1fr}.hp-profile-grid>div{flex-direction:row!important;gap:8px!important}.hp-profile-grid dt{min-width:65px}.hp-referral-closed{flex-direction:column}.hp-referral-closed>img{height:100px;width:120px}.hp-referral-intro img{width:85px;height:100px}.hp-balance-row{flex-wrap:wrap}.hp-balance-row>:deep(.arco-btn){min-width:88px}.hp-referral-stats{gap:8px}.hp-referral-stats>div{padding:10px}.hp-referral-stats strong{font-size:18px}}
@media(max-width:900px){.hp-columns{display:flex;flex-direction:column-reverse}.hp-left,.hp-right{width:100%}.hp-profile-grid{grid-template-columns:1fr 1fr}.hp-profile-grid>div{flex-direction:column!important;gap:2px!important}.hp-balance-row{flex-wrap:nowrap}.hp-middle{grid-template-columns:minmax(195px,3fr) minmax(0,7fr)}.hp-contact-content{flex-wrap:nowrap}.hp-referral-closed{flex-direction:row}.hp-referral-closed>img{width:45%;height:auto}.hp-finance-metrics{grid-template-columns:1fr 1fr}}
@media(max-width:600px){.hp-columns,.hp-left,.hp-right,.hp-middle,.hp-bottom{gap:15px}.hp-card :deep(.arco-card-body){padding:14px}.hp-middle,.hp-bottom{grid-template-columns:1fr}.hp-security{height:auto}.hp-tickets{height:auto}.hp-recent{grid-template-columns:repeat(2,minmax(0,1fr))}.hp-profile-details{padding-right:40px}.hp-profile-name>strong{font-size:15px}.hp-profile-top{gap:10px}.hp-profile :deep(.arco-avatar){width:48px!important;height:48px!important}.hp-certifications{top:16px;right:16px;gap:3px}.hp-certifications a{width:21px;height:21px}.hp-certifications svg{width:16px;height:16px}.hp-profile-grid{grid-template-columns:1fr}.hp-profile-grid>div{flex-direction:row!important;gap:10px!important}.hp-profile-grid dt{min-width:80px}.hp-profile-grid dd{min-width:0;overflow-wrap:anywhere}.hp-balance-value{font-size:28px}.hp-balance-row{gap:8px}.hp-balance-label{font-size:12.5px;flex-wrap:wrap}.hp-balance-row>:deep(.arco-btn){min-width:76px}.hp-finance-metrics{gap:10px}.hp-finance-metrics>div,.hp-finance-metrics>a{padding:12px}.hp-contact-content{gap:12px}.hp-contact-qr{max-width:115px}.hp-contact-qr>img{width:96px;height:96px}.hp-referral,.hp-contact{min-height:0}.hp-referral-intro img{width:96px;height:96px}.hp-view-all{font-size:11.5px}}
.hp-home :deep(.arco-tabs-nav){display:flex;align-items:center}.hp-home :deep(.arco-tabs-nav-tab){flex:1;min-width:0;background:transparent;padding:0}.hp-home :deep(.arco-tabs-nav-extra){flex:none;margin-left:auto}.hp-home :deep(.arco-tabs-tab-title){position:relative;padding:0}.hp-home :deep(.arco-tabs-tab::before){display:none}.hp-home :deep(.arco-tabs-tab:focus-visible .arco-tabs-tab-title){margin:0;border:0;background:transparent;outline:1px solid var(--hp-blue);outline-offset:2px}.hp-home :deep(.arco-tabs-tab){margin:0!important;padding:6px 12px;font-size:16px;color:#626b7a}.hp-home :deep(.arco-tabs-tab-active){background:transparent;color:var(--hp-blue);font-weight:700}.hp-home :deep(.arco-tabs-tab-active .arco-tabs-tab-title::after){content:"";position:absolute;left:0;right:0;bottom:-6px;height:3px;background:currentColor}.hp-home :deep(.arco-tabs-nav::before){display:none}.hp-products :deep(.arco-table-body){min-height:0}.hp-security,.hp-tickets{height:auto;min-height:168px}.hp-ticket-empty{min-height:104px}
.hp-home,.hp-home :deep(*){box-sizing:border-box}
.hp-due-sort.arco-btn {
    gap:5px;
    height:24px;
    padding:0 4px;
    margin-inline-start:-4px;
    font-size:inherit;
    color:inherit;
}
.hp-sort-icons { display:grid; line-height:1; font-size:10px; color:var(--hp-muted) }
.hp-sort-icons svg+svg { margin-top:-3px }
.hp-sort-icons .is-active { color:var(--hp-blue) }
.hp-products-error { margin-bottom:8px }
.hp-products :deep(.arco-table-pagination) { margin-top:10px }
.hp-news {
    --hp-news-gutter:20px;
    --hp-news-divider:#e6e9ef;
}
.hp-news :deep(.arco-card-body) { padding:0 }
.hp-news :deep(.arco-tabs-nav) { gap:8px; padding:12px 8px 8px var(--hp-news-gutter) }
.hp-news :deep(.arco-tabs-tab) { padding-inline:0; color:var(--client-text,#333) }
.hp-news :deep(.arco-tabs-tab+.arco-tabs-tab) { margin-inline-start:20px!important }
.hp-news :deep(.arco-tabs-tab-active) { color:var(--hp-blue) }
.hp-news :deep(.arco-tabs-nav-type-text .arco-tabs-tab:not(:first-of-type)::before) { display:none }
.hp-home .hp-news a,
.hp-home .hp-news a:is(:hover,:focus-visible) { color:var(--client-text,#333) }
.hp-news-more {
    display:inline-flex;
    align-items:center;
    gap:5px;
    padding:5px 10px;
    border:1px solid var(--hp-news-divider);
    font-size:12.5px;
    line-height:18px;
    white-space:nowrap;
}
.hp-news-more svg { font-size:14px }
.hp-news-list>a {
    position:relative;
    display:flex;
    flex-direction:column;
    gap:4px;
    padding:9px var(--hp-news-gutter);
}
.hp-news-list>a:not(:last-child)::after {
    content:'';
    position:absolute;
    inset:auto 8% 0 8%;
    height:1px;
    background:var(--hp-news-divider);
}
.hp-news-list>a>div { display:flex; align-items:center; gap:10px; min-width:0 }
.hp-news-list strong { font-size:13.5px; font-weight:400; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
.hp-news-type {
    flex:none;
    padding:0 6px;
    border:1px solid #266fe8;
    color:#0034b5;
    background:#e3ecff;
    font-size:12.5px;
    line-height:18px;
    white-space:nowrap;
}
.hp-news-list time { color:#000000b3; font-size:12.5px; line-height:18px }
@media (max-width:600px) {
    .hp-news { --hp-news-gutter:14px }
    .hp-news :deep(.arco-tabs-tab+.arco-tabs-tab) { margin-inline-start:12px!important }
    .hp-news-more { padding:3px 6px; font-size:11.5px }
}
.hp-certification-hint {
    --hint-action: #1646bc;
    --hint-highlight: #bbd3fb;
    --hint-icon: #0034b5;
    position: relative;
    gap: 5px;
    min-height: 40px;
    padding: 10px 44px 10px 15px;
    margin-bottom: 20px;
    background: #e3ecff;
    border: 1px solid transparent;
    font-size: 12.5px;
    line-height: 18px;
    color: #000000e6;
}
.hp-certification-hint :deep(.arco-alert-body) { min-width: 0 }
.hp-certification-hint :deep(.arco-alert-icon) { margin: 0; font-size: 16px }
.hp-certification-hint :deep(.arco-alert-icon svg) { color: var(--hint-icon) }
.hp-certification-hint :deep(.arco-alert-content) { color: inherit; font-size: inherit; line-height: inherit; overflow-wrap: anywhere }
.hp-certification-hint strong { font-weight: 600; background: linear-gradient(0deg,var(--hint-highlight) 30%,transparent 30%) }
.hp-certification-hint a { margin-inline-start: 5px; font-weight: 700; white-space: nowrap; color: var(--hint-action) }
.hp-certification-hint a:is(:hover,:focus-visible) { color: var(--hint-action); background-color: transparent; filter: none; text-decoration: underline !important; text-underline-offset: 2px }
.hp-certification-hint :deep(.arco-alert-action) { display: flex; position: absolute; inset-inline-end: 11px; top: 50%; transform: translateY(-50%); margin: 0 }
.hp-certification-hint :deep(.arco-btn) { width: 24px; min-width: 24px; height: 24px; padding: 0; font-size: 16px; color: var(--hint-icon) }
.hp-home .hp-tickets {
    container: home-tickets / inline-size;
    min-height: 205px;
    background: #fff url('./home/assets/back.webp') center/cover no-repeat;
}
.hp-ticket-list { max-height: 140px; overflow-y: auto }
.hp-tickets .hp-ticket-list>a {
    display: grid;
    grid-template-columns: minmax(0,1.2fr) repeat(3,minmax(0,1fr));
    align-items: center;
    gap: 12px;
    min-height: 45px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--client-border,#e7ebf1);
    color: var(--client-text);
    font-size: 12.5px;
    line-height: 20px;
}
.hp-ticket-list>a:nth-child(even) { background-color: var(--color-fill-1) }
.hp-tickets .hp-ticket-list>a:is(:hover,:focus-visible) { background-color:var(--client-hover-bg,#f8f9fc); color:var(--hp-blue); filter:none }
.hp-ticket-list>a>span,.hp-ticket-title { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis }
.hp-ticket-subject { display: flex; align-items: center; gap: 8px }
.hp-ticket-status.arco-tag { flex: none; max-width: 65%; height: 16px; padding-inline: 5px; border: 1px solid var(--ticket-color, currentColor); background: transparent; color: var(--ticket-color, var(--hp-muted)); line-height: 14px; overflow: hidden }
@container home-tickets (min-width: 560px) {
    .hp-tickets :deep(.arco-card-body) { padding: 20px }
    .hp-tickets .hp-ticket-list>a { grid-template-columns: minmax(0,1fr) 140px repeat(2,minmax(0,1fr)); gap: 0; padding-inline: 0 }
    .hp-ticket-list>a>span { padding-inline: 10px }
}
@container home-tickets (max-width: 430px) {
    .hp-tickets .hp-ticket-list>a { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 2px 10px; }
}
.hp-wechat{position:fixed;right:3px;top:50%;transform:translateY(50%);z-index:100;width:40px;height:40px;padding:0;border:0;background:transparent;cursor:pointer}.hp-wechat img{width:40px;height:40px;display:block}.hp-wechat-content{width:200px;text-align:center;font-size:12.5px}.hp-wechat-content p{margin:0 0 10px}.hp-wechat-content>img{display:block;width:200px;height:200px;object-fit:contain}
.hp-balance-row>div{min-width:0;flex:1}.hp-balance-label{flex-wrap:wrap}.hp-balance-value,.hp-voucher-tile strong,.hp-referral-stats strong{overflow-wrap:anywhere}.hp-profile-name>strong,.hp-profile-grid>div,.hp-profile-grid dd{min-width:0;overflow-wrap:anywhere}.hp-profile-grid dd{flex-wrap:wrap;column-gap:4px}.hp-profile-name :deep(.arco-btn),.hp-profile-grid :deep(.arco-btn){flex-shrink:0}.hp-contact-text{flex:1 1 150px}
@media(min-width:601px) and (max-width:1600px){.hp-security :deep(.arco-card-body){padding:16px}}
.hp-security-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}
.hp-security-help.arco-btn{width:24px;min-width:24px;height:24px;padding:0;color:var(--hp-muted)}
.hp-security-help svg{width:15px;height:15px}
:global(.hp-security-popover){box-sizing:border-box;max-width:calc(100vw - 32px);font-size:12.5px;line-height:1.7;white-space:normal}
:global(.hp-security-popover .arco-popover-title){font-size:14.5px}
.hp-security-main{display:flex;justify-content:center;margin-top:6px}
.hp-security-meter{position:relative;width:160px;max-width:100%;height:92px}
.hp-gauge{display:block;width:100%;height:100%;overflow:visible}
.hp-gauge-track{stroke:var(--client-border,#e6eaf2)}
.hp-gauge-progress{transition:stroke-dashoffset var(--client-motion-feedback,180ms ease),stroke var(--client-motion-feedback,180ms ease)}
.hp-gauge text{fill:var(--hp-muted);font-size:13px;font-family:inherit}
.hp-security-reading{position:absolute;top:34px;left:0;width:100%;display:flex;flex-direction:column;align-items:center;gap:0}
.hp-security-score{display:block;margin:0;font-size:28px;font-weight:600;line-height:32px;font-variant-numeric:tabular-nums;color:var(--client-text,#333)}
.hp-security-level{display:flex;align-items:center;gap:5px;font-size:12px;line-height:18px;color:var(--client-text,#333)}
.hp-security-level i{display:block;width:4px;height:8px;flex-shrink:0}
.hp-security-guide{text-align:center;margin-top:15px!important;font-size:12.5px;line-height:18px}
.hp-security-guide a{display:inline-flex;align-items:center;gap:5px;color:var(--hp-blue);white-space:nowrap}
/* Home uses a text-width selected line, without a moving selection block. */
.hp-home :deep(.arco-tabs-tab){position:relative;z-index:1;transition:color var(--client-motion-feedback,180ms ease)}
.hp-home :deep(.arco-tabs-tab-title:hover) { background:transparent }
.hp-recent>a{transition:background-color .3s ease-in,color .3s ease-in}.hp-finance-links a,.hp-finance-metrics>*,.hp-finance-stats>a,.hp-news-more,.hp-news-list>a,.hp-referral-url>a{transition:background-color .15s ease-in,color .15s ease-in,border-color .15s ease-in}
@media (hover:hover) {
    .hp-recent>a:hover,.hp-finance-metrics>*:hover,.hp-news-more:hover,.hp-referral-url>a:hover,
    .hp-finance-links a:hover,.hp-finance-stats>a:hover,.hp-news-list>a:hover { background-color:var(--client-hover-bg,#f8f9fc); filter:none; }
    .hp-finance-links a:hover,.hp-home :deep(.arco-tabs-tab:not(.arco-tabs-tab-active):hover) { color:var(--hp-blue); }
}
@media(prefers-reduced-motion:reduce){.hp-gauge-progress,.hp-home :deep(.arco-tabs-tab),.hp-home :deep(.arco-tabs-nav-ink),.hp-recent>a,.hp-finance-links a,.hp-finance-metrics>*,.hp-finance-stats>a,.hp-news-more,.hp-news-list>a,.hp-referral-url>a{transition:none}}
</style>
