<script setup>
import { safeSiteUrl } from '@/site-content/useSiteSection.js'
import { migratedHref } from '@/views/clientarea/routes.js'
import service1 from '@/static/img/footer/kuai1.svg'
import service2 from '@/static/img/footer/kuai2.svg'
import service3 from '@/static/img/footer/kuai3.svg'
import service4 from '@/static/img/footer/kuai4.svg'

const icons = [service1, service2, service3, service4]
function image(item, index) {
    const original = /^service-([0-3])$/.exec(item.id)
    return safeSiteUrl(item.image) || icons[original ? original[1] : index % icons.length]
}
defineProps({ dark: Boolean, items: { type: Array, default: () => [] } })
</script>

<template>
    <div :class="dark ? 'hx-foot-services' : 'Heziyun-explanationBlock'" v-if="items?.length">
        <component v-for="(item, index) in items" class="Heziyun-item" :key="item.id" :is="safeSiteUrl(item.url) ? 'a' : 'div'"
                   :href="migratedHref(safeSiteUrl(item.url)) || undefined">
            <img loading="lazy" decoding="async" :src="image(item, index)" alt="">
            <div class="Heziyun-text"><span>{{ item.title }}</span><p v-if="item.description">{{ item.description }}</p></div>
        </component>
    </div>
</template>

<style scoped>
.hx-foot-services { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr)); gap:24px; padding:24px 0; margin-bottom:10px; border-bottom:1px solid #a0aabc55; color:var(--hx-foot-text,var(--hz-text,#18263d)) }
.hx-foot-services>* { display:flex; align-items:center; justify-content:center; gap:12px; color:inherit; font-size:16px; overflow-wrap:anywhere }
.hx-foot-services img { width:44px; height:44px; object-fit:contain; flex:none }
.hx-foot-services p { margin:4px 0 0; font-size:13px; line-height:1.55; color:inherit; opacity:.85 }
.Heziyun-explanationBlock a { color:inherit }
.Heziyun-explanationBlock a:hover span { text-decoration:underline }
@media(max-width:768px) {
    .hx-foot-services { grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px }
    .hx-foot-services>* { flex-direction:column; text-align:center; font-size:14px }
}
</style>
