<script setup>
import ClientPageLoading from '../components/ClientPageLoading.vue'
import { computed, defineAsyncComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Result as AResult } from '@arco-design/web-vue'
import { withTraditional } from '@/i18n/traditional.js'
import { clientHref } from '../routes.js'

const props = defineProps({ context: { type: Object, required: true }, view: { type: String, required: true } })
const { t } = useI18n({ useScope: 'local', messages: withTraditional({
    'zh-CN': { loading: '正在加载工单…', unavailable: '工单插件未启用', denied: '暂无此工单功能的访问权限', failed: '工单权限或插件信息未能加载', retry: '重新加载', home: '返回总览', loginRequired: '请登录后使用工单服务', login: '登录' },
    'en-US': { loading: 'Loading support tickets…', unavailable: 'Support tickets are unavailable', denied: 'You do not have permission to use this ticket feature', failed: 'Ticket permissions or plugin information could not load', retry: 'Reload', home: 'Back to overview', loginRequired: 'Log in to use support tickets', login: 'Log in' },
}) })
const pages = {
    ticket: defineAsyncComponent(() => import('./TicketListPage.vue')),
    ticketCreate: defineAsyncComponent(() => import('./TicketCreatePage.vue')),
    ticketDetail: defineAsyncComponent(() => import('./TicketDetailPage.vue')),
}
const rules = { ticket: 'TicketController::ticketList', ticketCreate: 'TicketController::create', ticketDetail: 'TicketController::index' }
const pending = computed(() => !props.context.addonsLoaded || !props.context.permissionsLoaded)
const failure = computed(() => props.context.addonsError || (!props.context.permissionsLoaded && props.context.error))
const enabled = computed(() => props.context.authenticated && props.context.hasAddon('IdcsmartTicket'))
const allowed = computed(() => props.context.can(rules[props.view]))
const pageKey = computed(() => `${props.view}:${new URLSearchParams(location.search).get('id') || ''}:${props.context.account.id}`)
const loginHref = clientHref('login', { returnUrl: location.pathname + location.search })
</script>

<template>
    <section class="ticket-native-page" :data-ticket-view="view">
        <AResult v-if="!context.authenticated" status="403" :title="t('loginRequired')"><template #extra><AButton :href="loginHref" type="primary">{{ t('login') }}</AButton></template></AResult>
        <AAlert v-else-if="failure" type="error" :title="t('failed')">
            {{ failure }}
            <template #action><AButton :loading="context.loading" @click="context.refresh({ force: true })">{{ t('retry') }}</AButton></template>
        </AAlert>
        <ClientPageLoading v-else-if="pending" class="ticket-native-loading">{{ t('loading') }}</ClientPageLoading>
        <AResult v-else-if="!enabled" status="warning" :title="t('unavailable')"><template #extra><AButton :href="clientHref('home')">{{ t('home') }}</AButton></template></AResult>
        <AResult v-else-if="!allowed" status="403" :title="t('denied')"><template #extra><AButton :href="clientHref('home')">{{ t('home') }}</AButton></template></AResult>
        <Suspense v-else>
            <component :is="pages[view]" :key="pageKey" :context="context" />
            <template #fallback><ClientPageLoading class="ticket-native-loading">{{ t('loading') }}</ClientPageLoading></template>
        </Suspense>
    </section>
</template>

<style scoped>
.ticket-native-page { min-width: 0; color: var(--hz-text, #1d2129); }
</style>
