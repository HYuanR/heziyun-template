<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { getOrderUrl } from '@/views/goodsList/utils/catalog.js'

const props = defineProps({
    products: { type: Array, default: () => [] },
    currency: { type: String, default: '' },
    commonData: { type: Object, default: () => ({}) },
    resolveOrderUrl: { type: Function, default: getOrderUrl },
    scrollable: { type: Boolean, default: false },
})
const emit = defineEmits(['scroll'])
const { t } = useI18n()
const element = ref(null)
const orderUrl = product => props.resolveOrderUrl(product, props.commonData)

defineExpose({ element })
</script>

<template>
    <div ref="element" class="hz-catalog__cards" :class="{ 'is-scrollable': scrollable }"
        role="region" :aria-label="t('catalog.table')" :tabindex="scrollable ? 0 : undefined"
        @scroll.passive.self="emit('scroll')">
        <TransitionGroup name="catalog-card" appear>
            <article
                v-for="(product, index) in products"
                :key="product.id"
                class="hz-catalog__card"
                :style="{ '--card-delay': `${(index % 4) * 40}ms` }"
            >
                <div class="hz-catalog__card-heading">
                    <span
                        v-if="
                            Number(product.recommend) === 1 &&
                            product.recommend_text
                        "
                        class="hz-catalog__recommend"
                        :style="{
                            backgroundColor:
                                product.recommend_color ||
                                undefined,
                        }"
                        :title="product.recommend_text"
                        >{{ product.recommend_text }}</span
                    >
                    <h3>{{ product.name }}</h3>
                </div>
                <div
                    v-if="product.descriptionHtml"
                    class="hz-catalog__rich-content"
                    role="region"
                    :aria-label="product.name"
                    tabindex="0"
                    v-html="product.descriptionHtml"
                ></div>
                <p v-else class="hz-catalog__fallback">
                    {{ t('catalog.specsEmpty') }}
                </p>
                <div class="hz-catalog__card-bottom">
                    <div class="hz-catalog__price">
                        <template v-if="product.price !== ''"
                            ><small>{{ currency }}</small
                            ><b>{{ product.price }}</b
                            ><span v-if="product.cycle"
                                >/{{ product.cycle }}</span
                            ><i18n-t
                                v-if="product.dailyPrice !== ''"
                                keypath="catalog.dailyEstimate"
                                tag="span"
                                scope="global"
                                class="hz-catalog__daily-price"
                                ><template #price
                                    ><em>{{ currency }}
                                        {{ product.dailyPrice }}</em
                                    ></template
                                ></i18n-t
                            ><del v-if="product.originalPrice"
                                >{{ currency
                                }}{{
                                    product.originalPrice
                                }}</del
                            ></template
                        ><span v-else>{{
                            t('catalog.pricePending')
                        }}</span>
                        <span v-for="promotion in product.promotions" :key="promotion.id || promotion.name">
                            {{ promotion.name }}
                            <template v-if="promotion.type === 'percent'"> · {{ t('catalog.promotionPercent', { value: promotion.value }) }}</template>
                            <template v-else-if="promotion.type === 'reduce'"> · {{ t('catalog.promotionReduction', { full: promotion.full, value: promotion.value }) }}</template>
                        </span>
                    </div>
                    <button
                        v-if="product.soldOut"
                        type="button"
                        class="hz-catalog__primary-button"
                        disabled
                    >
                        {{ t('catalog.soldOut') }}</button
                    ><a
                        v-else
                        class="hz-catalog__primary-button"
                        :href="orderUrl(product)"
                        >{{ t('catalog.buy') }}</a
                    >
                </div>
            </article>
        </TransitionGroup>
    </div>
</template>

<style scoped lang="less">
@import '@/views/goodsList/styles/product-description.less';

