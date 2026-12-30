<script setup>
import { ref } from 'vue'
import SiteNotice from '@/components/main/header/SiteNotice.vue'
import HeaderOne from '@/components/main/header/header.vue'
import HeaderTwo from '@/components/main/header/headerTow.vue'
import { readPageData } from '@/utils/heziyunData'

const site = readPageData()
const header = { 1: HeaderOne, 2: HeaderTwo }[site.theme.head]
const noticeHeight = ref(0)
</script>

<template>
    <component v-if="header" :is="header" :site="site">
        <SiteNotice @resize="noticeHeight = $event" />
    </component>
    <div v-if="noticeHeight" aria-hidden="true" class="hx-notice-space" :style="{ height: noticeHeight + 'px' }"></div>
</template>
