<script setup>
import HomeBrandItems from './HomeBrandItems.vue'
import { useHomeBrand } from './useHomeBrand.js'
import { migratedHref } from '@/views/clientarea/routes.js'

const props = defineProps({
    partner: {
        type: Array,
        required: true,
        default: () => [],
    },
    footer: {
        type: Object,
        default: () => ({ webname: '盒子云' })
    }
})
const { section, items, visible } = useHomeBrand('homePartners', () => props.partner)

const partners = computed(() => section.value.custom ? items.value : props.partner.map(item => ({
    id: item.id, title: item.name || '', image: item.img, url: migratedHref(item.url), newTab: true
})))
</script>

<template>
    <div v-if="visible" class="Heziyun-partners Heziyun-padding">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-commodity-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{ section.title || $t('index.cooperativePartner3') }}</span>
                <p v-if="!section.hideSubtitle" v-intersect="{ class: 'bottom-top', delay: 100 }">{{ section.subtitle || $t('index.cooperativePartner4') }}</p>
            </div>

            <HomeBrandItems :items="partners" :filters="section.filters" v-slot="{ rows }">
                <div class="Heziyun-partners-list hx-brand-grid partners" v-intersect="{ class: 'bottom-top', delay: 100 }">
                    <a v-for="item in rows" :key="item.id" :href="item.url || undefined"
                        :target="item.newTab && item.url ? '_blank' : undefined" rel="noopener"
                        :class="{ 'has-caption': section.showNames || item.description }">
                        <a-image v-if="item.image" :src="item.image" :alt="section.showNames ? '' : item.title" show-loader :preview="false" />
                        <span v-if="section.showNames || !item.image">{{ item.title }}</span>
                        <small v-if="item.description" :title="item.description">{{ item.description }}</small>
                    </a>
                </div>
            </HomeBrandItems>
        </div>
    </div>
</template>

<style lang="less" scoped>
// 合作伙伴
.Heziyun-partners {
    background: url('../../static/img/index/cooperativePartnerTwo.jpg') no-repeat center;
    background-size: cover;

    .Heziyun-defaultWidth {
        .Heziyun-partners-list {
            display: grid;
            grid-template-columns: repeat(8, 1fr);

            a {
                background-color: rgba(255, 255, 255, 0.63137255);
                backdrop-filter: blur(20px);
                height: 100px;
                display: flex;
                align-items: center;
                justify-content: center;
                border: 1px solid #eaeaea;
                position: relative;

                &:hover {
                    box-shadow: 0 5px 20px #9090907d, 0 0 2px #25386c1a;
                    z-index: 1;
                }

                :deep(.arco-image) {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                :deep(.arco-image-img) {
                    max-width: 70%;
                    max-height: 50%;
                }

                img {
                    max-width: 70%;
                    max-height: 50%;
                }
            }
        }
    }
}

@media (max-width: 768px) {

    // 合作伙伴
    .Heziyun-partners {

        .Heziyun-defaultWidth {
            .Heziyun-partners-list {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
            }
        }
    }
}
.Heziyun-partners .has-caption {
    flex-direction: column;
    min-width: 0;
    :deep(.arco-image) { max-height: 50%; }
    span, small { max-width: 92%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
}
</style>
