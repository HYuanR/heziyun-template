<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { IconLock, IconQuestionCircle, IconUser } from '@arco-design/web-vue/es/icon'
import { withTraditional } from '@/i18n/traditional.js'
import { clientHref } from '../../routes.js'
import newsArrow from './hezi-assets/cards/rightArrow.svg'
import noTickets from './hezi-assets/cards/currentlyUnavailable.svg'
import newsFirst from './hezi-assets/cards/1.svg'
import newsSecond from './hezi-assets/cards/2.svg'
import newsThird from './hezi-assets/cards/3.svg'
import memberIcon1 from './hezi-assets/cards/memberIcon1.png'
import memberIcon2 from './hezi-assets/cards/memberIcon2.png'
import memberIcon3 from './hezi-assets/cards/memberIcon3.png'
import memberIcon4 from './hezi-assets/cards/memberIcon4.png'
import v1 from './hezi-assets/cards/V1.png'
import v2 from './hezi-assets/cards/V2.png'
import v3 from './hezi-assets/cards/V3.png'
import v4 from './hezi-assets/cards/V4.png'
import v5 from './hezi-assets/cards/V5.png'
import v6 from './hezi-assets/cards/V6.png'
import vip1 from './hezi-assets/cards/vip-xz1.png'
import vip2 from './hezi-assets/cards/vip-xz2.png'
import vip3 from './hezi-assets/cards/vip-xz3.png'
import vip4 from './hezi-assets/cards/vip-xz4.png'
import vip5 from './hezi-assets/cards/vip-xz5.png'
import vip6 from './hezi-assets/cards/vip-xz6.png'

const props = defineProps({
    profile: { type: Object, required: true },
    tickets: { type: Array, required: true },
    news: { type: Array, required: true },
    memberLevels: { type: Array, default: () => [] },
    pendingTickets: Number,
    voucherAvailable: Boolean,
    rechargeEnabled: Boolean,
    money: { type: Function, required: true },
    newsDate: { type: Function, required: true },
    labels: { type: Function, required: true },
    ticketEnabled: Boolean,
})
defineEmits(['recharge', 'reminder'])

const { t } = useI18n({ useScope: 'local', messages: withTraditional({
    'zh-CN': {
        availableBalance: '可使用余额', balance: '余额', reminder: '【余额提醒设置】', account: '我的账号',
        password: '密码修改', help: '常见问题', updates: '最新动态', noUpdates: '暂无动态', chooseUpdate: '选择动态', showUpdate: '第 {index} 条动态：{title}', pendingTickets: '待处理工单',
        unpaid: '待付订单', active: '激活数量', products: '产品总数量', allTickets: '全部工单',
        allOrders: '全部服务', manageProducts: '管理实例', allProducts: '全部产品', ticketUnit: '个',
        orderUnit: '条', productUnit: '台', claimVoucher: '前往领取代金券',
        nextLevel: '还需 {gap} 点成长值升级', highestLevel: '已是最高等级',
        lowBalance: '余额预警：账户余额已低于 {amount}，请及时充值，确保服务不中断。',
    },
    'en-US': {
        availableBalance: 'Available balance', balance: 'Balance', reminder: 'Balance reminder', account: 'My account',
        password: 'Change password', help: 'Help center', updates: 'Latest updates', noUpdates: 'No updates yet', chooseUpdate: 'Choose an update', showUpdate: 'Update {index}: {title}', pendingTickets: 'Pending tickets',
        unpaid: 'Unpaid orders', active: 'Active instances', products: 'Total products', allTickets: 'All tickets',
        allOrders: 'All services', manageProducts: 'Manage instances', allProducts: 'All products', ticketUnit: '',
        orderUnit: '', productUnit: '', claimVoucher: 'Claim available vouchers',
        nextLevel: '{gap} more points to the next level', highestLevel: 'Highest level reached',
        lowBalance: 'Low balance: your balance is below {amount}. Top up to avoid interrupted service.',
    },
}) })

const badges = [v1, v2, v3, v4, v5, v6]
const crests = [vip1, vip2, vip3, vip4, vip5, vip6]
const newsRanks = [newsFirst, newsSecond, newsThird]
const selectedNews = ref(0)
const newsIndex = computed(() => Math.min(selectedNews.value, Math.max(0, props.news.length - 1)))
const activeNews = computed(() => props.news[newsIndex.value])

