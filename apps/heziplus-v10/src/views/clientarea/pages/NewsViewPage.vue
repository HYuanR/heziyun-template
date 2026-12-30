<script setup>
import { computed, ref, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button as AButton, Empty as AEmpty } from '@arco-design/web-vue'
import { sanitizeDescriptionHtml, decodeDescriptionText } from '@/views/goodsList/utils/product-description.js'
import { clientHref } from '../routes.js'
import { safeAuthUrl } from './auth-api.js'
import messages from './auth-locales.js'

const { t, locale } = useI18n({ useScope: 'local', messages })
const article = ref(null)
try {
    const value = JSON.parse(sessionStorage.getItem('viewNewObjData') || 'null')
    if (value && typeof value === 'object' && !Array.isArray(value)) article.value = value
} catch { /* A missing preview is shown as an empty state. */ }
const content = computed(() => sanitizeDescriptionHtml(decodeDescriptionText(decodeDescriptionText(article.value?.content || ''))))
const attachments = computed(() => (Array.isArray(article.value?.attachment) ? article.value.attachment : []).map(item => ({ ...item, url: safeAuthUrl(item.url) })).filter(item => item.url))
const updated = computed(() => {
    const value = Number(article.value?.create_time)
    return value > 0 && Number.isFinite(value) ? new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value * 1000)) : ''
})
watchEffect(() => { document.title = article.value?.title || t('auth.preview') })
</script>

<template>
    <article v-if="article" class="client-news-preview">
        <header><h1>{{ article.title || t('auth.preview') }}</h1><div class="client-news-preview__meta"><span v-if="updated">{{ t('auth.updated') }}: {{ updated }}</span><span v-if="article.keywords">{{ t('auth.keywords') }}: {{ article.keywords }}</span></div></header>
        <div class="client-news-preview__content" v-html="content"></div>
        <section v-if="attachments.length" class="client-news-preview__attachments"><h2>{{ t('auth.attachments') }}</h2><ul><li v-for="(attachment,index) in attachments" :key="index"><a :href="attachment.url" target="_blank" rel="noopener noreferrer">{{ attachment.name || attachment.url.split('/').pop() }}</a></li></ul></section>
    </article>
    <div v-else class="client-news-preview client-news-preview--empty"><AEmpty :description="t('auth.emptyPreview')" /><AButton :href="clientHref('home')" type="primary">{{ t('auth.home') }}</AButton></div>
</template>

<style scoped>
.client-news-preview { background:var(--color-bg-2,#fff);border:1px solid var(--color-border-2,#e7eaf0);border-radius:0;padding:24px;word-break:break-word; }
.client-news-preview h1 { font-size:24px;line-height:1.5;margin:0 0 16px;overflow-wrap:anywhere; }.client-news-preview__meta { display:flex;gap:12px 24px;flex-wrap:wrap;color:var(--color-text-3,#657189);font-size:13.5px;line-height:1.8; }
.client-news-preview__content { margin-top:28px;line-height:1.9;font-size:14.5px;overflow-wrap:anywhere;overflow-x:auto; }.client-news-preview__content :deep(img) { max-width:100%;height:auto; }.client-news-preview__content :deep(table) { border-collapse:collapse;max-width:100%; }.client-news-preview__content :deep(td),.client-news-preview__content :deep(th) { padding:8px 12px;border:1px solid var(--color-border-2); }
.client-news-preview__attachments { margin-top:28px;border-top:1px solid var(--color-border-2);padding-top:20px; }.client-news-preview h2 { font-size:15px; }.client-news-preview a { color:rgb(var(--primary-6,0,82,217)); }.client-news-preview--empty { text-align:center; }.client-news-preview--empty .arco-btn { margin-top:20px; }
@media(max-width:640px) { .client-news-preview { padding:18px 16px; }.client-news-preview h1 { font-size:22px; } }
</style>
