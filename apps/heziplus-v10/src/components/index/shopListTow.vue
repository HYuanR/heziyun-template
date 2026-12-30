<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { catalogHref } from '@/views/clientarea/routes.js'
import { useShopGoods } from '@/composables/catalog/useShopGoods.js'

const props = defineProps({
  settings: { type: Object, default: () => ({}) },
  recommendations: Array,
  categoryData: { type: Array, default: () => [] },
  footer: { type: Object, default: () => ({}) },
})

const selectedId = ref()
const activeCategoryId = computed(() =>
  props.categoryData.find(category => category.id === selectedId.value)?.id ?? props.categoryData[0]?.id
)
const { goodsList, loading, fetchGoodsList } = useShopGoods(activeCategoryId)
const { t } = useI18n()
const shopFields = computed(() => [
  ['cpu', 'CPU', t('index.nucleus')],
  ['ram', t('index.memory'), 'G'],
  ['rom', t('index.systemDisk'), 'GB'],
  ['data_rom', t('index.dataDisk'), 'GB'],
  ['internet', t('index.bandwidth'), 'M'],
  ['defense', t('index.defense'), 'G'],
])

function productSpecs(item) {
  const custom = Array.isArray(item.specs)
  const rows = custom
    ? item.specs
    : shopFields.value.map(([field, label, unit]) => ({ label, value: item[field], unit }))
  const specs = []
  for (const row of rows) {
    const label = String(row?.label ?? '').trim()
    const value = String(row?.value ?? '').trim()
    // 整数规格的 0 视为未填，显式规格列表保留零值。
    if (!label || !value || (!custom && Number(value) === 0)) continue
    const unit = row.unit && /^\d+(?:\.\d+)?$/.test(value) ? row.unit : ''
    specs.push({ label, value: value + unit })
  }
  return specs
}

const cards = computed(() => (props.recommendations || goodsList.value).map(item => ({ item, specs: productSpecs(item) })))

function formatPrice(value) {
  const price = String(value)
  return price.includes('.') ? price.replace(/\.?0+$/, '') : price
}

