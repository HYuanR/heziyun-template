<script setup>
import { computed } from 'vue'
import { useNewsFeed } from '@/site-content/marketing/useNewsFeed.js'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()

const props = defineProps({
    webName: {
        type: String,
        default: ''
    },
    title: {
        type: String,
        default: ''
    }
})

const tabs = computed(() => [
    { id: 2, name: t('index.new5') },
    { id: 1, name: t('index.new4') }
])

const { activeTabId, displayedTabId, newsLists, isLoading, fetchNews } = useNewsFeed({
    limit: 7, timeout: 8000, keepPrevious: true,
})

const featuredNews = computed(() => newsLists.value[0] || null)
const cardNews = computed(() => newsLists.value.slice(1, 7))
const isInitialLoading = computed(() => isLoading.value && !featuredNews.value)
const isSwitching = computed(() => isLoading.value && Boolean(featuredNews.value))
const contentRenderKey = computed(() => `${displayedTabId.value}-${featuredNews.value?.id || 'empty'}`)

const viewAllLink = computed(() => `/new_Smell.html?Class=${activeTabId.value}`)

const parseDate = (timestamp) => {
    if (!timestamp) return null

    let date

    if (typeof timestamp === 'string') {
        const numeric = Number(timestamp)
        date = Number.isNaN(numeric)
            ? new Date(timestamp.replace(/-/g, '/'))
            : new Date(numeric < 10000000000 ? numeric * 1000 : numeric)
    } else {
        date = new Date(timestamp < 10000000000 ? timestamp * 1000 : timestamp)
    }

    return Number.isNaN(date.getTime()) ? null : date
}

const formatDate = (timestamp) => {
    const date = parseDate(timestamp)
    if (!date) return '--'

    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
}

const formatFeaturedDate = (timestamp) => {
    const date = parseDate(timestamp)

    if (!date) {
        return {
            month: '--',
            day: '--',
            year: '----',
            weekday: '--'
        }
    }

    return {
        month: String(date.getMonth() + 1).padStart(2, '0'),
        day: String(date.getDate()).padStart(2, '0'),
        year: String(date.getFullYear()),
        weekday: date.toLocaleDateString(locale.value, { weekday: 'long' })
    }
}

const featuredDate = computed(() => formatFeaturedDate(featuredNews.value?.create_time))

const stripHtml = (value = '') => {
    return String(value)
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;|&ensp;|&emsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\s+/g, ' ')
        .trim()
}

const getSummary = (item, maxLength = 92) => {
    if (!item) return ''

    const raw =
        item.description ||
        item.summary ||
        item.abstract ||
        item.intro ||
        item.seo_description ||
        item.content ||
        ''

    const text = stripHtml(raw)
    return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text
}

function handleTabChange(id) {
    if (activeTabId.value !== id) fetchNews(id)
}

const navigateToDetail = (id) => {
    if (!id || isSwitching.value) return

    const route = displayedTabId.value === 1
        ? `/news/${id}.html`
        : `/announcement/${id}.html`

    window.open(route, '_blank')
}
</script>

