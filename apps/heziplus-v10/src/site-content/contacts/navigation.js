import { computed } from 'vue'
import { readPageData } from '@/utils/heziyunData.js'
import { useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { siteLogo, theme } from '@/theme/index.js'
import { migratedHref } from '@/views/clientarea/routes.js'
import { useScreen } from './useContacts.js'
import { matchesPlacement } from './contactData.js'

export function usePublicLogo(common, footer = false) {
    const brand = useSiteSection('siteBrand')
    return computed(() => {
        const base = footer ? 'footer' : 'header'
        const source = theme.mode === 'dark' ? brand.value[base + 'Dark'] : ''
        return safeSiteUrl(source || brand.value[base]) || siteLogo(common(), footer || theme.mode === 'dark')
    })
}

export function useFooterContent(friends) {
    const legacyNavigation = useSiteSection('siteNavigation')
    const footer = useSiteSection('siteFooter')
    const services = useSiteSection('footerServices')
    const contacts = useSiteSection('footerContacts')
    const mobile = useScreen()
    const groups = computed(() => {
        if (!footer.value.custom) return null
        // Older footer rows may refer to a header entry imported as "link-<id>".
        const linked = (footer.value.links || []).some(link => link.head)
        const source = linked ? new Map((readPageData()?.head || []).map(row => [String(row.id), row.url])) : null
        const headerTarget = id => {
            const key = String(id).replace(/^link-/, '')
            if (source.has(key) || /^\d+$/.test(key)) return source.get(key)
            return legacyNavigation.value.links?.find(row => String(row.id) === String(id))?.url
        }
        const shown = row => row.title && matchesPlacement(row, '/', mobile.value)
        const children = new Map()
        for (const link of footer.value.links || []) {
            if (!shown(link)) continue
            const id = String(link.group)
            const url = migratedHref(safeSiteUrl(link.head ? headerTarget(link.head) : link.url))
            if (!url) continue
            if (!children.has(id)) children.set(id, [])
            children.get(id).push({ ...link, url })
        }
        return (footer.value.groups || []).filter(row => shown(row) && children.has(String(row.id)))
            .map(row => ({ ...row, links: children.get(String(row.id)) }))
    })
    const partners = computed(() => (friends() || []).map(row => row.title ? row : { ...row, title: row.titile }))
    return { groups, services, contacts, partners }
}
