<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Modal as AModal } from '@arco-design/web-vue'
import { IconClose, IconNotification } from '@arco-design/web-vue/es/icon'
import { useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { migratedHref } from '@/views/clientarea/routes.js'

const notice = useSiteSection('siteNotice')
const emit = defineEmits(['resize'])
const bar = ref(null)

// The header supplies the position. Reserve only the notice's own height in the page.
watch(bar, (element, _, onCleanup) => {
    if (!element) return
    const root = document.documentElement
    const measure = () => {
        const height = element.getBoundingClientRect().height
        root.style.setProperty('--hx-notice-height', height + 'px')
        emit('resize', height)
    }
    measure()
    const observer = window.ResizeObserver && new ResizeObserver(measure)
    observer?.observe(element)
    onCleanup(() => {
        observer?.disconnect()
        root.style.removeProperty('--hx-notice-height')
        emit('resize', 0)
    })
}, { flush: 'post' })
const { locale } = useI18n()
const labels = computed(() => locale.value.startsWith('en')
    ? { title:'Scheduled maintenance', details:'Details', dismiss:'Dismiss notice', impact:'Affected services', status:'Service status', more:'Read announcement', until:'Expected recovery', start:'Starts' }
    : { title:'维护预告', details:'查看详情', dismiss:'关闭预告', impact:'影响范围', status:'服务状态', more:'查看公告', until:'预计恢复', start:'维护开始' })
const details = ref(false)
const key = 'hx-site-notice-dismissed'
const dismissed = ref('')
try { dismissed.value = sessionStorage.getItem(key) || '' } catch { /* 受限浏览模式仅在本页记住关闭状态。 */ }
const revision = computed(() => JSON.stringify(notice.value))
const visible = computed(() => notice.value.enabled &&
    (notice.value.persistent || dismissed.value !== revision.value) &&
    (notice.value.title || notice.value.description || notice.value.impact || period.value || article.value || status.value))
const article = computed(() => migratedHref(safeSiteUrl(notice.value.url)))
const status = computed(() => migratedHref(safeSiteUrl(notice.value.statusUrl)))
const period = computed(() => {
    const item = notice.value
    const from = item.maintenanceStart?.replace('T',' ')
    const to = item.maintenanceEnd?.replace('T',' ')
    if (!from && !to) return ''
    const zone = item.zone || 'Asia/Shanghai'
    const name = zone === 'Asia/Shanghai' && !locale.value.startsWith('en') ? '北京时间' : zone
    return (from && to ? from + ' – ' + to : from ? labels.value.start + ' ' + from : labels.value.until + ' ' + to) + ' (' + name + ')'
})
watch(revision, () => { details.value = false })
function dismiss() {
    dismissed.value = revision.value
    try { sessionStorage.setItem(key, dismissed.value) } catch { /* 保留本页关闭状态。 */ }
}
</script>

<template>
    <aside ref="bar" v-if="visible" class="hx-site-notice" :aria-label="labels.title">
        <div class="hx-notice-panel">
            <IconNotification aria-hidden="true" />
            <button class="hx-notice-body" type="button" aria-haspopup="dialog" @click="details = true">
                <strong>{{ notice.title || labels.title }}</strong>
                <span v-if="period">{{ period }}</span>
                <span v-else-if="notice.impact || notice.description">{{ notice.impact || notice.description }}</span>
                <em>{{ labels.details }}</em>
            </button>
            <button v-if="!notice.persistent" type="button" class="hx-notice-close" :aria-label="labels.dismiss" @click="dismiss">
                <IconClose />
            </button>
            <svg v-for="side in ['left', 'right']" :key="side" class="hx-notice-curve" :class="'hx-curve-' + side"
                 viewBox="0 0 66 44" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d="M-2 .5 C34 .5 23 43.5 66 43.5 H68 V-2 H-2 Z" vector-effect="non-scaling-stroke" />
            </svg>
        </div>
        <AModal v-model:visible="details" :title="notice.title || labels.title" :footer="false"
                width="min(92vw, 540px)" unmount-on-close>
            <div class="hx-notice-details">
                <strong v-if="period">{{ period }}</strong>
                <p v-if="notice.impact"><b>{{ labels.impact }}</b>{{ notice.impact }}</p>
                <p v-if="notice.description">{{ notice.description }}</p>
                <div v-if="article || status">
                    <a v-if="article" :href="article" rel="noopener noreferrer" target="_blank">{{ labels.more }}</a>
                    <a v-if="status" :href="status" rel="noopener noreferrer" target="_blank">{{ labels.status }}</a>
                </div>
            </div>
        </AModal>
    </aside>
</template>

<style scoped>
.hx-site-notice {
    --notice-bg:#fff4d9;
    --notice-line:#f0d299;
    --notice-wing:clamp(34px, 10vw, 66px);
    --notice-motion:var(--hy-header-duration, 400ms) cubic-bezier(.22, 1, .36, 1);
    display:flex; justify-content:center; position:absolute; top:100%; inset-inline:0; z-index:1;
    color:#72410a; font-size:15px; overflow:hidden; pointer-events:none;
    background:linear-gradient(var(--notice-line), var(--notice-line)) center top / 100% 1px no-repeat;
    transition:padding var(--notice-motion);
}
.hy-header .hx-site-notice { margin-top:1px }
html[data-theme=dark] .hx-site-notice { color:#ffe5a8; --notice-bg:#372e1e; --notice-line:#72572c }
.hx-notice-panel {
    display:flex; align-items:center; justify-content:center; flex:1 1 auto; min-width:0; gap:10px;
    position:relative; padding:0 18px; background:var(--notice-bg); pointer-events:auto;
    transition:flex-grow var(--notice-motion), box-shadow var(--notice-motion);
}
.hx-notice-curve {
    position:absolute; top:0; width:var(--notice-wing); height:100%; pointer-events:none;
    fill:var(--notice-bg); stroke:var(--notice-line);
}
.hx-curve-left { right:100% }
.hx-curve-right { left:100%; transform:scaleX(-1) }
.is-scrolled .hx-site-notice { padding-inline:var(--notice-wing) }
.is-scrolled .hx-notice-panel { flex-grow:0; box-shadow:inset 0 -1px var(--notice-line) }
@media (prefers-reduced-motion:reduce) {
    .hx-site-notice, .hx-notice-panel { transition:none }
}
.hx-site-notice button { display:flex; align-items:center; justify-content:center; gap:14px; min-width:0; min-height:44px;
    border:0; padding:0; background:none; font-size:14px; font-family:inherit; color:inherit; cursor:pointer }
.hx-notice-body strong,.hx-notice-body span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:left }
.hx-notice-body strong { flex-shrink:0; max-width:42vw }
.hx-notice-body em { font-style:normal; flex:none; text-decoration:underline; text-underline-offset:3px }
.hx-notice-close { width:44px; flex:none }
.hx-notice-details { display:grid; gap:16px; white-space:pre-line; overflow-wrap:anywhere; max-height:65vh; overflow:auto; line-height:1.7 }
.hx-notice-details p { margin:0 }
.hx-notice-details b { display:block; margin-bottom:4px }
.hx-notice-details a { display:inline-block; margin-right:18px; color:rgb(var(--primary-6)); padding:8px 0 }
.hx-notice-details a:hover { text-decoration:underline }
@media(max-width:768px) {
    .hx-notice-panel { gap:8px; padding:0 8px 0 14px }
    .hx-site-notice .hx-notice-body { flex:1; justify-content:space-between; gap:8px }
    .hx-notice-body strong { flex-shrink:1; max-width:none }
    .hx-notice-body span { display:none }
}
</style>

<style>
html:has(.hx-site-notice) { scroll-padding-top:var(--hx-notice-height) }
</style>