<template>
    <section class="news-showcase">
        <div class="news-showcase__shell Heziyun-defaultWidth">
            <!-- 背景装饰全部使用 SVG，不依赖任何图片文件 -->
            <svg class="news-showcase__background" viewBox="0 0 1600 900" fill="none" aria-hidden="true">
                <defs>
                    <linearGradient id="backgroundCloud" x1="0" y1="0" x2="1" y2="1">
                        <stop stop-color="#FFFFFF" stop-opacity=".76" />
                        <stop offset="1" stop-color="#FFFFFF" stop-opacity=".08" />
                    </linearGradient>
                    <radialGradient id="backgroundGlow">
                        <stop stop-color="#FFFFFF" stop-opacity=".6" />
                        <stop offset="1" stop-color="#FFFFFF" stop-opacity="0" />
                    </radialGradient>
                    <filter id="cloudBlur" x="-40%" y="-40%" width="180%" height="180%">
                        <feGaussianBlur stdDeviation="8" />
                    </filter>
                </defs>

                <g opacity=".76" filter="url(#cloudBlur)">
                    <path d="M-26 348c0-25 20-45 45-45 6 0 12 1 18 4 8-23 30-39 56-39 31 0 57 22 62 51 4-1 8-2 13-2 25 0 45 20 45 45s-20 45-45 45H18c-24 0-44-19-44-43 0-6 1-11 3-16Z" fill="url(#backgroundCloud)" />
                    <path d="M1435 352c0-23 19-42 42-42 6 0 12 1 17 4 8-22 29-37 54-37 29 0 53 20 59 47 4-1 8-2 12-2 23 0 42 19 42 42s-19 42-42 42h-142c-23 0-42-18-42-41 0-5 1-10 3-15Z" fill="url(#backgroundCloud)" />
                </g>

                <circle cx="128" cy="122" r="88" fill="url(#backgroundGlow)" opacity=".12" />
                <circle cx="1480" cy="120" r="120" fill="url(#backgroundGlow)" opacity=".1" />
                <circle cx="1324" cy="270" r="4" fill="#fff" opacity=".42" />
                <circle cx="1390" cy="226" r="2.5" fill="#fff" opacity=".52" />
                <circle cx="211" cy="242" r="3" fill="#fff" opacity=".36" />
            </svg>

            <header class="news-showcase__header">
                <div class="news-showcase__heading">
                    <span class="news-showcase__eyebrow">{{ $t('index.newsEyebrow') }}</span>
                    <h2>{{ title || $t('index.new1') }}</h2>
                </div>

                <div class="news-showcase__tabs" role="tablist" :aria-label="$t('index.newsCategories')">
                    <button
                        v-for="item in tabs"
                        :key="item.id"
                        type="button"
                        class="news-showcase__tab"
                        :class="{ 'is-active': activeTabId === item.id }"
                        :aria-selected="activeTabId === item.id"
                        :disabled="isLoading"
                        @click="handleTabChange(item.id)"
                    >
                        {{ item.name }}
                    </button>
                </div>
            </header>

            <div
                class="news-showcase__body"
                :class="{ 'is-switching': isSwitching }"
                :aria-busy="isLoading"
            >
                <Transition name="news-fade" mode="out-in">
                    <div v-if="isInitialLoading" key="loading" class="news-loading" :aria-label="$t('news.loading')">
                        <div class="news-loading__featured"></div>
                        <div class="news-loading__grid">
                            <div v-for="index in 6" :key="index" class="news-loading__item"></div>
                        </div>
                    </div>

                    <div v-else-if="featuredNews" :key="contentRenderKey" class="news-showcase__content">
                        <article class="featured-card" @click="navigateToDetail(featuredNews.id)">
                            <div class="featured-card__copy">
                                <div class="featured-card__title-row">
                                    <span class="featured-card__badge">{{ $t('index.newsPinned') }}</span>
                                    <h3>{{ featuredNews.title }}</h3>
                                </div>

                                <p v-if="getSummary(featuredNews)">{{ getSummary(featuredNews, 80) }}</p>

                                <button
                                    type="button"
                                    class="featured-card__detail"
                                    @click.stop="navigateToDetail(featuredNews.id)"
                                >
                                    {{ $t('index.bannerButton') }}
                                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                        <path d="M5 12h13M14 7l5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                                    </svg>
                                </button>
                            </div>

                            <!-- 主视觉：扩i音器、晶体、云朵、轨道均为内联 SVG -->
                            <img src="/src/static/img/new_Smell/86b53475-2e87-42a5-aabb-79ca80111b71.png" class="featured-card__art" alt="">

                            <div class="featured-card__date" :aria-label="$t('index.new3')">
                                <div class="featured-card__date-main">
                                    <span>{{ featuredDate.month }}</span>
                                    <i>/</i>
                                    <span>{{ featuredDate.day }}</span>
                                </div>
                                <div class="featured-card__date-side">
                                    <span>{{ featuredDate.year }}</span>
                                    <span>{{ featuredDate.weekday }}</span>
                                </div>
                            </div>
                        </article>

                        <div class="news-list">
                            <article
                                v-for="item in cardNews"
                                :key="item.id"
                                class="news-item"
                                tabindex="0"
                                @click="navigateToDetail(item.id)"
                                @keydown.enter="navigateToDetail(item.id)"
                            >
                                <div class="news-item__icon" aria-hidden="true">
                                    <svg viewBox="0 0 32 32" fill="none">
                                        <path d="M6.5 13.1v5.8a2.6 2.6 0 0 0 2.6 2.6h2l1.7 5.1h3.5l-1.6-5.1h1.8l9.2 4.4V6.1l-9.2 4.4H9.1a2.6 2.6 0 0 0-2.6 2.6Z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
                                        <path d="M27.7 11.7c1 1 1.6 2.4 1.6 4.3 0 1.9-.6 3.3-1.6 4.3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
                                    </svg>
                                </div>

                                <div class="news-item__content">
                                    <h3>{{ item.title }}</h3>
                                    <time>{{ formatDate(item.create_time) }}</time>
                                </div>

                                <span class="news-item__arrow" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none">
                                        <path d="M5 12h13M14 7l5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                                    </svg>
                                </span>
                            </article>
                        </div>

                        <a class="news-showcase__more" :href="viewAllLink">
                            {{ $t(activeTabId === 2 ? 'index.viewMoreAnnouncements' : 'index.new2') }}
                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M5 12h13M14 7l5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                            </svg>
                        </a>
                    </div>

                    <div v-else key="empty" class="news-empty">
                        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
                            <path d="M18 12h22l10 10v30H18V12Z" fill="#F5F8FF" stroke="#9CB9EC" stroke-width="2" />
                            <path d="M40 12v11h10" stroke="#9CB9EC" stroke-width="2" />
                            <path d="M25 31h18M25 38h14" stroke="#6D98E7" stroke-width="2" stroke-linecap="round" />
                        </svg>
                        <span>{{ $t('common.emptyContent') }}</span>
                    </div>
                </Transition>

                <Transition name="switch-fade">
                    <div v-if="isSwitching" class="news-showcase__switching" :aria-label="$t('index.switchingContent')">
                        <span></span>
                    </div>
                </Transition>
            </div>
        </div>
    </section>
