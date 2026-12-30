<script setup>
import AuthFlow from './AuthFlow.vue'
defineProps({ commonData: Object, addons: Array })
</script>
<template><AuthFlow mode="oauth" :common-data="commonData" :addons="addons" /></template>
