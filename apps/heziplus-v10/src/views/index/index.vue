<script setup>
import 'swiper/css'
import 'swiper/css/effect-fade'
import 'swiper/css/pagination'
import { onBeforeUnmount, ref } from 'vue'
import '@/static/css/import.css'
import '@/components/index/banner-frame.css'
import HomeSection from './HomeSection.vue'
import { readPageData } from '@/utils/heziyunData'

import { useHomeContent } from '@/site-content/useHomeContent'

const original = readPageData() || {}
function readBanners() {
  const payload = document.getElementById('hezi-home-banners')
  if (payload) {
    try {
      const slides = JSON.parse(payload.textContent)
      if (Array.isArray(slides)) return slides
    } catch {
      // The development data and older templates still provide the legacy array.
    }
  }
  return Array.isArray(original.banner) ? original.banner : []
}
const { config, banners, data, active } = useHomeContent(original, readBanners())
const loadRecommendations = () => import('@/site-content/HomeRecommendations.vue')
const theme = original.theme || {}
const show = (key, value = '1') => String(theme[key] || '') === value

const variants = {
  banner: {
    1: () => import('@/components/index/HzBanner.vue'),
    2: () => import('@/components/index/HzBannerTwo.vue'),
  },
  block: {
    1: () => import('@/components/index/quickBlock.vue'),
    2: () => import('@/components/index/quickBlockTwo.vue'),
    3: () => import('@/components/index/quickBlockThree.vue'),
  },
  shop: {
    1: () => import('@/components/index/shopList.vue'),
    2: () => import('@/components/index/shopListTow.vue'),
  },
  selectMy: {
    1: () => import('@/components/index/choice.vue'),
    2: () => import('@/components/index/choiceTwo.vue'),
  },
  cooperation: {
    1: () => import('@/components/index/cooperativePartner.vue'),
    2: () => import('@/components/index/cooperativePartnerTwo.vue'),
  },
  foundation: {
    1: () => import('@/components/index/build.vue'),
    2: () => import('@/components/index/buildTwo.vue'),
  },
  news: {
    1: () => import('@/components/index/news.vue'),
    2: () => import('@/components/index/newsTow.vue'),
  },
}
function selectedVariant(section) {
  const key = String(theme[section] || '')
  const choices = variants[section]
  return Object.prototype.hasOwnProperty.call(choices, key) ? choices[key] : null
}

const banner = selectedVariant('banner')
const shortcuts = selectedVariant('block')
const products = selectedVariant('shop')
const advantages = selectedVariant('selectMy')
const partners = selectedVariant('cooperation')
const infrastructure = selectedVariant('foundation')
const news = selectedVariant('news')
const bannerTwo = show('banner', '2')
const bannerLayout = ref(null)
let shortcutObserver

function measureWrappedShortcuts() {
  if (!bannerTwo || !show('block', '1')) return
  shortcutObserver?.disconnect()
  const layout = bannerLayout.value
  const links = layout?.querySelector('.Heziyun-quick')
  if (!links?.childElementCount) return

  const updateClearance = () => {
    const height = Math.ceil(links.getBoundingClientRect().height)
    layout.style.setProperty('--home-banner-shortcut-overlay', `${height}px`)
  }

  updateClearance()
  if (typeof ResizeObserver !== 'undefined') {
    shortcutObserver = new ResizeObserver(updateClearance)
    shortcutObserver.observe(links)
  }
}

onBeforeUnmount(() => shortcutObserver?.disconnect())

const loadCloudMarket = () => import('@/components/index/cloudMarket.vue')
const loadSolutions = () => import('@/components/index/solution.vue')
const loadFooterCard = () => import('@/components/main/card/footerCard.vue')
</script>