</template>

<style scoped>
.news-showcase {
    --news-blue: #0b62f4;
    --news-dark: #101827;
    --news-muted: #586b89;
    --news-border: #dce5f2;
    --news-featured-height: 216px;
    --news-item-height: 92px;
    --news-ease: cubic-bezier(0.22, 1, 0.36, 1);
    position: relative;
    padding: 18px 0 28px;
    color: var(--news-dark);
    background: radial-gradient(circle at 49% 8%, rgba(94, 164, 255, 0.22), transparent 31%), linear-gradient(180deg, #0755d6 0%, #2070e9 27%, #79acf6 43%, #edf4fd 55%, #fff 72%);
}

.news-showcase *,
.news-showcase *::before,
.news-showcase *::after {
    box-sizing: border-box;
}

.news-showcase__shell {
    width: 100%;
    max-width: 80rem;
    margin: 0 auto;
    padding: 0;
    overflow: hidden;
    isolation: isolate;
}

.news-showcase__background {
    position: absolute;
    z-index: 0;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0.65;
    pointer-events: none;
}

.news-showcase__header {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 28px;
    min-height: 164px;
    padding: 26px 70px 20px;
}

.news-showcase__heading {
    min-width: 0;
    color: #fff;
}

.news-showcase__eyebrow {
    display: block;
    margin-bottom: 8px;
    font-size: 15px;
    font-weight: 400;
    line-height: 1.4;
}

.news-showcase__heading h2 {
    margin: 0;
    font-size: clamp(30px, 3vw, 40px);
    font-weight: 700;
    line-height: 1.2;
}

.news-showcase__tabs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: min(336px, 36vw);
    min-width: 266px;
    min-height: 48px;
    padding: 3px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.75);
    border-radius: 999px;
    background: #edf4ff;
}

