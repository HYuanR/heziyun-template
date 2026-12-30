import { computed, onBeforeUnmount, ref } from 'vue'
import { getProducts, isOrdinaryGroup } from '@/views/goodsList/utils/catalog.js'

export function useProductPages() {
    const products = ref([])
    const productsLoading = ref(false)
    const productFailed = ref(false)
    const moreLoading = ref(false)
    const moreFailed = ref(false)
    const pages = ref([])
    const hasMore = computed(() => pages.value.some(page => !page.done))
    let controller
    let generation = 0
    let keywords = ''

    function cancelProducts() {
        generation++
        controller?.abort()
        productsLoading.value = false
        moreLoading.value = false
    }

    async function loadNextPage() {
        if (!controller || moreLoading.value || !hasMore.value) return
        const ownGeneration = generation
        const signal = controller.signal
        if (signal.aborted) return
        moreLoading.value = true
        moreFailed.value = false
        try {
            while (ownGeneration === generation) {
                const page = pages.value.find(item => !item.done)
                if (!page) break
                const result = await getProducts({
                    id: page.group.id,
                    keywords,
                    page: page.page + 1,
                    limit: 12,
                }, { signal })
                if (ownGeneration !== generation || signal.aborted) return
                if (!result.list.length && page.loaded < result.count) {
                    throw new Error('Incomplete product page')
                }
                page.page++
                page.loaded += result.list.length
                page.done = page.loaded >= result.count || result.list.length < 12
                const existingIds = new Set(products.value.map(product => product.id))
                for (const product of result.list) {
                    if (existingIds.has(product.id)) continue
                    existingIds.add(product.id)
                    // A catalog-wide search returns the actual group with each product.
                    products.value.push(page.group.id === '' ? product : {
                        ...product,
                        product_group_id_second: String(page.group.id),
                        product_group_name_second: page.group.name,
                    })
                }
                // Empty groups can be skipped; a non-empty page waits for the next scroll.
                if (result.list.length) break
            }
        } catch {
            if (ownGeneration === generation && !signal.aborted) {
                if (products.value.length) moreFailed.value = true
                else productFailed.value = true
            }
        } finally {
            if (ownGeneration === generation) moreLoading.value = false
        }
    }

    async function resetProducts(groups, nextKeywords = '') {
        cancelProducts()
        const ownGeneration = generation
        controller = new AbortController()
        keywords = nextKeywords.trim()
        products.value = []
        productFailed.value = false
        moreFailed.value = false
        productsLoading.value = true
        pages.value = groups.filter(isOrdinaryGroup).map(group => ({
            group, page: 0, loaded: 0, done: false,
        }))
        try {
            await loadNextPage()
        } finally {
            if (ownGeneration === generation) productsLoading.value = false
        }
    }

    onBeforeUnmount(cancelProducts)
    return {
        products, productsLoading, productFailed, moreLoading, moreFailed,
        hasMore, resetProducts, loadNextPage, cancelProducts,
    }
}
