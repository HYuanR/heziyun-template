<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { safeSiteUrl } from '@/site-content/useSiteSection.js'
import SiteContact from '@/site-content/contacts/SiteContact.vue'
import { useProductLinks } from '@/site-content/useAvailableProducts.js'
import { itemHref } from './content.js'

const props = defineProps({
    title: String, rows: Array, numbered: Boolean, faq: Boolean,
    selectable: Boolean, contacts: Array, consult: Boolean
})
defineEmits(['consult'])
const { t } = useI18n()
const active = ref('')
const rows = computed(() => (props.rows || []).filter(row => row?.title))
const productHref = useProductLinks(() => rows.value)
const current = computed(() => rows.value.find(item => item.id === active.value) || rows.value[0])
const display = computed(() => props.selectable && current.value ? [current.value] : rows.value)
</script>

<template>
    <section v-if="rows.length || contacts?.length" class="hx-public-section Heziyun-defaultWidth">
        <h2 v-if="title">{{ title }}</h2>
        <template v-if="faq">
            <details v-for="row in rows" :key="row.id">
                <summary>{{ row.title }}</summary>
                <p>{{ row.description }}</p>
                <a v-if="itemHref(row)" :href="itemHref(row)">{{ t('index.goImmediately') }}</a>
            </details>
        </template>
        <template v-else>
            <div v-if="selectable && rows.length > 1" class="hx-choice">
                <button v-for="row in rows" :key="row.id" type="button" :aria-pressed="current === row"
                    @click="active = row.id">{{ row.title }}</button>
            </div>
            <div v-if="rows.length" class="hx-grid">
                <article v-for="(row, index) in display" :key="row.id" :id="'hx-info-' + row.id">
                    <img v-if="safeSiteUrl(row.image)" :src="safeSiteUrl(row.image)" :alt="row.title" loading="lazy">
                    <h3><small v-if="numbered">{{ String(index + 1).padStart(2, '0') }}</small>{{ row.title }}</h3>
                    <p v-if="row.region || row.scope">{{ row.region || row.scope }}</p>
                    <p v-if="row.description">{{ row.description }}</p>
                    <p v-if="row.conditions">{{ row.conditions }}</p>
                    <p v-if="row.procedure">{{ row.procedure }}</p>
                    <ol v-if="row.steps?.length">
                        <li v-for="step in row.steps" :key="step.id">
                            <a v-if="itemHref(step) || productHref(step.product)" :href="itemHref(step) || productHref(step.product)">{{ step.title }}</a>
                            <span v-else>{{ step.title }}</span>
                        </li>
                    </ol>
                    <div class="hx-links">
                        <a v-if="productHref(row.product, row.backup)" :href="productHref(row.product, row.backup)">{{ t('index.buyNow') }}</a>
                        <a v-if="safeSiteUrl(row.url)" :href="safeSiteUrl(row.url)">{{ row.label || t('index.goImmediately') }}</a>
                        <a v-if="safeSiteUrl(row.article)" :href="safeSiteUrl(row.article)">{{ t('common.documentationCenter') }}</a>
                        <button v-if="consult" type="button" @click="$emit('consult', row)">{{ t('agent.contactUs') }}</button>
                    </div>
                    <SiteContact v-if="row.contacts?.length" :ids="row.contacts" />
                </article>
            </div>
        </template>
        <SiteContact v-if="contacts?.length" :ids="contacts" />
    </section>
</template>

<style scoped>
.hx-public-section { padding-block: clamp(24px,4vw,64px); color:var(--hz-text,#23334a); overflow-wrap:anywhere }
.hx-public-section + .hx-public-section { padding-top: 0 }
h2 { margin:0 0 24px; font-weight:600; font-size:clamp(22px,2.1vw,32px); text-align:center }
.hx-choice,.hx-links { display:flex; align-items:center; flex-wrap:wrap; gap:12px }
.hx-choice { justify-content:center; margin-bottom:20px }
.hx-grid { display:grid; gap:18px; grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr)) }
article,details { background:var(--hz-surface,#fff); border:1px solid var(--hz-border,#dfe6f0); padding:clamp(18px,2vw,32px); border-radius:10px; min-width:0; scroll-margin-top:100px }
article img { display:block; max-width:100%; max-height:190px; object-fit:contain; margin:0 0 18px }
h3,summary { font-size:18px; font-weight:600; line-height:1.6 }
small { color:#3574e4; margin-right:12px }
details + details { margin-top:12px }
summary,button { cursor:pointer }
p,li { margin-top:8px; font-size:15px; line-height:1.85; white-space:pre-line }
ol { padding-left:20px; list-style:decimal }
li { list-style:decimal }
a,button { font:inherit; color:var(--hz-primary,#245ed3); font-size:15px }
button { border:1px solid currentColor; border-radius:6px; background:transparent; padding:8px 16px; min-height:44px }
button[aria-pressed=true] { background:#165dff; color:#fff }
.hx-links:not(:empty) { margin-top:18px }
.hx-links:empty { display:none }
</style>