.news-showcase__tab {
    position: relative;
    padding: 7px 12px 9px;
    border: 0;
    border-radius: 999px;
    color: #50617f;
    font: inherit;
    font-size: 15px;
    cursor: pointer;
    background: transparent;
    transition: color 0.18s ease;
}

.news-showcase__tab::after {
    position: absolute;
    bottom: 6px;
    left: 50%;
    width: 24px;
    height: 2px;
    border-radius: 999px;
    content: "";
    opacity: 0;
    background: var(--hz-primary, var(--news-blue));
    transform: translateX(-50%) scaleX(0.4);
    transition: opacity 0.25s ease, transform 0.28s var(--news-ease);
}

.news-showcase__tab:hover:not(:disabled) {
    color: var(--news-blue);
}

.news-showcase__tab:disabled {
    cursor: progress;
}

.news-showcase__tab.is-active {
    color: #075ce6;
    font-weight: 600;
    background: #fff;
    box-shadow: 0 1px 4px rgba(38, 88, 166, 0.1);
}

.news-showcase__tab.is-active::after {
    opacity: 1;
    transform: translateX(-50%) scaleX(1);
}

.news-showcase__body {
    position: relative;
    z-index: 3;
    min-height: 598px;
    margin: 0 70px 25px;
}

.news-showcase__content {
    position: relative;
}

.featured-card {
    position: relative;
    min-height: var(--news-featured-height);
    border: 1px solid var(--news-border);
    border-radius: 17px;
    cursor: pointer;
    background:
        radial-gradient(circle at 57% 18%, rgba(235, 244, 255, 0.74), transparent 26%),
        linear-gradient(100deg, #ffffff 0%, #ffffff 41%, #fafdff 64%, #ffffff 100%);
    box-shadow: 0 8px 24px rgba(32, 79, 150, 0.08);
    transition: box-shadow 0.2s ease, border-color 0.2s ease;
}

.featured-card:hover,
.featured-card:focus-within {
    border-color: rgba(65, 123, 237, 0.44);
    box-shadow: 0 10px 24px rgba(34, 82, 154, 0.12);
}

.featured-card__copy {
    position: relative;
    z-index: 4;
    display: flex;
    width: 46%;
    min-height: var(--news-featured-height);
    padding: 36px 26px 29px 34px;
    flex-direction: column;
    align-items: flex-start;
}

.featured-card__title-row {
    display: flex;
    width: 100%;
    min-width: 0;
    align-items: center;
    gap: 14px;
}

.featured-card__badge {
    flex: 0 0 auto;
    padding: 5px 9px;
    border-radius: 5px;
    color: #9d4a00;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.2;
    background: #fff1df;
}

.featured-card__title-row h3 {
    min-width: 0;
    margin: 0;
    overflow: hidden;
    color: var(--news-dark);
    font-size: clamp(20px, 1.8vw, 26px);
    font-weight: 700;
    line-height: 1.36;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color 0.25s ease;
}

.featured-card:hover .featured-card__title-row h3 {
    color: #0b5de0;
}

.featured-card__copy > p {
    max-width: 520px;
    margin: 12px 0 8px;
    display: -webkit-box;
    overflow: hidden;
    color: var(--news-muted);
    font-size: 14px;
    line-height: 1.6;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
}

.featured-card__detail {
    display: inline-flex;
    align-items: center;
    min-height: 38px;
    gap: 7px;
    margin-top: auto;
    padding: 0;
    border: 0;
    color: #095ff0;
    font: inherit;
    font-size: 15px;
    cursor: pointer;
    background: transparent;
}

.featured-card__detail svg {
    width: 20px;
    height: 20px;
    transition: transform 0.18s var(--news-ease);
}

.featured-card__detail:hover svg,
.featured-card__detail:focus svg,
.news-showcase__more:hover svg,
.news-showcase__more:focus svg {
    transform: translateX(3px);
}

.featured-card__art {
    position: absolute;
    z-index: 2;
    top: -30px;
    left: 43%;
    width: 34%;
    height: 268px;
    object-fit: contain;
    pointer-events: none;
}

.featured-card__date {
    position: absolute;
    z-index: 4;
    top: 50%;
    right: 30px;
    display: flex;
    align-items: center;
    gap: 14px;
    transform: translateY(-50%);
}

.featured-card__date-main {
    display: flex;
    align-items: baseline;
    color: #111;
    font-size: clamp(28px, 2.6vw, 38px);
    font-weight: 300;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    letter-spacing: -2px;
}

.featured-card__date-main i {
    margin: 0 6px;
    color: var(--news-muted);
    font-style: normal;
    font-size: 24px;
}

.featured-card__date-side {
    position: relative;
    display: flex;
    padding-left: 14px;
    color: var(--news-muted);
    font-size: 13px;
    line-height: 1.75;
    flex-direction: column;
}

.featured-card__date-side::before {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 1px;
    content: "";
    background: var(--hz-border, var(--news-border));
}

.news-list,
.news-loading__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 14px;
    margin-top: 18px;
}