<template>
  <section v-if="(banner && banners.length) || (shortcuts && data.block.length)" class="creative-fullpage--slider"
    :class="{ 'standalone-shortcuts': !banner || !banners.length }">
    <div ref="bannerLayout" class="banner-horizental home-banner-frame" :class="{
      'banner-layout-two': bannerTwo,
      'banner-shortcuts-tall': data.block?.length && show('block', '1'),
      'banner-shortcuts-raised': data.block?.length && show('block', '2'),
      'banner-shortcuts': data.block?.length && show('block', '3'),
    }">
      <HomeSection
        v-if="banner && banners.length"
        :load="banner"
        height="var(--home-banner-height)"
        mobile-height="var(--home-banner-height)"
        eager
        :banner="banners"
      />

      <HomeSection
        v-if="shortcuts && data.block.length"
        :key="data.block.map(x => x.id).join(',')"
        :load="shortcuts"
        height="0px"
        mobile-height="120px"
        eager
        :quick="data.block"
        @ready="measureWrappedShortcuts"
      />
    </div>
  </section>

  <HomeSection v-if="products && !config.homeGoods.hidden && config.homeGoods.custom" :load="loadRecommendations"
    height="540px" mobile-height="580px" eager :settings="config.homeGoods" :campaigns="active" :load-shop="products" :footer="data.global" />
  <HomeSection v-else-if="products && !config.homeGoods.hidden" :load="products" height="540px" mobile-height="580px" eager
    :category-data="data.shopType" :footer="data.global" :settings="config.homeGoods" />

  <HomeSection v-if="show('cloudshop') && !config.homeCloud.hidden && ((!config.homeCloud.custom && !config.homeCloud.appRules?.length) || data.cloud_app.length)" :settings="config.homeCloud" :load="loadCloudMarket" height="500px" mobile-height="690px"
    :cloud_app="data.cloud_app" :footer="data.global" />

  <HomeSection v-if="show('scheme') && !config.homeSolutions.hidden" :settings="config.homeSolutions" :load="loadSolutions" height="720px" mobile-height="730px" />

  <HomeSection v-if="advantages && !config.homeAdvantages.hidden" :load="advantages" height="560px" mobile-height="1180px" />

  <HomeSection v-if="partners && !config.homePartners.hidden && (config.homePartners.custom || data.cooperate.length)" :load="partners" height="350px" mobile-height="270px"
    :partner="data.cooperate" :footer="data.global" />

  <HomeSection v-if="infrastructure && !config.homeMap.hidden" :load="infrastructure" height="720px" mobile-height="610px"
    :maps="data.map" :common="data.global" />

  <HomeSection v-if="news" :load="news" height="950px" mobile-height="800px" />

  <HomeSection v-if="show('footerCart') && !config.homeCard.hidden" :key="data.global.card_img" :load="loadFooterCard" height="190px" mobile-height="100px"
    :footer="data.global" />
</template>
<style>
@import "@/static/css/color.css";
@import "@/static/font/font.css";

</style>

<style lang="less" scoped>
.creative-fullpage--slider {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  width: 100%;
  background-color: #fff;
  clip-path: none !important;
}

.creative-fullpage--slider > .banner-horizental {
  height: var(--home-banner-height);
}

.creative-fullpage--slider.standalone-shortcuts {
  padding-top: var(--home-banner-header-overlay, 4rem);
  > .banner-horizental, :deep(.Heziyun-blockBackground) {
    height: auto !important;
    min-height: 0;
    margin: 0;
  }
  :deep(.Heziyun-quick), :deep(.Heziyun-quick2), :deep(.Heziyun-quick3) {
    position: relative;
    inset: auto;
    transform: none;
    height: auto;
    padding-block: 12px;
  }
}

.banner-layout-two {
  --home-banner-header-overlay: 3.6rem;
}

.banner-shortcuts-tall {
  --home-banner-shortcut-overlay: 7.5rem;
}

.banner-shortcuts-raised {
  --home-banner-shortcut-overlay: 3rem;
}

.banner-shortcuts {
  --home-banner-shortcut-overlay: 6rem;
}

:deep(.swiper-wrapper .arco-spin) {
  height: 100%;
}

:deep(.arco-image-error) {
  background-color: transparent;
}

.error-state {
  h3 {
    color: #ef4444;
    margin-bottom: 10px;
  }

  button {
    margin-top: 15px;
    padding: 8px 24px;
    background-color: #3b82f6;
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;

    &:hover {
      background-color: #2563eb;
    }
  }
}

body {
  background-color: #f3f5f8 !important;
}

@keyframes gradientAnimation {
  0% {
    background-position: 0% 0%;
  }

  50% {
    background-position: 100% 100%;
  }

  100% {
    background-position: 0% 0%;
  }
}

/* 确保组件容器正确渲染 */
section,
div {
  opacity: 1;
  transition: opacity 0.3s ease;
}

@media (max-width: 768px) {
  .creative-fullpage--slider > .banner-horizental {
    height: auto;
    padding-top: var(--home-banner-mobile-offset);
  }

  :deep(.arco-btn-icon) {
    margin-right: 0 !important;
  }

  :deep(.arco-btn-size-medium) {
    padding: 0 5px;
    margin-right: 10px;
  }
}
</style>
