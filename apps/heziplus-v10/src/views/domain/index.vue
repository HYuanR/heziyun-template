<script setup>
import '@/static/css/import.css'
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { siteContext, useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { availableSuffixes, suffixKey } from '@/site-content/commerce/model.js'
import { useCommerceWords } from '@/site-content/commerce/words.js'
import { parseHeziyunData } from '@/utils/heziyunData' // 解析数据
import { migratedHref } from '@/views/clientarea/routes.js'

import axios from 'axios'
import { useI18n } from 'vue-i18n'
import { Message } from '@arco-design/web-vue';
// 引入 Swiper
import Swiper from 'swiper'
import { Grid, Pagination, Navigation } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/grid'
import 'swiper/css/navigation'
import 'swiper/css/pagination'


const { t } = useI18n()

const HeziyunData = ref(parseHeziyunData().global)

const standalone = siteContext() === 'web'
const guide = standalone ? useSiteSection('domainIntro') : ref({})
const word = useCommerceWords()
const input = ref(null)
const suffixButton = ref(null)
const dropdown = ref(null)
const carousel = ref(null)
const suffixReady = ref(false)
let userSelected = false

// 注册 Swiper 模块
Swiper.use([Grid, Pagination, Navigation])

// 响应式数据
const jwt = ref(localStorage.getItem('jwt') || null)
const defaultConfig = ref({})
const domainSuffixList = ref([])
const domain = ref({ suffix: '' })
const domainIndex = ref(0)
const enterFieldName = ref('')
const isExpand = ref(false)
const swiperInstance = shallowRef(null)

// The extension endpoint has no account-specific quote. Keep the real catalog as the price source.
const domains = computed(() => availableSuffixes(guide.value.items || domainSuffixList.value, domainSuffixList.value))
watch([domainSuffixList, guide, defaultConfig], () => {
    if (userSelected) return
    const requested = suffixKey(guide.value.defaultSuffix || defaultConfig.value.default_search_domain)
    domainIndex.value = Math.max(0, domainSuffixList.value.findIndex(row => suffixKey(row.suffix) === requested))
    domain.value = domainSuffixList.value[domainIndex.value] || { suffix: '' }
})
watch(domains, () => {
    swiperInstance.value?.destroy()
    swiperInstance.value = null
    if (domains.value.length) swiperInit()
})


const data = computed(() => ({
    footer: {
        webname: HeziyunData.value?.webname || t('domain.siteName')
    }
}))

// 生命周期
onMounted(() => {
    // 获取默认配置
    getDefaultConfig()
    // 获取域名后缀列表
    getDomainSuffixList()

})

onUnmounted(() => {
    if (swiperInstance.value) {
        swiperInstance.value.destroy()
    }
})

// 方法
const getDefaultConfig = async () => {
    try {
        const res = await axios.get('/console/v1/idcsmart_domain/config', {
            headers: { Authorization: `Bearer ${jwt.value}` }
        })

        if (res.status === 200) {
            defaultConfig.value = res.data?.data || {}
        }
    } catch (error) {
        showNotification(t('domain.notEnabled'), 'danger')
    }
}

const getDomainSuffixList = async () => {
    try {
        const res = await axios.get('/console/v1/idcsmart_domain/domain_suffix', {
            headers: { Authorization: `Bearer ${jwt.value}` }
        })

        if (res.status === 200) {
            domainSuffixList.value = Array.isArray(res.data?.data) ? res.data.data.filter(row => row?.suffix) : []
        }
    } catch (error) {
        showNotification(t('domain.notEnabled'), 'danger')
    } finally {
        suffixReady.value = true
    }
}

function closeSuffix() {
    isExpand.value = false
    suffixButton.value?.focus({ preventScroll: true })
}

async function openSuffix() {
    isExpand.value = true
    await nextTick()
    dropdown.value?.querySelector('.Heziyun-active')?.focus({ preventScroll: true })
}

// 切换域名后缀
const switchSuffix = (item, index) => {
    userSelected = true
    domain.value = item
    domainIndex.value = index
    isExpand.value = false
}

// 查询按钮
const openDomainCatalog = (params = {}) => {
    const href = migratedHref(defaultConfig.value?.domain_url)
    if (!href) return showNotification(t('domain.notEnabled'), 'danger')
    const target = new URL(href, location.origin)
    for (const [key, value] of Object.entries(params)) target.searchParams.set(key, value)
    window.open(target.href, '_blank', 'noopener')
}

const query = (name = data.value.footer.webname) => {
    if (!domain.value.suffix) {
        showNotification(t('domain.noSuffixNotice', { name }), 'danger')
        return
    }

    if (!enterFieldName.value.trim()) {
        showNotification(t('domain.enterDomainNotice', { name }), 'danger')
        return
    }

    openDomainCatalog({ domain: enterFieldName.value.trim(), suffix: domain.value.suffix })
}

// swiper初始化
const swiperInit = () => {
    nextTick(() => {
        if (swiperInstance.value || !carousel.value) return
        const layout = columns => ({
            slidesPerView: columns,
            grid: { rows: domains.value.length > columns ? 2 : 1, fill: 'row' },
            centerInsufficientSlides: domains.value.length < columns,
        })
        swiperInstance.value = new Swiper(carousel.value, {
            slidesPerView: 1,
            grid: { rows: 1, fill: 'row' },
            spaceBetween: 30,
            autoplay: false,
            pagination: {
                el: carousel.value.querySelector('.swiper-pagination'),
                clickable: true,
                dynamicBullets: true,
                dynamicMainBullets: 3,
            },
            navigation: {
                nextEl: carousel.value.querySelector('.swiper-button-next'),
                prevEl: carousel.value.querySelector('.swiper-button-prev'),
            },
            breakpoints: { 768: layout(2), 1024: layout(3), 1200: layout(4) },
        })
    })
}

function chooseSuffix(item) {
    const index = domainSuffixList.value.findIndex(row => row.suffix === item.suffix)
    if (index < 0) return
    switchSuffix(domainSuffixList.value[index], index)
    const value = enterFieldName.value.trim()
    if (!value) return input.value?.focus()
    const name = value.replace(/^https?:\/\//i, '').split(/[./]/)[0]
    if (!name) return input.value?.focus()
    openDomainCatalog({ domain: name, suffix: item.suffix })
}

// 修改后（使用 Arco Design 的 Message 组件）
const showNotification = (message, type = 'info') => {
    const typeMap = {
        info: 'info',
        success: 'success',
        warning: 'warning',
        error: 'error',
        danger: 'error' // 将 danger 映射为 error 类型
    }

    Message[typeMap[type] || 'info']({
        content: message,
        duration: 3000
    })
}
</script>

<template>

    <!-- banner图 -->
    <div class="Heziyun-banners">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-banner-title">
                <span>{{ HeziyunData?.webname }} · {{ guide.title || t('domain.bannerTitle') }}</span>
                <p>{{ guide.description || t('domain.bannerDesc') }}</p>
            </div>

            <!-- 域名搜索 -->
            <div class="Heziyun-domainSearch" @keydown.esc="isExpand && closeSuffix()"
                @focusout="!$event.currentTarget.contains($event.relatedTarget) && (isExpand = false)">
                <div class="Heziyun-search">
                    <input ref="input" type="text" :aria-label="t('domain.searchPlaceholder')" :placeholder="guide.placeholder || t('domain.searchPlaceholder')" v-model="enterFieldName"
                        @keyup.enter="query(data.footer.webname)">
                    <button ref="suffixButton" type="button" class="Heziyun-itemSelect" :disabled="!domainSuffixList.length"
                        :aria-expanded="isExpand" aria-controls="domain-suffixes" :title="domain.suffix || t('domain.noSuffix')"
                        @click="isExpand = !isExpand" @keydown.down.prevent="openSuffix">
                        <span>{{ domain.suffix || t('domain.noSuffix') }}</span>
                        <svg viewBox="0 0 1537 1024" width="8" height="8">
                            <path
                                d="M1535.2 86.7c0 17 0 34.1-17 51.1L836.6 955.8c-17 17-34 34-68 34s-51-17-68-34L18.6 137.9C-15.5 103.8 1.5 52.7 35.6 18.6c34-34 85-17 119 17l613.5 732.8L1381.9 35.6c34-34 85-34 119-17 17 17 34 34 34 68.1z"
                                fill="currentColor" />
                        </svg>
                    </button>
                    <button type="button" class="domain-query" :disabled="!domain.suffix" @click="query(data.footer.webname)">{{ t('domain.searchButton') }}</button>
                </div>
                <!-- 域名后缀选择 -->
                <transition name="suffix">
                    <div ref="dropdown" id="domain-suffixes" class="Heziyun-suffix" v-if="isExpand">
                        <div class="Heziyun-listWithin">
                            <button type="button" class="Heziyun-item" v-for="(item, index) in domainSuffixList" :key="item.suffix" :aria-pressed="domainIndex === index"
                                @click="switchSuffix(item, index); closeSuffix()" :class="{ 'Heziyun-active': domainIndex === index }">
                                {{ item.suffix }}
                            </button>
                        </div>
                    </div>
                </transition>
            </div>
        </div>
    </div>

    <!-- 产品价格 -->
    <p v-if="suffixReady && !domainSuffixList.length" class="domain-unavailable" role="status">
        {{ guide.empty || word.noSuffix }}
        <a v-if="safeSiteUrl(guide.helpUrl)" :href="safeSiteUrl(guide.helpUrl)">{{ word.help }}</a>
    </p>
    <div v-if="domains.length" class="Heziyun-productPrice Heziyun-padding">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-commodity-title">
                <span>{{ guide.recommendTitle || t('domain.priceTitle') }}</span>
                <p>{{ guide.recommendDescription || t('domain.priceDesc') }}</p>
            </div>

            <!-- 域名搜索 -->
            <div class="Heziyun-domainSearch">
                <div ref="carousel" class="swiper mySwiper">
                    <div class="swiper-wrapper">
                        <div class="swiper-slide" v-for="item in domains" :key="item.suffix">
                            <div class="Heziyun-recommend" v-if="item.tag" :title="item.tag">{{ item.tag }}</div>
                            <div class="Heziyun-title" :title="item.suffix">.{{ suffixKey(item.suffix) }}</div>
                            <p v-if="item.reason" :title="item.reason">{{ item.reason }}</p>
                            <button type="button" :aria-label="word.price + ' ' + item.suffix" @click="chooseSuffix(item)">{{ word.price }}</button>
                        </div>
                    </div>
                    <!-- 分页器 -->
                    <div class="swiper-pagination"></div>
                    <!-- 导航按钮 -->
                    <div class="swiper-button-next"></div>
                    <div class="swiper-button-prev"></div>
                </div>
            </div>
        </div>
    </div>

</template>

<style>
@import "@/static/font/font.css";

body {
    background-color: #f5f7fc;
}

</style>

<style lang="less" scoped>
@font-face {
    font-family: "DINProM";
    src: url('../../static/font/file/DINPro-Medium.woff');
}

.domain-unavailable { text-align:center; padding:32px 16px; overflow-wrap:anywhere; font-size:15px }
.domain-unavailable a { margin-inline-start:8px; color:var(--color-link,#0052d9) }

.Heziyun-banners, .Heziyun-productPrice {
    font-size: clamp(14px, .8rem, 16px);
    overflow-wrap: anywhere;

    button { cursor:pointer; font:inherit; }
    button:disabled { cursor:default; }
    button:focus-visible { outline:2px solid #005eff; outline-offset:-3px; }
    .Heziyun-defaultWidth {
        height: auto;
        @media (min-width:769px) { max-width:calc(100% - 64px); }
    }
}

.Heziyun-banners {
    background: url("../../static/img/domain/banner.webp") no-repeat center;
    background-size: 100% 100%;
    position: relative;
    display:flex;
    align-items:center;
    margin-top: 3.6rem;
    padding: 32px 0;
    height: auto;
    min-height: max(300px,25rem);

    .Heziyun-defaultWidth {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: clamp(18px, 2rem, 36px);
    }

    .Heziyun-banner-title {
        align-items:center;
        text-align:center;
        gap: 8px;
        max-width:100%;
        span { color:#222; font-size:clamp(22px,3vw,36px); line-height:1.35; text-wrap:balance; }
        p { color:#222; font-size:inherit; width:min(100%,max(480px,30rem)); text-wrap:pretty; }
    }

    .Heziyun-domainSearch {
        position:relative;
        width:min(100%,max(580px,42rem));
        --query-width: clamp(90px,7rem,128px);
    }

    .Heziyun-search {
        display:flex;
        align-items:center;
        background-color:#fff;
        height:clamp(46px,2.8rem,54px);
        border-radius:5px;
        overflow:hidden;
        border:1px solid transparent;

        &:hover, &:focus-within { border-color:rgb(36,104,242) }
        input {
            flex:1 1 0;
            min-width:0;
            height:100%;
            padding:0 clamp(8px,1vw,16px);
            text-overflow:ellipsis;
            font:inherit;
        }
        .Heziyun-itemSelect {
            padding:0 10px;
            flex:0 0 clamp(90px,6rem,128px);
            min-width:0;
            height:100%;
            position:relative;
            display:flex;
            align-items:center;
            justify-content:center;
            gap:6px;
            background:#fff;
            color:#222;

            span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
            svg { width:8px; height:8px; flex:none; margin-top:2px; }
            &::before {
                content:'';
                position:absolute;
                left:0;
                top:30%;
                width:1px;
                height:40%;
                background-color:#999;
            }
        }
        .domain-query {
            flex:0 0 var(--query-width);
            color:#fff;
            height:100%;
            background-color:rgb(36,104,242);
            &:hover:not(:disabled) { background-color:rgb(88 139 242); }
            &:focus-visible { outline-color:white; }
            &:disabled { opacity:.65; }
        }
    }

    .suffix-enter-from, .suffix-leave-to { max-height:0 !important; }
    .suffix-enter-active, .suffix-leave-active { transition:max-height .5s ease; }

    .Heziyun-suffix {
        position:absolute;
        top:calc(100% + 2px);
        left:0;
        width:calc(100% - var(--query-width));
        background:#fff;
        border-radius:5px;
        max-height:260px;
        overflow:hidden;
        box-shadow:0 8px 22px rgba(5,17,71,.08);

        .Heziyun-listWithin {
            padding:12px;
            display:grid;
            grid-template-columns:repeat(auto-fill,minmax(88px,1fr));
            gap:8px;
            overflow-y:auto;
            max-height:260px;
            scrollbar-width:thin;
            scrollbar-color:#ccc #fff;
        }

        .Heziyun-item {
            background:#f1f2f5;
            padding:4px;
            min-height:36px;
            overflow-wrap:anywhere;
            border-radius:2px;
            border:1px solid transparent;
            &:hover { background-color:#e3e6eb; }
            &.Heziyun-active { border-color:#005eff; background-color:#e6f3ff; }
        }
    }
}

.Heziyun-productPrice {
    .Heziyun-commodity-title {
        span { font-size:clamp(20px,1.8rem,34px); }
        p { font-size:inherit; margin:clamp(10px,1rem,18px) 0 clamp(12px,2rem,36px); text-wrap:balance; }
    }

    .mySwiper {
        padding:20px 0 30px;
        &:hover, &:focus-within {
            .swiper-button-prev { left:1%; }
            .swiper-button-next { right:1%; }
        }
        &:has(.swiper-pagination-lock) { padding-bottom:12px; }
        .swiper-wrapper { row-gap:30px; }
        .swiper-pagination { white-space:nowrap; line-height:20px; bottom:0; }
        :deep(.swiper-pagination-bullet) { width:25px; height:4px; border-radius:0; vertical-align:middle; }
        :deep(.swiper-navigation-icon) { width:35%; }
    }

    .swiper-slide {
        // Swiper's grid sets a percentage height on each slide, but this carousel has no fixed parent height.
        height:214px !important;
        margin-top:0 !important;
        border:1px solid #e1e6f0;
        padding:20px;
        transition:all .3s;
        display:flex;
        flex-direction:column;
        align-items:stretch;
        gap:10px;
        position:relative;

        &:hover, &:focus-within {
            transform:translateY(-10px);
            box-shadow:2px 10px 20px 5px rgba(5,17,71,.07);
            button { opacity:1; }
        }
        .Heziyun-recommend {
            background:url('../../static/img/domain/hotSeller2.png') no-repeat center;
            background-size:100% 100%;
            min-width:44px;
            max-width:40%;
            padding-inline:6px;
            white-space:nowrap;
            overflow:hidden;
            text-overflow:ellipsis;
            height:44px;
            position:absolute;
            top:-8px;
            right:20px;
            font-size:14px;
            color:#fff;
            line-height:32px;
            text-align:center;
        }
        .Heziyun-recommend + .Heziyun-title { padding-right:38%; }
        .Heziyun-title {
            color:#040F43;
            font:38px/1.2 "DINProM",sans-serif;
            white-space:nowrap;
            overflow:hidden;
            text-overflow:ellipsis;
        }
        p {
            line-height:1.5;
            display:-webkit-box;
            -webkit-box-orient:vertical;
            -webkit-line-clamp:3;
            overflow:hidden;
        }
        button {
            margin-top:auto;
            flex:none;
            background-color:#0056ff;
            color:#fff;
            opacity:0;
            height:44px;
            font-size:14.5px;
            transition:none;
            &:hover { background-color:#4080ff; }
            &:focus-visible { outline-color:#fff; }
        }
    }

    .swiper-button-next, .swiper-button-prev {
        width:35px;
        height:60px;
        color:#fff;
        font-size:13px;
        background-color:#3464ff;
        opacity:.4;
        border-radius:3px;
        cursor:pointer;
        transition:all .3s ease;
        &:hover { opacity:.8; }
        &::after { font-size:20px; font-weight:600; }
    }
    .swiper-button-next { right:-6%; }
    .swiper-button-prev { left:-6%; }
}

@media (max-width:768px) {
    .Heziyun-banners {
        margin-top:15vw;
        min-height:clamp(250px,70vw,360px);
        .Heziyun-domainSearch { --query-width:clamp(72px,22vw,110px); }
        .Heziyun-banner-title span { font-size:clamp(19px,5vw,30px); }
        .Heziyun-search .Heziyun-itemSelect { flex-basis:clamp(80px,23vw,108px); padding-inline:6px; gap:4px; }
        .Heziyun-suffix { width:100%; }
    }
}

@media (max-width:380px) {
    .Heziyun-productPrice .mySwiper :deep(.swiper-pagination-bullet) { width:14px; }
}

@media (hover:none), (pointer:coarse), (max-width:768px) {
    .Heziyun-banners .Heziyun-suffix .Heziyun-item { min-height:44px; }
    .Heziyun-productPrice {
        .mySwiper {
            padding-bottom:56px;
            .swiper-pagination { bottom:12px; }
            .swiper-button-next, .swiper-button-prev {
                top:auto;
                bottom:0;
                margin:0;
                width:44px;
                height:44px;
                transform:none;
            }
            .swiper-button-next { right:1%; }
            .swiper-button-prev { left:1%; }
        }
        .swiper-slide {
            button { opacity:1; }
            &:hover, &:focus-within { transform:none; }
        }
    }
}
</style>
