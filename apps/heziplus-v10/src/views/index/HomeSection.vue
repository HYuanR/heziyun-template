<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

defineOptions({ inheritAttrs: false })
const emit = defineEmits(['ready'])
const props = defineProps({
  load: { type: Function, required: true },
  height: { type: String, required: true },
  mobileHeight: { type: String, required: true },
  eager: Boolean,
})

const component = shallowRef(null)
const loading = ref(false)
const failed = ref(false)
let unmounted = false

async function loadSection() {
  if (loading.value || component.value) return
  loading.value = true
  failed.value = false
  try {
    const { default: section } = await props.load()
    if (!unmounted) {
      component.value = section
      await nextTick()
      if (!unmounted) emit('ready')
    }
  } catch {
    if (!unmounted) failed.value = true
  } finally {
    if (!unmounted) loading.value = false
  }
}

const observeSection = {
  handler: () => { if (!props.eager) void loadSection() },
  threshold: 0,
  rootMargin: '280px 0px',
  initialClass: '',
  useStyleHidden: false,
}

function reloadPage() {
  window.location.reload()
}

onMounted(() => { if (props.eager) void loadSection() })
onBeforeUnmount(() => { unmounted = true })
</script>

<template>
  <component :is="component" v-if="component" v-bind="$attrs" />
  <div
    v-else
    v-intersect="observeSection"
    class="home-section-placeholder"
    :style="{ '--section-height': height, '--section-mobile-height': mobileHeight }"
    :aria-busy="loading"
  >
    <div v-if="failed" class="home-section-retry">
      <span role="status">{{ $t('request.failed') }}</span>
      <button type="button" @click="reloadPage">{{ $t('catalog.retry') }}</button>
    </div>
  </div>
</template>

<style scoped>
.home-section-placeholder { min-height: var(--section-height); }
.home-section-retry { display: flex; justify-content: center; align-items: center; gap: 12px; padding: 24px; }
.home-section-retry button { cursor: pointer; color: var(--hz-primary, #0052d9); background: transparent; border-radius: 4px; padding: 6px 12px; }
.home-section-retry button:focus-visible { outline: 2px solid currentColor; }
@media (max-width: 768px) { .home-section-placeholder { min-height: var(--section-mobile-height); } }
</style>
