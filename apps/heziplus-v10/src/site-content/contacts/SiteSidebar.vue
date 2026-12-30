<script setup>
import { computed } from 'vue'
import { useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { useDirectory, useScreen } from './useContacts.js'
import { matchesPlacement } from './contactData.js'
import support from '@/static/img/footer/kefu.svg'
import qq from '@/static/img/footer/qq.svg'
import wechat from '@/static/img/footer/wx.svg'

const props = defineProps({
    config: { type: Object, required: true },
    legacy: { type: Array, default: () => [] }
})
const mobile = useScreen()
const resolve = useDirectory()
const groups = useSiteSection('contactGroups')
const icons = { qq, wechat, qr: wechat }

// The original floating menu owns the links and actions. Only append selected channels.
const panels = computed(() => {
    if (!props.config.custom) return props.legacy
    const rows = props.legacy.slice()
    for (const item of props.config.items || []) {
        if (item.kind !== 'contacts' && item.kind !== 'group') continue
        if (!item.title || !matchesPlacement(item, location.pathname, mobile.value)) continue
        const group = item.kind === 'group'
            ? groups.value.items?.find(row => String(row.id) === String(item.group) && row.enabled !== false)
            : item
        if (!group) continue
        let channels = resolve(group.members)
        if (!channels.some(row => row.state.open) && group.backup) {
            const backup = resolve([group.backup])
            if (backup.length) channels = backup
        }
        if (!channels.length) continue
        channels = channels.map(row => ({ ...row, icon: row.avatar || icons[row.kind] || support }))
        rows.push({
            id: 'contact-' + item.id, title: item.title, channels,
            small_img: safeSiteUrl(item.image) || channels[0].icon,
            switch: 0, is_new_page: item.newTab, columns: [], online_service: []
        })
    }
    return rows
})
</script>

<template>
    <slot :panels="panels" />
</template>