function navigateNews(event) {
    const steps = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }
    const count = props.news.length
    const offset = steps[event.key]
    if (!offset && event.key !== 'Home' && event.key !== 'End') return

    event.preventDefault()
    const next = offset ? (newsIndex.value + offset + count) % count : event.key === 'Home' ? 0 : count - 1
    selectedNews.value = next
    event.currentTarget.querySelectorAll('button')[next]?.focus()
}

const accountLinks = [
    { label: 'password', href: clientHref('account'), icon: IconLock },
    { label: 'securityCenter', href: clientHref('security'), icon: IconUser },
    { label: 'help', href: '/document.html', icon: IconQuestionCircle },
]
const countCards = computed(() => [
    { label: 'pendingTickets', value: props.pendingTickets, unit: 'ticketUnit', icon: memberIcon1, link: 'allTickets', href: props.ticketEnabled ? clientHref('ticket') : '' },
    { label: 'unpaid', value: props.profile.unpaid_order, unit: 'orderUnit', icon: memberIcon2, link: 'allOrders', href: clientHref('finance') },
    { label: 'active', value: props.profile.host_active_num, unit: 'productUnit', icon: memberIcon3, link: 'manageProducts', href: clientHref('productList', { status: 'Active' }) },
    { label: 'products', value: props.profile.host_num, unit: 'productUnit', icon: memberIcon4, link: 'allProducts', href: clientHref('productList') },
])

const vip = computed(() => {
    const levels = props.memberLevels
        .filter(item => item && Number.isFinite(Number(item.money)) && Number.isInteger(Number(item.leve)) && Number(item.leve) >= 1 && Number(item.leve) <= 6)
        .sort((first, second) => Number(second.money) - Number(first.money))
    const spent = Math.max(0, Number(props.profile.consume) || 0)
    const achieved = levels.findIndex(item => spent >= Number(item.money))
    const current = achieved >= 0 ? levels[achieved] : levels[levels.length - 1]
    const next = achieved === 0 ? undefined : levels[achieved < 0 ? levels.length - 1 : achieved - 1]
    const goal = Number(next?.money)
    const start = achieved < 0 ? 0 : Number(current?.money)
    return {
        level: Number(current?.leve) || 1,
        instructions: current?.Instructions,
        known: Boolean(current),
        gap: next ? Number((goal - spent).toFixed(2)) : 0,
        progress: next ? Math.min(100, Math.max(0, (spent - start) / (goal - start) * 100)) : (current ? 100 : 0),
    }
})
const warningAmount = computed(() => {
    const value = props.profile.credit_remind_amount
    const amount = Number(value)
    return value != null && value !== '' && Number.isFinite(amount) && amount >= 0 ? amount : 100
})
const lowBalance = computed(() => {
    const balance = props.profile.credit
    return Number(props.profile.credit_remind) === 1 && balance != null && balance !== '' && Number(balance) < warningAmount.value
})
</script>

