<script setup>
import { useProductLinks } from '@/site-content/useAvailableProducts.js'
import '@/static/css/import.css'
import { computed, ref, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { Select as ASelect, Collapse as ACollapse, CollapseItem as ACollapseItem } from '@arco-design/web-vue'
import { IconArrowRight, IconDown } from '@arco-design/web-vue/es/icon'
import configurationArtwork from '@/static/img/cloudGuide/configuration-reference.png'
import HzQuickjump from '@/components/main/HzQuickjump.vue'
import ConsultingService from '@/components/main/consultingService.vue'
import { parseHeziyunData } from '@/utils/heziyunData'
import { catalogHref } from '@/views/clientarea/routes.js'

import { safeSiteUrl, useSiteSection } from '@/site-content/useSiteSection.js'
import { itemHref, heroStyle } from '@/site-content/marketing/content.js'
import SiteContact from '@/site-content/contacts/SiteContact.vue'

const { t } = useI18n()
const page = useSiteSection('cloudGuide')
const webName = parseHeziyunData()?.global?.webname || 'HeziPlus'
const consultModal = ref(null)
const activeFaq = ref(['first'])
const productUrl = catalogHref()
const originalColumns = [
    { key: 'website', url: '/website.html' },
    { key: 'business', url: '/ecommerce.html' },
    { key: 'development', url: productUrl },
]
const productHref = useProductLinks(() => [...(page.value.columns || []), ...(page.value.regions || [])])
const selected = ref([])
const choices = computed(() => page.value.customColumns
    ? (page.value.columns || []).filter(item => item.title).map(item => ({ ...item, key: item.id, url: itemHref(item) || productHref(item.product, item.backup) }))
    : originalColumns)
const columns = computed(() => {
    const matches = choices.value.filter(item => selected.value?.includes(item.key))
    return matches.length ? matches : choices.value
})
const rows = ['purpose', 'cpu', 'memory', 'disk', 'bandwidth', 'advice']
// Native-size viewports preserve the exact icons in the selected 879 × 1790 design.
const configurations = [
    { key: 'cpu', position: '-46px -896px' },
    { key: 'memory', position: '-467px -897px' },
    { key: 'disk', position: '-47px -991px' },
    { key: 'bandwidth', position: '-467px -991px' },
]
const regionSteps = computed(() => page.value.customregions ? page.value.regions || []
    : ['users', 'network', 'deployment'].map(id => ({ id, title: t(`guide.regions.${id}.title`), description: t(`guide.regions.${id}.description`) })))
const faqs = computed(() => page.value.customFaq ? page.value.faq || []
    : ['first', 'upgrade', 'region', 'consult'].map(id => ({ id, title: t(`guide.faq.${id}.question`), description: t(`guide.faq.${id}.answer`) })))
watchEffect(() => { activeFaq.value = faqs.value.length ? [faqs.value[0].id] : [] })
const quickJump = computed(() => [
    { id: 1, name: t('guide.nav.scenarios'), target: 'guide-scenarios' },
    { id: 2, name: t('guide.nav.configuration'), target: 'guide-configuration' },
    { id: 3, name: page.value.regionsTitle || t('guide.nav.regions'), target: 'guide-regions' },
    { id: 4, name: t('guide.nav.faq'), target: 'guide-questions' },
].filter(item => {
    if (item.id === 1) return choices.value.length
    if (item.id === 3) return !page.value.customregions || page.value.regions?.some(row => row.title)
    if (item.id === 4) return !page.value.customFaq || page.value.faq?.some(row => row.title)
    return true
}))
const openConsult = () => consultModal.value?.handleClick()
const toggleFaq = key => { activeFaq.value = activeFaq.value.includes(key) ? [] : [key] }

watchEffect(() => { document.title = `${page.value.title || t('guide.title')} - ${webName}` })
</script>

<template>
    <main class="cloud-guide" aria-labelledby="guide-title">
        <section class="guide-hero" :style="heroStyle(page)">
            <div class="Heziyun-defaultWidth guide-container">
                <nav class="guide-breadcrumb" :aria-label="t('guide.breadcrumb.label')">
                    <a href="/document.html">{{ t('guide.breadcrumb.products') }}</a>
                    <IconArrowRight aria-hidden="true" />
                    <span>{{ t('guide.breadcrumb.server') }}</span>
                </nav>
                <h1 id="guide-title">{{ page.title || t('guide.title') }}</h1>
                <p class="guide-subtitle">{{ t('guide.subtitle') }}</p>
                <p class="guide-intro">{{ page.intro || t('guide.intro') }}</p>
                <div class="guide-actions">
                    <a :href="productUrl" class="guide-button">{{ t('guide.actions.products') }}</a>
                    <button type="button" class="guide-link" @click="openConsult">
                        {{ t('guide.actions.consult') }} <IconArrowRight aria-hidden="true" />
                    </button>
                </div>
            </div>
        </section>

        <HzQuickjump class="guide-navigation" :quickjump="quickJump" role="navigation" :aria-label="t('guide.nav.label')" />

        <section v-if="choices.length" id="guide-scenarios" class="guide-section guide-scenarios" aria-labelledby="guide-scenarios-title">
            <div class="Heziyun-defaultWidth guide-container">
                <div class="guide-heading" v-intersect="{ class: 'guide-rise', delay: 0 }">
                    <h2 id="guide-scenarios-title">{{ t('guide.table.title') }}</h2>
                    <p>{{ t('guide.table.description') }}</p>
                </div>
                <ASelect v-if="page.customColumns && choices.length > 1" v-model="selected" allow-clear multiple :limit="3"
                    :aria-label="t('guide.nav.scenarios')" :placeholder="t('guide.nav.scenarios')"
                    :options="choices.map(item => ({ label: item.title, value: item.key }))"
                    style="max-width: 520px; margin-bottom: 18px;" />
                <p v-show="columns.length > 1" id="guide-table-hint" class="guide-table-hint">{{ t('guide.table.scrollHint') }}</p>
                <div class="guide-table-scroll" role="region" :aria-label="t('guide.table.comparisonLabel')"
                    aria-describedby="guide-table-hint" tabindex="0" v-intersect="{ class: 'guide-rise', delay: 60 }">
                    <table class="guide-table" :style="page.customColumns ? { minWidth: columns.length === 1 ? '100%' : (columns.length + 1) * 196 + 'px' } : undefined">
                        <caption class="guide-sr-only">{{ t('guide.table.comparisonLabel') }}</caption>
                        <thead>
                            <tr>
                                <th scope="col">{{ t('guide.table.item') }}</th>
                                <th v-for="column in columns" :key="column.key" scope="col">
                                    {{ page.customColumns ? column.title : t(`guide.table.columns.${column.key}`) }}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="row in rows" :key="row">
                                <th scope="row">{{ t(`guide.table.rows.${row}`) }}</th>
                                <td v-for="column in columns" :key="column.key">{{ page.customColumns ? (column[row] || '—') : t(`guide.table.${column.key}.${row}`) }}</td>
                            </tr>
                            <tr>
                                <th scope="row">{{ t('guide.table.rows.related') }}</th>
                                <td v-for="column in columns" :key="column.key">
                                    <a v-if="column.url" :href="column.url" class="guide-link">
                                        {{ page.customColumns ? (column.label || t('index.goImmediately')) : t(`guide.table.${column.key}.link`) }} <IconArrowRight aria-hidden="true" />
                                    </a>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <section id="guide-configuration" class="guide-section guide-configuration" aria-labelledby="guide-configuration-title">
            <div class="Heziyun-defaultWidth guide-container">
                <div class="guide-heading" v-intersect="{ class: 'guide-rise', delay: 0 }">
                    <h2 id="guide-configuration-title">{{ t('guide.config.title') }}</h2>
                    <p>{{ t('guide.config.description') }}</p>
                </div>
                <div class="guide-config-grid">
                    <article v-for="(item, index) in configurations" :key="item.key" class="guide-config-item"
                        v-intersect="{ class: 'guide-rise', delay: index % 2 * 80 }">
                        <img :src="configurationArtwork" :style="{ objectPosition: item.position }" class="guide-config-icon"
                            alt="" width="32" height="32" loading="lazy" decoding="async" aria-hidden="true" />
                        <div>
                            <h3>{{ t(`guide.config.${item.key}.title`) }}</h3>
                            <p>{{ t(`guide.config.${item.key}.description`) }}</p>
                        </div>
                    </article>
                </div>
            </div>
        </section>

        <section v-if="regionSteps.length" id="guide-regions" class="guide-section guide-regions" aria-labelledby="guide-regions-title">
            <div class="Heziyun-defaultWidth guide-container guide-region-layout">
                <div class="guide-heading" v-intersect="{ class: 'guide-rise', delay: 0 }">
                    <h2 id="guide-regions-title">{{ page.regionsTitle || t('guide.regions.title') }}</h2>
                    <p>{{ t('guide.regions.description') }}</p>
                </div>
                <ol class="guide-region-steps">
                    <li v-for="(item, index) in regionSteps" :key="item.id" v-intersect="{ class: 'guide-rise', delay: index * 60 }">
                        <span class="guide-step-number" aria-hidden="true">{{ index + 1 }}</span>
                        <div>
                            <h3>{{ item.title }}</h3>
                            <img v-if="safeSiteUrl(item.image)" :src="safeSiteUrl(item.image)" alt="" width="44">
                            <p>{{ item.description }}</p>
                            <a v-if="itemHref(item)" class="guide-link" :href="itemHref(item)">{{ t('index.goImmediately') }}</a>
                            <a v-if="productHref(item.product)" class="guide-link" :href="productHref(item.product)">{{ t('index.buyNow') }}</a>
                        </div>
                    </li>
                </ol>
            </div>
        </section>

        <section v-if="faqs.length" id="guide-questions" class="guide-section guide-questions" aria-labelledby="guide-questions-title">
            <div class="Heziyun-defaultWidth guide-container">
                <div class="guide-heading" v-intersect="{ class: 'guide-rise', delay: 0 }">
                    <h2 id="guide-questions-title">{{ t('guide.faq.title') }}</h2>
                    <p>{{ t('guide.faq.description') }}</p>
                </div>
                <div class="guide-faq-layout">
                    <ACollapse v-model:active-key="activeFaq" class="guide-faq" :bordered="false" accordion expand-icon-position="right"
                        v-intersect="{ class: 'guide-rise', delay: 0 }">
                        <ACollapseItem v-for="{ id: key, title, description, article } in faqs" :key="key" @keydown.enter.prevent="toggleFaq(key)"
                            @keydown.space.prevent="toggleFaq(key)">
                            <template #header><span :id="`guide-question-${key}`">{{ title }}</span></template>
                            <template #expand-icon="{ active }"><IconDown class="guide-faq-arrow" :class="{ 'is-open': active }" aria-hidden="true" /></template>
                            <p class="guide-answer" :aria-labelledby="`guide-question-${key}`">{{ description }}</p>
                            <a v-if="safeSiteUrl(article)" class="guide-link" :href="safeSiteUrl(article)">{{ t('common.documentationCenter') }}</a>
                        </ACollapseItem>
                    </ACollapse>
                    <aside class="guide-help" v-intersect="{ class: 'guide-rise', delay: 80 }" aria-labelledby="guide-help-title">
                        <h3 id="guide-help-title">{{ t('guide.help.title') }}</h3>
                        <p>{{ t('guide.help.description') }}</p>
                        <button type="button" class="guide-button" @click="openConsult">{{ t('guide.actions.consult') }}</button>
                        <a href="/document.html" class="guide-link">{{ t('guide.actions.docs') }} <IconArrowRight aria-hidden="true" /></a>
                    </aside>
                </div>
            </div>
        </section>

        <SiteContact v-if="page.contacts?.length" :ids="page.contacts" class="Heziyun-defaultWidth" />
        <section class="guide-cta" aria-labelledby="guide-cta-title">
            <div class="Heziyun-defaultWidth guide-container guide-cta-layout" v-intersect="{ class: 'guide-rise', delay: 0 }">
                <div><h2 id="guide-cta-title">{{ t('guide.cta.title') }}</h2><p>{{ t('guide.cta.description') }}</p></div>
                <a :href="productUrl" class="guide-button">{{ t('guide.actions.products') }}</a>
            </div>
        </section>
        <ConsultingService ref="consultModal" />
    </main>
</template>

<style>
@import '@/static/font/font.css';
@media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
}
</style>

