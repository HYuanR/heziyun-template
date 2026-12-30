<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { getOrderUrl } from '@/views/goodsList/utils/catalog'
import { commonConfig } from '/api/product.js'
import { useAvailableProducts } from './useAvailableProducts'
import { safeSiteUrl } from './useSiteSection'

const props = defineProps({ settings: Object, campaigns: Array, loadShop: Function, footer: Object })
const Shop = defineAsyncComponent(props.loadShop)
const recommendations = computed(() => (props.settings.items || []).filter(item =>
  !item.activity || props.campaigns.some(c => c.id === item.activity)))
const ids = computed(() => [...new Set(recommendations.value.filter(item => item.kind !== 'info')
  .flatMap(x => [x.product, x.backup]).filter(Boolean))])

const products = useAvailableProducts(ids)

const currency = computed(() => commonConfig.value.currency_prefix || commonConfig.value.currency_code)
const available = computed(() => recommendations.value.flatMap(item => {
  if (item.kind === 'info') return item.title ? [{ ...item, url: safeSiteUrl(item.url) }] : []
  const product = products.value.get(item.product) || products.value.get(item.backup)
  if (!product) return []
  const alternate = product.id !== item.product
  return [{
    ...item, title: !alternate && item.title || product.name,
    plan: alternate ? '' : item.plan, reason: alternate ? '' : item.reason,
    badge: alternate ? '' : item.badge, product, url: getOrderUrl(product, commonConfig.value),
  }]
}))
const cards = computed(() => available.value.map(card => ({
  id: card.id, title: card.title, tips: card.reason, badge: card.badge, plan: card.plan, button: card.button,
  url: card.url, info: card.kind === 'info', money: currency.value ? card.product?.price : undefined,
  currency: currency.value, cycle: card.product?.cycle,
})))
</script>

<template>
  <Shop v-if="cards.length" class="home-recommendations" :settings="settings" :recommendations="cards"
    :footer="footer" :category-data="[{ id: 'picks', title: $t('common.selected') }]" />
</template>
