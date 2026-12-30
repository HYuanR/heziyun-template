<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SlidingTabs from '@/views/clientarea/components/SlidingTabs.vue'
import { clientHref, navigateClient } from '@/views/clientarea/routes.js'
import { allowed, hasAddon } from '../product-api.js'
import messages from '../product-locales.js'
const props = defineProps({ current: String, permissions: [String, Array], addons: { type: Array, default: () => [] } })
const { t } = useI18n({ useScope: 'local', messages })
const options = computed(() => [
    allowed(props.permissions, 'ApiController::list') && { value: 'security', label: t('api') },
    hasAddon(props.addons, 'IdcsmartSshKey') && { value: 'security_ssh', label: t('ssh') },
    allowed(props.permissions, 'LogController::list') && { value: 'security_log', label: t('logs') },
    hasAddon(props.addons, 'IdcsmartCloud') && { value: 'security_group', label: t('groups') },
].filter(Boolean))
function navigate(view) { navigateClient(clientHref(view)) }
</script>
<template><SlidingTabs :model-value="current" :options="options" @update:model-value="navigate" /></template>
