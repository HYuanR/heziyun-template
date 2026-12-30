<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Avatar as AAvatar, Trigger as ATrigger } from '@arco-design/web-vue'
import { IconArchive, IconClockCircle, IconCustomerService, IconEye, IconEyeInvisible, IconFile, IconGift, IconNotification, IconPoweroff, IconSafe, IconStorage, IconTrophy, IconUser } from '@arco-design/web-vue/es/icon'
import { clientRequest, readClientToken } from '/api/clientarea.js'
import { commonConfig, getProductCommon } from '/api/product.js'
import { withTraditional } from '@/i18n/traditional.js'
import { catalogHref, clientHref } from '@/views/clientarea/routes.js'
import AccountAvatar from '@/components/AccountAvatar.vue'

const props = defineProps({
    account: { type: Object, required: true },
    currency: { type: String, default: '' },
    hover: Boolean,
    mobile: { type: Boolean, default: true },
    avatarSize: { type: Number, default: 36 },
    ticketHref: { type: String, default: '' },
    unreadCount: { type: [Number, String], default: null },
    canRecharge: { type: Boolean, default: undefined },
    showLevel: Boolean,
    showCoupons: Boolean,
})
const emit = defineEmits(['logout', 'level', 'coupons'])
const { t } = useI18n({ useScope: 'local', messages: withTraditional({
    'zh-CN': { menu: '账户菜单', account: '账户信息', id: '账户 ID', primary: '主账号', secondary: '子账号', balance: '可用余额', recharge: '充值', month: '本月消费', hide: '隐藏金额', show: '显示金额', orders: '待支付', renew: '即将到期', tickets: '工单', unread: '未读消息', cart: '购物车', security: '安全设置', level: '会员等级', coupons: '优惠券', logout: '退出登录', finance: '财务中心' },
    'en-US': { menu: 'Account menu', account: 'Account information', id: 'Account ID', primary: 'Primary account', secondary: 'Sub-account', balance: 'Available balance', recharge: 'Add funds', month: 'Spent this month', hide: 'Hide amounts', show: 'Show amounts', orders: 'Unpaid', renew: 'Expiring soon', tickets: 'Support tickets', unread: 'Unread messages', cart: 'Cart', security: 'Security settings', level: 'Member level', coupons: 'Coupons', logout: 'Sign out', finance: 'Billing' },
}) })
const open = ref(false)
const trigger = ref(null)
const panel = ref(null)
const overview = ref({})
const showAmounts = ref(true)
const mobileLayout = window.matchMedia('(max-width: 768px)')
let request

const displayName = computed(() => props.account.username || props.account.email || t('account'))
const accountRole = computed(() => props.account.customfield?.is_sub_account ?? props.account.is_sub_account)
const balanceHref = clientHref('finance', { tab: 'balance' })
const rechargeEnabled = computed(() => props.canRecharge ?? (Number(commonConfig.value.recharge_open) === 1))
const shortcuts = computed(() => [
    { label: 'orders', value: overview.value.unpaid_order ?? props.account.unpaid_order, icon: IconFile, href: clientHref('finance', { order_status: 'Unpaid' }) },
    { label: 'renew', value: overview.value.expiring_count ?? props.account.expiring_count, icon: IconClockCircle, href: clientHref('productList', { tab: 'expiring' }) },
    props.ticketHref && { label: 'tickets', icon: IconCustomerService, href: props.ticketHref },
    props.unreadCount !== null && { label: 'unread', value: props.unreadCount, icon: IconNotification, href: clientHref('account', { type: 3 }) },
].filter(Boolean))
const links = [
    { label: 'account', icon: IconUser, href: clientHref('account') },
    { label: 'security', icon: IconSafe, href: clientHref('security') },
    { label: 'finance', icon: IconStorage, href: clientHref('finance') },
    { label: 'cart', icon: IconArchive, href: catalogHref() },
]

