<script setup>
import AuthFlow from './AuthFlow.vue'
defineProps({ commonData: Object, addons: Array })
</script>
<template><AuthFlow mode="login" :common-data="commonData" :addons="addons" /></template>
