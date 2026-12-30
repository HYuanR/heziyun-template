import { computed, ref, shallowRef } from 'vue'
import { getGoodsList } from '/api/index.js'
import { migratedHref } from '@/views/clientarea/routes.js'

export function useShopGoods(categoryId) {
    const groups = shallowRef(new Map())
    const loading = ref(false)
    const goodsList = computed(() => groups.value.get(Number(categoryId.value)) || [])

    async function fetchGoodsList() {
        loading.value = true
        try {
            const response = await getGoodsList({ limit: 1000, orderby: 'id', sort: 'asc' })
            const list = response?.data?.list
            const grouped = new Map()
            for (const item of Array.isArray(list) ? list : []) {
                const typeId = Number(item.typeid)
                if (!grouped.has(typeId)) grouped.set(typeId, [])
                grouped.get(typeId).push({ ...item, url: migratedHref(item.url) })
            }
            groups.value = grouped
        } catch (error) {
            console.error('获取商品列表失败:', error)
            groups.value = new Map()
        } finally {
            loading.value = false
        }
    }

    return { goodsList, loading, fetchGoodsList }
}
