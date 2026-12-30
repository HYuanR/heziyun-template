<script setup>
import { computed, resolveDirective } from 'vue'
import '@/static/css/import.css'
import { useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import ContentRows from '@/site-content/marketing/ContentRows.vue'

const props = defineProps({
    section: { type: String, required: true },
    advantageIcons: { type: Array, required: true },
    diagram: { type: String, required: true },
    painPointIcons: { type: Array, required: true },
    staticPainPoints: Boolean,
})

const keys = { game: 'GamePlan', mobile: 'Mobile', website: 'Website', finance: 'Finance', ecommerce: 'Ecommerce' }
const page = useSiteSection(() => 'solution' + keys[props.section])
const company = useSiteSection('company')
const proofs = computed(() => company.value.customCertificates && Array.isArray(page.value.certs)
    ? (company.value.certificates || []).filter(c => page.value.certs.some(id => String(id) === String(c.id))) : [])
const banners = computed(() => {
    const styles = {}
    for (const [field, name] of [['banner', '--solution-banner'], ['mobileBanner', '--solution-mobile-banner']]) {
        const src = safeSiteUrl(page.value[field])
        if (src) styles[name] = 'url(' + JSON.stringify(src) + ')'
    }
    return styles
})
const advantages = computed(() => page.value.customAdvantages ? page.value.advantages || [] : props.advantageIcons)
const problems = computed(() => page.value.customPain ? page.value.pain || [] : props.painPointIcons)
const points = computed(() => page.value.customPoints ? page.value.points || [] : 4)
const destination = key => safeSiteUrl(page.value[key + 'Url']) || '/clientarea.html?view=home'

// 游戏方案的痛点卡片直接显示，不注册滚动入场动画。
const vPainPoint = props.staticPainPoints ? undefined : resolveDirective('intersect')
</script>

<template>
    <div class="Heziyun-banners" :style="banners">
        <div class="masthead segment"></div>
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-banner-title">
                <span class="btn-shine" v-intersect="{ class: 'bottom-top', delay: 0 }">
                    {{ page.title || $t(`${section}.bannerTitle`) }}
                </span>
                <p v-intersect="{ class: 'bottom-top', delay: 200 }">{{ page.intro || $t(`${section}.bannerDesc`) }}</p>
                <div class="Heziyun-buttonArray">
                    <a v-if="!page.primaryHidden" :href="destination('primary')" class="Ui-Btn" :data-label="page.primaryLabel || $t(`${section}.freeConsultation`)"
                        v-intersect="{ class: 'bottom-top', delay: 300 }">
                        {{ page.primaryLabel || $t(`${section}.freeConsultation`) }}
                    </a>
                </div>
            </div>
        </div>
    </div>

    <div v-if="advantages.length" class="Heziyun-serviceAdvantages Heziyun-padding">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-commodity-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{ page.advantagesTitle || $t(`${section}.advantagesTitle`) }}</span>
                <p v-intersect="{ class: 'bottom-top', delay: 100 }">{{ page.advantagesSubtitle || $t(`${section}.advantagesSubtitle`) }}</p>
            </div>
            <div class="Heziyun-advantage">
                <div v-for="(icon, index) in advantages" :key="index" class="Heziyun-itemSolve"
                    v-intersect="{ class: 'bottom-top', delay: 200 + index * 100 }">
                    <div class="Heziyun-photo"><img :src="page.customAdvantages ? safeSiteUrl(icon.image) || advantageIcons[index % advantageIcons.length] : icon" alt=""></div>
                    <div class="Heziyun-title">
                        <span>{{ page.customAdvantages ? icon.title : $t(`${section}.advantage${index + 1}Title`) }}</span>
                        <p>{{ page.customAdvantages ? icon.description : $t(`${section}.advantage${index + 1}Desc`) }}</p>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <div class="Heziyun-framework Heziyun-padding">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-commodity-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{ page.architectureTitle || $t(`${section}.architectureTitle`) }}</span>
                <p v-intersect="{ class: 'bottom-top', delay: 100 }">{{ page.architectureSubtitle || $t(`${section}.architectureSubtitle`) }}</p>
            </div>
            <div class="Heziyun-structure">
                <div class="Heziyun-purePhoto" v-intersect="{ class: 'left-right', delay: 200 }">
                    <a v-if="safeSiteUrl(page.diagram)" :href="safeSiteUrl(page.diagram)" target="_blank" rel="noopener">
                        <img :src="safeSiteUrl(page.diagram)" :alt="page.architectureDescTitle || page.title || ''">
                    </a>
                    <img v-else :src="diagram" alt="">
                </div>
                <div class="Heziyun-sketch" v-intersect="{ class: 'right-left', delay: 200 }">
                    <div class="Heziyun-titleStructure">{{ page.architectureDescTitle || $t(`${section}.architectureDescTitle`) }}</div>
                    <div class="Heziyun-describe">{{ page.architectureDesc || $t(`${section}.architectureDesc`) }}</div>
                    <div class="Heziyun-whole">
                        <div v-for="number in points" :key="number.id || number" class="Heziyun-itemMatch">
                            <img src="@/static/img/solution/website/checkMark.svg" alt="">
                            <p>{{ page.customPoints ? number.title : $t(`${section}.architectureFeature${number}`) }}</p>
                        </div>
                    </div>
                    <a v-if="!page.secondaryHidden" :href="destination('secondary')">{{ page.secondaryLabel || $t(`${section}.learnMore`) }}</a>
                </div>
            </div>
        </div>
    </div>

    <div v-if="problems.length" class="Heziyun-painPoints Heziyun-padding">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-commodity-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{ page.painPointsTitle || $t(`${section}.painPointsTitle`) }}</span>
                <p v-intersect="{ class: 'bottom-top', delay: 100 }">{{ page.painPointsSubtitle || $t(`${section}.painPointsSubtitle`) }}</p>
            </div>
            <div class="Heziyun-painPoints-list">
                <div v-for="(icon, index) in problems" :key="index" class="Heziyun-item"
                    v-pain-point="{ class: 'bottom-top', delay: index * 50 }">
                    <img :src="page.customPain ? safeSiteUrl(icon.image) || painPointIcons[index % painPointIcons.length] : icon" alt="">
                    <span>{{ page.customPain ? icon.title : $t(`${section}.painPoint${index + 1}Title`) }}</span>
                    <p>{{ page.customPain ? icon.description : $t(`${section}.painPoint${index + 1}Desc`) }}</p>
                </div>
            </div>
        </div>
    </div>
    <ContentRows v-if="page.scenarios?.length" :title="page.scenarioTitle" :rows="page.scenarios" selectable />
    <ContentRows v-if="proofs.length" :rows="proofs" />
    <ContentRows v-if="page.customFaq || page.contacts?.length" :rows="page.customFaq ? page.faq : []" :contacts="page.contacts" faq />
