<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Card as ACard, Empty as AEmpty, Table as ATable, Tag as ATag } from '@arco-design/web-vue'
import { useClientareaContext } from '../context.js'
import { clientHref } from '../routes.js'
import { financeList } from '../finance-api.js'
import { financeMoney, financeTime } from '../finance-model.js'
import messages from '../finance-locales.js'
const context = useClientareaContext()
const { t, locale } = useI18n({ useScope: 'local', messages })
const rows = ref([]), count = ref(0), loading = ref(false), error = ref('')
const params = reactive({ page: 1, limit: 20, orderby: 'id', sort: 'desc', keywords: '' })
let version = 0
const enabled = computed(() => context.hasAddon('IdcsmartWithdraw'))
const columns = computed(() => [{ title: t('withdrawAmount'), slotName: 'amount', width: 180 }, { title: t('created'), slotName: 'created', width: 200 }, { title: t('status'), slotName: 'status', width: 140 }, { title: t('reason'), dataIndex: 'reason' }])
const pagination = computed(() => ({ current: params.page, pageSize: params.limit, total: count.value, showTotal: true, showPageSize: true, pageSizeOptions: [20, 50, 100] }))
async function load() {
    if (!enabled.value) return
    const token = ++version; loading.value = true; error.value = ''
    try { const data = await financeList('withdrawals', { ...params }); if (token !== version) return; rows.value = data.list || []; count.value = Number(data.count) || 0 } catch (failure) { if (token === version) error.value = failure.message || t('loadFailed') } finally { if (token === version) loading.value = false }
}
watch(enabled, ready => { if (ready) load() }, { immediate: true })
onBeforeUnmount(() => version++)
</script>
<template>
    <section class="withdrawal-page"><a :href="clientHref('finance')">← {{ t('back') }}</a><h1>{{ t('withdrawals') }}</h1><AEmpty v-if="!enabled" :description="t('noPermission')" /><ACard v-else :bordered="false"><AAlert v-if="error" type="error">{{ error }}<template #action><AButton @click="load">{{ t('retry') }}</AButton></template></AAlert><ATable :columns="columns" :data="rows" :loading="loading" :pagination="pagination" :scroll="{ x: 650 }" @page-change="page => { params.page = page; load() }" @page-size-change="size => { params.limit = size; params.page = 1; load() }"><template #amount="{ record }">{{ financeMoney(record.withdraw_amount, context.commonData?.currency_prefix, locale) }}</template><template #created="{ record }">{{ financeTime(record.create_time, locale) }}</template><template #status="{ record }"><ATag :color="Number(record.status) === 3 ? 'green' : Number(record.status) === 2 ? 'red' : 'orange'">{{ t(`withdrawal${record.status}`) }}</ATag></template></ATable></ACard></section>
</template>
<style scoped>.withdrawal-page{min-width:0}.withdrawal-page h1{font-size:24px;margin:16px 0 24px}.withdrawal-page a{color:rgb(var(--primary-6));text-decoration:none}.withdrawal-page a:hover,.withdrawal-page a:focus-visible{text-decoration:none}.withdrawal-page :deep(.arco-card){border-radius:16px;min-width:0}.withdrawal-page :deep(.arco-alert){margin-bottom:20px}</style>
