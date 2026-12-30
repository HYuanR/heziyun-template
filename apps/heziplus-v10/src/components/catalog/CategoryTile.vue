<script setup>
import { ref, useSlots } from 'vue'

defineProps({
    group: { type: Object, required: true },
    flagSrc: { type: String, default: '' },
    selected: { type: Boolean, default: false },
    size: { type: String, default: 'default' },
})
const emit = defineEmits(['select', 'flag-error'])
const slots = useSlots()
const element = ref(null)

defineExpose({ focus: () => element.value?.focus() })
</script>

<template>
    <button ref="element" type="button" class="hz-catalog__region"
        :class="{ 'is-selected': selected, 'is-small': size === 'small', 'has-suffix': Boolean(slots.suffix), 'has-badges': Boolean(group.navigationLabels?.length) }"
        :aria-pressed="selected" :title="group.navigationDescription || group.name"
        @click="emit('select', group.id)">
        <span class="hz-catalog__region-content">
            <img v-if="flagSrc" class="hz-catalog__flag hz-catalog__region-flag" :src="flagSrc"
                :alt="group.countryName" :width="size === 'small' ? 24 : 28" :height="size === 'small' ? 16 : 20" @error="emit('flag-error', $event)" />
            <span class="hz-catalog__region-copy">
                <span class="hz-catalog__region-title" :title="group.name">{{ group.name }}</span>
                <span v-if="group.navigationDescription" class="hz-catalog__region-description">{{ group.navigationDescription }}</span>
            </span>
        </span>
        <span v-if="group.navigationLabels?.length" class="hz-catalog__region-badges">
            <span v-for="badge in group.navigationLabels.slice(0, 2)" :key="badge"
                :class="{ 'is-hot': /热门|hot/i.test(badge) }" :title="badge">{{ badge }}</span>
        </span>
        <span v-if="slots.suffix" class="hz-catalog__region-arrow"><slot name="suffix" /></span>
    </button>
</template>

<style scoped lang="less">
.hz-catalog__region {
    position: relative;
    display: flex;
    align-items: center;
    width: 200px;
    min-width: 0;
    height: 50px;
    min-height: 50px;
    padding: 10px 14px;
    overflow: hidden;
    border: 1px solid transparent;
    border-radius: 0;
    background-color: #f2f3f5;
    color: #4e5969;
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: background-color .15s, border-color .15s, color .15s;
    &.has-suffix { padding-right: 30px; }
    &.is-small { width: 180px; height: 50px; min-height: 50px; padding: 10px 12px; }
    &.is-small.has-suffix { padding-right: 30px; }
    &.is-selected {
        border-color: #328aff;
        background-color: #3f7cfc;
        color: #fff;
    }
    &:not(.is-selected):is(:hover, :focus-visible) { outline: none; box-shadow: none; border-color: #347dff; background-color: #fff; color: #1670ff; }
}
.hz-catalog__region *, .hz-catalog__region { box-sizing: border-box; }
.hz-catalog__region-content { display: flex; align-items: center; gap: 10px; width: 100%; min-width: 0; }
.hz-catalog__region-flag { display: block; flex: 0 0 28px; width: 28px; height: 20px; object-fit: contain; transition: none; }
.hz-catalog__region-copy { display: flex; flex: 1; min-width: 0; flex-direction: column; justify-content: center; gap: 1px; }
.hz-catalog__region-title { overflow: hidden; font-size: 14px; line-height: 22px; font-weight: 600; white-space: nowrap; text-overflow: ellipsis; }
.hz-catalog__region-description { overflow: hidden; color: #86909c; font-size: 12px; line-height: 16px; white-space: nowrap; text-overflow: ellipsis; }
.is-small .hz-catalog__region-flag { flex-basis: 24px; width: 24px; height: 16px; }
.is-small .hz-catalog__region-title { font-size: 14px; line-height: 20px; }
.is-small .hz-catalog__region-description { line-height: 15px; }
.is-selected .hz-catalog__region-description { color: #fff; }
.hz-catalog__region:not(.is-selected):is(:hover, :focus-visible) .hz-catalog__region-description { color: #86909c; }
.hz-catalog__region-badges {
    position: absolute;
    top: 0;
    right: 0;
    display: flex;
    gap: 1px;
    max-width: 60%;
    overflow: hidden;
    > span { min-width: 0; max-width: 70px; padding: 0 4px; overflow: hidden; background: #e2e5e9; color: #667085; font-size: 10px; line-height: 14px; font-weight: 600; white-space: nowrap; text-overflow: ellipsis; }
    > .is-hot { background: #ff8650; color: #fff; }
}
.hz-catalog__region-arrow { position: absolute; top: 50%; right: 12px; display: flex; width: 14px; height: 14px; transform: translateY(-50%); }
.hz-catalog__region-arrow :deep(svg) { width: 14px; height: 14px; }
@media (min-width: 641px) {
    .has-badges .hz-catalog__region-copy { gap: 0; }
    .has-badges .hz-catalog__region-title { line-height: 18px; }
    .has-badges .hz-catalog__region-description { line-height: 14px; }
}
@media (max-width: 640px) {
    .hz-catalog__region, .hz-catalog__region.is-small { width: 100%; height: 60px; min-height: 60px; padding: 10px 12px; }
    .hz-catalog__region.has-suffix { padding-right: 30px; }
    .hz-catalog__region.has-badges { padding-top: 15px; padding-bottom: 5px; }
    .hz-catalog__region-flag, .is-small .hz-catalog__region-flag { flex-basis: 24px; width: 24px; height: 16px; }
    .hz-catalog__region-description { line-height: 15px; }
    .hz-catalog__region-badges > span { max-width: 58px; }
}
@media (prefers-reduced-motion: reduce) { .hz-catalog__region, .hz-catalog__region * { transition: none !important; animation: none !important; } }
</style>
