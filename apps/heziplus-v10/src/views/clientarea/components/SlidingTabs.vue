<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
const props = defineProps({ modelValue: { type: [String, Number], default: '' }, options: { type: Array, default: () => [] }, label: { type: String, default: '' } })
const emit = defineEmits(['update:modelValue', 'change'])
const track = ref(null)
const geometry = ref({ width: 0, left: 0 })
const selected = computed(() => props.options.findIndex(item => String(item.value) === String(props.modelValue)))
let observer
function measure() {
    const button = track.value?.querySelectorAll('[role="tab"]')[selected.value]
    geometry.value = button ? { width: button.offsetWidth, left: button.offsetLeft } : { width: 0, left: 0 }
}
function choose(option, index) {
    if (option.disabled) return
    emit('update:modelValue', option.value); emit('change', option.value)
    track.value?.querySelectorAll('[role="tab"]')[index]?.focus()
}
function keyboard(event, index) {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const enabled = props.options.map((option, i) => ({ ...option, index: i })).filter(option => !option.disabled)
    const current = enabled.findIndex(option => option.index === index)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length
    if (enabled[next]) choose(enabled[next], enabled[next].index)
}
watch(() => [props.modelValue, props.options], () => nextTick(measure), { deep: true })
onMounted(() => {
    if (typeof ResizeObserver === 'function') { observer = new ResizeObserver(measure); observer.observe(track.value) }
    else window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    measure()
})
onBeforeUnmount(() => { observer?.disconnect(); window.removeEventListener('resize', measure) })
</script>
<template>
    <div class="client-tabs-scroll"><div ref="track" class="client-tabs" role="tablist" :aria-label="label">
        <span class="client-tabs__slider" :style="{ width: `${geometry.width}px`, transform: `translateX(${geometry.left}px)` }" />
        <button v-for="(option, index) in options" :key="option.value" type="button" role="tab" :disabled="option.disabled" :aria-selected="String(option.value) === String(modelValue)" :tabindex="String(option.value) === String(modelValue) ? 0 : -1" @click="choose(option, index)" @keydown="keyboard($event, index)">{{ option.label }}</button>
    </div></div>
</template>
<style scoped>
.client-tabs-scroll{max-width:100%;overflow-x:auto;padding:2px 0}
.client-tabs{display:inline-flex;position:relative;padding:4px;isolation:isolate;background:var(--client-tab-track,#f1f2f5);border-radius:8px;white-space:nowrap}
.client-tabs__slider{position:absolute;left:0;top:4px;bottom:4px;z-index:-1;border-radius:6px;background:var(--client-panel,#fff);box-shadow:0 1px 3px #1018280a;transition:transform var(--client-motion-feedback,180ms ease),width var(--client-motion-feedback,180ms ease);pointer-events:none}
.client-tabs button{height:32px;padding:0 16px;background:transparent;border:0;border-radius:6px;font:inherit;color:var(--client-text,#16181d);cursor:pointer;transition:color var(--client-motion-feedback,180ms ease),background var(--client-motion-feedback,180ms ease)}
.client-tabs button[aria-selected=true]{color:rgb(var(--primary-6,39,102,255))}
.client-tabs button:hover,.client-tabs button:focus-visible{background:#2766ff0b;outline:0}
.client-tabs button:disabled{color:#b4b9c2;cursor:not-allowed}
@media(prefers-reduced-motion:reduce){.client-tabs__slider,.client-tabs button{transition:none}}
</style>