function money(value) {
    if (!showAmounts.value) return '••••••'
    if (value == null || value === '' || !Number.isFinite(Number(value))) return '—'
    return `${props.currency || props.account.currency_prefix || ''}${Number(value).toFixed(2)}`
}
function hasCount(value) {
    return value != null && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0
}
async function loadOverview() {
    const token = readClientToken()
    if (!token || request) return
    const current = request = new AbortController()
    try {
        const data = await clientRequest('/index', { signal: current.signal })
        if (request === current && token === readClientToken()) overview.value = data.account || {}
    } catch {
        // Account links and the balance supplied by the header are still usable.
    } finally {
        if (request === current) request = undefined
    }
}
function resetOverview() {
    request?.abort()
    request = undefined
    overview.value = {}
    showAmounts.value = true
}
watch(() => props.account.id, resetOverview)
watch(open, value => {
    if (!value) return
    loadOverview()
    if (props.canRecharge === undefined) getProductCommon().catch(() => {})
})
function handleLayout(event) { if (event.matches && !props.mobile) close() }
mobileLayout.addListener(handleLayout)
onBeforeUnmount(() => { mobileLayout.removeListener(handleLayout); resetOverview() })

function close(restoreFocus = false) {
    open.value = false
    if (restoreFocus) trigger.value?.focus()
}
async function openWithKeyboard() {
    open.value = true
    await nextTick()
    panel.value?.querySelector('a[href], button')?.focus()
}
function selectAction(action) {
    close()
    emit(action)
}
</script>

<template>
    <div class="hz-account-menu" :class="{ 'is-desktop-only': !mobile }">
        <ATrigger v-model:popup-visible="open" :trigger="hover ? ['hover', 'click'] : 'click'" position="br" :popup-offset="6" :mouse-leave-delay="140">
            <button ref="trigger" class="client-profile hz-account-trigger" type="button" :aria-label="t('menu')" :aria-expanded="open"
                @keydown.down.prevent="openWithKeyboard" @keydown.enter.prevent="openWithKeyboard" @keydown.space.prevent="openWithKeyboard" @keydown.esc.stop.prevent="close(true)">
                <span class="client-profile-name">{{ displayName }}</span>
                <AAvatar class="account-avatar-frame" :auto-fix-font-size="false" :size="avatarSize" shape="square"><AccountAvatar :account="account" /></AAvatar>
            </button>
            <template #content>
                <section ref="panel" class="hz-account-panel" :aria-label="t('menu')" @keydown.esc.stop.prevent="close(true)">
                    <div class="hz-account-identity">
                        <div class="hz-account-name">
                            <strong>{{ displayName }}</strong>
                            <span v-if="accountRole != null" class="hz-account-role">{{ t(Number(accountRole) === 1 ? 'secondary' : 'primary') }}</span>
                        </div>
                        <p v-if="account.id != null" class="hz-account-id">{{ t('id') }} <span>{{ account.id }}</span></p>
                    </div>

                    <div class="hz-account-balance">
                        <div class="hz-account-balance-main">
                            <div>
                                <div class="hz-account-balance-label">
                                    <span>{{ t('balance') }}</span>
                                    <button type="button" :aria-label="t(showAmounts ? 'hide' : 'show')" @click="showAmounts = !showAmounts">
                                        <IconEye v-if="showAmounts" /><IconEyeInvisible v-else />
                                    </button>
                                </div>
                                <strong class="hz-account-amount">{{ money(overview.credit ?? account.credit) }}</strong>
                            </div>
                            <a v-if="rechargeEnabled" class="hz-account-recharge" :href="balanceHref" @click="close()">{{ t('recharge') }}</a>
                        </div>
                        <div v-if="overview.this_month_consume != null" class="hz-account-spend"><span>{{ t('month') }}</span><span>{{ money(overview.this_month_consume) }}</span></div>
                    </div>

                    <nav class="hz-account-shortcuts" :aria-label="t('menu')">
                        <a v-for="item in shortcuts" :key="item.label" :href="item.href" @click="close()">
                            <strong v-if="hasCount(item.value)">{{ item.value }}</strong><component v-else :is="item.icon" />
                            <span>{{ t(item.label) }}</span>
                        </a>
                    </nav>

                    <div class="hz-account-links">
                        <a v-for="item in links" :key="item.label" :href="item.href" @click="close()">
                            <component :is="item.icon" /><span>{{ t(item.label) }}</span>
                        </a>
                        <button v-if="showLevel" type="button" @click="selectAction('level')"><IconTrophy />{{ t('level') }}</button>
                        <button v-if="showCoupons" type="button" @click="selectAction('coupons')"><IconGift />{{ t('coupons') }}</button>
                    </div>

                    <div class="hz-account-session"><button type="button" @click="selectAction('logout')"><IconPoweroff />{{ t('logout') }}</button></div>
                </section>
            </template>
        </ATrigger>
    </div>
</template>

