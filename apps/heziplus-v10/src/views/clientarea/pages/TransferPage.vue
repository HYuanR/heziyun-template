<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Card as ACard } from '@arco-design/web-vue'
import { safeFinanceUrl } from '../finance-model.js'
import { clientHref } from '../routes.js'
import { embeddedMenuTarget, visibleMenuLeaves } from '../components/sidebar-navigation.js'
import messages from '../finance-locales.js'
const { t } = useI18n({ useScope: 'local', messages })
const props = defineProps({context:Object})
const query = new URLSearchParams(location.search)
const destination = computed(() => safeFinanceUrl(query.get('target')))
const continueHref = computed(() => {
    const id = query.get('menu')
    if (!id) return destination.value
    const items = props.context ? visibleMenuLeaves(props.context) : []
    const entry = items.find(item => String(item.id) === id)
    return destination.value && embeddedMenuTarget(entry) === destination.value ? clientHref('plugin', { menu:id }) : ''
})
</script>
<template><ACard class="transfer-page" :bordered="false"><h1>{{ t('externalTitle') }}</h1><p>{{ t('externalHint') }}</p><AAlert v-if="!continueHref" type="error">{{ t('invalidLink') }}</AAlert><p v-else class="destination">{{ destination }}</p><AButton type="primary" :disabled="!continueHref" :href="continueHref">{{ t('continue') }}</AButton></ACard></template>
<style scoped>.transfer-page{max-width:720px;margin:24px auto;border-radius:16px}.transfer-page h1{font-size:24px}.transfer-page p{line-height:1.8;color:var(--color-text-2)}.destination{padding:18px;background:var(--color-fill-1);border-radius:10px;overflow-wrap:anywhere}.transfer-page .arco-btn{margin-top:16px}@media(max-width:768px){.transfer-page{margin:16px auto}}</style>
