<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton, Card as ACard, Spin as ASpin } from '@arco-design/web-vue'
import { agreementDetails } from '../finance-api.js'
import { financeTime, safeFinanceUrl, validFinanceId } from '../finance-model.js'
import { decodeDescriptionText, sanitizeDescriptionHtml } from '@/views/goodsList/utils/product-description.js'
import messages from '../finance-locales.js'
const { t, locale } = useI18n({ useScope: 'local', messages })
const detail = ref(null), loading = ref(false), error = ref('')
const id = new URLSearchParams(location.search).get('id')
let version = 0
const content = computed(() => sanitizeDescriptionHtml(decodeDescriptionText(detail.value?.content || '')))
async function load() { const token = ++version; error.value = ''; if (!validFinanceId(id)) { error.value = t('loadFailed'); return } loading.value = true; try { const data = await agreementDetails(id); if (token === version) detail.value = data.help } catch (failure) { if (token === version) error.value = failure.message || t('loadFailed') } finally { if (token === version) loading.value = false } }
onMounted(load)
onBeforeUnmount(() => version++)
</script>
<template><ASpin :loading="loading" class="agreement-spin"><ACard :bordered="false" class="agreement-page"><AAlert v-if="error" type="error">{{ error }}<template #action><AButton @click="load">{{ t('retry') }}</AButton></template></AAlert><template v-if="detail"><h1>{{ detail.title }}</h1><p class="agreement-meta">{{ t('updated') }}：{{ financeTime(detail.create_time, locale) }} <span v-if="detail.keywords">{{ detail.keywords }}</span></p><article class="agreement-content" v-html="content" /><section v-if="detail.attachment?.length" class="agreement-attachments"><h2>{{ t('attachment') }}</h2><a v-for="file in detail.attachment" :key="file.url" :href="safeFinanceUrl(file.url)" target="_blank" rel="noopener">{{ file.name }}</a></section></template></ACard></ASpin></template>
<style scoped>.agreement-spin{display:block;min-height:220px}.agreement-page{max-width:1080px;margin:0 auto;border-radius:0;word-break:break-word}.agreement-page :deep(.arco-card-body){padding:24px}.agreement-page h1{margin:0;font-size:24px}.agreement-meta{color:var(--color-text-3);margin:14px 0 20px}.agreement-meta span{margin-left:20px}.agreement-content{line-height:1.9;overflow-wrap:anywhere}.agreement-content :deep(img){max-width:100%;height:auto}.agreement-content :deep(table){display:block;max-width:100%;overflow:auto}.agreement-attachments{border-top:1px solid var(--color-border-2);margin-top:24px;padding-top:20px}.agreement-attachments h2{font-size:17px}.agreement-attachments a{display:block;margin-top:12px;color:rgb(var(--primary-6))}@media(max-width:640px){.agreement-page :deep(.arco-card-body){padding:16px}.agreement-page h1{font-size:22px}.agreement-meta span{display:block;margin:8px 0 0}}</style>
