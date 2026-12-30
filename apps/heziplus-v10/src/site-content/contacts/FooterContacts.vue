<script setup>
import { computed, ref } from 'vue'
import { ImagePreview as AImagePreview, Tooltip as ATooltip } from '@arco-design/web-vue'
import { IconCopy } from '@arco-design/web-vue/es/icon'
import { useContactActions, useDirectory, useScreen } from './useContacts.js'
import { matchesPlacement } from './contactData.js'

const props = defineProps({ config: { type: Object, required: true }, dark: Boolean })
const resolve = useDirectory()
const mobile = useScreen()
const { labels, copy } = useContactActions()
const preview = ref('')
const channels = computed(() => {
    const result = new Map()
    for (const entry of props.config.placements || []) {
        if (!matchesPlacement(entry, '/', mobile.value)) continue
        const row = resolve([entry.contact])[0] || resolve([entry.fallback])[0]
        if (!row || result.has(row.id)) continue
        const label = entry.title && String(entry.contact) === String(row.id) ? entry.title : ''
        result.set(row.id, { ...row, label })
    }
    return [...result.values()]
})
const codes = computed(() => channels.value.filter(row => row.image))
const lines = computed(() => channels.value.filter(row => !row.image))
</script>

<template>
    <div :class="[dark ? 'Heziyun-hotline' : 'Heziyun-title', 'hx-foot-contact']" v-if="channels.length || $slots.default">
        <span v-if="channels.length && (!dark || config.heading)">{{ config.heading || $t('index.footer15') }}</span>
        <p v-if="channels.length && config.caption">{{ config.caption }}</p>
        <div v-for="row in lines" :key="row.id" :class="dark ? 'Heziyun-small' : 'hx-foot-line'">
            <span v-if="dark">{{ row.label || row.title }}：</span>
            <p>
                <template v-if="!dark">{{ row.label || row.title }}：</template>
                <a v-if="row.href && row.state.open" :href="row.href" :target="row.href.startsWith('http') ? '_blank' : undefined"
                   rel="noopener noreferrer">{{ row.value || row.title }}</a>
                <template v-else>{{ row.value }}</template>
                <template v-if="row.kind === 'phone' && row.extension"> {{ labels.ext }} {{ row.extension }}</template>
                <button v-if="row.value" type="button" :aria-label="labels.copy + ' ' + row.title" :title="labels.copy" @click="copy(row.value)"><IconCopy /></button>
            </p>
            <small v-if="row.state.timed">
                {{ row.state.open ? labels.open : labels.rest }}
                <template v-if="row.state.next"> · {{ labels.next }} {{ row.state.next }} ({{ row.state.zone }})</template>
            </small>
            <small v-if="row.notes">{{ row.notes }}</small>
        </div>
        <slot />
        <div class="hx-codes" v-if="codes.length">
            <div v-for="row in codes" :key="row.id">
                <ATooltip background-color="#fff" :disabled="mobile || !!preview">
                    <img loading="lazy" decoding="async" :src="row.image" class="Heziyun-logo" :alt="row.title" role="button" tabindex="0"
                         :aria-label="labels.qr + ' ' + row.title" @click="preview = row.image"
                         @keydown.enter.prevent="preview = row.image" @keydown.space.prevent="preview = row.image">
                    <template #content>
                        <img loading="lazy" decoding="async" :src="row.image" class="Heziyun-logo2" :alt="row.title">
                    </template>
                </ATooltip>
                <small v-if="codes.length > 1 || row.label || row.href">
                    <a v-if="row.href && row.state.open" :href="row.href" target="_blank" rel="noopener">{{ row.label || row.title }}</a>
                    <template v-else>{{ row.label || row.title }}</template>
                </small>
                <small v-if="row.value">{{ row.value }}<button type="button" :aria-label="labels.copy + ' ' + row.title" @click="copy(row.value)"><IconCopy /></button></small>
                <small v-if="row.notes">{{ row.notes }}</small>
                <small v-if="row.state.timed">{{ row.state.open ? labels.open : labels.rest }}
                    <template v-if="row.state.next"> · {{ labels.next }} {{ row.state.next }} ({{ row.state.zone }})</template>
                </small>
            </div>
        </div>
        <AImagePreview v-if="codes.length" :src="preview" :visible="!!preview" @update:visible="preview = ''" />
    </div>
</template>

<style scoped>
.hx-foot-contact { min-width:0; overflow-wrap:anywhere }
.hx-foot-contact a { color:inherit; font:inherit }
.hx-foot-contact a:hover { text-decoration:underline }
.hx-foot-contact button { border:0; color:inherit; font-size:14px; cursor:pointer; padding:0 .25em; background:transparent }
.hx-foot-contact small { display:block; font-size: .8rem }
.hx-codes { display:flex; flex-wrap:wrap; align-items:flex-start; gap:.8rem }
.hx-codes > div { display:grid; justify-items:center; max-width:100%; min-width:0; gap:.3rem }
.hx-codes img { cursor:zoom-in }
.Heziyun-logo2 { width:8rem; height:8rem; object-fit:contain }
.Heziyun-hotline.hx-foot-contact { flex-wrap:wrap; color:var(--hx-foot-text) }
.hx-foot-line p, .Heziyun-hotline .Heziyun-small p { position:relative }
.hx-foot-line button, .Heziyun-hotline .Heziyun-small button { position:absolute; top:50%; transform:translateY(-50%) }
.Heziyun-hotline .Heziyun-small button { right:100%; color:var(--hx-foot-text) }
@media (hover:hover) {
    .hx-foot-line:not(:hover):not(:focus-within) button,
    .Heziyun-hotline .Heziyun-small:not(:hover):not(:focus-within) button { opacity:0 }
}
.Heziyun-hotline .Heziyun-logo { width:5rem; height:5rem; object-fit:contain; background:#fff; border:2px solid #fff; border-radius:4px }
@media (max-width:768px) {
    .hx-codes,.Heziyun-hotline.hx-foot-contact { justify-content:center }
    .Heziyun-hotline .Heziyun-logo { width:30vw; height:30vw }
}
</style>
