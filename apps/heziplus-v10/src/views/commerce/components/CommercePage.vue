<script setup>
import { watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button as AButton, Breadcrumb as ABreadcrumb, BreadcrumbItem as ABreadcrumbItem } from '@arco-design/web-vue'
import { parseHeziyunData } from '@/utils/heziyunData'
import { catalogHref } from '@/views/clientarea/routes.js'
import { withTraditional } from '../../../i18n/traditional.js'
import '../styles.less'

const props = defineProps({ title: { type: String, required: true }, subtitle: { type: String, default: '' }, embedded: Boolean })
const { t } = useI18n({ useScope: 'local', messages: withTraditional({
    'zh-CN': { catalog: '选购商品', cart: '购物车' },
    'en-US': { catalog: 'Products', cart: 'Shopping cart' },
}) })
watchEffect(() => { document.title = `${props.title} - ${parseHeziyunData()?.global?.webname || 'HeziPlus'}` })
</script>

<template>
    <main class="commerce-page" :class="{ 'is-embedded': embedded }" aria-labelledby="commerce-title">
        <div class="Heziyun-defaultWidth commerce-container">
            <header v-if="!embedded" class="commerce-heading">
                <div>
                    <ABreadcrumb><ABreadcrumbItem><a :href="catalogHref()">{{ t('catalog') }}</a></ABreadcrumbItem><ABreadcrumbItem>{{ title }}</ABreadcrumbItem></ABreadcrumb>
                    <h1 id="commerce-title">{{ title }}</h1><p v-if="subtitle">{{ subtitle }}</p>
                </div>
                <AButton href="/shoppingCar.html">{{ t('cart') }}</AButton>
            </header>
            <h1 v-else id="commerce-title" class="commerce-sr-only">{{ title }}</h1>
            <div class="commerce-layout" :class="{ 'has-aside': $slots.aside }">
                <section class="commerce-main"><slot /></section>
                <aside v-if="$slots.aside" class="commerce-aside"><slot name="aside" /></aside>
            </div>
        </div>
    </main>
</template>
