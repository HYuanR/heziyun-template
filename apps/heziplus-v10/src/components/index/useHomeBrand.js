import { computed } from 'vue'
import { useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { matchesPlacement } from '@/site-content/contacts/contactData.js'
import { useScreen } from '@/site-content/contacts/useContacts.js'
import { theme } from '@/theme/index.js'
import { migratedHref } from '@/views/clientarea/routes.js'

export function useHomeBrand(key, originalPartners) {
    const settings = useSiteSection(key)
    const section = computed(() => {
        const current = settings.value
        if (current.custom || !originalPartners || !current.partnerRules?.length) return current
        return { ...current, custom: true, items: originalPartners() }
    })
    const mobile = useScreen()
    const items = computed(() => (section.value.items || [])
        .filter(item => item.title && matchesPlacement(item, '/', mobile.value))
        .map(item => ({
            ...item,
            image: (theme.mode === 'dark' && safeSiteUrl(item.darkImage)) || safeSiteUrl(item.image),
            url: migratedHref(safeSiteUrl(item.url))
        })))
    const visible = computed(() => !section.value.hidden && (!section.value.custom || items.value.length > 0))
    return { section, items, visible }
}
