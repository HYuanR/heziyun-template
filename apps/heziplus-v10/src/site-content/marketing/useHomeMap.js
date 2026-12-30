import { computed } from 'vue'
import { useSiteSection } from '@/site-content/useSiteSection.js'

export function useHomeMap(props) {
    const page = useSiteSection('homeMap')
    const company = useSiteSection('company')
    const mapped = computed(() => {
        if (!page.value.customNodes) return props.maps || []
        const originals = new Map((props.maps || []).map(item => [String(item.id), item]))
        const visible = []
        for (const rule of page.value.nodes || []) {
            const point = originals.get(String(rule.node))
            if (!point) continue
            visible.push({ ...point, title: rule.title || point.title, tips: rule.description || point.tips, rule })
            originals.delete(String(rule.node))
        }
        return visible
    })
    const certificates = computed(() => {
        const library = company.value.customCertificates ? company.value.certificates || [] : []
        return (page.value.certificates || []).map(id => library.find(item => String(item.id) === String(id)))
            .filter(item => item?.title)
    })
    return { page, mapped, certificates }
}