<template>
    <section class="hezi-home-cards">
        <p v-if="lowBalance" class="hezi-balance-warning" role="status">{{ t('lowBalance', { amount: money(warningAmount) }) }}</p>
        <div class="hezi-shortcuts">
            <section class="hezi-wallet" :class="`hezi-vip-${vip.level}`" :aria-label="t('availableBalance')" :title="vip.instructions">
                <img class="hezi-vip-level" :src="badges[vip.level - 1]" :alt="`V${vip.level}`">
                <img class="hezi-vip-crest" :src="crests[vip.level - 1]" alt="">
                <div class="hezi-credit-title">
                    <span>{{ t('availableBalance') }}</span>
                    <button type="button" @click="$emit('reminder')">{{ t('reminder') }}</button>
                </div>
                <div class="hezi-credit-amount">{{ t('balance') }}{{ labels('labelSeparator') }} {{ money(profile.credit) }}</div>
                <a v-if="voucherAvailable" class="hezi-voucher-link" :href="clientHref('finance', { tab: 'vouchers' })">{{ t('claimVoucher') }}</a>
                <div v-if="vip.known || rechargeEnabled" class="hezi-wallet-footer">
                    <div v-if="vip.known" class="hezi-vip-status">
                        <span>{{ vip.gap ? t('nextLevel', { gap: vip.gap }) : t('highestLevel') }}</span>
                        <progress v-if="vip.progress > 0" :value="vip.progress" max="100" :aria-label="`V${vip.level}`"></progress>
                    </div>
                    <button v-if="rechargeEnabled" class="hezi-recharge" type="button" @click="$emit('recharge')">{{ labels('recharge') }}</button>
                </div>
            </section>
            <section class="hezi-blue-card hezi-account-shortcuts">
                <h2>{{ t('account') }}</h2>
                <nav :aria-label="t('account')">
                    <a v-for="action in accountLinks" :key="action.label" :href="action.href">
                        <component :is="action.icon" aria-hidden="true" />
                        <span>{{ action.label === 'securityCenter' ? labels(action.label) : t(action.label) }}</span>
                    </a>
                </nav>
            </section>
            <section class="hezi-blue-card hezi-ticket-shortcuts">
                <h2><component :is="ticketEnabled ? 'a' : 'span'" :href="ticketEnabled ? clientHref('ticket') : undefined">{{ labels('tickets') }}</component></h2>
                <div v-if="tickets.length" class="hezi-recent-tickets">
                    <a v-for="ticket in tickets" :key="ticket.id" :href="clientHref('ticketDetail', { id: ticket.id })">
                        <span class="hezi-ticket-state" :style="{ backgroundColor: ticket.color }">{{ ticket.status || '—' }}</span>
                        <span class="hezi-ticket-subject" :title="`#${ticket.ticket_num || ticket.id} - ${ticket.title}`">#{{ ticket.ticket_num || ticket.id }} - {{ ticket.title }}</span>
                        <time v-if="newsDate(ticket.post_time)" :datetime="newsDate(ticket.post_time)">{{ newsDate(ticket.post_time).slice(5) }}</time>
                    </a>
                </div>
                <div v-else class="hezi-empty-tickets">
                    <img :src="noTickets" alt="">
                    <p>{{ labels('noTickets') }}</p>
                </div>
            </section>
            <section class="hezi-latest">
                <div class="hezi-latest-heading">
                    <h2>{{ t('updates') }}</h2>
                    <a href="/new_Smell.html?Class=1">{{ labels('viewAll') }} <img :src="newsArrow" alt=""></a>
                </div>
                <div v-if="activeNews" class="hezi-news-spotlight">
                    <div class="hezi-news-content" aria-live="polite" aria-atomic="true">
                        <Transition name="hezi-news-switch" mode="out-in">
                            <a :key="newsIndex" class="hezi-news-article" :href="`/news/${encodeURIComponent(activeNews.id)}.html`">
                                <strong><img v-if="newsRanks[newsIndex]" :src="newsRanks[newsIndex]" alt="">{{ activeNews.title }}</strong>
                                <span>{{ activeNews.type || labels('newsBadge') }}</span>
                                <time v-if="newsDate(activeNews.create_time)" :datetime="newsDate(activeNews.create_time)">{{ newsDate(activeNews.create_time).slice(5) }}</time>
                            </a>
                        </Transition>
                    </div>
                    <div v-if="news.length > 1" class="hezi-news-indicators" role="group" :aria-label="t('chooseUpdate')" @keydown="navigateNews">
                        <button
                            v-for="(item, index) in news" :key="item.id" type="button" class="hezi-news-indicator"
                            :aria-label="t('showUpdate', { index: index + 1, title: item.title })"
                            :aria-current="index === newsIndex ? 'true' : undefined" @click="selectedNews = index"
                        />
                    </div>
                </div>
                <p v-else class="hezi-empty-news">{{ t('noUpdates') }}</p>
            </section>
        </div>
        <div class="hezi-count-cards">
            <component :is="item.href ? 'a' : 'section'" v-for="item in countCards" :key="item.label" class="hezi-count-card" :href="item.href || undefined">
                <div class="hezi-count-head"><h2>{{ t(item.label) }}</h2><img :src="item.icon" alt=""></div>
                <div class="hezi-count-value"><strong>{{ item.value ?? '—' }}</strong><span v-if="item.value != null">{{ t(item.unit) }}</span></div>
                <span v-if="item.href" class="hezi-count-link">{{ t(item.link) }}</span>
            </component>
        </div>
    </section>