.hz-catalog__cards {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    height: auto;
    max-height: none;
    overflow: visible;
    padding: 10px 0;
    gap: 14px;
    align-items: stretch;
    align-content: start;
}
.hz-catalog__cards.is-scrollable {
    height: 600px;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: auto;
    scrollbar-color: #a8b9d4 #edf2f9;
    padding: 0 16px 16px;
    gap: 12px;
}
@supports selector(::-webkit-scrollbar) {
    .hz-catalog__cards.is-scrollable { scrollbar-width: auto; scrollbar-color: auto; }
}
.hz-catalog__cards::-webkit-scrollbar { width: 10px; height: 10px; }
.hz-catalog__cards::-webkit-scrollbar-track { background: #edf2f9; }
.hz-catalog__cards::-webkit-scrollbar-thumb { background: #a8b9d4; border-radius: 4px; }
.hz-catalog__cards::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
.hz-catalog__cards *, .hz-catalog__cards :deep(*) { box-sizing: border-box; }
.hz-catalog__cards a { text-decoration: none; }
.hz-catalog__cards :is(button, a, [tabindex]):focus-visible { outline: none; box-shadow: none; }
.hz-catalog__card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    background: #fff;
    border: 1px solid #e3eaf4;
    border-radius: 0;
    box-shadow: 0 1px 3px rgb(23 35 59 / 6%);
    transition: border-color var(--catalog-motion-fast, 140ms) ease, box-shadow var(--catalog-motion-base, 240ms) ease;
}
.hz-catalog__card-heading { position: relative; min-height: 56px; padding: 20px 14px 12px; background: #f7f7f9; }
.hz-catalog__recommend {
    position: absolute;
    top: 0;
    right: 0;
    max-width: calc(100% - 16px);
    padding: 1px 8px;
    background: #1b57f4;
    color: #fff;
    font-size: 12px;
    line-height: 20px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.hz-catalog__card h3 { margin: 0; color: #171a21; font-size: 16px; line-height: 1.5; font-weight: 600; overflow-wrap: anywhere; }
.hz-catalog__card > .hz-catalog__rich-content,
.hz-catalog__fallback {
    height: 330px;
    flex-shrink: 0;
    margin: 0;
    padding: 12px 14px;
}
.hz-catalog__card > .hz-catalog__rich-content {
    overflow: auto;
    scrollbar-width: none;
}
.hz-catalog__rich-content::-webkit-scrollbar { display: none; width: 0; height: 0; }
.hz-catalog__fallback { white-space: pre-line; overflow-wrap: anywhere; color: #768296; }
.hz-catalog__card-bottom { margin-top: auto; }
.hz-catalog__price { display: flex; align-items: baseline; flex-wrap: wrap; column-gap: 4px; color: var(--catalog-blue, #0052d9); line-height: 1.3; min-height: 54px; padding: 10px 14px 8px; }
.hz-catalog__price b { font-size: 24px; font-weight: 600; font-variant-numeric: tabular-nums; }
.hz-catalog__price small { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
.hz-catalog__price span { color: #4c5870; font-size: 14px; font-weight: 600; }
.hz-catalog__price del { color: var(--catalog-muted, #798394); font-size: 12px; }
.hz-catalog__price .hz-catalog__daily-price { font-size: 12px; white-space: nowrap; }
.hz-catalog__daily-price em { color: #f34d4d; font-style: normal; font-weight: 600; }
.hz-catalog__primary-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 40px;
    padding: 8px 20px;
    border: 1px solid #2d64f3;
    border-radius: 0;
    color: #fff;
    background: #3f7cff;
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color var(--catalog-motion-fast, 140ms) ease, border-color var(--catalog-motion-fast, 140ms) ease, transform var(--catalog-motion-fast, 140ms) ease;
}
.hz-catalog__primary-button:hover { color: #fff; border-color: #245bde; background: #2f6df0; }
.hz-catalog__primary-button:focus-visible { background: #0052d9; }
.hz-catalog__primary-button:disabled { cursor: not-allowed; opacity: .45; }
.hz-catalog__rich-content:focus-visible { background-color: #f7faff; }
.catalog-card-enter-active { transition: opacity var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, ease), transform var(--catalog-motion-base, 240ms) var(--catalog-motion-ease, ease); transition-delay: var(--card-delay, 0ms); }
.catalog-card-enter-from { opacity: 0; transform: translateY(8px); }
.catalog-card-leave-active { display: none; transition: none !important; animation: none !important; pointer-events: none; }
.hz-catalog__cards:not(.is-scrollable) .catalog-card-move { transition: transform var(--catalog-motion-slow, 360ms) var(--catalog-motion-ease, ease); }
.hz-catalog__cards:not(.is-scrollable) .hz-catalog__primary-button:active:not(:disabled) { transform: translateY(1px); }
@media (hover: hover) and (pointer: fine) {
    .hz-catalog__cards:not(.is-scrollable) .hz-catalog__card:hover { border-color: #bacce7; box-shadow: 0 7px 20px rgb(23 35 59 / 8%); }
    .hz-catalog__cards:not(.is-scrollable) .hz-catalog__primary-button:hover { transform: translateY(-1px); }
}
@media (max-width: 1100px) {
    .hz-catalog__cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
    .hz-catalog__cards { grid-template-columns: minmax(0, 1fr);  }
    .hz-catalog__cards.is-scrollable { height: 560px; padding: 0 14px 16px; gap: 14px; }
    .hz-catalog__primary-button { min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
    .hz-catalog__cards, .hz-catalog__cards *, .hz-catalog__cards :deep(*) { animation: none !important; transition: none !important; }
}
</style>
