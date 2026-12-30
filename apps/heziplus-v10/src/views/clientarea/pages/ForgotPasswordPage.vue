<script setup>
import AuthFlow from './AuthFlow.vue'
defineProps({ commonData: Object, addons: Array })
</script>
<template><AuthFlow mode="forget" :common-data="commonData" :addons="addons" /></template>
