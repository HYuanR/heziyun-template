<script setup>
import { defineAsyncComponent } from 'vue'
import { readPageData } from '@/utils/heziyunData'

const site = readPageData()
const ContactPanel = defineAsyncComponent(() => import('@/components/main/sideEdge/contact.vue'))
const FooterOne = defineAsyncComponent(() => import('@/components/main/footer/footer.vue'))
const FooterTwo = defineAsyncComponent(() => import('@/components/main/footer/footerTow.vue'))
</script>

<template>
    <ContactPanel v-if="site.theme.side == '1'" :theme="site.theme.side" />
    <FooterOne v-if="site.theme.footer == '1'" :common="site.global" :friend="site.friend" />
    <FooterTwo v-else-if="site.theme.footer == '2'" :common="site.global" :friend="site.friend" />
</template>

<style>
/* Shared popup styling must be present for both footer themes. */
.arco-trigger-popup-wrapper,
.arco-trigger-arrow {
    border: 1px solid #ddd;
}

.arco-trigger-arrow {
    z-index: 1;
}
</style>
