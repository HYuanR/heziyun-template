import axios from 'axios'
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

const endpoints = { 1: '/console/v1/news', 2: '/console/v1/announcement' }
const cacheLifetime = 5 * 60 * 1000

export function useNewsFeed({ limit, timeout, keepPrevious = false }) {
    const activeTabId = ref(2)
    const displayedTabId = ref(2)
    const newsLists = shallowRef([])
    const isLoading = ref(false)
    const cache = new Map()
    const controller = new AbortController()

    function show(id, items) {
        newsLists.value = items
        displayedTabId.value = id
    }

    async function fetchNews(id) {
        if (isLoading.value || !endpoints[id]) return
        activeTabId.value = id
        const cached = cache.get(id)
        if (cached?.items.length && Date.now() - cached.time < cacheLifetime) {
            show(id, cached.items)
            return
        }

        isLoading.value = true
        try {
            const { data } = await axios.get(endpoints[id], {
                params: { page: 1, limit }, timeout, signal: controller.signal,
            })
            const items = Array.isArray(data?.data?.list) ? data.data.list : []
            cache.set(id, { items, time: Date.now() })
            show(id, items)
        } catch (error) {
            if (controller.signal.aborted) return
            console.error('新闻数据获取失败', error)
            if (cached?.items.length) show(id, cached.items)
            else if (!keepPrevious) show(id, [])
            else if (newsLists.value.length) activeTabId.value = displayedTabId.value
        } finally {
            isLoading.value = false
        }
    }

    onMounted(() => fetchNews(activeTabId.value))
    onBeforeUnmount(() => controller.abort())
    return { activeTabId, displayedTabId, newsLists, isLoading, fetchNews }
}
