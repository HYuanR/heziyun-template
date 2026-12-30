<script setup>
import { computed, reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Menu as AMenu, MenuItem as AMenuItem, SubMenu as ASubMenu, Button as AButton, Scrollbar as AScrollbar } from '@arco-design/web-vue'
import { IconMenuFold, IconMenuUnfold } from '@arco-design/web-vue/es/icon'
import { appearance, colorText } from '../appearance.js'
import { clientHref } from '../routes.js'
import { sidebarLogo, sidebarMenuLink, sidebarSelectedKeys, visibleMenuItems } from './sidebar-navigation.js'
import { useClientareaContext } from '../context.js'
import messages from '../locales.js'
const props = defineProps({ mobile: Boolean, currentUrl: String, darkLogo: String })
defineEmits(['navigate'])
const context = useClientareaContext()
const { t } = useI18n({ useScope: 'local', messages })
const defaults = computed(() => [
    { id: 'home', name: t('home'), url: clientHref('home') },
    { id: 'productList', name: t('products'), url: clientHref('productList') },
    { id: 'finance', name: t('finance'), url: clientHref('finance') },
    { id: 'account', name: t('account'), url: clientHref('account') },
    { id: 'security', name: t('security'), url: clientHref('security') },
])
function menuEntry(item, key) {
    const iconClasses = typeof item.icon === 'string' ? item.icon.match(/\bicon-[\w-]+\b/g) : null
    return { ...item, key, iconClasses, ...sidebarMenuLink(item, context) }
}
const groups = computed(() => {
    const source = context.menuLoaded ? context.menu : context.loading && !context.menuError ? [] : defaults.value
    const separator = source.findIndex(item => item.name === '分隔符')
    const groups = separator < 0 ? [source] : [source.slice(0, separator), source.slice(separator + 1)]
    return groups.map((group, groupIndex) => visibleMenuItems(group, context).filter(item => item.name !== '分隔符').map((item, index) => {
        const key = `${groupIndex}-${item.id ?? index}`
        return {
            ...menuEntry(item, key),
            child: visibleMenuItems(item.child, context).map((child, childIndex) => menuEntry(child, `${key}-${child.id ?? childIndex}`)),
        }
    }))
})
const selected = computed(() => sidebarSelectedKeys(groups.value, props.currentUrl))
const logo = computed(() => sidebarLogo(context.commonData, props.darkLogo))
const dropdownKeys = reactive({})
watch(() => selected.value[0], key => {
    groups.value.forEach((group, index) => {
        const opened = dropdownKeys[index]
        const parent = group.find(item => item.child.some(child => child.key === key))
        if (opened && parent && !opened.includes(parent.key)) dropdownKeys[index] = [...opened, parent.key]
    })
})
function openKeys(group, index) {
    if (appearance.menuMode === 'expanded') return group.filter(item => item.child.length).map(item => item.key)
    return dropdownKeys[index] ?? group.filter(item => item.child.some(child => selected.value.includes(child.key))).map(item => item.key)
}
function updateOpenKeys(index, keys) { if (appearance.menuMode === 'dropdown') dropdownKeys[index] = keys }
</script>
<template>
    <aside class="client-sidebar" :class="{ 'is-collapsed': appearance.collapsed && !mobile, 'is-mobile': mobile, 'is-all-expanded': appearance.menuMode === 'expanded' }" :style="{ '--client-aside': appearance.asideColor, '--client-menu-text': colorText(appearance.asideColor), '--client-menu-group-text': colorText(appearance.asideColor) === '#f4f6fa' ? '#a4adbe' : '#6b7280', '--client-menu-hover': colorText(appearance.asideColor) === '#f4f6fa' ? '#ffffff14' : '#f8f9fc', '--client-aside-border': colorText(appearance.asideColor) === '#f4f6fa' ? '#ffffff20' : '#ececec' }" :aria-label="t('menu')">
        <a v-if="mobile" :href="logo.href" :target="logo.target" :rel="logo.rel" class="client-drawer-logo" :aria-label="t('home')" @click="$emit('navigate')"><img v-if="logo.image" :src="logo.image" alt="" /></a>
        <AScrollbar outer-class="client-sidebar-scroll" class="client-sidebar-content" disable-horizontal>
            <div class="client-sidebar-groups">
                <template v-for="(group, index) in groups" :key="index">
                    <div v-if="index && group.length" class="client-menu-separator" />
                    <AMenu :collapsed="appearance.collapsed && !mobile" :selected-keys="selected" :trigger-props="{ contentClass:'client-sidebar-popup' }" :open-keys="appearance.collapsed && !mobile ? undefined : openKeys(group, index)" @update:open-keys="keys => updateOpenKeys(index, keys)">
                        <template v-for="item in group" :key="item.key">
                            <ASubMenu v-if="item.child.length" :key="item.key" :title="item.name">
                                <template v-if="item.iconClasses" #icon><i class="client-nav-icon" :class="item.iconClasses" aria-hidden="true" /></template>
                                <AMenuItem v-for="child in item.child" :key="child.key" :disabled="!child.href">
                                    <template v-if="child.iconClasses" #icon><i class="client-nav-icon" :class="child.iconClasses" aria-hidden="true" /></template>
                                    <a v-if="child.href" :href="child.href" :target="child.target" :rel="child.rel" @click="$emit('navigate')">{{ child.name }}</a>
                                    <span v-else>{{ child.name }}</span>
                                </AMenuItem>
                            </ASubMenu>
                            <AMenuItem v-else :key="item.key" :disabled="!item.href">
                                <template v-if="item.iconClasses" #icon><i class="client-nav-icon" :class="item.iconClasses" aria-hidden="true" /></template>
                                <a v-if="item.href" :href="item.href" :target="item.target" :rel="item.rel" @click="$emit('navigate')">{{ item.name }}</a>
                                <span v-else>{{ item.name }}</span>
                            </AMenuItem>
                        </template>
                    </AMenu>
                </template>
            </div>
        </AScrollbar>
        <AButton v-if="!mobile" class="client-sidebar-toggle" type="text" :aria-label="appearance.collapsed ? t('expand') : t('collapse')" :aria-expanded="!appearance.collapsed" @click="appearance.collapsed = !appearance.collapsed"><IconMenuUnfold v-if="appearance.collapsed" /><IconMenuFold v-else /></AButton>
    </aside>
</template>
