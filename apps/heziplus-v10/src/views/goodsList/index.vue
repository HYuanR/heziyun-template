<script setup>
import { watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { parseHeziyunData } from '@/utils/heziyunData'
import CatalogView from './components/CatalogView.vue'

const { t } = useI18n()

const brandName = parseHeziyunData()?.global?.webname || 'HeziPlus'
const previewTheme = import.meta.env.DEV ? new URLSearchParams(location.search).get('homeTheme') : null
const developmentTheme = import.meta.env.DEV && document.querySelector('meta[name="hezi-client-url"]')?.content
const homeTheme = previewTheme === '0' || previewTheme === '1' ? previewTheme : developmentTheme || document.getElementById('app')?.dataset.homeTheme
const sidebar = homeTheme === '1'

watchEffect(() => {
    document.title = `${t('catalog.page.title')} - ${brandName}`
})
</script>

<template>
    <main class="Heziyun-goodsList" :class="{ 'has-sidebar': sidebar }" aria-labelledby="catalog-title">
        <div class="catalog-container" :class="{ 'Heziyun-defaultWidth': !sidebar }">
            <div class="catalog-heading">
                <h1 id="catalog-title">{{ t('catalog.page.title') }}</h1>
            </div>

            <CatalogView :sidebar="sidebar" />
        </div>
    </main>
</template>

<style>
@import '@/static/css/import';
@import '@/static/font/font.css';
</style>

<style scoped lang="less">
.Heziyun-goodsList {
    --catalog-motion-fast: 140ms;
    --catalog-motion-base: 240ms;
    --catalog-motion-slow: 360ms;
    --catalog-motion-ease: cubic-bezier(.22, 1, .36, 1);
    --primary-1: 237, 244, 255;
    --primary-2: 190, 218, 255;
    --primary-5: 38, 111, 232;
    --primary-6: 0, 82, 217;
    --primary-7: 0, 65, 171;
    --border-radius-small: 0;
    --border-radius-medium: 0;
    --border-radius-large: 0;
    --border-radius-circle: 0;
    margin-top: 3.6rem;
    padding: 20px 0 40px;
    color: #1d2129;
    background: #f5f7fa;
    font:
        400 14px/1.5 Arial,
        'PingFang SC',
        'Microsoft YaHei',
        sans-serif;

    &,
    &::before,
    &::after,
    :deep(:not(.hz-catalog__rich-content *)),
    :deep(:not(.hz-catalog__rich-content *)::before),
    :deep(:not(.hz-catalog__rich-content *)::after) {
        border-radius: 0 !important;
    }

    .catalog-container {
        height: auto;
    }

    a,
    button {
        -webkit-tap-highlight-color: transparent;
    }
    :deep(:is(button, a, input, textarea, [tabindex]):focus),
    :deep(:is(button, a, input, textarea, [tabindex]):focus-visible) {
        outline: none !important;
        box-shadow: none !important;
    }
}

.catalog-heading {
    margin-bottom: 20px;
    animation: catalog-page-enter var(--catalog-motion-slow) var(--catalog-motion-ease) both;

    h1 {
        margin: 0;
        color: #101828;
        font-size: 30px;
        font-weight: 600;
        line-height: 1.4;
    }
}

.Heziyun-goodsList.has-sidebar {
    padding: 0;
    background: #f7f7f9;

    .catalog-heading {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
        animation: none;
    }
}

@keyframes catalog-page-enter {
    from { opacity: 0; transform: translate3d(0, 8px, 0); }
    to { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
    .Heziyun-goodsList,
    .Heziyun-goodsList :deep(*),
    .Heziyun-goodsList :deep(*::before),
    .Heziyun-goodsList :deep(*::after) {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
        scroll-behavior: auto !important;
    }
}

@media (max-width: 768px) {
    .Heziyun-goodsList {
        margin-top: 15vw;
        padding: 20px 0 28px;
    }

    .catalog-heading h1 { font-size: 26px; }
}
</style>