</template>

<style>
@import "@/static/font/font.css";

body {
    background-color: #f5f7fc;
}
</style>

<style lang="less" scoped>
// banner图
.Heziyun-banners {
    background: var(--solution-banner) no-repeat center;
    background-size: cover;
    position: relative;
    height: 20rem;
    margin-top: 3.6rem;
    padding: 0;

    .Heziyun-defaultWidth {
        position: relative;
        z-index: 2;

        .Heziyun-banner-title {
            .btn-shine {
                color: #fff;
                background: var(--solution-shine);
                background-position: 0;
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                animation: shine 3s infinite linear;
                animation-fill-mode: forwards;
                -webkit-text-size-adjust: none;
                text-decoration: none;
                white-space: nowrap;
                padding: 0 48px;
                transform: translateX(-48px);
            }

            @keyframes shine {
                0% {
                    background-position: 0;
                }

                60% {
                    background-position: var(--solution-shine-end, 370px);
                }

                100% {
                    background-position: var(--solution-shine-end, 370px);
                }
            }

            p {
                text-align: left;
            }

            .Heziyun-buttonArray {
                .Ui-Btn {
                    width: 140px;
                    height: 40px;
                    border: none;
                    border-radius: 10px;
                    background: linear-gradient(to right, #77530a, #ffd277, #77530a, #77530a, #ffd277, #77530a);
                    background-size: 250%;
                    background-position: left;
                    color: #ffd277;
                    position: relative;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition-duration: 1s;
                    overflow: hidden;
                }

                .Ui-Btn::before {
                    position: absolute;
                    content: attr(data-label);
                    color: #ffd277;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 97%;
                    height: 90%;
                    border-radius: 8px;
                    transition-duration: 1s;
                    background-color: rgba(0, 0, 0, 0.842);
                    background-size: 200%;
                }

                .Ui-Btn:hover {
                    background-position: right;
                    transition-duration: 1s;
                }

                .Ui-Btn:hover::before {
                    background-position: right;
                    transition-duration: 1s;
                }

                .Ui-Btn:active {
                    transform: scale(0.95);
                }
            }
        }
    }
}

// 服务优势
.Heziyun-serviceAdvantages {
    background-color: #F8F9FE;

    .Heziyun-defaultWidth {
        .Heziyun-advantage {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 0.5rem;

            .Heziyun-itemSolve {
                padding: 1.5rem;
                display: flex;
                gap: 1rem;
                border-radius: 0.5rem;
                background-color: #fff;
                overflow: hidden;
                border: 0.15rem solid transparent;
                transition: all 0.3s ease;
                -webkit-transition: all 0.3s ease;
                -moz-transition: all 0.3s ease;
                -ms-transition: all 0.3s ease;
                -o-transition: all 0.3s ease;

                .Heziyun-photo {
                    img {
                        width: var(--solution-icon-size, 3rem);
                        height: var(--solution-icon-size, 3rem);
                        object-fit: contain;
                    }
                }

                .Heziyun-title {
                    span {
                        color: #1a202c;
                        font-weight: bold;
                        font-size: 1.1rem;
                    }

                    p {
                        color: #4B5563;
                        font-size: 0.8rem;
                        line-height: 1.7;
                        margin-top: 1rem;
                    }
                }
            }
        }
    }
}

// 解决方案架构
.Heziyun-framework {
    background-color: #fff;

    .Heziyun-defaultWidth {
        .Heziyun-structure {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            align-items: center;
            gap: 4rem;

            .Heziyun-purePhoto {
                img {
                    width: 100%;
                    height: 100%;
                    border-radius: 1rem;
                    -webkit-border-radius: 1rem;
                    -moz-border-radius: 1rem;
                    -ms-border-radius: 1rem;
                    -o-border-radius: 1rem;
                }
            }

            .Heziyun-sketch {
                display: flex;
                flex-direction: column;
                align-items: flex-start;

                .Heziyun-titleStructure {
                    color: #000000;
                    font-weight: bold;
                    font-size: 1.7rem;
                }

                .Heziyun-describe {
                    color: #4B5563;
                    margin-top: 2rem;
                    line-height: 1.5rem;
                }

                .Heziyun-whole {
                    display: flex;
                    flex-direction: column;
                    gap: 1.3rem;
                    margin-top: 2rem;

                    .Heziyun-itemMatch {
                        display: flex;
                        align-items: center;
                        gap: 0.5rem;
                        img {
                            width: 1rem;
                            height: 1rem;
                        }

                        p {
                            color: #4B5563;
                            font-size: 0.8rem;
                        }
                    }
                }

                a {
                    display: flex;
                    background: #0066FF;
                    color: #fff;
                    padding: 0.6rem 1.5rem;
                    margin-top: 3rem;

                    &:hover {
                        background: #3886fa;
                    }
                }
            }
        }
    }
}

// 行业痛点
.Heziyun-painPoints {
    background-color: #F8F9FE;

    .Heziyun-defaultWidth {
        .Heziyun-painPoints-list {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 4rem;

            .Heziyun-item {
                display: flex;
                flex-direction: column;
                gap: 1rem;
                align-items: center;
                img {
                    width: 3rem;
                    height: 3rem;
                    object-fit: contain;
                }
                span {
                    color: #1a202c;
                    font-size: 1rem;
                }

                p {
                    line-height: 1.7;
                    color: #171717cc;
                    text-align: center;
                }
            }
        }
    }
}


@media (max-width: 768px) {

    // banner图
    .Heziyun-banners {
        background: var(--solution-mobile-banner) no-repeat center;
        background-size: cover;
        height: 80vw;
        margin-top: 15vw;

        .Heziyun-defaultWidth {
            .Heziyun-banner-title {
                align-items: center;

                .btn-shine {
                    transform: initial;
                }

                p {
                    text-align: center;
                    width: 100%;
                }

                @keyframes shine {
                    0% {
                        background-position: 0;
                    }

                    60% {
                        background-position: 270px;
                    }

                    100% {
                        background-position: 270px;
                    }
                }
            }
        }
    }

    // 服务优势
    .Heziyun-serviceAdvantages {
        background-color: #F8F9FE;

        .Heziyun-defaultWidth {
            .Heziyun-advantage {
                grid-template-columns: repeat(1, 1fr);
                gap: 3vw;

                .Heziyun-itemSolve {
                    padding: 4vw;
                    gap: 4vw;

                    .Heziyun-photo {
                        img {
                            width: 10vw;
                            height: 10vw;
                        }
                    }

                    .Heziyun-title {
                        span {
                            font-size: 5vw;
                        }

                        p {
                            font-size: 3.5vw;
                            margin-top: 3vw;
                        }
                    }
                }
            }
        }
    }

    // 解决方案架构
    .Heziyun-framework {
        .Heziyun-defaultWidth {
            .Heziyun-structure {
                grid-template-columns: repeat(1, 1fr);
                gap: 4vw;

                .Heziyun-purePhoto {
                    img {
                        border-radius: 2vw;
                        -webkit-border-radius: 2vw;
                        -moz-border-radius: 2vw;
                        -ms-border-radius: 2vw;
                        -o-border-radius: 2vw;
                    }
                }

                .Heziyun-sketch {

                    .Heziyun-titleStructure {
                        font-size: 5vw;
                    }

                    .Heziyun-describe {
                        margin-top: 3vw;
                        line-height: 6vw;
                        font-size: 3.5vw;
                    }

                    .Heziyun-whole {
                        gap: 2vw;
                        margin-top: 4vw;

                        .Heziyun-itemMatch {
                            gap: 1vw;
                            img {
                                width: 4vw;
                                height: 4vw;
                            }

                            p {
                                font-size: 3.5vw;
                            }
                        }
                    }

                    a {
                        padding: 2vw 4vw;
                        margin-top: 4vw;
                        font-size: 4vw;
                        border-radius: 0.5vw;
                        -webkit-border-radius: 0.5vw;
                        -moz-border-radius: 0.5vw;
                        -ms-border-radius: 0.5vw;
                        -o-border-radius: 0.5vw;
                    }
                }
            }
        }
    }

    // 行业痛点
    .Heziyun-painPoints {

        .Heziyun-defaultWidth {
            .Heziyun-painPoints-list {
                grid-template-columns: repeat(1, 1fr);
                gap: 5vw;

                .Heziyun-item {
                    gap: 3vw;
                    img {
                        width: 10vw;
                        height: 10vw;
                    }
                    span {
                        font-size: 5vw;
                    }
                }
            }
        }
    }
}
</style>
