<script setup>
import { computed } from 'vue'
import { Image as AImage } from '@arco-design/web-vue'
import { IconCopy } from '@arco-design/web-vue/es/icon'
import { useContactActions, useContacts } from './useContacts.js'

const props = defineProps({
    ids: { type: Array, default: () => [] },
    labels: { type: Object, default: () => ({}) }
})
const rows = useContacts(() => props.ids)
const { labels, copy } = useContactActions()
</script>

<template>
    <div v-if="rows.length" class="hx-contact-list">
        <div v-for="row in rows" :key="row.id" class="hx-contact" :class="{ 'has-code': row.image }">
            <AImage v-if="row.image" :key="row.image" :src="row.image" :alt="row.title" fit="contain"
                role="button" tabindex="0" :aria-label="labels.qr + ' ' + row.title"
                @keydown.enter.prevent="$event.currentTarget.click()" @keydown.space.prevent="$event.currentTarget.click()" />
            <img v-else-if="row.avatar" class="hx-avatar" :src="row.avatar" alt="" loading="lazy">
            <div class="hx-contact-detail">
                <strong>{{ props.labels[row.id] || row.title }}</strong>
                <div v-if="row.state.timed" :class="['hx-hours', { active: row.state.open }]">
                    {{ row.state.open ? labels.open : labels.rest }}
                    <template v-if="row.state.next">
                        · {{ labels.next }} {{ row.state.next }} ({{ row.state.zone }})
                    </template>
                </div>
                <small v-if="row.notes">{{ row.notes }}</small>
                <div v-if="row.value || row.href" class="hx-channel">
                    <a v-if="row.href && row.state.open" :href="row.href"
                       :target="row.href.startsWith('http') ? '_blank' : undefined" rel="noopener noreferrer">
                        {{ row.value || row.title }}<template v-if="row.kind === 'phone' && row.extension"> {{ labels.ext }} {{ row.extension }}</template>
                    </a>
                    <span v-else>{{ row.value }}</span>
                    <button v-if="row.value" type="button" :aria-label="labels.copy + ' ' + row.title"
                            :title="labels.copy" @click="copy(row.value)"><IconCopy /></button>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.hx-contact-list { display:flex; align-items:flex-start; justify-content:center; gap:18px; flex-wrap:wrap; width:100%; min-width:0; color:inherit; }
.hx-contact { display:flex; align-items:center; gap:9px; max-width:100%; min-width:0 }
.hx-contact.has-code { flex-direction:column; width:min(130px, 43%); min-width:96px; text-align:center }
.hx-contact :deep(.arco-image) { width:min(100%,120px); aspect-ratio:1; background:#fff; padding:5px; cursor:zoom-in; }
.hx-contact :deep(.arco-image-img) { width:100%; height:100%; object-fit:contain }
.hx-avatar { width:40px; height:40px; object-fit:cover; border-radius:50% }
.hx-contact-detail { min-width:0; max-width:100%; font-size:14px; line-height:1.55; overflow-wrap:anywhere; color:inherit }
.hx-contact-detail strong,.hx-contact-detail small { display:block; color:inherit; font-size:inherit }
.hx-contact-detail small,.hx-hours { font-size:12px; opacity:.9 }
.hx-hours.active { color:var(--hx-hours-color,#047857) }
.hx-channel { display:flex; align-items:center; gap:4px; color:inherit; user-select:text; }
.has-code .hx-channel { justify-content:center }
.hx-channel a,.hx-channel span { min-width:0; font:inherit; color:inherit; overflow-wrap:anywhere; user-select:text }
.hx-channel a:hover { text-decoration:underline }
.hx-channel button { flex:none; font-size:16px; display:grid; place-items:center; cursor:pointer; color:inherit; padding:6px; border:none; background:transparent; }
.hx-contact :deep(.arco-image-img:focus-visible),.hx-channel button:focus-visible { outline:2px solid currentColor }
html[data-theme=dark] .hx-hours.active { color:#5ce1b3 }
@media (max-width:768px) { .hx-channel button { width:40px; height:40px } .hx-channel a { padding-block:9px } }
</style>
