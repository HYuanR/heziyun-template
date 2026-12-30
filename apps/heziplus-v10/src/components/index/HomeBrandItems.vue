<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Radio as ARadio, RadioGroup as ARadioGroup } from '@arco-design/web-vue'

const props = defineProps({
    items: { type: Array, required: true },
    filters: Boolean,
})
const { locale } = useI18n()
const category = ref('')
const groups = computed(() => [...new Set(props.items.map(item => item.category).filter(Boolean))])
const filterable = computed(() => props.filters && groups.value.length > 1)
const selected = computed(() => filterable.value && groups.value.includes(category.value) ? category.value : '')
const rows = computed(() => selected.value ? props.items.filter(item => item.category === selected.value) : props.items)
</script>

<template>
    <ARadioGroup v-if="filterable" class="hx-brand-filters" type="button" :model-value="selected"
                 @update:model-value="category = $event">
        <ARadio :value="''">{{ locale.startsWith('en') ? 'All' : '全部' }}</ARadio>
        <ARadio v-for="group in groups" :key="group" :value="group">{{ group }}</ARadio>
    </ARadioGroup>
    <slot :rows="rows" />
</template>

<style scoped>
.hx-brand-filters { display:flex; width:fit-content; max-width:100%; margin:0 auto 22px; overflow:auto }
.hx-brand-filters :deep(label) { flex:none; white-space:nowrap }
@media(max-width:768px) {
    .hx-brand-filters :deep(label) { min-height:42px; display:flex; align-items:center }
}
</style>