</template>

<style scoped>
.hezi-home-cards {
    --font-scale: var(--hezi-home-font-scale, 1);
    --hezi-shortcut-height: clamp(172px, 11.72vw, 266px);
    --hezi-card-gap: var(--hezi-home-gap, clamp(14px, 1.1vw, 24px));
    --hezi-card-padding: clamp(14px, 1.2vw, 26px);
    --hezi-card-motion: var(--hezi-home-motion, 180ms ease);
    display: grid;
    gap: var(--hezi-card-gap);
}
.hezi-home-cards h2, .hezi-home-cards p { margin: 0; }
.hezi-home-cards h2 { font-size: max(15px, calc(clamp(16px, 1.2vw, 28px) * var(--font-scale))); line-height: 1.32; font-weight: 700; }
.hezi-home-cards a { text-decoration: none; }
.hezi-balance-warning { padding: 8px 14px; border-radius: 5px !important; background: #fff3e5; color: #82521d; overflow-wrap: anywhere; }
.hezi-home-cards :is(a, button):focus-visible { outline: 2px solid #6394ff; outline-offset: 2px; }
.hezi-shortcuts, .hezi-count-cards { display: grid; gap: var(--hezi-card-gap); }
.hezi-shortcuts { grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.5fr); }
.hezi-shortcuts > *, .hezi-count-card { min-width: 0; box-sizing: border-box; }
.hezi-shortcuts > * { min-height: var(--hezi-shortcut-height); }
.hezi-wallet, .hezi-blue-card { position: relative; padding: var(--hezi-card-padding); }
.hezi-wallet {
    min-width: 0; display: flex; flex-direction: column; justify-content: flex-start; gap: clamp(4px, .53vw, 12px);
    padding-top: clamp(50px, 3.55vw, 80px); color: #262634;
    background: url('./hezi-assets/cards/vip-bk1.png') center / 100% 100%; border-radius: clamp(12px, 1.2vw, 28px) !important;
}
.hezi-vip-2 { background-image: url('./hezi-assets/cards/vip-bk2.png'); }
.hezi-vip-4 { background-image: url('./hezi-assets/cards/vip-bk4.png'); }
.hezi-vip-5 { background-image: url('./hezi-assets/cards/vip-bk5.png'); }
.hezi-vip-6 { background-image: url('./hezi-assets/cards/vip-bk6.png'); }
.hezi-vip-level, .hezi-vip-crest { position: absolute; object-fit: contain; pointer-events: none; }
.hezi-vip-level { left: clamp(15px, 1.2vw, 28px); top: 0; width: clamp(40px, 3vw, 68px); height: clamp(44px, 3.35vw, 76px); }
.hezi-vip-crest { right: 2%; top: -7%; width: clamp(76px, 6.2vw, 140px); height: auto; }
.hezi-credit-title { display: flex; align-items: center; flex-wrap: wrap; gap: 0 5px; font-size: max(12px, calc(clamp(13px, .85vw, 19px) * var(--font-scale))); font-weight: 650; }
.hezi-credit-title button, .hezi-recharge { border: 0; font: inherit; cursor: pointer; }
.hezi-credit-title button { min-height: 24px; padding: 0; background: transparent; color: #005cff; }
.hezi-credit-title button:hover, .hezi-voucher-link:hover { color: #0048cb; text-decoration: underline; }
.hezi-credit-amount { font-size: max(17px, calc(clamp(18px, 1.15vw, 28px) * var(--font-scale))); font-weight: 700; line-height: 1.25; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.hezi-voucher-link { align-self: flex-start; display: inline-flex; align-items: center; min-height: 28px; color: #005cff; font-size: 13px; }
.hezi-wallet-footer { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px 12px; margin-top: auto; }
.hezi-vip-status { flex: 1 1 88px; min-width: 0; color: #907340; font-weight: 600; font-size: max(12px, calc(clamp(12px, .92vw, 19px) * var(--font-scale))); overflow-wrap: anywhere; }
.hezi-vip-status progress { appearance: none; display: block; width: min(100%, clamp(112px, 9.1vw, 206px)); height: clamp(6px, .4vw, 9px); margin-top: 7px; border: 0; border-radius: 99px !important; background: #ffffff93; }
.hezi-vip-status progress::-webkit-progress-bar { background: #ffffff93; border-radius: 99px !important; }
.hezi-vip-status progress::-webkit-progress-value { background: linear-gradient(90deg, #decaaa, #b59765 70%, #e1caa4); border-radius: 99px !important; }
.hezi-vip-status progress::-moz-progress-bar { background: #b59765; border-radius: 99px !important; }
.hezi-recharge { min-height: clamp(34px, 2vw, 45px); margin-left: auto; padding: 6px clamp(16px, 1.42vw, 32px); background: #383741; color: #fff; border-radius: 99px !important; font-size: max(12px, calc(clamp(13px, .95vw, 20px) * var(--font-scale))); font-weight: 700; overflow-wrap: anywhere; }
.hezi-recharge:hover { background: #514f5d; }
.hezi-blue-card {
    overflow: hidden; border-radius: clamp(9px, .58vw, 13px) !important; background: linear-gradient(180deg, #2d5ffe, #4c7dff);
    box-shadow: 0 2px 15px #0400ff40; color: #fff;
}
.hezi-blue-card::before, .hezi-blue-card::after { position: absolute; display: block; content: ''; pointer-events: none; background: #ffffff0d; }
.hezi-blue-card::before { width: clamp(130px, 13vw, 290px); aspect-ratio: 1; left: -26%; bottom: -56%; transform: rotate(45deg); }
.hezi-blue-card::after { width: clamp(100px, 7vw, 158px); aspect-ratio: 1; top: -24%; right: -17%; border-radius: 50% !important; }
.hezi-blue-card h2 { color: inherit; }
.hezi-home-cards .hezi-blue-card a { color: inherit; }
.hezi-home-cards .hezi-blue-card :is(a, button):focus-visible { outline-color: #fff; outline-offset: -2px; }
.hezi-account-shortcuts { display: flex; flex-direction: column; }
.hezi-account-shortcuts nav {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; position: relative;
    margin: auto calc(-1 * var(--hezi-card-padding)) calc(-1 * var(--hezi-card-padding));
    border-top: 1px solid transparent; background: linear-gradient(180deg, #ffffff3b, transparent);
}
.hezi-account-shortcuts nav a {
    display: flex; align-items: center; justify-content: center; gap: 5px; min-height: clamp(38px, 2.5vw, 57px); padding: 5px 2px;
    text-align: center; font-size: max(12px, calc(clamp(12px, .88vw, 20px) * var(--font-scale))); font-weight: 650; overflow-wrap: anywhere;
}
.hezi-account-shortcuts nav a:hover, .hezi-recent-tickets a:hover { background: #ffffff23; }
.hezi-account-shortcuts nav svg { flex: none; }
.hezi-ticket-shortcuts h2 a { display: inline-flex; align-items: center; }
.hezi-recent-tickets { margin-top: clamp(9px, 1vw, 20px); display: grid; gap: 5px; position: relative; }
.hezi-recent-tickets a { display: flex; align-items: center; gap: 7px; min-width: 0; min-height: 30px; padding: 3px; font-size: max(12px, calc(clamp(12px, .86vw, 18px) * var(--font-scale))); color: #fffc; border-radius: 4px !important; }
.hezi-ticket-state { flex: 0 0 auto; max-width: 32%; border-radius: 99px !important; padding: 1px 7px; background: #2446a5; font-size: .84em; color: #fff; font-weight: 600; overflow-wrap: anywhere; }
.hezi-ticket-subject { flex: 1; min-width: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.hezi-recent-tickets time { flex: none; }
.hezi-empty-tickets { display: flex; flex-direction: column; align-items: center; gap: 4px; margin-top: 14px; color: #fffc; }
.hezi-empty-tickets img { width: 33px; height: 35px; object-fit: contain; }
.hezi-latest, .hezi-count-card {
    border: 1px solid var(--hezi-card-border, #fff);
    box-shadow: 0 2px 15px #80808033;
}
.hezi-latest { display: grid; grid-template-columns: minmax(94px, 35%) minmax(0, 1fr); border-radius: clamp(9px, .58vw, 13px) !important; overflow: hidden; background: var(--hezi-card-surface, radial-gradient(93% 143% at 29% 0%, #6d6d6d14, transparent), #fff); }
.hezi-latest-heading { display: flex; flex-direction: column; justify-content: center; gap: clamp(6px, .48vw, 11px); min-width: 0; padding: 12px clamp(16px, 1.8vw, 41px); background: radial-gradient(118% 118% at 79% 15%, #c7d8f1, #f5f9ff); color: #000; }
.hezi-latest-heading h2 { font-size: max(15px, calc(clamp(16px, 1.62vw, 36px) * var(--font-scale))); }
.hezi-home-cards .hezi-latest-heading a { display: flex; align-items: center; gap: 4px; min-height: 32px; color: #3b82f6; font-size: max(12px, calc(clamp(12px, .98vw, 22px) * var(--font-scale))); }
.hezi-latest-heading img { width: 13px; height: 13px; }
.hezi-news-spotlight { position: relative; min-width: 0; min-height: 118px; }
.hezi-news-content { display: grid; height: 100%; min-width: 0; overflow: hidden; }
.hezi-news-article { display: grid; align-content: center; gap: clamp(7px, .65vw, 14px); min-width: 0; min-height: 44px; padding: 12px 42px 12px var(--hezi-card-padding); }
.hezi-news-article:hover { background: var(--client-hover-bg, #f5f7fb); }
.hezi-news-article:focus-visible { outline-offset: -2px; }
.hezi-news-article strong { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; min-width: 0; overflow: hidden; overflow-wrap: anywhere; color: var(--client-text, #242a35); font-size: max(15px, calc(clamp(16px, 1.3vw, 30px) * var(--font-scale))); }
.hezi-news-article img { width: 1em; height: 1em; margin-right: .28em; object-fit: contain; vertical-align: -.06em; }
.hezi-news-article span, .hezi-news-article time, .hezi-empty-news { color: var(--hezi-news-muted, #9ca3af); font-size: max(12px, calc(clamp(13px, .98vw, 22px) * var(--font-scale))); overflow-wrap: anywhere; }
.hezi-news-indicators { position: absolute; right: 7px; top: 50%; display: grid; transform: translateY(-50%); }
.hezi-news-indicator { display: grid; place-items: center; width: 28px; min-height: 26px; padding: 0; border: 0; background: transparent; cursor: pointer; }
.hezi-news-indicator::after { content: ''; width: 3px; height: 12px; background: #b8b8b86b; border-radius: 8px !important; }
.hezi-news-indicator[aria-current='true']::after { background: #a4a4a4; transform: scaleY(1.6); }
.hezi-news-indicator:hover::after { background: #74839b; }
.hezi-news-indicator:focus-visible { outline-offset: -2px; }
.hezi-news-switch-enter-active, .hezi-news-switch-leave-active { transition: opacity var(--hezi-card-motion), transform var(--hezi-card-motion); }
.hezi-news-switch-enter-from { opacity: 0; transform: translateY(10px); }
.hezi-news-switch-leave-to { opacity: 0; transform: translateY(-10px); }
.hezi-empty-news { align-self: center; padding: 14px; }
.hezi-count-cards { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.hezi-count-card {
    display: flex; flex-direction: column; align-items: flex-start; justify-content: space-between; gap: 8px; position: relative;
    min-height: clamp(130px, 11.64vw, 264px); padding: clamp(16px, 1.4vw, 32px); border-radius: 5px !important; overflow: hidden;
    background: var(--hezi-card-surface, #fff);
}
.hezi-count-card:focus-visible { outline-offset: -3px; }
html[data-theme='dark'] .hezi-count-card::after { content: ''; position: absolute; z-index: 0; background-repeat: no-repeat; background-position: center; background-size: contain; opacity: .6; pointer-events: none; }
.hezi-count-card:nth-child(1)::after { width: 66%; height: 143%; bottom: -85%; right: -25%; background-image: url('./hezi-assets/cards/itemBlock1.png'); }
.hezi-count-card:nth-child(2)::after { width: 47%; height: 83%; bottom: -37%; right: -10%; background-image: url('./hezi-assets/cards/itemBlock2.png'); }
.hezi-count-card:nth-child(3)::after { width: 53%; height: 99%; bottom: -45%; right: -4%; background-image: url('./hezi-assets/cards/itemBlock3.png'); }
.hezi-count-card:nth-child(4)::after { width: 50%; height: 91%; bottom: -40%; right: -5%; background-image: url('./hezi-assets/cards/itemBlock4.png'); }
.hezi-count-card > * { position: relative; z-index: 1; }
.hezi-count-head { display: flex; align-items: center; justify-content: space-between; gap: 5px; width: 100%; color: var(--hezi-count-label, #4b5563); }
.hezi-count-head h2 { min-width: 0; overflow-wrap: anywhere; }
.hezi-count-head img { flex: none; width: clamp(36px, 2.65vw, 60px); object-fit: contain; }
.hezi-count-value { display: flex; align-items: baseline; gap: 4px; min-width: 0; max-width: 100%; color: var(--hezi-count-value, #000); }
.hezi-count-value strong { min-width: 0; font-size: max(21px, calc(clamp(23px, 1.65vw, 38px) * var(--font-scale))); line-height: 1; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.hezi-count-value span, .hezi-count-link { color: var(--hezi-count-link, #9ca3af); font-size: max(12px, calc(clamp(13px, .96vw, 22px) * var(--font-scale))); font-weight: 600; }
a.hezi-count-card:hover .hezi-count-link, a.hezi-count-card:focus-visible .hezi-count-link { text-decoration: underline; }
a.hezi-count-card:hover .hezi-count-link { color: var(--hezi-count-hover, #286ff0); }
html[data-theme='dark'] .hezi-home-cards {
    --hezi-card-border: #303a4d;
    --hezi-card-surface: radial-gradient(93% 143% at 29% 0%, #a9bcf312, transparent), #1d283a;
    --hezi-count-label: #d6def0;
    --hezi-count-link: #acb8cc;
    --hezi-count-hover: #aecbff;
    --hezi-count-value: #f1f5ff;
    --hezi-news-muted: var(--client-muted, #9ca3af);
}
html[data-theme='dark'] .hezi-balance-warning { background: #3b2d1d; color: #ffcf93; }
html[data-theme='dark'] .hezi-latest-heading { background: #273954; color: #edf3ff; }
html[data-theme='dark'] .hezi-home-cards .hezi-latest-heading a { color: #aecbff; }
.hezi-home-cards :is(a, button) {
    transition: background-color var(--hezi-card-motion), color var(--hezi-card-motion), box-shadow var(--hezi-card-motion), transform var(--hezi-card-motion);
}
.hezi-news-indicator::after { transition: background-color var(--hezi-card-motion), transform var(--hezi-card-motion); }
.hezi-home-cards :is(.hezi-recharge, .hezi-credit-title button, a.hezi-count-card):active { transform: scale(.985); }
@media (hover: hover) and (pointer: fine) {
    a.hezi-count-card:hover { transform: translateY(-3px); box-shadow: 0 8px 20px #25437933; }
    a.hezi-count-card:active { transform: translateY(-1px); }
    .hezi-recharge:hover { box-shadow: 0 4px 10px #1e273633; }
    .hezi-latest-heading a:hover img { transform: translateX(2px); }
    .hezi-latest-heading img { transition: transform var(--hezi-card-motion); }
}
@media (min-width: 1024px) and (pointer: fine) {
    .hezi-home-cards { --hezi-shortcut-height: clamp(160px, 10.93vw, 248px); }
    .hezi-count-card { min-height: clamp(124px, 10.84vw, 246px); }
}
@media (max-width: 1180px) {
    .hezi-shortcuts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 768px) {
    .hezi-home-cards {
        --hezi-card-border: #dfe6ef;
        --hezi-count-link: #576a85;
        --hezi-news-muted: #61718a;
        min-width: 0;
    }
    .hezi-shortcuts { grid-template-columns: minmax(0, 1fr); }
    .hezi-shortcuts > * { min-height: auto; }
    .hezi-blue-card, .hezi-count-card, .hezi-latest, .hezi-balance-warning {
        border-radius: 0 !important;
        box-shadow: 0 2px 8px #1e426712;
    }
    .hezi-blue-card { background: linear-gradient(125deg, #2758dd, #3467ed); }
    .hezi-count-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .hezi-home-cards h2 { font-size: clamp(17px, 4.6vw, 19px); }
    .hezi-wallet { --hezi-crest-size: clamp(74px, 19vw, 92px); gap: 4px; padding-top: 50px; }
    .hezi-credit-title { padding-inline-end: var(--hezi-crest-size); }
    .hezi-credit-title button, .hezi-voucher-link, .hezi-recharge { min-height: 44px; }
    .hezi-credit-title button { min-width: 0; overflow-wrap: anywhere; }
    .hezi-wallet .hezi-credit-title button, .hezi-wallet .hezi-voucher-link { color: #1047aa; }
    .hezi-vip-status { color: #704b22; }
    .hezi-credit-amount { font-size: clamp(19px, 5.5vw, 23px); }
    .hezi-vip-crest { top: -10px; width: var(--hezi-crest-size); }
    .hezi-home-cards .hezi-account-shortcuts h2 { margin-bottom: 10px; }
    .hezi-account-shortcuts nav { border-top-color: #ffffff35; background: #ffffff0a; }
    .hezi-account-shortcuts nav a { min-height: 48px; padding: 8px 4px; font-size: 13px; line-height: 1.4; }
    .hezi-account-shortcuts nav svg { font-size: 17px; }
    .hezi-ticket-shortcuts { padding-block: 4px 10px; }
    .hezi-ticket-shortcuts h2 :is(a, span) { display: inline-flex; align-items: center; min-height: 44px; }
    .hezi-recent-tickets { gap: 0; margin-top: 0; }
    .hezi-recent-tickets a { min-height: 44px; padding: 5px 0; font-size: 13px; line-height: 1.45; }
    .hezi-recent-tickets a + a { border-top: 1px solid #ffffff38; border-radius: 0 !important; }
    .hezi-empty-tickets { margin-block: 0 6px; }
    .hezi-latest-heading { padding-inline: clamp(10px, 3.1vw, 20px); overflow-wrap: anywhere; }
    .hezi-home-cards .hezi-latest-heading a { min-height: 44px; font-size: 13px; color: #174cb9; }
    .hezi-latest-heading img { flex: none; }
    .hezi-news-spotlight { display: grid; grid-template-columns: minmax(0, 1fr) auto; min-height: 136px; }
    .hezi-news-article { padding: 10px 8px 10px 12px; }
    .hezi-news-indicators { position: static; align-self: center; transform: none; }
    .hezi-news-indicator { width: 44px; min-height: 44px; }
    .hezi-news-indicator[aria-current='true']::after { background: #4b80f2; }
    .hezi-count-card { min-height: clamp(112px, 34vw, 148px); padding: clamp(12px, 3.5vw, 20px); }
    .hezi-count-head h2 { font-size: clamp(14px, 3.5vw, 18px); }
    .hezi-count-head img { width: 29px; }
    .hezi-count-value strong { font-size: clamp(24px, 6.4vw, 32px); }
    .hezi-count-link { overflow-wrap: anywhere; max-width: 100%; }
}
@media (max-width: 479px) {
    .hezi-wallet { padding-top: 64px; }
    .hezi-credit-title { padding-inline-end: 0; }
    .hezi-account-shortcuts nav a { flex-direction: column; justify-content: flex-start; gap: 6px; padding-block: 12px; }
    .hezi-count-head img { width: clamp(22px, 7vw, 29px); }
}
@media (min-width: 600px) and (max-width: 768px) {
    .hezi-shortcuts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .hezi-wallet, .hezi-account-shortcuts { grid-column: 1 / -1; }
}
@media (prefers-reduced-motion: reduce) {
    .hezi-home-cards :is(a, button), .hezi-news-indicator::after, .hezi-latest-heading img,
    .hezi-news-switch-enter-active, .hezi-news-switch-leave-active { transition: none; }
    .hezi-home-cards :is(a.hezi-count-card, .hezi-recharge, .hezi-credit-title button):is(:hover, :active),
    .hezi-latest-heading a:hover img, .hezi-news-switch-enter-from, .hezi-news-switch-leave-to { transform: none; }
}
</style>
