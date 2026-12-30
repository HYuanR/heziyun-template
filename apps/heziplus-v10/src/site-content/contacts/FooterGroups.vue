<script setup>
import { computed } from 'vue'
import { Collapse as ACollapse, CollapseItem as ACollapseItem } from '@arco-design/web-vue'
import { IconUp, IconDown } from '@arco-design/web-vue/es/icon'
import { useScreen } from './useContacts.js'
const props = defineProps({ groups: { type: Array, required: true }, dark: Boolean })
const mobile = useScreen()
// The dark theme hides its desktop columns on phones unless a mobile placement was chosen.
const mobileGroups = computed(() => props.groups.filter(group => group.device || group.links.some(link => link.device)))
</script>

<template>
    <div v-if="groups.length && !mobile" :class="[dark ? 'Heziyun-connectNavigation' : 'hx-link-contents', { 'hx-many-groups': groups.length > 5 }]" class="hx-foot-groups">
        <div v-for="group in groups" :key="group.id" class="Heziyun-itemLink" :class="{ pc: !dark }">
            <span>{{ group.title }}</span>
            <a v-for="link in group.links" :key="link.id" :href="link.url"
               :target="link.newTab ? '_blank' : undefined" rel="noopener">{{ link.title }}</a>
        </div>
    </div>
    <ACollapse v-else-if="dark && mobileGroups.length" class="hx-foot-groups" accordion :bordered="false"
               :default-active-key="[mobileGroups[0].id]" expand-icon-position="right">
        <template #expand-icon="{ active }">
            <IconUp v-if="active" />
            <IconDown v-else />
        </template>
        <ACollapseItem v-for="group in mobileGroups" :key="group.id" :header="group.title">
            <a v-for="link in group.links" :key="link.id" :href="link.url"
               :target="link.newTab ? '_blank' : undefined" rel="noopener">{{ link.title }}</a>
        </ACollapseItem>
    </ACollapse>
</template>

<style scoped>
.hx-link-contents { display:contents }
.Heziyun-connectNavigation.hx-many-groups { flex-wrap:wrap }
.Heziyun-itemLink { overflow-wrap:anywhere }
@media(max-width:768px) {
    .hx-foot-groups { width:100%; margin-bottom:16px; color:var(--hx-foot-text) }
    .hx-foot-groups :deep(.arco-collapse-item-header),.hx-foot-groups :deep(.arco-collapse-item-content) { background:transparent; color:inherit }
    .hx-foot-groups :deep(.arco-collapse-item-header-title),.hx-foot-groups :deep(.arco-collapse-item-icon-hover) { color:inherit }
    a { display:inline-flex; color:inherit; min-height:44px; align-items:center; margin-inline-end:18px }
}
</style>
