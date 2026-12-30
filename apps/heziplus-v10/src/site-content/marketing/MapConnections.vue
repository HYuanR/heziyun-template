<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Select as ASelect } from '@arco-design/web-vue'
import SiteContact from '@/site-content/contacts/SiteContact.vue'
import { useProductLinks } from '@/site-content/useAvailableProducts.js'
import { categoryHref } from './content.js'

const props = defineProps({ nodes: Array, selected: [String, Number] })
const linked = computed(() => props.nodes?.some(({ rule }) => rule?.region || rule?.category || rule?.product || rule?.contacts?.length))
const productHref = useProductLinks(() => (props.nodes || []).map(node => node.rule).filter(Boolean))
const emit = defineEmits(['select'])
const { locale } = useI18n()
const region = ref()
const regions = computed(() => [...new Set((props.nodes || []).map(node => node.rule?.region).filter(Boolean))])
const visible = computed(() => region.value ? props.nodes.filter(node => node.rule?.region === region.value) : props.nodes)
const current = computed(() => visible.value?.find(node => node.id === props.selected))
watch(() => props.selected, id => {
    const node = props.nodes?.find(item => item.id === id)
    if (node && region.value !== node.rule?.region) region.value = undefined
})
watch(regions, values => {
    if (!values.includes(region.value)) region.value = undefined
})
const allRegions = computed(() => locale.value === 'en-US' ? 'All regions' : locale.value === 'zh-HK' ? '所有地區' : '所有地区')
</script>

<template>
    <template v-if="nodes?.length">
        <div v-if="regions.length || (!$slots.default && linked)" class="hx-nodes">
            <ASelect v-if="regions.length" v-model="region" allow-clear :placeholder="allRegions" :aria-label="allRegions"
                :options="regions" @change="value => {
                    const first = nodes.find(node => !value || node.rule?.region === value)
                    if (first && first.id !== selected) emit('select', first)
                }" />
            <button v-if="!$slots.default" v-for="node in visible" :key="node.id" type="button" :aria-pressed="node.id === selected"
                @click="emit('select', node)">{{ node.title }}</button>
        </div>
        <slot :visible="visible" />
        <article v-if="current && linked" class="hx-location" aria-live="polite">
            <h3>{{ current.title }} <small v-if="current.rule.region">{{ current.rule.region }}</small></h3>
            <p v-if="current.tips">{{ current.tips }}</p>
            <a v-if="categoryHref(current.rule)" :href="categoryHref(current.rule)">{{ $t('guide.actions.products') }}</a>
            <a v-if="productHref(current.rule.product)" :href="productHref(current.rule.product)">{{ $t('index.buyNow') }}</a>
            <SiteContact v-if="current.rule.contacts?.length" :ids="current.rule.contacts" />
        </article>
    </template>
</template>

<style scoped>
.hx-nodes { margin-top: 16px; display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:12px }
.hx-nodes .arco-select { width:min(100%,210px); height:42px }
button { background:var(--hz-surface,#fff); border:1px solid var(--hz-border,#dce4f0); border-radius:6px; color:inherit; padding:9px 18px; min-height:42px; cursor:pointer }
button:hover, button[aria-pressed=true] { color:#fff; background:#165dff }
.hx-location { margin-top:16px; padding:22px; border-radius:10px; background:var(--hz-surface,#fff); text-align:left }
.hx-location p { margin:10px 0; white-space:pre-line; line-height:1.8 }
small { font-weight:400; margin-left:12px }
a { display:inline-block; margin:6px 16px 6px 0; color:var(--hz-primary,#1863c2) }
</style>