function selectCategory(id, button) {
  selectedId.value = id
  const strip = button.parentElement
  if (strip.scrollWidth <= strip.clientWidth) return
  button.scrollIntoView({
    block: 'nearest',
    inline: 'center',
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

onMounted(() => { if (!props.recommendations) return fetchGoodsList() })
</script>

<template>
  <section class="Heziyun-commodityTwo Heziyun-padding" aria-labelledby="shop-ranking-title">
    <div class="Heziyun-defaultWidth">
      <header class="Heziyun-commodity-title shop-ranking__heading">
        <h2 id="shop-ranking-title"><span>{{ settings.title || $t('index.shopRanking') }}</span></h2>
        <p>
          {{ settings.subtitle || ($t('index.shop5') + (footer?.webname || '') + $t('index.shop6')) }}
          <a :href="catalogHref()">{{ $t('index.viewAllProducts') }}</a>
        </p>
      </header>

      <div v-if="categoryData.length" class="shop-ranking__categories" role="group" :aria-label="$t('index.shopCategories')">
        <button
          v-for="category in categoryData" :key="category.id" type="button"
          class="Heziyun-itemButton" :class="{ 'Heziyun-select': category.id === activeCategoryId }"
          :aria-pressed="category.id === activeCategoryId"
          @click="selectCategory(category.id, $event.currentTarget)"
        >
          <img v-if="category.img" :src="category.img" alt="" />
          {{ category.title }}
        </button>
      </div>

      <a-spin class="shop-ranking__list" :loading="loading" :tip="$t('news.loading')">
        <ol v-if="cards.length" :key="activeCategoryId" class="shop-ranking__grid">
          <li v-for="({ item, specs }, index) in cards" :key="item.id" class="shop-card">
            <div class="shop-card__body">
              <span class="shop-card__rank">{{ recommendations && item.badge || 'TOP' + (index + 1) }}</span>
              <h3 :title="item.title">{{ item.title }}</h3>
              <p class="shop-card__summary" :title="item.tips">{{ item.tips }}</p>
              <p v-if="recommendations && item.plan" class="shop-card__summary" :title="item.plan">{{ item.plan }}</p>
              <dl v-if="specs.length" class="shop-card__specs">
                <div v-for="(spec, i) in specs" :key="i">
                  <dt>{{ spec.label }}</dt>
                  <dd>{{ spec.value }}</dd>
                </div>
              </dl>
              <div v-if="item.money != null && item.money !== ''" class="shop-card__price">
                <span class="shop-card__currency">{{ recommendations ? item.currency : '¥' }}</span>
                <strong>{{ formatPrice(item.money) }}</strong>
                <span v-if="!recommendations || item.cycle" class="shop-card__period">/{{ recommendations ? item.cycle : $t('index.month') }}</span>
                <span v-if="item.discount && Number(item.discount) !== 0" class="shop-card__discount">{{ item.discount }}</span>
              </div>
            </div>
            <div class="shop-card__actions">
              <a href="/goodsList.html">{{ $t('index.bannerButton') }}</a>
              <a v-if="!recommendations || item.url" :href="item.url || undefined">{{ recommendations && item.button || $t(recommendations && item.info ? 'index.goImmediately' : 'index.buyNow') }}</a>
            </div>
          </li>
        </ol>
        <div v-else-if="!loading" class="Heziyun-noDataAvailable">
          <img src="@/static/img/index/wuData.png" alt="" />
          <span>{{ $t('index.noDataAvailable') }}</span>
        </div>
      </a-spin>
    </div>
  </section>
</template>

<style scoped>
.Heziyun-commodityTwo {
  --shop-ink: #181c22;
  --shop-muted: #5c6067;
  --shop-price: #df262b;
  --shop-blue: #1e64ea;
  --shop-gap: 1rem;
  color: var(--shop-ink);
  background: #fff;
}
.shop-ranking__heading h2 { font: inherit; }
.shop-ranking__heading p { margin-bottom: 1.25rem; }
.shop-ranking__categories {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 1.5rem;
  margin-bottom: var(--shop-gap);
  border-bottom: 1px solid var(--hz-border, #dce4ee);
}
.Heziyun-itemButton {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: .45em;
  padding: .65em .5em;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--shop-ink);
  font: 400 clamp(14px, .9rem, 16px)/1.5 '思源黑', sans-serif;
  cursor: pointer;
}
.Heziyun-itemButton img { width: 1.6em; height: 1.2em; object-fit: contain; }
.Heziyun-itemButton:hover, .Heziyun-itemButton.Heziyun-select { color: var(--hz-primary, #0052d9); }
.Heziyun-itemButton::after {
  content: '';
  position: absolute;
  inset: auto 0 -2px;
  height: 2px;
  background: var(--hz-primary, #0052d9);
  transform: scaleX(0);
  transform-origin: right;
}
.Heziyun-select ~ .Heziyun-itemButton::after { transform-origin: left; }
.Heziyun-itemButton.Heziyun-select::after { transform: scaleX(1); }
.shop-ranking__list { display: block; width: 100%; min-height: 180px; }
.shop-ranking__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--shop-gap);
  list-style: none;
  font-size: max(12px, .8rem);
  line-height: 1.5;
}
.shop-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--hz-surface, #fff);
  box-shadow: 0 6px 18px rgb(42 75 113 / 6%);
}
.shop-card__body {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: var(--shop-gap) var(--shop-gap) 0;
}
.shop-card__body::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 0 0 auto;
  height: 7em;
  background: url('@/static/img/elasticCloud/itemProgramme4.png') right 1em top .2em / auto 96% no-repeat,
              url('@/static/img/index/compressed-background.webp') left center / 145% auto no-repeat;
  background-blend-mode: multiply;
  -webkit-mask-image: linear-gradient(#000 15%, transparent);
  mask-image: linear-gradient(#000 15%, transparent);
}
.shop-card__rank {
  align-self: flex-start;
  padding: 0 .62em 0 .35em;
  color: white;
  background: #3674f7;
  border-radius: 0 .85em .85em 0;
  font: 700 .95em/1.5 Arial, sans-serif;
}
.shop-card:nth-child(-n+3) .shop-card__rank { background: #ee3b43; }
.shop-card h3, .shop-card__summary {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.shop-card h3 { margin-top: .6em; font-size: 1.25em; font-weight: 500; line-height: 1.4; }
.shop-card__summary { margin-top: .25em; height: 1.5em; font-size: max(12px, .875em); color: var(--shop-muted); }
.shop-card__specs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--spec-min, 4.25em)), 1fr));
  margin-top: 1em;
  padding: 0 .65em;
  gap: .6em;
  overflow-wrap: anywhere;
}
.shop-card__specs:has(> :nth-child(5)) { --spec-min: 5.4em; }
.shop-card__specs dt { color: var(--shop-muted); font-size: max(12px, .9375em); }
.shop-card__specs dd { margin: .15em 0 0; font-weight: 500; }
.shop-card__price {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin: auto 0 1em;
  padding-top: 1em;
  color: var(--shop-price);
}
.shop-card__currency { font-weight: 600; margin-right: .08em; }
.shop-card__price strong { font: 700 1.5em/1.2 Arial, sans-serif; overflow-wrap: anywhere; }
.shop-card__period { color: var(--shop-muted); margin-left: .35em; }
.shop-card__discount {
  margin-left: 1.1em;
  padding: .1em .5em;
  border: 1px solid currentColor;
  font-size: max(12px, .875em);
  overflow-wrap: anywhere;
}
.shop-card__actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.shop-card__actions a {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: max(30px, 2.1rem);
  color: var(--hz-primary, #0052d9);
}
.shop-card__actions a:last-child { color: #fff; background: var(--shop-blue); }
.shop-card__actions a[href]:first-child:hover { background: var(--hz-soft, #edf4ff); }
.shop-card__actions a[href]:last-child:hover { background: #104ed2; }
.Heziyun-commodityTwo a:focus-visible, .Heziyun-itemButton:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
.shop-card__actions a:not([href]) { cursor: default; opacity: .6; }
.Heziyun-noDataAvailable { display: grid; justify-items: center; gap: 12px; color: var(--shop-muted); }
.Heziyun-noDataAvailable img { width: 132px; }
@keyframes shop-results-in {
  from { opacity: .2; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: no-preference) {
  .Heziyun-itemButton { transition: color .18s ease; }
  .Heziyun-itemButton::after { transition: transform .22s ease-out; }
  .shop-ranking__grid, .Heziyun-noDataAvailable {
    animation: shop-results-in .26s cubic-bezier(.22, 1, .36, 1);
  }
  .shop-card__actions a[href] { transition: background-color .18s ease, transform .12s ease; }
  .shop-card__actions a[href]:active { transform: scale(.97); }
}
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .shop-card { transition: transform .2s ease, box-shadow .2s ease; }
  .shop-card:hover { transform: translateY(-3px); box-shadow: 0 10px 22px rgb(42 75 113 / 12%); }
}
html[data-theme='dark'] .Heziyun-commodityTwo {
  --shop-ink: var(--hz-text);
  --shop-muted: var(--hz-muted);
  --shop-price: #ff7277;
}
html[data-theme='dark'] .shop-card__body::before { opacity: .12; }
@media (max-width: 1199px) {
  .shop-ranking__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 1023px) {
  .shop-ranking__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 768px) {
  .Heziyun-commodityTwo { --shop-gap: clamp(12px, 3vw, 16px); }
  .shop-ranking__heading h2 span { font-size: clamp(18px, 5vw, 24px); }
  .shop-ranking__heading p { margin-bottom: 3vw; }
  .shop-ranking__categories { flex-wrap: nowrap; overflow-x: auto; gap: 3vw; scrollbar-width: none; }
  .shop-ranking__categories::-webkit-scrollbar { display: none; }
  .Heziyun-itemButton { flex: none; min-height: 44px; white-space: nowrap; }
  .shop-ranking__heading p, .shop-ranking__grid { font-size: clamp(13px, 3.5vw, 15px); }
}
@media (max-width: 660px) {
  .shop-ranking__grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