<style scoped lang="less">
.cloud-guide {
    --guide-blue: #0052d9;
    --guide-blue-hover: #003fa8;
    --guide-ink: #17202f;
    --guide-muted: #626d7e;
    --guide-border: #e3e7ed;
    --guide-surface: #f4f6f8;
    margin-top: 3.6rem;
    color: var(--guide-ink);
    background: #fff;
    font: 400 14px/1.8 Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif;

    .guide-container {
        width: calc(100% - 96px);
        max-width: 1160px;
        height: auto;
    }

    h1, h2, h3 { color: var(--guide-ink); font-weight: 600; }
    h2 { font-size: 26px; line-height: 1.45; }
    h3 { font-size: 18px; line-height: 1.5; }
    p { color: var(--guide-muted); }
    a, button { -webkit-tap-highlight-color: transparent; }
    a:focus, button:focus, [tabindex='0']:focus {
        outline: 2px solid var(--guide-blue);
        outline-offset: 4px;
    }
}

.guide-hero {
    padding: 42px 0 40px;
    background: #f0f3f7 url('@/static/img/cloudGuide/hero-background.png') center / cover no-repeat;

    h1 { margin: 12px 0 4px; font-size: 38px; line-height: 1.4; letter-spacing: -.6px; }
    .guide-subtitle { color: var(--guide-ink); font-size: 20px; line-height: 1.6; }
}
.guide-breadcrumb {
    display: flex;
    align-items: center;
    font-size: 13px;
    line-height: 1.6;
    color: var(--guide-muted);

    a { color: var(--guide-blue); }
    a:hover { text-decoration: underline; text-underline-offset: 3px; }
    svg { margin: 0 10px; font-size: 12px; }
}
.guide-intro { max-width: 700px; margin-top: 16px; }
.guide-actions { display: flex; align-items: center; flex-wrap: wrap; margin-top: 24px; }
.guide-actions > * + * { margin-left: 28px; }
.guide-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 10px 24px;
    border: 1px solid var(--guide-blue);
    border-radius: 2px;
    color: #fff;
    background: var(--guide-blue);
    font-family: inherit;
    font-size: 13px;
    font-weight: 400;
    line-height: 1.5;
    cursor: pointer;
    transition: background-color .2s ease, border-color .2s ease, box-shadow .2s ease;

    &:hover { color: #fff; background: var(--guide-blue-hover); border-color: var(--guide-blue-hover); box-shadow: 0 3px 8px #0052d91a; }
    &:active { box-shadow: none; }
}
.guide-link {
    display: inline-flex;
    align-items: center;
    justify-content: flex-start;
    padding: 0;
    color: var(--guide-blue);
    background: transparent;
    font: inherit;
    font-size: 13px;
    line-height: 1.7;
    text-align: left;
    cursor: pointer;
    transition: color .2s ease;

    svg { flex: none; margin-left: 8px; font-size: 16px; transition: transform .2s ease; }
    &:hover { color: var(--guide-blue-hover); }
    &:hover svg { transform: translateX(3px); }
}
.guide-navigation {
    background: #fff;
    border-bottom: 1px solid var(--guide-border);
    box-shadow: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;

    :deep(.Heziyun-defaultWidth) {
        justify-content: center;
        flex-wrap: nowrap;
        width: calc(100% - 96px);
        max-width: 1160px;
        min-height: 64px;
        height: auto;
        padding: 0;
        gap: 52px;
    }
    :deep(.Heziyun-item) { padding: 20px 8px; color: var(--guide-muted); font-size: 14px; line-height: 24px; }
    :deep(.Heziyun-item.active), :deep(.Heziyun-item:hover) { color: var(--guide-blue); }
    :deep(.Heziyun-underline) { height: 3px; border-radius: 0; background: var(--guide-blue); }
}
.guide-section { padding: 48px 0; }
.guide-heading { margin-bottom: 24px; }
.guide-heading p { margin-top: 10px; }
.guide-table-hint { display: none; }
.guide-table-scroll { overflow-x: auto; border: 1px solid var(--guide-border); scrollbar-width: thin; scrollbar-color: #a4adba #edf0f4; }
.guide-table-scroll::-webkit-scrollbar { height: 7px; }
.guide-table-scroll::-webkit-scrollbar-thumb { background: #a4adba; border: 1px solid #edf0f4; }
.guide-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    font-size: 13px;
    line-height: 1.8;

    th, td { padding: 15px 22px; border-right: 1px solid var(--guide-border); border-bottom: 1px solid var(--guide-border); text-align: left; vertical-align: middle; overflow-wrap: break-word; }
    th:last-child, td:last-child { border-right: 0; }
    tbody tr:last-child th, tbody tr:last-child td { border-bottom: 0; }
    thead th { background: #f0f3f7; color: var(--guide-ink); font-weight: 500; }
    thead th:first-child, tbody th { width: 14%; }
    tbody th { background: #f7f8fa; color: var(--guide-ink); font-weight: 400; }
    td { color: var(--guide-muted); text-align: center; transition: background-color .2s ease; }
    thead th:not(:first-child) { text-align: center; }
    tbody tr:hover td { background: #f7faff; }
    .guide-link { font-size: inherit; }
}
.guide-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
.guide-configuration { background: var(--guide-surface); }
.guide-config-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 80px; }
.guide-config-item {
    display: flex;
    align-items: flex-start;
    min-width: 0;
    padding: 24px 0;

    &:nth-child(-n + 2) { border-bottom: 1px solid var(--guide-border); }
    > div { min-width: 0; }
    h3 { margin-bottom: 8px; }
    p { line-height: 1.85; }
}
.guide-config-icon { flex: none; width: 32px; height: 32px; margin: 6px 28px 0 0; object-fit: none; transition: transform .25s ease; }
.guide-config-item:hover .guide-config-icon { transform: translateY(-3px); }
.guide-region-layout { display: grid; grid-template-columns: 42% 1fr; column-gap: 64px; }
.guide-regions .guide-heading { margin: 0; }
.guide-region-steps li { display: flex; align-items: flex-start; padding-bottom: 22px; }
.guide-region-steps li:last-child { padding-bottom: 0; }
.guide-region-steps h3 { font-size: 15px; }
.guide-region-steps p { margin-top: 4px; font-size: 13px; }
.guide-step-number { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 36px; height: 36px; margin-right: 22px; border-radius: 50%; color: var(--guide-blue); background: #ecf3ff; font-size: 16px; }
.guide-questions { padding-top: 16px; }
.guide-faq-layout { display: grid; grid-template-columns: minmax(0, 1fr) 336px; gap: 30px; align-items: start; }
.guide-faq {
    border: 0;
    background: #fff;

    :deep(.arco-collapse-item) { border-bottom: 1px solid var(--guide-border); }
    :deep(.arco-collapse-item:first-child) { border-top: 1px solid var(--guide-border); }
    :deep(.arco-collapse-item-header) { min-height: 50px; padding: 13px 34px 13px 16px; border: 0; color: var(--guide-ink); background: #fff; font-size: 14px; line-height: 1.6; transition: color .2s ease, background-color .2s ease; }
    :deep(.arco-collapse-item-header:hover) { color: var(--guide-blue); background: #f8faff; }
    :deep(.arco-collapse-item-header:focus) { outline: 2px solid var(--guide-blue); outline-offset: -2px; }
    :deep(.arco-collapse-item-header-title) { font-weight: 500; }
    :deep(.arco-collapse-item-content) { color: var(--guide-muted); background: #fff; }
    :deep(.arco-collapse-item-content-box) { padding: 0 28px 18px 18px; }
    :deep(.collapse-slider-enter-active), :deep(.collapse-slider-leave-active) { transition: height .26s ease, opacity .2s ease; }
    :deep(.collapse-slider-enter-from), :deep(.collapse-slider-leave-to) { opacity: 0; }
    :deep(.arco-collapse-item-icon-hover) { background: transparent; }
}
.guide-faq-arrow { color: #536987; transition: transform .26s ease; }
.guide-faq-arrow.is-open { transform: rotate(180deg); color: var(--guide-blue); }
.guide-answer { font-size: 13px; line-height: 1.85; }
.guide-help {
    padding: 30px;
    background: var(--guide-surface);

    h3 { font-size: 20px; }
    p { margin: 12px 0 22px; font-size: 13px; }
    .guide-button { margin-bottom: 16px; }
    .guide-link { display: flex; width: fit-content; }
}
.guide-cta { padding: 30px 0; background: var(--guide-surface); }
.guide-cta-layout { display: flex; align-items: center; justify-content: space-between; }
.guide-cta h2 { font-size: 21px; }
.guide-cta p { margin-top: 5px; font-size: 13px; }
.guide-cta .guide-button { flex: none; margin-left: 32px; }
.guide-rise { animation: guide-rise .42s cubic-bezier(.22, .61, .36, 1) both; }
@keyframes guide-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }

@media (max-width: 1024px) {
    .cloud-guide {
        font-size: 13px;
        line-height: 1.7;
        .guide-container { width: calc(100% - 90px); }
        h2 { font-size: 23px; }
        h3 { font-size: 17px; }
    }
    .guide-hero { padding: 28px 0 26px; }
    .guide-hero h1 { margin-top: 8px; font-size: 30px; }
    .guide-hero .guide-subtitle { font-size: 19px; }
    .guide-breadcrumb { font-size: 12px; }
    .guide-intro { max-width: 620px; margin-top: 12px; }
    .guide-actions { margin-top: 18px; }
    .guide-button, .guide-link { font-size: 13px; }
    .guide-navigation :deep(.Heziyun-defaultWidth) { min-height: 48px; gap: 48px; }
    .guide-navigation :deep(.Heziyun-item) { padding: 12px 8px; font-size: 13px; }
    .guide-section { padding: 32px 0; }
    .guide-heading { margin-bottom: 16px; }
    .guide-heading p { margin-top: 7px; }
    .guide-faq-layout { grid-template-columns: minmax(0, 1fr) 280px; gap: 24px; }
    .guide-config-grid { column-gap: 56px; }
    .guide-configuration { padding: 26px 0; }
    .guide-config-item { padding: 11px 0; }
    .guide-config-item h3 { margin-bottom: 4px; font-size: 15px; }
    .guide-config-item p { font-size: 12px; line-height: 1.75; }
    .guide-config-icon { width: 32px; height: 32px; margin-right: 26px; }
    .guide-region-layout { column-gap: 48px; }
    .guide-regions { padding: 26px 0; }
    .guide-region-steps li { padding-bottom: 10px; }
    .guide-region-steps h3 { font-size: 13px; }
    .guide-region-steps p { font-size: 12px; }
    .guide-step-number { width: 30px; height: 30px; margin-right: 20px; font-size: 14px; }
    .guide-table { font-size: 13px; line-height: 1.7; }
    .guide-table th, .guide-table td { padding: 8px 16px; }
    .guide-questions { padding-top: 34px; }
    .guide-faq :deep(.arco-collapse-item-header) { min-height: 42px; padding: 10px 32px 10px 14px; font-size: 13px; }
    .guide-faq :deep(.arco-collapse-item-content-box) { padding: 0 18px 12px 14px; }
    .guide-answer { font-size: 13px; line-height: 1.7; }
    .guide-help { padding: 24px; }
    .guide-help h3 { font-size: 20px; }
    .guide-help p { margin: 10px 0 18px; font-size: 13px; }
    .guide-cta { padding: 24px 0; }
    .guide-cta h2 { font-size: 20px; }
    .guide-cta p { font-size: 13px; }
}
@media (max-width: 768px) {
    .cloud-guide {
        margin-top: 15vw;
        font-size: 14px;
        .guide-container { width: calc(100% - 40px); }
        h2 { font-size: 23px; }
        h3 { font-size: 16px; }
    }
    .guide-hero { padding: 30px 0 34px; background-position: 60% center; }
    .guide-hero h1 { margin-top: 14px; font-size: 30px; letter-spacing: -.4px; }
    .guide-hero .guide-subtitle { margin-top: 10px; font-size: 17px; }
    .guide-intro { margin-top: 15px; }
    .guide-actions { margin-top: 22px; }
    .guide-actions > * + * { margin: 12px 0 12px 22px; }
    .guide-button { min-height: 44px; padding: 10px 20px; font-size: 13px; }
    .guide-link { font-size: 13px; }
    .guide-navigation :deep(.Heziyun-defaultWidth) { justify-content: flex-start; width: calc(100% - 40px); min-height: 56px; gap: 24px; padding: 0 0 3px; scrollbar-width: thin; -ms-overflow-style: auto; }
    .guide-navigation :deep(.Heziyun-defaultWidth::-webkit-scrollbar) { display: block; height: 3px; }
    .guide-navigation :deep(.Heziyun-item) { padding: 16px 0; font-size: 13px; line-height: 24px; }
    .guide-section { padding: 34px 0; }
    .guide-heading { margin-bottom: 20px; }
    .guide-table-hint { display: block; margin: -5px 0 10px; font-size: 12px; }
    .guide-table { min-width: 820px; font-size: 13px; }
    .guide-table th, .guide-table td { padding: 14px 16px; }
    .guide-table thead th:first-child, .guide-table tbody th { width: 110px; position: sticky; left: 0; z-index: 1; }
    .guide-table thead th { background: #f0f3f7; }
    .guide-config-grid { grid-template-columns: 1fr; }
    .guide-config-item { padding: 20px 0; border-bottom: 1px solid var(--guide-border); }
    .guide-config-item h3 { font-size: 16px; }
    .guide-config-item p { font-size: 14px; line-height: 1.8; }
    .guide-config-item:last-child { padding-bottom: 0; border-bottom: 0; }
    .guide-config-icon { width: 32px; height: 32px; margin: 4px 20px 0 0; }
    .guide-region-layout { grid-template-columns: 1fr; }
    .guide-regions .guide-heading { margin-bottom: 22px; }
    .guide-region-steps h3 { font-size: 15px; }
    .guide-region-steps p { font-size: 13px; }
    .guide-step-number { width: 32px; height: 32px; margin-right: 16px; font-size: 15px; }
    .guide-questions { padding-top: 0; }
    .guide-faq-layout { grid-template-columns: 1fr; gap: 22px; }
    .guide-faq :deep(.arco-collapse-item-header) { font-size: 14px; padding-left: 0; }
    .guide-faq :deep(.arco-collapse-item-content-box) { padding-left: 0; padding-right: 20px; }
    .guide-answer { font-size: 13px; }
    .guide-help { padding: 22px; }
    .guide-help h3 { font-size: 20px; }
    .guide-help p { margin-bottom: 20px; font-size: 13px; }
    .guide-cta { padding: 26px 0; }
    .guide-cta-layout { flex-direction: column; align-items: flex-start; }
    .guide-cta h2 { font-size: 21px; }
    .guide-cta .guide-button { margin: 20px 0 0; }
}
@media (max-width: 420px) {
    .guide-hero h1 { font-size: 27px; }
    .guide-actions { align-items: flex-start; flex-direction: column; }
    .guide-actions > * + * { margin: 16px 0 0; }
}
@media (prefers-reduced-motion: reduce) {
    .cloud-guide :deep(*) { animation-duration: .01ms !important; animation-delay: 0ms !important; transition-duration: .01ms !important; }
}
</style>
