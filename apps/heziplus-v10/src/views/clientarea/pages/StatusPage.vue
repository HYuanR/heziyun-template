<script setup>
import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button as AButton, Result as AResult } from '@arco-design/web-vue'
import { clientHref } from '../routes.js'
import messages from './auth-locales.js'

const props = defineProps({ view: { type: String, default: '' }, status: { type: String, default: '' } })
const { t } = useI18n({ useScope: 'local', messages })
const current = computed(() => props.view || props.status || new URLSearchParams(location.search).get('view') || 'NotFound')
const type = computed(() => current.value === 'networkErro' ? 'network' : current.value === 'noPermissions' ? 'noPermission' : 'notFound')
const status = computed(() => type.value === 'network' ? 'error' : type.value === 'noPermission' ? '403' : '404')
function back() { if (history.length > 1) history.back(); else location.assign(clientHref('home')) }
function retry() { location.reload() }
watchEffect(() => { document.title = t(`auth.${type.value}`) })
</script>

<template>
    <section class="client-status"><AResult :status="status" :title="t(`auth.${type}`)" :subtitle="t(`auth.${type}Hint`)"><template #extra><AButton v-if="type === 'network'" type="primary" @click="retry">{{ t('auth.retry') }}</AButton><AButton v-else type="primary" @click="back">{{ t('auth.back') }}</AButton><AButton :href="clientHref('home')">{{ t('auth.home') }}</AButton></template></AResult></section>
</template>

<style scoped>
.client-status { padding:40px 20px;background:var(--color-bg-2,#fff);border:1px solid var(--color-border-2,#e7eaf0);border-radius:0; }
.client-status :deep(.arco-result-extra) { display:flex;flex-wrap:wrap;justify-content:center;gap:12px; }
@media(max-width:640px) { .client-status { padding:28px 16px; }.client-status :deep(.arco-result-title) { font-size:22px; } }
</style>
