<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Swiper, SwiperSlide } from 'swiper/vue'
import { A11y, Autoplay, EffectFade } from 'swiper/modules'
import { IconArrowRight } from '@arco-design/web-vue/es/icon'
import { migratedHref } from '@/views/clientarea/routes.js'
import 'swiper/css'
import 'swiper/css/effect-fade'
import './banner-frame.css'
import { bannerPlainText, bannerRichText } from './banner-copy'

const props = defineProps({
    banner: { type: Array, default: () => [] },
    autoplayDelay: { type: Number, default: 5000 },
    buttontitle: { type: String, default: '' }
})

const swiper = shallowRef(null)
const activeIndex = ref(0)
const hovered = ref(false)
const focused = ref(false)
const hidden = ref(false)
const reducedMotion = ref(false)
const failedMedia = ref(new Set())
const preparedVideos = ref(new Set())
const navigation = ref(null)
const videos = []
const slides = computed(() => props.banner.map(item => ({
    ...item,
    url: migratedHref(item.url),
    titleHtml: bannerRichText(item.title),
    detailsHtml: bannerRichText(item.details),
    titleText: bannerPlainText(item.title),
    small: bannerPlainText(item.small)
})))
const mediaKey = computed(() => props.banner.map(item => `${item.id}|${item.img}`).join(','))
const videoPaused = computed(() => hidden.value || reducedMotion.value)
const stopped = computed(() => hovered.value || focused.value || videoPaused.value)
const isVideo = src => /\.(?:mp4|webm|og[gv]|mov|m4v)(?:[?#].*)?$/i.test(src || '')
let motionQuery
let autoplayTimeLeft = props.autoplayDelay
let restartingAutoplay = false

const resetProgress = () => {
    autoplayTimeLeft = props.autoplayDelay
    navigation.value?.style.setProperty('--banner-progress', '0')
}

const updateProgress = (instance, timeLeft) => {
    const delay = props.autoplayDelay
    if (restartingAutoplay || stopped.value || instance.autoplay.paused || !Number.isFinite(timeLeft) || delay <= 0) return
    autoplayTimeLeft = Math.max(0, Math.min(delay, timeLeft))
    navigation.value?.style.setProperty('--banner-progress', 1 - autoplayTimeLeft / delay)
}

function prepareVideos(index) {
    const count = props.banner.length
    if (!count) return
    for (const candidate of [index, (index + 1) % count]) {
        const src = props.banner[candidate]?.img
        if (isVideo(src)) preparedVideos.value.add(src)
    }
}

const restartAutoplay = instance => {
    const { autoplay, params } = instance
    const fullDelay = params.autoplay.delay
    // Swiper reads the delay when it schedules the timer. Later slides use the full delay again.
    params.autoplay.delay = Math.max(1, autoplayTimeLeft)
    restartingAutoplay = true
    try {
        autoplay.start()
        if (autoplay.paused) autoplay.resume()
    } finally {
        params.autoplay.delay = fullDelay
        restartingAutoplay = false
    }
}

const syncPlayback = () => {
    const instance = swiper.value
    if (!instance || instance.destroyed) return
    const { autoplay } = instance
    if (stopped.value || props.banner.length < 2) {
        if (autoplay?.running) autoplay.stop()
    } else if (autoplay && !autoplay.running && !instance.animating) restartAutoplay(instance)

    videos.forEach((video, index) => {
        if (!video) return
        if (index === activeIndex.value && !videoPaused.value) video.play()?.catch(() => {})
        else video.pause()
    })
}

const handleSlideChange = instance => {
    activeIndex.value = instance.realIndex
    prepareVideos(activeIndex.value)
    resetProgress()
    nextTick(syncPlayback)
}

const handleSwiper = instance => {
    swiper.value = instance
    handleSlideChange(instance)
}

const selectSlide = index => {
    if (index === activeIndex.value) return
    swiper.value?.slideTo(index)
}

const updateActionLight = event => {
    if (event.pointerType !== 'mouse' || reducedMotion.value) return
    const action = event.currentTarget
    const x = event.clientX - action.getBoundingClientRect().left
    action.style.setProperty('--banner-action-light-x', `${x}px`)
}

const handleNavigationKey = (event, index) => {
    const directions = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
    let target
    if (event.key === 'Home') target = 0
    else if (event.key === 'End') target = props.banner.length - 1
    else if (directions[event.key]) target = (index + directions[event.key] + props.banner.length) % props.banner.length
    else return
    event.preventDefault()
    selectSlide(target)
    navigation.value?.querySelectorAll('button')[target]?.focus()
}

const handleFocusOut = event => {
    focused.value = event.currentTarget.contains(event.relatedTarget)
}
const handleVisibility = () => { hidden.value = document.hidden }
const handleMotion = () => { reducedMotion.value = motionQuery.matches }

watch([stopped, videoPaused], syncPlayback)
watch(mediaKey, () => {
    preparedVideos.value.clear()
    prepareVideos(0)
}, { immediate: true })
watch(activeIndex, async index => {
    await nextTick()
    const nav = navigation.value
    const tab = nav?.querySelectorAll('button')[index]
    if (!tab) return
    if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = tab.offsetLeft
    if (nav.scrollHeight > nav.clientHeight) nav.scrollTop = tab.offsetTop
})
onMounted(() => {
    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    handleMotion()
    handleVisibility()
    motionQuery.addListener(handleMotion)
    document.addEventListener('visibilitychange', handleVisibility)
})
onBeforeUnmount(() => {
    motionQuery?.removeListener(handleMotion)
    document.removeEventListener('visibilitychange', handleVisibility)
    videos.forEach(video => video?.pause())
})
</script>

<template>
    <section
        v-if="banner.length"
        class="hz-banner2 home-banner-frame"
        :class="{ 'hz-banner2--multiple': banner.length > 1 }"
        :aria-label="$t('index.bannerCarousel')"
        @mouseenter="hovered = true"
        @mouseleave="hovered = false"
        @focusin="focused = true"
        @focusout="handleFocusOut"
    >
        <Swiper
            :key="mediaKey"
            class="hz-banner2__swiper"
            :modules="[A11y, Autoplay, EffectFade]"
            effect="fade"
            :fade-effect="{ crossFade: true }"
            :speed="reducedMotion ? 0 : 400"
            rewind
            :autoplay="banner.length > 1 ? { delay: autoplayDelay, disableOnInteraction: false } : false"
            :a11y="{ slideLabelMessage: '{{index}} / {{slidesLength}}' }"
            @swiper="handleSwiper"
            @real-index-change="handleSlideChange"
            @slide-change-transition-end="syncPlayback"
            @autoplay-time-left="updateProgress"
        >
            <SwiperSlide
                v-for="(item, index) in slides"
                :key="`${item.id}-${index}`"
                class="hz-banner2__slide"
                :aria-hidden="index !== activeIndex"
            >
                <template v-if="item.img && !failedMedia.has(item.img)">
                    <video
                        v-if="isVideo(item.img)"
                        :ref="element => videos[index] = element"
                        class="hz-banner2__media" :style="{ objectPosition: item.focus }"
                        :src="preparedVideos.has(item.img) ? item.img : undefined"
                        :poster="item.poster || undefined"
                        muted
                        loop
                        playsinline
                        preload="metadata"
                        aria-hidden="true"
                        @loadeddata="syncPlayback"
                        @error="failedMedia.add(item.img)"
                    />
                    <img
                        v-else
                        class="hz-banner2__media" :style="{ objectPosition: item.focus }"
                        :src="item.img"
                        alt=""
                        :loading="index === 0 ? 'eager' : 'lazy'"
                        @error="failedMedia.add(item.img)"
                    />
                </template>
                <div class="hz-banner2__wash" aria-hidden="true"></div>
                <div class="hz-banner2__inner">
                    <div class="hz-banner2__content">
                        <div class="hz-banner2__copy">
                            <h2 class="hz-banner2__title" v-html="item.titleHtml"></h2>
                            <div v-if="item.detailsHtml" class="hz-banner2__description" v-html="item.detailsHtml"></div>
                        </div>
                        <a
                            v-if="item.url"
                            class="hz-banner2__action"
                            :href="item.url"
                            :tabindex="index === activeIndex ? 0 : -1"
                            @pointerenter="updateActionLight"
                            @pointermove="updateActionLight"
                        >
                            <span>{{ item.button || buttontitle || $t('index.bannerButton') }}</span>
                            <IconArrowRight aria-hidden="true" />
                        </a>
                        <a v-if="item.extraUrl && item.extraButton" class="hz-banner2__action secondary"
                            :tabindex="index === activeIndex ? 0 : -1" :href="item.extraUrl"
                            @pointerenter="updateActionLight" @pointermove="updateActionLight">
                            <span>{{ item.extraButton }}</span>
                            <IconArrowRight aria-hidden="true" />
                        </a>
                    </div>
                </div>
            </SwiperSlide>
        </Swiper>

        <div v-if="banner.length > 1" class="hz-banner2__navigation-frame">
            <nav ref="navigation" class="hz-banner2__navigation" :style="{ '--banner-active-index': activeIndex }" :aria-label="$t('index.bannerNavigation')">
                <button
                    v-for="(item, index) in slides"
                    :key="`${item.id}-${index}`"
                    type="button"
                    class="hz-banner2__tab"
                    :class="{ 'is-active': activeIndex === index }"
                    :aria-current="activeIndex === index ? 'true' : undefined"
                    :title="[item.small, item.titleText].filter(Boolean).join(' ')"
                    @click="selectSlide(index)"
                    @keydown="handleNavigationKey($event, index)"
                >
                    <span v-if="item.small && item.small.length <= 6" class="hz-banner2__badge">{{ item.small }}</span>
                    <span class="hz-banner2__tab-title">{{ item.titleText }}</span>
                    <span v-if="activeIndex === index" class="hz-banner2__progress" aria-hidden="true"></span>
                </button>
                <span class="hz-banner2__selection" aria-hidden="true"></span>
            </nav>
        </div>
    </section>
</template>

<style scoped lang="less">
@font-face {
    font-family: "italices";
    font-weight: 400;
    src: url("@/static/font/file/italics.woff2") format("woff2");
    font-display: swap;
}

.hz-banner2 {
    --banner-blue: #0059e5;
    --banner-blue-light: #2169e9;
    --banner-surface: #e5f0ff;
    --banner-ink: #181c23;
    --banner-muted: #2b3a53;
    --banner-divider: rgba(255, 255, 255, .88);
    --banner-tab-highlight: rgba(255, 255, 255, .42);
    --banner-wash: linear-gradient(90deg, rgba(232, 243, 255, .86), rgba(232, 243, 255, .79) 32%, rgba(227, 240, 255, .68) 56%, rgba(221, 237, 255, .17) 76%, transparent 94%);
    --banner-mobile-wash: linear-gradient(105deg, rgba(232, 243, 255, .83), rgba(232, 243, 255, .70) 58%, rgba(221, 237, 255, .48));
    --banner-nav-width: 13vw;
    --banner-nav-offset: 0px;
    --banner-tab-height: 44px;
    --banner-tab-gap: 0px;
    --banner-gap: 3vw;
    --banner-top-overlay: var(--home-banner-header-overlay, 0px);
    --banner-bottom-overlay: var(--home-banner-shortcut-overlay, 0px);
    --banner-visible-height: calc(var(--home-banner-height) - var(--banner-top-overlay) - var(--banner-bottom-overlay));
    --banner-copy-inset: calc(var(--banner-visible-height) * .16);
    --banner-copy-top: calc(var(--banner-top-overlay) + var(--banner-copy-inset));
    --banner-bottom-clearance: calc(var(--banner-bottom-overlay) + var(--banner-copy-inset));
    position: relative;
    width: 100%;
    height: var(--home-banner-height);
    color: var(--banner-ink);
    background: var(--banner-surface);
    transition: none;
}

.hz-banner2--multiple {
    --banner-nav-offset: calc(var(--banner-nav-width) + var(--banner-gap));
}

.hz-banner2__swiper,
.hz-banner2__slide,
.hz-banner2__inner {
    height: 100%;
}

.hz-banner2__slide {
    position: relative;
    background: var(--banner-surface);
}

.hz-banner2__media,
.hz-banner2__wash {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
}

.hz-banner2__media {
    display: block;
    object-fit: cover;
    object-position: 50% 50%;
}

.hz-banner2__wash {
    background: var(--banner-wash);
}

.hz-banner2__inner,
.hz-banner2__navigation-frame {
    width: 90%;
    margin: 0 auto;
}

.hz-banner2__inner {
    position: relative;
    display: flex;
}

.hz-banner2__content {
    display: grid;
    flex: 1;
    grid-template-rows: minmax(0, 1fr) auto;
    justify-items: start;
    gap: 12px;
    min-width: 0;
    padding: var(--banner-copy-top) 0 var(--banner-bottom-clearance);
    margin-inline-start: var(--banner-nav-offset);
    transition: none;
}

.hz-banner2__copy {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 43rem;
    max-width: clamp(24rem, 35vw, 43rem);
    overflow: hidden;
}

.hz-banner2:not(.hz-banner2--multiple) .hz-banner2__copy:only-child {
    align-self: center;
}

.hz-banner2__title,
.hz-banner2__description {
    display: -webkit-box;
    overflow: hidden;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
}

.hz-banner2__title :deep(p),
.hz-banner2__description :deep(p) {
    margin: 0;
}

.hz-banner2__title {
    flex-shrink: 0;
    margin: 0;
    color: var(--banner-ink);
    font-family: "italices";
    font-size: 28px;
    font-size: clamp(28px, 2.55vw, 3.15rem);
    font-weight: 500;
    line-height: 1.18;
    -webkit-line-clamp: 2;
}

.hz-banner2__description {
    min-height: 0;
    margin: 10px 0 0;
    margin: clamp(10px, 1.2vw, 20px) 0 0;
    color: var(--banner-muted);
    font-family: "思源黑";
    font-size: 14px;
    font-size: clamp(14px, .85vw, 17px);
    line-height: 1.6;
    white-space: pre-line;
    -webkit-line-clamp: 2;
}

.hz-banner2__action,
.hz-banner2__tab,
.hz-banner2__badge {
    border-radius: 0;
}

.hz-banner2__action {
    position: relative;
    isolation: isolate;
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: 17.75vw;
    width: clamp(12rem, 17.75vw, 24rem);
    max-width: 100%;
    min-height: 44px;
    min-height: clamp(44px, calc(var(--banner-visible-height) * .096), 62px);
    padding: 0 1rem;
    color: #fff;
    background-color: var(--banner-blue);
    font-size: 14px;
    font-size: clamp(14px, .84vw, 16px);
    text-decoration: none;
    cursor: pointer;
    transition: background-color .18s ease-out;

    &::before {
        position: absolute;
        inset: 0;
        z-index: -1;
        background: radial-gradient(ellipse 7rem 3rem at var(--banner-action-light-x, 50%) 50%, rgba(255, 255, 255, .16), transparent);
        opacity: 0;
        pointer-events: none;
        transition: opacity .18s ease-out;
        content: '';
    }

    .arco-icon { font-size: 22px; }
    &:active { background-color: #004ac2; }
}

@media (hover: hover) and (pointer: fine) {
    .hz-banner2__action:hover:not(:active) { background-color: var(--banner-blue-light); }
    .hz-banner2__action:hover::before { opacity: 1; }
}

.hz-banner2__navigation-frame {
    position: absolute;
    top: var(--banner-copy-top);
    right: 0;
    bottom: calc(var(--banner-bottom-overlay) + var(--banner-visible-height) * .06);
    left: 0;
    z-index: 2;
    pointer-events: none;
}

.hz-banner2__navigation {
    position: relative;
    display: flex;
    flex-direction: column;
    width: var(--banner-nav-width);
    max-height: 100%;
    overflow-y: auto;
    box-shadow: inset -2px 0 var(--banner-divider);
    pointer-events: auto;
    scrollbar-width: thin;
    scrollbar-color: #aabbd0 transparent;
}

.hz-banner2__selection {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    z-index: 0;
    height: var(--banner-tab-height);
    border-inline-end: 2px solid var(--banner-blue);
    background: var(--banner-tab-highlight);
    transform: translateY(calc(var(--banner-active-index) * (var(--banner-tab-height) + var(--banner-tab-gap))));
    transition: transform .24s cubic-bezier(.22, .61, .36, 1);
    pointer-events: none;
}

.hz-banner2__tab {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex: 0 0 auto;
    gap: 8px;
    width: 100%;
    height: var(--banner-tab-height);
    padding: 0 1rem;
    border: 0;
    border-inline-end: 2px solid transparent;
    background: transparent;
    color: var(--banner-ink);
    font: inherit;
    font-size: 14px;
    font-size: clamp(14px, .84vw, 16px);
    line-height: 1.5;
    text-align: end;
    cursor: pointer;

    &:hover,
    &.is-active { color: var(--banner-blue); }
}

.hz-banner2__tab + .hz-banner2__tab {
    margin-top: var(--banner-tab-gap);
}

.hz-banner2__tab-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.hz-banner2__badge {
    flex: 0 0 auto;
    max-width: 4em;
    padding: 1px 6px;
    overflow: hidden;
    color: #fff;
    background: var(--banner-blue-light);
    font-size: 12px;
    font-size: max(12px, .75rem);
    text-overflow: ellipsis;
    white-space: nowrap;
}

.hz-banner2__progress {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 2px;
    background: rgba(0, 82, 217, .22);
    transform: scaleX(var(--banner-progress, 0));
    transform-origin: left;
    transition: none;
}

.hz-banner2 a:focus-visible,
.hz-banner2 button:focus-visible {
    outline: 2px solid var(--banner-blue);
    outline-offset: -3px;
}

@supports (width: clamp(1px, 2vw, 3px)) {
    .hz-banner2 {
        --banner-nav-width: clamp(10.5rem, 13vw, 18rem);
        --banner-gap: clamp(1.5rem, 3vw, 4.25rem);
        --banner-tab-height: clamp(44px, calc(var(--banner-visible-height) * .122), 82px);
        --banner-tab-gap: clamp(0px, calc(var(--banner-visible-height) * .026), 16px);
    }
}

@media (max-width: 768px) {
    .hz-banner2 {
        --banner-copy-top: 3vw;
        --banner-bottom-clearance: 12px;
        --banner-tab-gap: 0px;
    }
    .hz-banner2--multiple { --banner-nav-offset: 0px; --banner-bottom-clearance: 58px; }
    .hz-banner2__inner { width: calc(100% - 32px); }
    .hz-banner2__content { gap: 6px; }
    .hz-banner2__copy { max-width: 100%; }
    .hz-banner2__title { font-size: 21px; font-size: clamp(21px, 5.7vw, 36px); }
    .hz-banner2__description {
        margin: 5px 0 0;
        font-size: 13px;
        text-overflow: ellipsis;
        -webkit-line-clamp: 3;
    }
    .hz-banner2__action { width: 184px; min-height: 44px; padding: 9px 12px; }
    .hz-banner2__wash { background: var(--banner-mobile-wash); }
    .hz-banner2__navigation-frame { top: auto; bottom: 5px; width: auto; margin: 0; }
    .hz-banner2__navigation {
        flex-direction: row;
        width: 100%;
        height: auto;
        overflow-x: auto;
        overflow-y: hidden;
        box-shadow: none;
        border-bottom: 1px solid rgba(0, 89, 229, .18);
        // Override the site's scrollbar skin while keeping the tab list scrollable.
        scrollbar-width: none !important;

        &::-webkit-scrollbar { display: none; }
    }
    .hz-banner2__selection { display: none; }
    .hz-banner2__tab { justify-content: flex-start; width: auto; max-width: 210px; height: auto; min-height: 44px; padding: 8px 10px; border-inline-end: 0; border-bottom: 2px solid transparent; }
    .hz-banner2__tab:hover { background: rgba(255, 255, 255, .25); }
    .hz-banner2__tab.is-active {
        border-bottom-color: var(--banner-blue);
        background: var(--banner-tab-highlight);
    }
    .hz-banner2__tab:active { background: rgba(255, 255, 255, .58); }
}

@media (prefers-reduced-motion: reduce) {
    .hz-banner2 *,
    .hz-banner2 :deep(.swiper-wrapper) { transition: none !important; }
    .hz-banner2__progress,
    .hz-banner2__action::before { display: none; }
}
.hz-banner2__action.secondary { margin-inline-start: 12px; background: #fff; color: #0052d9; }
</style>
