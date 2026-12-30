<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Badge as ABadge, Button as AButton, Dropdown as ADropdown, Doption as ADoption, Empty as AEmpty, Modal as AModal, Popover as APopover, Spin as ASpin, Table as ATable, Alert as AAlert, Descriptions as ADescriptions, DescriptionsItem as ADescriptionsItem } from '@arco-design/web-vue'
import { IconMenu, IconSettings, IconPublic, IconNotification, IconHome, IconFile } from '@arco-design/web-vue/es/icon'
import { clientRequest } from '/api/clientarea.js'
import i18n, { languages } from '@/i18n/index.js'
import { useClientareaContext } from '../context.js'
import { catalogHref, clientHref, migratedHref, navigateClient } from '../routes.js'
import { sidebarLogo } from './sidebar-navigation.js'
import { appearance, colorText } from '../appearance.js'
import messages from '../locales.js'
import ClientPluginTools from './ClientPluginTools.vue'
import AppearanceSettings from './AppearanceSettings.vue'
import UserAccountMenu from '@/components/main/header/UserAccountMenu.vue'
const props = defineProps({ title: { type: String, default: '' }, showMenu: Boolean, darkLogo: String })
defineEmits(['menu'])
const context = useClientareaContext()
const headerStyle = computed(() => {
    const lightText = colorText(appearance.headerColor) === '#f4f6fa'
    return {
        backgroundColor: appearance.headerColor,
        borderBottomColor: lightText ? '#ffffff20' : undefined,
        '--client-header-text': lightText ? '#f4f6fa' : '#333',
        '--client-header-active': lightText ? '#fff' : '#0052d9',
        '--client-header-hover': lightText ? '#ffffff14' : '#f8f9fc',
    }
})
const logo = computed(() => sidebarLogo(context.commonData, props.darkLogo))
const { t } = useI18n({ useScope: 'local', messages })
const settingVisible = ref(false)
const logoutVisible = ref(false)
const busy = ref(false)
const error = ref('')
const noticeLoading = ref(false)
const noticesVisible = ref(false)
const notices = ref([])
const cartCount = ref(null)
let cartVersion = 0
const noticeCount = ref(0)
let noticeVersion = 0
let noticeReload = false
const pluginError = ref('')
const levelVisible = ref(false)
const levelLoading = ref(false)
const level = ref({})
const showLevel = computed(() => context.hasAddon('IdcsmartClientLevel') && Number(context.account.customfield?.idcsmart_client_level?.type) !== 0)
const ticketHref = computed(() => {
    return context.hasAddon('IdcsmartTicket') && context.can('TicketController::ticketList') ? clientHref('ticket') : ''
})
const currencies = computed(() => context.commonData.currency_prefix || '')
const levelColumns = computed(() => [{ title: t('product'), dataIndex: 'product_name' }, ...(level.value.levels || []).map(item => ({ title: item.name, dataIndex: `level_${item.id}`, render: ({ record }) => record[`level_${item.id}`] == null ? '—' : `${record[`level_${item.id}`]}%` }))])
const discounts = computed(() => {
    const rows = new Map()
    for (const item of level.value.levels || []) for (const discount of item.discount_list || []) {
        const row = rows.get(discount.product_name) || { product_name: discount.product_name }
        row[`level_${item.id}`] = discount.discount_percent
        rows.set(discount.product_name, row)
    }
    return [...rows.values()]
})
const legacyLanguages = { 'zh-CN': 'zh-cn', 'en-US': 'en-us', 'zh-HK': 'zh-hk' }
const availableLanguages = computed(() => Array.isArray(context.commonData.lang_list) ? languages.filter(item => context.commonData.lang_list.some(config => config.display_lang?.toLowerCase() === legacyLanguages[item.value])) : languages)
const languageEnabled = computed(() => (context.commonData.lang_home_open == null || Number(context.commonData.lang_home_open) === 1) && availableLanguages.value.length > 1)
const languageBusy = ref(false)
const languageError = ref('')
async function language(value) {
    if (languageBusy.value || !languageEnabled.value || !availableLanguages.value.some(item => item.value === value)) return
    i18n.global.locale.value = value
    try { localStorage.setItem('arco-locale', value); sessionStorage.setItem('brow_lang', legacyLanguages[value]) } catch { /* The current session still changes language. */ }
    languageBusy.value = true; languageError.value = ''
    try {
        await clientRequest('/language', { method: 'put', data: { language: legacyLanguages[value] } })
        if (context.authenticated) {
            context.account.language = legacyLanguages[value]
            try {
                const data = await clientRequest('/menu')
                context.menuLoaded = Array.isArray(data.menu)
                context.menu = context.menuLoaded ? data.menu : []
                context.menuError = ''
            } catch (cause) { context.menuError = cause.message }
        }
    } catch (cause) { languageError.value = cause.message }
    finally { languageBusy.value = false }
}
async function logout() {
    if (busy.value) return false
    busy.value = true; error.value = ''
    try {
        await clientRequest('/logout', { method: 'post' })
        try { localStorage.removeItem('jwt'); localStorage.removeItem('common_set_before'); sessionStorage.removeItem('redirectUrl') } catch { /* The server session is already signed out. */ }
        location.href = clientHref('login')
        return true
    } catch (cause) { error.value = cause.message; return false }
    finally { busy.value = false }
}
async function loadNotices(visible) {
    if (!visible || noticeLoading.value || !context.authenticated || !context.hasAddon('ClientCare')) return
    const version = ++noticeVersion
    noticeLoading.value = true; pluginError.value = ''
    try {
        const data = await clientRequest('/client_care/mail')
        if (version !== noticeVersion) return
        notices.value = data.credit_limit?.list || data.list || []
        noticeCount.value = Number(data.credit_limit?.count ?? notices.value.filter(item => !Number(item.read)).length)
    }
    catch (cause) { if (version === noticeVersion) pluginError.value = cause.message }
    finally {
        if (version === noticeVersion) {
            noticeLoading.value = false
            if (noticeReload) { noticeReload = false; loadNotices(true) }
        }
    }
}
function messagesUpdated() {
    if (noticeLoading.value) noticeReload = true
    else loadNotices(true)
}
window.addEventListener('clientarea:messages-updated', messagesUpdated)
onBeforeUnmount(() => {
    window.removeEventListener('clientarea:messages-updated', messagesUpdated)
    noticeVersion++
    cartVersion++
    noticeReload = false
})
watch(() => context.authenticated && context.hasAddon('ClientCare'), enabled => {
    if (enabled) loadNotices(true)
    else { noticeVersion++; noticeLoading.value = false; noticesVisible.value = false; noticeReload = false; notices.value = []; noticeCount.value = 0 }
}, { immediate: true })
watch([() => context.authenticated, () => context.account.id], async ([authenticated]) => {
    const version = ++cartVersion
    cartCount.value = null
    if (!authenticated) return
    try {
        const data = await clientRequest('/cart')
        if (version === cartVersion && Array.isArray(data.list)) cartCount.value = data.list.filter(item => Number(item.customfield?.is_domain) !== 1).length
    } catch { /* The cart link remains available when its badge cannot load. */ }
}, { immediate: true })
function noticeHref(id) {
    const addon = context.addons.find(item => item.name === 'ClientCare')
    return addon?.id ? migratedHref(`/plugin/${encodeURIComponent(addon.id)}/msgDetail.htm?id=${encodeURIComponent(id)}`) : '#'
}
async function openLevel() {
    if (!context.hasAddon('IdcsmartClientLevel')) return
    levelVisible.value = true; levelLoading.value = true; pluginError.value = ''
    try { level.value = await clientRequest('/client_level') }
    catch (cause) { pluginError.value = cause.message }
    finally { levelLoading.value = false }
}
</script>
<template>
    <header class="client-header" :style="headerStyle">
        <div class="client-header-start">
            <AButton v-if="showMenu" class="client-mobile-menu" type="text" :aria-label="t('menu')" @click="$emit('menu')"><IconMenu /></AButton>
            <a :href="logo.href" :target="logo.target" :rel="logo.rel" class="client-header-logo" :aria-label="t('home')"><img v-if="logo.image" :src="logo.image" alt="" /></a>
            <a class="client-console-link" :href="clientHref('home')" :aria-label="t('brand')"><IconHome /><span>{{ t('brand') }}</span></a>
        </div>
        <div class="client-header-actions">
            <AButton class="client-help-trigger" type="text" href="/document.html" :aria-label="t('documents')" :title="t('documents')"><IconFile /></AButton>
            <AButton class="client-settings-trigger" type="text" :aria-label="t('settings')" :title="t('settings')" @click="settingVisible = true"><IconSettings /></AButton>
            <AButton class="client-cart-trigger" type="text" :href="catalogHref()" :aria-label="t('cart')" :title="t('cart')">
                <ABadge :count="cartCount" :max-count="999" :offset="[6, -8]">
                    <svg width="19" height="19" viewBox="0 0 1024 1024" fill="currentColor" aria-hidden="true"><path d="M919.68 704H292.48l-160-576H28.8V64h152.32l160 576h525.12l52.16-288H412.8V288h582.4l-75.52 416zM380.8 960a96 96 0 1 1 96-96 96 96 0 0 1-96 96z m0-128a32 32 0 1 0 32 32 32 32 0 0 0-32-32zM796.8 960a96 96 0 1 1 96-96 96 96 0 0 1-96 96z m0-128a32 32 0 1 0 32 32 32 32 0 0 0-32-32z"/><path d="M476.8 416h64v160h-64zM668.8 416h64v160h-64z"/></svg>
                </ABadge>
            </AButton>
            <APopover v-if="context.authenticated && context.hasAddon('ClientCare')" v-model:popup-visible="noticesVisible" trigger="click" position="br" @popup-visible-change="loadNotices">
                <AButton class="client-notices-trigger" type="text" :aria-label="t('notifications')" :title="t('notifications')">
                    <ABadge :count="noticeCount" :max-count="999" :offset="[6, -8]"><IconNotification /></ABadge>
                </AButton>
                <template #content>
                    <div class="client-notices">
                        <div class="client-notices-heading"><h3>{{ t('notifications') }}</h3><a :href="clientHref('account', { type: 3 })" @click="noticesVisible = false">{{ t('allMessages') }}</a></div>
                        <ASpin v-if="noticeLoading" />
                        <AAlert v-else-if="pluginError" type="error">{{ pluginError }}</AAlert>
                        <AEmpty v-else-if="!notices.length" :description="t('noMessages')" />
                        <a v-for="notice in notices" :key="notice.id" :href="noticeHref(notice.id)" :class="{ 'is-read': Number(notice.read) === 1 }" @click="noticesVisible = false">{{ notice.title || notice.content }}</a>
                    </div>
                </template>
            </APopover>
            <ADropdown trigger="click" position="br" :disabled="!languageEnabled || languageBusy" @select="language"><AButton type="text" :disabled="!languageEnabled" :loading="languageBusy" :aria-label="t('language')" :title="languages.find(item => item.value === i18n.global.locale.value)?.label"><IconPublic /></AButton><template #content><ADoption v-for="item in availableLanguages" :key="item.value" :value="item.value">{{ item.label }}</ADoption></template></ADropdown>
            <UserAccountMenu v-if="context.authenticated" :account="context.account" :currency="currencies"
                :ticket-href="ticketHref" :unread-count="context.hasAddon('ClientCare') ? noticeCount : null"
                :can-recharge="Number(context.commonData.recharge_open) === 1" :show-level="showLevel" :show-coupons="context.hasAddon('Coin')"
                @level="openLevel" @coupons="navigateClient(clientHref('finance', { tab: 'coin' }))" @logout="logoutVisible = true" />
            <AButton v-else type="text" :href="clientHref('login')">{{ t('login') }}</AButton>
        </div>
        <ClientPluginTools />
        <AppearanceSettings v-model:visible="settingVisible" />
        <AModal v-model:visible="logoutVisible" :title="t('logoutTitle')" :ok-text="t('confirm')" :cancel-text="t('cancel')" :on-before-ok="logout" :mask-closable="!busy" :esc-to-close="!busy" :cancel-button-props="{ disabled: busy }"><p>{{ t('logoutHint') }}</p><AAlert v-if="error" type="error">{{ error }}</AAlert></AModal>
        <AModal v-model:visible="levelVisible" :title="t('memberLevel')" :footer="false" :width="700"><ASpin :loading="levelLoading" style="width:100%"><AAlert v-if="pluginError" type="error">{{ pluginError }}</AAlert><ADescriptions :column="2"><ADescriptionsItem :label="t('levelName')">{{ level.level_name || '—' }}</ADescriptionsItem><ADescriptionsItem :label="t('expiry')">{{ level.cycle_end_time ? new Date(level.cycle_end_time * 1000).toLocaleDateString(i18n.global.locale.value) : '—' }}</ADescriptionsItem><ADescriptionsItem :label="t('consumed')">{{ currencies }}{{ level.cycle_consume_amount ?? '—' }}</ADescriptionsItem><ADescriptionsItem :label="t('nextLevel')">{{ currencies }}{{ level.next_level_need_amount ?? '—' }}</ADescriptionsItem></ADescriptions><ATable :columns="levelColumns" :data="discounts" :scroll="{ x: 560 }" :pagination="{ pageSize: 10 }" /></ASpin></AModal>
    </header>
    <AAlert v-if="languageError" type="warning" class="client-language-error">{{ t('languageFailure') }} {{ languageError }}<template #action><AButton :loading="languageBusy" @click="language(i18n.global.locale.value)">{{ t('retry') }}</AButton></template></AAlert>
</template>
