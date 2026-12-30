import { computed, onBeforeUnmount, shallowReactive } from 'vue'
import { getSecondGroups } from './catalog.js'

// Expanding a group and opening the mobile filter share one request per parent.
// These requests are independent from the selected product page.
export function useSidebarGroups(firstGroups) {
    const cache = shallowReactive(new Map())
    const controller = new AbortController()
    onBeforeUnmount(() => controller.abort())

    const entries = computed(() => firstGroups.value.map(group => {
        const id = String(group.id)
        return { id, group, ...cache.get(id) }
    }))

    function load(id) {
        const current = cache.get(id)
        if (current?.list) return current.list
        if (current?.pending) return current.pending
        const pending = getSecondGroups(id, { signal: controller.signal }).then(({ list }) => {
            cache.set(id, { list })
            return list
        }).catch(() => {
            if (!controller.signal.aborted) cache.set(id, { failed: true })
            return null
        })
        cache.set(id, { pending })
        return pending
    }

    return { entries, load }
}