<style scoped lang="less">
.hz-account-menu { display:flex; align-items:center; height:100%; color:inherit; }
.hz-account-trigger { display:flex; align-items:center; gap:9px; height:100%; max-width:190px; padding:0 10px; color:inherit; background:none; border:0; cursor:pointer; font:inherit; }
.hz-account-trigger :deep(.arco-avatar) { flex:none; background:transparent; color:inherit; }
.hz-account-trigger :deep(.arco-avatar img) { width:100%; height:100%; object-fit:cover; }
.hz-account-trigger .client-profile-name { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hz-account-trigger:is(:hover,:focus-visible,[aria-expanded='true']) { background:var(--client-header-hover,var(--hz-soft,#f2f4f8)); }
.hz-account-panel { box-sizing:border-box; width:380px; max-width:calc(100vw - 24px); max-height:calc(100vh - 70px); padding:20px; overflow:auto; color:var(--hz-text,#1d2533); background:var(--hz-surface-raised,#fff); border:1px solid var(--hz-border,#e4e8ef); box-shadow:0 12px 32px #111c3224; font-size:14px; line-height:1.5; overscroll-behavior:contain; }
.hz-account-panel a { color:inherit; text-decoration:none; }
.hz-account-panel button { font:inherit; cursor:pointer; }
.hz-account-panel :is(a,button):focus-visible { outline:2px solid var(--hz-primary,#0052d9); outline-offset:-2px; }
.hz-account-name { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.hz-account-name > strong { min-width:0; overflow-wrap:anywhere; font-size:17px; font-weight:600; }
.hz-account-role { padding:1px 6px; font-size:11px; color:var(--hz-primary,#0052d9); background:var(--hz-soft,#f2f4f8); }
.hz-account-id { margin:5px 0 0; color:var(--hz-muted,#6b778d); font-size:12px; overflow-wrap:anywhere; }
.hz-account-id span { margin-inline-start:5px; font-variant-numeric:tabular-nums; }
.hz-account-balance { margin-top:15px; padding:13px 14px; background:var(--hz-soft,#f2f4f8); }
.hz-account-balance-main { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.hz-account-balance-label { display:flex; align-items:center; gap:4px; color:var(--hz-muted,#6b778d); font-size:12px; }
.hz-account-balance-label button { display:grid; place-items:center; width:24px; height:24px; padding:0; border:0; background:none; color:inherit; }
.hz-account-amount { display:block; margin-top:1px; font-size:24px; line-height:1.25; font-weight:650; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
a.hz-account-recharge { flex:none; padding:6px 14px; background-color:var(--hz-primary,#0052d9); color:var(--color-bg-2,#fff); transition:background-color 180ms ease; }
.hz-account-spend { display:flex; justify-content:space-between; gap:8px; margin-top:10px; padding-top:8px; border-top:1px solid var(--hz-border,#e4e8ef); color:var(--hz-muted,#6b778d); font-size:12px; }
.hz-account-shortcuts { display:flex; gap:2px; margin:8px 0; }
.hz-account-shortcuts a { display:flex; flex:1; flex-direction:column; min-width:0; gap:4px; padding:8px 4px; text-align:center; color:var(--hz-muted,#6b778d); font-size:12px; }
.hz-account-shortcuts :is(strong,svg) { height:22px; align-self:center; color:var(--hz-text,#1d2533); font-size:17px; line-height:22px; font-variant-numeric:tabular-nums; }
.hz-account-links,.hz-account-session { border-top:1px solid var(--hz-border,#e4e8ef); padding-top:7px; }
.hz-account-session { margin-top:7px; }
.hz-account-links :is(a,button),.hz-account-session button { display:flex; width:100%; align-items:center; gap:10px; min-height:36px; text-align:start; padding:6px 8px; border:0; background:none; color:inherit; }
.hz-account-links :is(a,button) svg,.hz-account-session svg { flex:none; }
.hz-account-shortcuts a:hover,.hz-account-links :is(a,button):hover,.hz-account-session button:hover,.hz-account-balance-label button:hover { background:var(--hz-soft,#f2f4f8); color:var(--hz-primary,#0052d9); }
.hz-account-recharge:hover { background-color:rgb(var(--primary-7)); }
@media(max-width:768px) {
    .hz-account-menu.is-desktop-only { display:none; }
    .hz-account-trigger { width:44px; justify-content:center; padding:0; }
    .hz-account-trigger .client-profile-name { display:none; }
    .hz-account-panel { max-height:calc(100dvh - 76px); padding:14px; }
}
</style>
