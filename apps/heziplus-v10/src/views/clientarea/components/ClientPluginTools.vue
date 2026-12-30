<script setup>
import { settlePromises } from '@/utils/compat.js'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Collapse as ACollapse, CollapseItem as ACollapseItem, Descriptions as ADescriptions, DescriptionsItem as ADescriptionsItem, Drawer as ADrawer, Empty as AEmpty, Popover as APopover, Spin as ASpin } from '@arco-design/web-vue'
import { IconCustomerService, IconGift, IconRefresh } from '@arco-design/web-vue/es/icon'
import { clientRequest } from '/api/clientarea.js'
import { useClientareaContext } from '../context.js'
import { clientHref } from '../routes.js'
import SlidingTabs from './SlidingTabs.vue'
import messages from '../plugin-locales.js'

const props = defineProps({ hostId: { type: [String, Number], default: '' } })
const context = useClientareaContext()
const { t, te, locale } = useI18n({ useScope: 'local', messages })
const service = ref(null)
const coin = ref(null)
const configError = ref('')
const configLoading = ref(false)
const serviceVisible = ref(false)
const drawerVisible = ref(false)
const activeTab = ref('current')
const expanded = ref([])
const rules = ref([])
const rulesLoading = ref(false)
const rulesError = ref('')
let configVersion = 0
let rulesVersion = 0
let configController
let rulesController
let disposed = false

const hostId = computed(() => {
    const query = new URLSearchParams(location.search)
    const value = props.hostId || (query.get('view') === 'productdetail' ? query.get('id') : '')
    return /^[1-9]\d*$/.test(String(value || '')) ? String(value) : ''
})
const coinName = computed(() => coin.value?.name || t('coin'))
const showService = computed(() => context.addonsLoaded && context.hasAddon('PresaleConsult') && Number(service.value?.status) === 1)
const showActivity = computed(() => context.authenticated && context.addonsLoaded && context.hasAddon('Coin') && Number(coin.value?.home_show_coin_activity) === 1)
const tabs = computed(() => [...(hostId.value ? [{ value: 'current', label: t('current') }] : []), { value: 'all', label: t('all') }])
const qrUrl = computed(() => safeUrl(service.value?.qrcode?.url))

function safeUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return ''
    try { const url = new URL(value, location.origin); return ['http:', 'https:'].includes(url.protocol) ? url.href : '' } catch { return '' }
}
function productHref(product) { return /^[1-9]\d*$/.test(String(product?.id || '')) ? `/goods.html?id=${encodeURIComponent(product.id)}` : '' }
function date(value, fallback = 'longTerm') {
    if (!Number(value)) return t(fallback)
    const parsed = new Date(Number(value) * 1000)
    return Number.isNaN(parsed.getTime()) ? t('unspecified') : new Intl.DateTimeFormat(locale.value, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(parsed)
}
function period(item) { return `${date(item.begin_time, 'startsNow')} — ${date(item.end_time)}` }
function amount(value) { return value === '' || value === undefined || value === null ? '—' : String(value) }
function unit(value) { return t(value === 'day' ? 'day' : 'month') }
function cycle(value) { const text = typeof value === 'object' && value ? value.name || value.value || '' : String(value); return te(`cycles.${text}`) ? t(`cycles.${text}`) : text }
function reward(value) { return t('award', { amount: amount(value), coin: coinName.value }) }

async function loadConfiguration() {
    const version = ++configVersion
    configController?.abort(); configController = new AbortController()
    service.value = null; coin.value = null; configError.value = ''; serviceVisible.value = false
    drawerVisible.value = false; rules.value = []; rulesVersion++; rulesController?.abort()
    if (!context.addonsLoaded) { configLoading.value = false; return }
    const tasks = []
    if (context.hasAddon('PresaleConsult')) tasks.push(['service', '/presale_consult/config'])
    if (context.authenticated && context.hasAddon('Coin')) tasks.push(['coin', '/coin/client/coupon'])
    configLoading.value = Boolean(tasks.length)
    const result = await settlePromises(tasks.map(async ([key, path]) => [key, await clientRequest(path, { signal: configController.signal })]))
    if (disposed || version !== configVersion) return
    for (const item of result) {
        if (item.status === 'rejected') { if (!configController.signal.aborted) configError.value = t('configFailed'); continue }
        const [key, value] = item.value
        if (key === 'service') service.value = value
        else coin.value = value
    }
    configLoading.value = false
}
async function loadRules() {
    if (!showActivity.value || !drawerVisible.value) return
    const version = ++rulesVersion
    rulesController?.abort(); rulesController = new AbortController()
    rulesLoading.value = true; rulesError.value = ''; rules.value = []; expanded.value = []
    const params = activeTab.value === 'current' && hostId.value ? { host_id: hostId.value } : {}
    try {
        const data = await clientRequest('/coin/rules', { params, signal: rulesController.signal })
        if (disposed || version !== rulesVersion) return
        if (!Array.isArray(data.list)) throw new Error(t('rulesFailed'))
        rules.value = data.list
    } catch (failure) { if (!disposed && version === rulesVersion && !rulesController.signal.aborted) rulesError.value = failure.message || t('rulesFailed') }
    finally { if (!disposed && version === rulesVersion) rulesLoading.value = false }
}
function openActivities() {
    if (!showActivity.value) return
    activeTab.value = hostId.value ? 'current' : 'all'
    drawerVisible.value = true
    loadRules()
}
function ruleRows(item) {
    const rows = []
    const push = (label, value) => rows.push({ label, value })
    const products = (label, values) => rows.push({ label, products: Array.isArray(values) ? values : [], value: !values?.length ? t('allProducts') : '' })
    const tiers = (values, key) => { for (const row of values || []) push('reward', t(key, { amount: amount(row.amount), award: amount(row.award), coin: coinName.value })) }
    switch (item.type) {
        case 'default': rows.push({ label: 'acquisition', wallet: true }); break
        case 'property':
            push('scope', t(item.property_type === 'register' ? 'registration' : 'levelGift'))
            push('distribution', item.property_strategy === 'signal' ? t('once') : t('periodic', { count: amount(item.property_cycle_num), unit: unit(item.property_cycle_unit) }))
            if (item.property_type === 'register') push('reward', reward(item.property_amount))
            else for (const row of item.property_level || []) push('reward', t('levelAward', { levels: (row.level_id_arr || []).map(level => level.name).join('、'), amount: amount(row.award), coin: coinName.value }))
            break
        case 'recharge':
            push('scope', t('recharge'))
            if (item.recharge_type === 'gradient') tiers(item.recharge_return, 'rechargeAward')
            else push('reward', t('rechargeProportion', { minimum: amount(item.recharge_min), percent: amount(item.recharge_proportion), coin: coinName.value }))
            break
        case 'total_consume':
            push('scope', t('consumption'))
            push('distribution', t(item.total_consume_type === 'total' ? 'endDistribution' : 'stageDistribution'))
            if (Number(item.credit_include) === 1) push('acquisition', t('excludeBalance'))
            tiers(item.total_consume_type === 'total' ? item.total_consume_total_return : item.total_consume_stage_return, 'totalAward')
            break
        case 'scene':
            for (const row of item.rules || []) for (const action of row.notice_actions_arr || []) {
                const actionName = action.name_lang || t({ host_renew: 'renew', order_pay: 'newOrder' }[action.name] || 'scene')
                push('scene', `${actionName}：${reward(row.amount)}`)
                if (['host_renew', 'order_pay'].includes(action.name)) products('activityProducts', row.trigger_products)
            }
            if (['rule_once', 'activity_once', 'multiple'].includes(item.gift_strategy)) push('acquisition', t({ rule_once: 'ruleOnce', activity_once: 'activityOnce', multiple: 'multiple' }[item.gift_strategy]))
            break
        case 'single_consume':
            push('scope', t('consumption')); products('activityProducts', item.single_consume_able_product_ids_arr)
            push('distribution', t('stageDistribution')); push('acquisition', t('excludeBalance'))
            tiers(item.single_consume_return, 'singleAward')
            break
        case 'order':
            push('scope', t('newOrder')); push('distribution', t('afterOrder'))
            if (Number(item.order_same_once) === 1) push('acquisition', t('sameProductOnce'))
            for (const row of item.order_return || []) { products('activityProducts', row.product_ids_arr); push('reward', reward(row.award)) }
            break
        case 'full_gift': {
            const scenes = [['full_gift_send_scene_order', 'newOrder'], ['full_gift_send_scene_renew', 'renew'], ['full_gift_send_scene_upgrade', 'upgrade']].filter(([flag]) => Number(item[flag]) === 1).map(([, key]) => t(key))
            if (scenes.length) push('scope', scenes.join('、'))
            push('audience', Number(item.full_gift_client_limit_open) === 0 ? t('unrestricted') : t(item.full_gift_client_limit_type === 'client' ? 'clientOnly' : 'levelOnly'))
            products('activityProducts', item.full_gift_send_product_ids_arr)
            if (Number(item.full_gift_product_only_defence) === 1) push('scope', t('defence'))
            push('acquisition', t('threshold', { amount: amount(Number(item.full_gift_payment_threshold) > 0 ? item.full_gift_payment_threshold : item.full_gift_threshold_amount) }))
            if (Number(item.full_gift_same_once) === 1) push('acquisition', t('sameProductOnce'))
            push('reward', t('everyAward', { amount: amount(item.full_gift_threshold_amount), award: amount(item.full_gift_gift_amount), coin: coinName.value }))
            break
        }
        default: push('details', t('unknownRule'))
    }
    if (item.type === 'default') { push('effective', date(item.effective_start_time)); push('validity', date(item.effective_end_time)) }
    else {
        if (Number(item.immediately_effective) === 1 || Number(item.effective_time) === 0) push('effective', t('immediate'))
        else if (item.effective_time !== undefined) push('effective', t('afterEffective', { count: amount(item.effective_time), unit: unit(item.effective_time_unit) }))
        if (Number(item.unlimit_efficient) === 0) push('validity', t('duration', { count: amount(item.efficient_time), unit: unit(item.efficient_time_unit) }))
        else if (item.unlimit_efficient !== undefined) push('validity', t('longTerm'))
    }
    for (const [field, key] of [['certification_can_use', 'certification']]) if (Number(item[field]) === 1) push('useLimits', t(key))
    for (const [field, key] of [['with_event_promotion_use', 'noEvent'], ['with_promo_code_use', 'noPromo'], ['with_client_level_use', 'noLevel'], ['with_voucher_use', 'noVoucher']]) if (item[field] !== undefined && Number(item[field]) === 0) push('useLimits', t(key))
    const scopes = [item.order_use_limit, item.single_consume_use_limit, item.full_gift_use_limit]
    if (scopes.includes('product') || ['default', 'property', 'recharge', 'total_consume'].includes(item.type)) products('applicableProducts', item.product_ids_arr)
    if (scopes.includes('host')) push('useLimits', t('hostOnly', { coin: coinName.value }))
    if (Number(item.product_only_defence) === 1) push('useLimits', t('defence'))
    const uses = [['order_available', 'newOrder'], ['renew_available', 'renew'], ['upgrade_available', 'upgrade'], ['demand_available', 'demandConversion']].filter(([flag]) => Number(item[flag]) === 1).map(([, key]) => t(key))
    if (uses.length) push('scenes', uses.join('、'))
    if (Number(item.cycle_limit) === 1) push('cyclesLabel', (item.cycle || []).map(cycle).join('、'))
    return rows
}

watch(() => [context.authenticated, context.addonsLoaded, context.account?.id, (context.addons || []).map(addon => typeof addon === 'string' ? addon : `${addon.name}:${addon.id}`).sort().join('|')].join(':'), loadConfiguration, { immediate: true })
watch(hostId, () => { if (drawerVisible.value) { activeTab.value = hostId.value ? 'current' : 'all'; loadRules() } })
watch(locale, () => { if (drawerVisible.value) loadRules() })
watch(drawerVisible, visible => { if (!visible) { rulesVersion++; rulesController?.abort(); rulesLoading.value = false } })
onBeforeUnmount(() => { disposed = true; configVersion++; rulesVersion++; configController?.abort(); rulesController?.abort() })
</script>

<template>
    <div v-if="showService || showActivity || configError" class="client-plugin-tools">
        <APopover v-if="showService" v-model:popup-visible="serviceVisible" trigger="click" position="br" :title="t('presales')" content-class="client-presales-popover">
            <AButton class="client-plugin-trigger client-presales-trigger" type="text" :aria-label="t('presales')"><template #icon><IconCustomerService /></template><span class="client-action-label">{{ t('presales') }}</span></AButton>
            <template #content><div class="client-presales-content"><img v-if="qrUrl" :src="qrUrl" :alt="service.qrcode?.name || t('qr')" referrerpolicy="no-referrer" /><p v-if="service.contact" class="client-presales-contact">{{ service.contact }}</p></div></template>
        </APopover>
        <AButton v-if="showActivity" class="client-plugin-trigger client-activity-trigger" type="text" :aria-label="t('activity', { coin: coinName })" @click="openActivities"><template #icon><IconGift /></template><span class="client-action-label">{{ t('activity', { coin: coinName }) }}</span></AButton>
        <AButton v-if="configError" class="client-plugin-trigger" type="text" :loading="configLoading" :aria-label="t('retryTools')" :title="configError" @click="loadConfiguration"><template #icon><IconRefresh /></template></AButton>
        <ADrawer v-model:visible="drawerVisible" :title="t('activity', { coin: coinName })" width="min(760px, calc(100vw - 24px))" :footer="false" :unmount-on-close="true" class="client-activity-drawer">
            <SlidingTabs v-if="hostId" v-model="activeTab" :options="tabs" :label="t('scope')" @change="loadRules" />
            <AAlert v-if="rulesError" type="error" class="client-activity-error">{{ rulesError }}<template #action><AButton size="small" @click="loadRules">{{ t('retry') }}</AButton></template></AAlert>
            <ASpin :loading="rulesLoading" :tip="t('loading')" class="client-activity-content">
                <AEmpty v-if="!rules.length && !rulesLoading && !rulesError" :description="t('empty')" />
                <ACollapse v-model:active-key="expanded" :bordered="false">
                    <ACollapseItem v-for="(item, index) in rules" :key="String(item.id ?? index)">
                        <template #header><div class="client-activity-heading"><strong>{{ item.name }}</strong><span>{{ period(item) }}</span></div></template>
                        <ADescriptions :column="1" layout="vertical" size="small" class="client-activity-description">
                            <ADescriptionsItem v-for="(row, rowIndex) in ruleRows(item)" :key="rowIndex" :label="t(row.label)">
                                <a v-if="row.wallet" :href="clientHref('finance', { tab: '7' })">{{ t('publicClaim') }}</a>
                                <template v-else><template v-for="(product, productIndex) in row.products || []" :key="product.id ?? productIndex"><span v-if="productIndex">、</span><a v-if="productHref(product)" :href="productHref(product)" target="_blank" rel="noopener noreferrer">{{ product.name }}</a><span v-else>{{ product.name }}</span></template><span v-if="row.value">{{ row.value }}</span></template>
                            </ADescriptionsItem>
                        </ADescriptions>
                    </ACollapseItem>
                </ACollapse>
            </ASpin>
        </ADrawer>
    </div>
</template>

<style scoped>
.client-plugin-tools{display:flex;align-items:center;gap:0;min-width:0}.client-plugin-trigger{white-space:nowrap;border-radius:20px}.client-plugin-trigger span{font-size:13px}.client-presales-content{max-width:min(300px,calc(100vw - 48px));text-align:center}.client-presales-content img{display:block;width:180px;max-width:100%;height:auto;margin:8px auto}.client-presales-contact{white-space:pre-line;overflow-wrap:anywhere;line-height:1.7;margin:12px 0 4px}.client-activity-content{display:block;min-height:180px;margin-top:20px}.client-activity-error{margin-top:16px}.client-activity-heading{display:grid;gap:7px;white-space:normal;overflow-wrap:anywhere}.client-activity-heading strong{font-size:15px;font-weight:600}.client-activity-heading span{font-size:12px;line-height:1.6;color:var(--color-text-3)}.client-activity-description{padding:8px 4px 4px}.client-activity-description :deep(.arco-descriptions-item-label){font-size:12px;color:var(--color-text-3)}.client-activity-description :deep(.arco-descriptions-item-value){padding-bottom:16px;line-height:1.8;white-space:pre-line;overflow-wrap:anywhere}.client-activity-description a{color:rgb(var(--primary-6));text-decoration:none}.client-activity-description a:hover,.client-activity-description a:focus-visible{color:rgb(var(--primary-7))}.client-plugin-trigger:focus-visible{outline:0;box-shadow:none;background:var(--color-fill-2)}
@media(max-width:768px){.client-action-label{display:none}.client-plugin-trigger{width:30px;min-width:30px;padding-inline:0}.client-activity-heading strong{font-size:14px}}
@media(prefers-reduced-motion:reduce){.client-plugin-tools :deep(*){transition:none!important;animation:none!important}}
</style>
