<script setup>
defineProps({
    group: { type: Object, default: null },
    fallback: { type: String, default: '' },
    flagSrc: { type: String, default: '' },
})
const emit = defineEmits(['flag-error'])
</script>

<template>
    <span class="hz-catalog__group-name">
        <img v-if="flagSrc" class="hz-catalog__flag" :src="flagSrc" :alt="group?.countryName || ''"
            width="20" height="14" @error="emit('flag-error', $event)" />
        <span>{{ group?.name || fallback }}</span>
    </span>
</template>

<style scoped>
.hz-catalog__group-name { display: inline-flex; align-items: center; gap: 6px; min-width: 0; vertical-align: middle; }
.hz-catalog__group-name > span { min-width: 0; }
.hz-catalog__flag { display: block; flex: 0 0 20px; width: 20px; height: 14px; object-fit: contain; transition: none; }
</style>