.news-item {
    position: relative;
    display: flex;
    min-width: 0;
    min-height: var(--news-item-height);
    padding: 14px 20px 14px 24px;
    align-items: center;
    border: 1px solid var(--news-border);
    border-radius: 12px;
    cursor: pointer;
    background: rgba(255, 255, 255, 0.96);
    transition: border-color 0.18s ease, background-color 0.18s ease;
}

.news-item:hover,
.news-item:focus {
    border-color: rgba(45, 112, 244, 0.4);
    background-color: #f8f9fc;
}

.news-item__icon {
    display: grid;
    width: 52px;
    height: 52px;
    flex: 0 0 52px;
    place-items: center;
    border: 1px solid rgba(91, 139, 228, 0.17);
    border-radius: 50%;
    color: #0d63f4;
    background: #eef4ff;
}

.news-item__icon svg {
    width: 25px;
    height: 25px;
}

.news-item__content {
    min-width: 0;
    margin: 0 16px;
}

.news-item__content h3 {
    margin: 0;
    overflow: hidden;
    color: var(--news-dark);
    font-size: 16px;
    font-weight: 600;
    line-height: 1.45;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color 0.25s ease;
}

.news-item:hover .news-item__content h3,
.news-item:focus .news-item__content h3 {
    color: #0b5fe8;
}

