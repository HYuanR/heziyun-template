<script setup>
import { nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Drawer as ADrawer } from '@arco-design/web-vue'
import { IconDown, IconFilter, IconLeft } from '@arco-design/web-vue/es/icon'
import CategoryName from '@/components/catalog/CategoryName.vue'

const props = defineProps({
    mobile: Boolean,
    entries: { type: Array, required: true },
    firstId: { type: String, required: true },
    secondId: { type: String, required: true },
    loadGroup: { type: Function, required: true },
    currentName: String,
    countryFlag: { type: Function, required: true },
})
const emit = defineEmits(['select', 'flag-error', 'retry', 'filter-visible'])
const { t } = useI18n()
const visible = ref(false)
const expanded = ref('')
const active = ref('')
const filter = ref(null)
const back = ref(null)
const sections = ref(null)
const navigation = ref(null)
let scrollTarget = null

watch(() => props.firstId, id => { expanded.value = id }, { immediate: true })
watch(() => props.mobile, () => { visible.value = false })

function toggle(id) {
    expanded.value = expanded.value === id ? '' : id
    if (expanded.value && id !== props.firstId) props.loadGroup(id)
}

function choose(entry, series) {
    expanded.value = entry.id
    visible.value = false
    emit('select', entry.id, String(series.id))
}

function locate(id, animate = true) {
    active.value = id
    const index = props.entries.findIndex(entry => entry.id === id)
    const list = sections.value
    const section = list?.children[index]
    if (!section) return
    const behavior = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant'
    const top = Math.min(section.offsetTop, list.scrollHeight - list.clientHeight)
    scrollTarget = behavior === 'smooth' && top !== list.scrollTop ? top : null
    list.scrollTo({ top, behavior })
    navigation.value.children[index]?.scrollIntoView({ block: 'nearest', behavior })
}

function syncNavigation() {
    const list = sections.value
    // Keep the tapped group highlighted while scrolling past intermediate groups.
    if (scrollTarget !== null && Math.abs(list.scrollTop - scrollTarget) > 1) return
    scrollTarget = null
    const index = Array.from(list.children).findIndex(section => section.offsetTop + section.offsetHeight > list.scrollTop + 1)
    if (index < 0) return
    // At the end several short groups can all be visible together.
    if (list.scrollTop + list.clientHeight >= list.scrollHeight - 1 &&
        props.entries.slice(index).some(entry => entry.id === active.value)) return
    active.value = props.entries[index].id
    navigation.value.children[index]?.scrollIntoView({ block: 'nearest' })
}

function trapFocus(event) {
    const last = navigation.value?.lastElementChild
    if (event.shiftKey && event.target === back.value) {
        event.preventDefault()
        last?.focus()
    } else if (!event.shiftKey && event.target === last) {
        event.preventDefault()
        back.value.focus()
    }
}

async function openFilter() {
    visible.value = true
    emit('filter-visible', true)
    scrollTarget = null
    active.value = props.firstId
    await Promise.all(props.entries.filter(entry => entry.id !== props.firstId).map(entry => props.loadGroup(entry.id)))
    await nextTick()
    if (visible.value) locate(active.value, false)
}

function afterClose() {
    filter.value?.focus({ preventScroll: true })
    emit('filter-visible', false)
}
</script>

<template>
    <aside class="catalog-sidebar" :aria-label="t('catalog.productFilter')">
        <div class="catalog-sidebar__inner">
            <div class="catalog-sidebar__current">
                <span class="catalog-sidebar__pin" aria-hidden="true"></span>
                <strong>{{ t('catalog.currentRegion', { name: currentName || '—' }) }}</strong>
            </div>
            <div class="catalog-sidebar__tools">
                <slot><span v-if="mobile">{{ currentName }}</span></slot>
                <button v-if="mobile" ref="filter" type="button" class="catalog-sidebar__filter"
                    :aria-label="t('catalog.productFilter')" aria-haspopup="dialog" :aria-expanded="visible"
                    :disabled="!entries.length" @click="openFilter">
                    <IconFilter />
                </button>
            </div>
            <component :is="mobile ? ADrawer : 'div'"
                v-bind="mobile ? { visible, width: '100%', header: false, footer: false, class: 'catalog-filter-drawer',
                    unmountOnClose: true, bodyStyle: { padding: 0, overflow: 'hidden' } } : {}"
                @cancel="visible = false" @open="back?.focus()" @close="afterClose">
                <div :class="mobile ? 'catalog-filter' : 'catalog-sidebar__tree'" :role="mobile ? 'dialog' : 'group'"
                    :aria-modal="mobile || undefined" :aria-label="t('catalog.productFilter')" @keydown.tab="mobile && trapFocus($event)">
                    <div v-if="mobile" class="catalog-filter__header">
                        <button ref="back" class="catalog-filter__back" type="button" :aria-label="t('catalog.back')" @click="visible = false">
                            <IconLeft />
                        </button>
                        <h2>{{ t('catalog.productFilter') }}</h2>
                    </div>
                    <div ref="sections" class="catalog-sections" @scroll.passive="mobile && syncNavigation()"
                        @pointerdown="scrollTarget = null" @wheel.passive="scrollTarget = null">
                        <section v-for="entry in entries" :key="entry.id" :aria-busy="Boolean(entry.pending)">
                            <h3 v-if="mobile">
                                <CategoryName :group="entry.group" :flag-src="countryFlag(entry.group)" @flag-error="emit('flag-error', $event)" />
                            </h3>
                            <button v-else type="button" class="catalog-sidebar__group"
                                :aria-expanded="expanded === entry.id" @click="toggle(entry.id)">
                                <CategoryName :group="entry.group" :flag-src="countryFlag(entry.group)" @flag-error="emit('flag-error', $event)" />
                                <IconDown />
                            </button>
                            <Transition name="catalog-fold">
                                <div v-if="(mobile || expanded === entry.id) && (entry.list || entry.failed)" class="catalog-fold">
                                    <div class="catalog-options">
                                        <button v-if="entry.failed" type="button" class="catalog-options__retry"
                                            @click="entry.id === firstId ? emit('retry') : loadGroup(entry.id)">
                                            {{ t('catalog.retry') }}
                                        </button>
                                        <span v-else-if="!entry.list.length">{{ t('catalog.groupEmpty') }}</span>
                                        <template v-else>
                                            <button v-for="item in entry.list" :key="item.id" type="button"
                                                :class="mobile ? 'catalog-filter__series' : 'catalog-sidebar__series'"
                                                :aria-pressed="entry.id === firstId && String(item.id) === secondId"
                                                @click="choose(entry, item)">
                                                <span v-if="mobile">{{ item.name }}</span>
                                                <CategoryName v-else :group="item" :flag-src="countryFlag(item)" @flag-error="emit('flag-error', $event)" />
                                            </button>
                                        </template>
                                    </div>
                                </div>
                            </Transition>
                        </section>
                    </div>
                    <nav v-if="mobile" ref="navigation" class="catalog-filter__nav" :aria-label="t('catalog.region')">
                        <button v-for="entry in entries" :key="entry.id" type="button" :aria-current="entry.id === active"
                            @click="locate(entry.id)">{{ entry.group.name }}</button>
                    </nav>
                </div>
            </component>
        </div>
    </aside>
</template>

<style scoped lang="less">
@import '../styles/sidebar.less';
</style>
