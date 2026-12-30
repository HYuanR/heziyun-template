<script setup>
import { useI18n } from 'vue-i18n'
import FooterGroups from '@/site-content/contacts/FooterGroups.vue'
import FooterContacts from '@/site-content/contacts/FooterContacts.vue'
import FooterServices from '@/site-content/contacts/FooterServices.vue'
import { useScreen } from '@/site-content/contacts/useContacts.js'
import { useFooterContent } from '@/site-content/contacts/navigation.js'
import { useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { theme } from '@/theme/index.js'
import { catalogHref, migratedHref } from '@/views/clientarea/routes.js'

const { t } = useI18n()

// 底部组件
const props = defineProps({
    common: {
        type: Object,
        required: false,
        default: () => { },
    },
    friend: {
        required: false,
        default: () => [],
    },
})


const { groups, services, contacts, partners } = useFooterContent(() => props.friend)
const customContacts = computed(() => contacts.value.custom && Array.isArray(contacts.value.placements))
const mobile = useScreen()
const brand = useSiteSection('siteBrand')
const mark = computed(() => safeSiteUrl(theme.mode === 'dark' && brand.value.footerDark || brand.value.footer))

const mobileAccordion = computed(() => [
    {
        id: 1, title: `${props.common?.webname || ''}${t('index.footer1')}`, img: '@/static/img/footer/itemimg1.png', content: [
            {
                title: t('index.footer2'),
                url: '/company.html'
            },
            {
                title: t('index.footer3'),
                url: '/company.html'
            }
        ]
    },
    {
        id: 2, title: t('index.footer4'), img: '@/static/img/footer/itemimg2.png', content: [
            {
                title: t('index.solution3_3'),
                url: '/website.html'
            },
            {
                title: t('index.solution4'),
                url: '/gamePlan.html'
            },
            {
                title: t('index.solution6'),
                url: '/finance.html'
            },
            {
                title: t('index.solution7'),
                url: '/ecommerce.html'
            },
            {
                title: t('index.solution5'),
                url: '/mobile.html'
            }
        ]
    },
    {
        id: 3, title: t('index.footer5'), img: '@/static/img/footer/itemimg3.png', content: [
            {
                title: t('index.footer6'),
                url: '/clientarea.html?view=plugin&page=%2Fplugin%2F26%2Fsource.htm'
            },
            {
                title: t('index.footer7'),
                url: '/clientarea.html?view=plugin&page=%2Fplugin%2F26%2Fsource.htm'
            },
            {
                title: t('index.footer8'),
                url: '/clientarea.html?view=plugin&page=%2Fplugin%2F26%2Fsource.htm'
            },
            {
                title: t('index.footer9'),
                url: '/clientarea.html?view=plugin&page=%2Fplugin%2F26%2Fsource.htm'
            },
            {
                title: t('index.footer10'),
                url: '/clientarea.html?view=plugin&page=%2Fplugin%2F26%2Fsource.htm'
            }
        ]
    },
    {
        id: 4, title: t('index.footer11'), img: '@/static/img/footer/itemimg4.png', content: [
            {
                title: t('index.footer12'),
                url: '/agent.html'
            },
            {
                title: t('index.footer13'),
                url: '/cpsExtension.html'
            },
            {
                title: t('index.footer14'),
                url: '/new_Smell.html?Class=1'
            },
            {
                title: t('index.footer15'),
                url: '/company.html'
            },
            {
                title: t('index.footer16'),
                url: catalogHref()
            }
        ]
    },
    {
        id: 5, title: t('index.footer17'), img: '@/static/img/footer/itemimg5.png', content: [
            {
                title: t('index.footer18'),
                url: '/clientarea.html?view=home'
            },
            {
                title: t('index.footer19'),
                url: '/clientarea.html?view=security'
            },
            {
                title: t('index.footer20'),
                url: '/clientarea.html?view=plugin&page=%2Fplugin%2F21%2Fsource.htm'
            },
            {
                title: t('index.footer21'),
                url: '/clientarea.html?view=finance'
            },
            {
                title: t('index.footer22'),
                url: '/clientarea.html?view=account'
            }
        ]
    },
])

// 提取警号
const policeNumber = (police) => {
    const match = police ? police.match(/\d+/) : null
    return match ? match[0] : ""
}
</script>

<template>

    <div class="Heziyun-whiteFooter">
        <div class="Heziyun-defaultWidth">
            <!-- 说明方块 -->
            <FooterServices v-if="services.custom" :items="services.items" />
            <div v-else class="Heziyun-explanationBlock">
                <div class="Heziyun-item">
                    <img loading="lazy" decoding="async" src="@/static/img/footer/kuai1.svg" alt="">
                    <div class="Heziyun-text">
                        <span>{{ $t('index.footer25') }}</span>
                        <p>{{ $t('index.footer26') }}</p>
                    </div>
                </div>
                <div class="Heziyun-item">
                    <img loading="lazy" decoding="async" src="@/static/img/footer/kuai2.svg" alt="">
                    <div class="Heziyun-text">
                        <span>{{ $t('index.footer27') }}</span>
                        <p>{{ $t('index.footer28') }}</p>
                    </div>
                </div>
                <div class="Heziyun-item">
                    <img loading="lazy" decoding="async" src="@/static/img/footer/kuai3.svg" alt="">
                    <div class="Heziyun-text">
                        <span>{{ $t('index.footer29') }}</span>
                        <p>{{ $t('index.footer30') }}</p>
                    </div>
                </div>
                <div class="Heziyun-item">
                    <img loading="lazy" decoding="async" src="@/static/img/footer/kuai4.svg" alt="">
                    <div class="Heziyun-text">
                        <span>{{ $t('index.footer31') }}</span>
                        <p>{{ $t('index.footer32') }}</p>
                    </div>
                </div>
            </div>

            <!-- 底部链接 - 联系我们 -->
            <div class="Heziyun-bottomMiddle" :class="{ 'hx-many-groups': groups?.length > 5 }">
                <FooterGroups v-if="groups" :groups="groups" />
                <template v-else>
                <div class="Heziyun-itemLink pc">
                    <span>{{ common?.webname }}{{ $t('index.footer1') }}</span>
                    <a href="/company.html">{{ $t('index.footer2') }}</a>
                    <a href="/company.html">{{ $t('index.footer3') }}</a>
                </div>

                <div class="Heziyun-itemLink pc">
                    <span>{{ $t('index.footer4') }}</span>
                    <a href="/website.html">{{ $t('index.solution3_3') }}</a>
                    <a href="/gamePlan.html">{{ $t('index.solution4') }}</a>
                    <a href="/finance.html">{{ $t('index.solution6') }}</a>
                    <a href="/ecommerce.html">{{ $t('index.solution7') }}</a>
                    <a href="/mobile.html">{{ $t('index.solution5') }}</a>
                </div>

                <div class="Heziyun-itemLink pc">
                    <span>{{ $t('index.footer5') }}</span>
                    <a href="/clientarea.html?view=plugin&amp;page=%2Fplugin%2F26%2Fsource.htm">{{ $t('index.footer6') }}</a>
                    <a href="/clientarea.html?view=plugin&amp;page=%2Fplugin%2F26%2Fsource.htm">{{ $t('index.footer7') }}</a>
                    <a href="/clientarea.html?view=plugin&amp;page=%2Fplugin%2F26%2Fsource.htm">{{ $t('index.footer8') }}</a>
                    <a href="/clientarea.html?view=plugin&amp;page=%2Fplugin%2F26%2Fsource.htm">{{ $t('index.footer9') }}</a>
                    <a href="/clientarea.html?view=plugin&amp;page=%2Fplugin%2F27%2Fticket.htm">{{ $t('index.footer10') }}</a>
                </div>
                <div class="Heziyun-itemLink pc">
                    <span>{{ $t('index.footer11') }}</span>
                    <a href="/agent.html">{{ $t('index.footer12') }}</a>
                    <a href="/cpsExtension.html">{{ $t('index.footer13') }}</a>
                    <a href="/new_Smell.html?Class=1">{{ $t('index.footer14') }}</a>
                    <a href="/company.html">{{ $t('index.footer15') }}</a>
                    <a :href="catalogHref()">{{ $t('index.footer16') }}</a>
                </div>
                <div class="Heziyun-itemLink pc">
                    <span>{{ $t('index.footer17') }}</span>
                    <a href="/clientarea.html?view=home">{{ $t('index.footer18') }}</a>
                    <a href="/clientarea.html?view=security">{{ $t('index.footer19') }}</a>
                    <a href="/clientarea.html?view=plugin&amp;page=%2Fplugin%2F21%2Fsource.htm">{{ $t('index.footer20') }}</a>
                    <a href="/clientarea.html?view=finance">{{ $t('index.footer21') }}</a>
                    <a href="/clientarea.html?view=account">{{ $t('index.footer22') }}</a>
                </div>

                </template>
                <div class="Heziyun-contactMy" v-if="!customContacts || partners?.length || mark || contacts.placements?.length">
                    <img v-if="mark" class="hx-footer-mark" :src="mark" alt="" loading="lazy">
                    <component :is="customContacts ? FooterContacts : 'div'" class="Heziyun-title"
                               :config="customContacts ? contacts : undefined">
                        <span v-if="!customContacts">{{ (contacts.custom && contacts.heading) || $t('index.footer15') }}</span>
                        <p v-if="!customContacts && contacts.custom && contacts.caption">{{ contacts.caption }}</p>
                        <p v-if="!customContacts">{{ $t('index.footer33') }}：{{ common?.phone?.split(',')[0]?.trim() }}</p>
                        <p class="Heziyun-friendship">
                            {{ $t('index.footer23') }}：
                            <a :href="migratedHref(item.url) || undefined" target="_blank" rel="noopener" v-for="item in partners" :key="item.id">《{{
                                item.title }}》</a>
                        </p>

                        <a-tooltip v-if="!customContacts && common?.wx" background-color="#fff">
                            <img loading="lazy" decoding="async" :src="common?.wx" class="Heziyun-logo">
                            <template #content>
                                <img loading="lazy" decoding="async" :src="common?.wx" class="Heziyun-logo2">
                            </template>
                        </a-tooltip>
                    </component>
                </div>

            </div>

            <a-collapse :default-active-key="[groups?.[0]?.id ?? 1]" accordion v-if="mobile && (!groups || groups.length)"
                        :class="{ 'hx-foot-groups': groups }" expand-icon-position="right">
                <template #expand-icon="{ active }">
                    <icon-up v-if="active" />
                    <icon-down v-else />
                </template>
                <a-collapse-item :header="item.title" :key="item.id" v-for="item in groups || mobileAccordion">
                    <a :href="items.url" v-for="items in item.links || item.content" :key="items.id || items.title"
                       :target="items.newTab ? '_blank' : undefined" rel="noopener" class="Heziyun-item">{{ items.title }}</a>
                </a-collapse-item>
            </a-collapse>


            <!-- 备案 -->
            <div class="Heziyun-bottom">
                <div class="Heziyun-copyright">
                    <p v-html="common?.copyright"></p>
                </div>
                <div class="Heziyun-keepOnRecord">
                    <a href="https://beian.miit.gov.cn/" target="_blank" v-if="common?.icp">
                        <img loading="lazy" decoding="async" src="@/static/img/footer/keepOnRecord2.webp" alt="">
                        {{ common?.icp }}
                    </a>
                    <a v-if="common?.police"
                        :href="`https://www.beian.gov.cn/portal/registerSystemInfo?recordcode=${policeNumber(common?.police)}`"
                        target="_blank">
                        <img loading="lazy" decoding="async" src="@/static/img/footer/keepOnRecord.webp" alt="">
                        {{ common?.police }}
                    </a>
                    <p v-if="common?.telecommunication">
                        <img loading="lazy" decoding="async" src="@/static/img/footer/keepOnRecord.webp" alt="">{{ common?.telecommunication }}
                    </p>
                </div>
            </div>
        </div>
    </div>
</template>

<style lang="less" scoped>
.hx-footer-mark { display:block; width:min(185px,90%); max-height:72px; object-fit:contain; margin:0 auto 14px }
.hx-many-groups { flex-wrap:wrap }
.hx-many-groups :deep(.Heziyun-itemLink) { min-width: 9rem }

// 移动端链接
:deep(.arco-collapse-item-content-box) {
    font-size: 4vw;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
}

:deep(.arco-collapse-item-content-box .Heziyun-item) {
    padding: 2.5vw 5vw;
    border-bottom: 1px solid #e0e0e0;
}

:deep(.arco-collapse-item-header) {
    background-color: transparent;
}

:deep(.arco-collapse-item-active > .arco-collapse-item-header) {
    background-color: #d8d8d8;
    border-radius: 1vw;
}

:deep(.arco-collapse-item-content) {
    background-color: transparent;
    padding: 0;
}

:deep(.arco-collapse) {
    border: none;
}

//  底部页脚（白色）
.Heziyun-whiteFooter {
    background-color: #f4f7fc;

    .Heziyun-defaultWidth {

        // 说明方块
        .Heziyun-explanationBlock {
            display: flex;
            align-items: center;
            justify-content: space-between;
            height: 120px;
            border-bottom: 1px solid #dde2e9;

            :deep(.Heziyun-item) {
                display: flex;
                align-items: center;
                gap: 0.6rem;

                img {
                    width: 3rem;
                    height: 3rem;
                }

                .Heziyun-text {
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;

                    span {
                        color: #020814;
                        font-size: 1rem;
                        letter-spacing: .003em;
                    }
                }
            }
        }

        // 底部链接 - 联系我们
        .Heziyun-bottomMiddle {
            padding: 3rem 0;
            display: flex;
            border-bottom: 1px solid #dde2e9;
            gap: 10px;

            :deep(.Heziyun-itemLink) {
                flex: 1 1 0%;
                display: flex;
                flex-direction: column;
                gap: 0.5rem;

                span {
                    color: #020814;
                    font-size: 1rem;
                    font-weight: 500;
                    margin-bottom: 0.5rem;
                    padding: 0 0.6rem;
                    line-height: 1.7;
                }

                a {
                    color: #41464f;
                    font-size: 0.8rem;
                    width: fit-content;
                    padding: 0.3rem 0.6rem;
                    line-height: 1.5;

                    &:hover {
                        color: #0066CC;
                        background-color: #ffffff;
                    }
                }
            }

            .Heziyun-contactMy {
                flex: 2 1 0%;

                :deep(.Heziyun-title) {
                    display: flex;
                    flex-direction: column;
                    gap: 0.8rem;

                    span {
                        font-size: 1rem;
                        margin-bottom: 0.5rem;
                        line-height: 1.7;
                    }

                    p {
                        color: #41464f;
                        font-size: 0.84rem;
                    }

                    .Heziyun-friendship {
                        color: #003f9e;

                        a {
                            &:hover {
                                color: #0066CC;
                            }
                        }
                    }

                    .Heziyun-logo {
                        width: 5rem;
                        height: 5rem;
                        object-fit: contain;
                        background-image: linear-gradient(0deg, #fff 0%, #f3f5f8 100%);
                        border: 2px solid #fff;
                        box-shadow: 8px 8px 20px 0 rgba(55, 99, 170, .1), -8px -8px 20px 0 #fff;
                        border-radius: 4px;
                    }
                }
            }
        }

        // 备案
        .Heziyun-bottom {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
            padding: 2rem 0;

            .Heziyun-keepOnRecord {
                display: flex;
                align-items: center;
                gap: 1rem;

                a {
                    text-align: center;
                    color: #41464f;
                    font-size: 0.84rem;
                    display: flex;
                    align-items: center;
                    gap: 0.2rem;

                    img {
                        width: 1rem;
                        height: 1rem;
                    }

                    &:hover {
                        color: #0066CC;
                    }
                }

                p {
                    text-align: left;
                    color: #41464f;
                    font-size: 0.84rem;
                    display: flex;
                    align-items: center;
                    gap: 0.2rem;

                    img {
                        width: 0.9rem;
                        height: 0.9rem;
                    }
                }
            }

            .Heziyun-copyright {
                p {
                    text-align: left;
                    color: #41464f;
                    font-size: 0.84rem;
                    line-height: 1.7;
                }
            }
        }
    }
}

.Heziyun-logo2 {
    width: 8rem;
    height: 8rem;
    object-fit: contain;
}

//  底部页脚（白色）
@media (max-width: 768px) {
    .Heziyun-whiteFooter {
        background-color: #f4f7fc;

        .Heziyun-defaultWidth {

            // 说明方块
            .Heziyun-explanationBlock {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 5vw 0;
                height: auto;
                padding: 5vw 0;

                :deep(.Heziyun-item) {
                    flex-direction: column;
                    gap: 3vw;

                    img {
                        width: 9vw;
                        height: 9vw;
                    }

                    .Heziyun-text {
                        gap: 2vw;

                        span {
                            font-size: 4vw;
                        }

                        p {
                            display: none;
                        }
                    }
                }
            }

            // 底部链接 - 联系我们
            .Heziyun-bottomMiddle {
                padding: 3vw 0;
                border-bottom: none;

                .Heziyun-contactMy {

                    :deep(.Heziyun-title) {
                        display: flex;
                        flex-direction: column-reverse;
                        gap: 2vw;
                        justify-content: center;
                        align-items: center;

                        span {
                            display: none;
                        }

                        p {
                            font-size: 4vw;
                        }

                        .Heziyun-friendship {
                            color: #003f9e;

                            a {
                                &:hover {
                                    color: #0066CC;
                                }
                            }
                        }

                        .Heziyun-logo {
                            width: 30vw;
                            height: 30vw;
                        }
                    }
                }
            }

            // 备案
            .Heziyun-bottom {
                gap: 2vw;
                padding: 3vw 0;

                .Heziyun-keepOnRecord {
                    gap: 2vw;
                    flex-wrap: wrap;

                    a {
                        font-size: 3.5vw;
                        gap: 2vw;

                        img {
                            width: 5vw;
                            height: 5vw;
                        }
                    }

                    p {
                        font-size: 3.5vw;
                        gap: 2vw;


                        img {
                            width: 5vw;
                            height: 5vw;
                        }
                    }
                }

                .Heziyun-copyright {
                    p {
                        font-size: 3.5vw;
                    }
                }
            }
        }
    }
}
</style>
