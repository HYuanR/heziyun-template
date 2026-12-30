import { computed, shallowRef, watch } from 'vue'
import { getProducts, getOrderUrl } from '@/views/goodsList/utils/catalog'
import { commonConfig, getProductCommon } from '/api/product.js'

export function useAvailableProducts(ids) {
  const products = shallowRef(new Map())
  watch(ids, async (wanted, _, onCleanup) => {
    const signal = new AbortController()
    onCleanup(() => signal.abort())
    products.value = new Map()
    if (!wanted.length) return
    const pending = new Set(wanted)
    const found = new Map()
    try {
      await getProductCommon({ signal: signal.signal })
      let read = 0
      for (let page = 1; pending.size && page <= 20; page++) {
        const { list, count } = await getProducts({ page, limit: 100 }, { signal: signal.signal })
        if (signal.signal.aborted) return
        for (const product of list) {
          if (pending.delete(product.id) && !product.soldOut && Number(product.hidden) !== 1) found.set(product.id, product)
        }
        read += list.length
        if (!list.length || read >= count) break
      }
    } catch {
      // Only use entries confirmed by the public catalogue.
    }
    if (!signal.signal.aborted) products.value = found
  }, { immediate: true })
  return products
}

export function useProductLinks(rows) {
  const products = useAvailableProducts(computed(() => [...new Set(rows().flatMap(row =>
    [row.product, row.backup, ...(row.steps || []).map(step => step.product)]).filter(Boolean).map(String))]))
  return (id, backup) => {
    const product = products.value.get(String(id)) || products.value.get(String(backup))
    return product ? getOrderUrl(product, commonConfig.value) : ''
  }
}