.news-item__content time {
    display: block;
    margin-top: 5px;
    color: var(--news-muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
}

.news-item__arrow {
    display: grid;
    width: 32px;
    height: 32px;
    margin-left: auto;
    flex: 0 0 32px;
    place-items: center;
    border: 1px solid rgba(62, 119, 238, 0.3);
    border-radius: 50%;
    color: #1165f4;
    background: #fff;
    transition: border-color 0.18s ease, background-color 0.18s ease;
}

.news-item__arrow svg {
    width: 18px;
    height: 18px;
}

.news-item:hover .news-item__arrow,
.news-item:focus .news-item__arrow {
    border-color: currentColor;
    background-color: #edf4ff;
}

.news-showcase__more {
    display: flex;
    width: min(240px, 100%);
    min-height: 44px;
    margin: 20px auto 0;
    padding: 6px 12px;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border: 1px solid #0e64f3;
    border-radius: 999px;
    color: #0b60e8;
    font-size: 15px;
    text-align: center;
    text-decoration: none;
    background: rgba(255, 255, 255, 0.78);
    transition: color 0.18s ease, background-color 0.18s ease;
}

.news-showcase__more svg {
    width: 18px;
    height: 18px;
    flex: 0 0 18px;
    transition: transform 0.18s var(--news-ease);
}

.news-showcase__more:hover {
    color: #fff;
    background-color: #0b5de0;
    text-decoration: none;
}

.news-showcase__tab:focus-visible,
.featured-card__detail:focus-visible,
.news-item:focus-visible,
.news-showcase__more:focus-visible {
    outline: 2px solid var(--hz-primary, var(--news-blue));
    outline-offset: -3px;
}

.featured-card__detail:focus-visible {
    outline-offset: 2px;
}

html[data-theme='dark'] .featured-card:hover,
html[data-theme='dark'] .news-item:hover,
html[data-theme='dark'] .news-showcase__more:hover {
    border-color: var(--hz-primary) !important;
}

html[data-theme='dark'] .news-item:hover,
html[data-theme='dark'] .news-showcase__more:hover {
    background-color: var(--hz-surface-raised) !important;
}

.news-loading__featured,
.news-loading__item {
    position: relative;
    overflow: hidden;
    border: 1px solid rgba(212, 224, 242, 0.8);
    background: rgba(255, 255, 255, 0.8);
}

.news-loading__featured::after,
.news-loading__item::after {
    position: absolute;
    inset: 0;
    content: "";
    background: linear-gradient(100deg, transparent 20%, rgba(255, 255, 255, 0.82) 42%, transparent 64%);
    transform: translateX(-100%);
    animation: newsSkeleton 1.4s infinite;
}

.news-loading__featured {
    height: var(--news-featured-height);
    border-radius: 17px;
}

.news-loading__item {
    height: var(--news-item-height);
    border-radius: 12px;
}

.news-empty {
    display: flex;
    min-height: 440px;
    align-items: center;
    justify-content: center;
    gap: 15px;
    color: var(--hz-muted, var(--news-muted));
    font-size: 15px;
    flex-direction: column;
}

.news-empty svg {
    width: 68px;
    height: 68px;
}

.news-showcase__switching {
    position: absolute;
    z-index: 20;
    inset: 0;
    cursor: progress;
    border-radius: 17px;
}

.news-showcase__switching span {
    position: absolute;
    top: 0;
    left: 0;
    width: 34%;
    height: 3px;
    border-radius: 999px;
    background: linear-gradient(90deg, transparent, #1269f6 40%, #9bc0ff 70%, transparent);
    animation: newsSwitch 1.05s ease-in-out infinite;
}

.news-fade-enter-active {
    transition: opacity 0.22s ease, transform 0.25s var(--news-ease);
}

.news-fade-leave-active {
    transition: opacity 0.12s ease;
}

.news-fade-enter-from {
    opacity: 0;
    transform: translateY(4px);
}

.news-fade-leave-to,
.switch-fade-enter-from,
.switch-fade-leave-to {
    opacity: 0;
}

.switch-fade-enter-active,
.switch-fade-leave-active {
    transition: opacity 0.18s ease;
}

@keyframes newsSkeleton {
    to {
        transform: translateX(100%);
    }
}

@keyframes newsSwitch {
    from {
        transform: translateX(-110%);
    }
    to {
        transform: translateX(300%);
    }
}

@media (max-width: 1320px) {
    .news-showcase__header {
        padding-right: 50px;
        padding-left: 50px;
    }

    .news-showcase__body {
        margin-right: 50px;
        margin-left: 50px;
    }

    .featured-card__copy {
        width: 49%;
    }

    .featured-card__art {
        left: 43%;
        width: 42%;
    }

    .featured-card__date {
        right: 25px;
    }

    .news-item {
        padding-right: 18px;
        padding-left: 18px;
    }
}

@media (max-width: 1080px) {
    .news-showcase__header {
        padding-right: 36px;
        padding-left: 36px;
    }

    .news-showcase__body {
        margin-right: 36px;
        margin-left: 36px;
    }

    .featured-card__copy {
        width: 56%;
        padding-right: 20px;
    }

    .featured-card__title-row {
        gap: 12px;
    }

    .featured-card__art {
        left: 49%;
        width: 40%;
    }

    .featured-card__date {
        top: 28px;
        right: 24px;
        transform: none;
    }

    .featured-card__date-main {
        font-size: 30px;
    }

    .featured-card__date-main i {
        font-size: 20px;
    }

    .news-item__icon {
        width: 46px;
        height: 46px;
        flex-basis: 46px;
    }
}

@media (max-width: 820px) {
    .news-showcase {
        --news-featured-height: 224px;
        --news-item-height: 78px;
        padding-top: 12px;
    }

    .news-showcase__shell {
        width: calc(100% - 28px);
        border-radius: 20px;
        background:
            radial-gradient(circle at 48% 4%, rgba(106, 172, 255, 0.18), transparent 24%),
            linear-gradient(180deg, #0755d6 0%, #2070e9 18%, #dcecff 33%, #fff 49%);
    }

    .news-showcase__header {
        min-height: auto;
        padding: 24px 20px 18px;
        align-items: flex-start;
        flex-direction: column;
        gap: 16px;
    }

    .news-showcase__heading h2 {
        font-size: 30px;
    }

    .news-showcase__tabs {
        width: 100%;
        min-width: 0;
    }

    .news-showcase__body {
        min-height: 500px;
        margin: 0;
    }

    .featured-card__copy {
        width: 100%;
        padding: 28px 20px 20px;
    }

    .featured-card__title-row {
        padding-right: 90px;
        align-items: flex-start;
        gap: 14px;
    }

    .featured-card__title-row h3 {
        display: -webkit-box;
        overflow: hidden;
        font-size: 20px;
        white-space: normal;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
    }

    .featured-card__copy > p {
        max-width: 74%;
    }

    .featured-card__art {
        top: 50px;
        right: -100px;
        left: auto;
        width: 430px;
        height: 235px;
        opacity: 0.44;
    }

    .featured-card__date {
        top: 23px;
        right: 18px;
        gap: 8px;
    }

    .featured-card__date-main {
        font-size: 23px;
        letter-spacing: -1px;
    }

    .featured-card__date-main i {
        margin: 0 4px;
        font-size: 15px;
    }

    .featured-card__date-side {
        display: none;
    }

    .news-list,
    .news-loading__grid {
        grid-template-columns: 1fr;
    }

    .news-item {
        padding: 12px 16px;
    }

    .news-item__content {
        margin: 0 12px;
    }
}

@media (max-width: 520px) {
    .news-showcase__shell {
        border-radius: 16px;
    }

    .news-showcase__header {
        padding: 20px 14px 16px;
    }

    .news-showcase__heading h2 {
        font-size: 27px;
    }

    .featured-card__copy {
        padding: 25px 16px 17px;
    }

    .featured-card__title-row {
        padding-right: 0;
        flex-direction: column;
        gap: 10px;
    }

    .featured-card__title-row h3 {
        font-size: 18px;
    }

    .featured-card__copy > p {
        max-width: 100%;
    }

    .featured-card__date {
        top: 24px;
        right: 16px;
    }

    .featured-card__date-main {
        font-size: 18px;
    }

    .featured-card__art {
        bottom: -10px;
        top: initial;
        right: 0;
        width: 200px;
        height: 150px;
        opacity: 0.32;
    }

    .news-item__icon {
        width: 40px;
        height: 40px;
        flex-basis: 40px;
    }

    .news-item__icon svg {
        width: 21px;
        height: 21px;
    }

    .news-item__content h3 {
        font-size: 15px;
    }

    .news-item__arrow {
        width: 28px;
        height: 28px;
        flex-basis: 28px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .news-showcase *,
    .news-showcase *::before,
    .news-showcase *::after {
        scroll-behavior: auto !important;
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
    }
}
</style>
