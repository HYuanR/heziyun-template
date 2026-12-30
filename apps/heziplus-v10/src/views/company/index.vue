<script setup>
import '@/static/css/import.css'
import { getCompanyBase, getCompanyTime, getCompanyCert } from '/api/company.js'
import { commonConfig, getProductCommon, retainProductCommon } from '/api/product.js'

import axios from 'axios'

import { useI18n } from 'vue-i18n'

import { parseHeziyunData } from '@/utils/heziyunData' // 解析数据


const HeziyunData = ref(parseHeziyunData().global)

import { ImagePreview as AImagePreview, Message } from '@arco-design/web-vue'
import { useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { itemHref } from '@/site-content/marketing/content.js'
import ContentRows from '@/site-content/marketing/ContentRows.vue'
const page = useSiteSection('company')
const preview = ref(null)
const certificates = computed(() => page.value.customCertificates ? page.value.certificates || [] : companyCert.value)
const events = computed(() => page.value.customTimeline ? page.value.timeline || [] : companyTime.value)
const cultureIcons = import.meta.glob('@/static/img/company/culture_*.png', { eager: true, import: 'default' })
const cultureKeys = ['mission', 'vision', 'values']
const hasCulture = computed(() => !page.value.customCulture || !!page.value.culture?.length)
const hasFeedback = computed(() => !page.value.hideFeedback && !!feedback_types.value.length)
const statRows = computed(() => {
    if (!page.value.customStats) {
        return [1, 2, 3, 4].map(i => ({
            value: companyBases.value['param_tit' + i],
            title: companyBases.value['param_tips' + i]
        })).filter(row => row.title || row.value)
    }
    return (page.value.stats || []).map(row => ({
        ...row,
        value: /^map_param[1-4]$/.test(row.source) ? HeziyunData.value?.[row.source] : row.value
    })).filter(row => row.title && String(row.value ?? '').trim())
})
const bannerTitle = computed(() => page.value.titleMode === 'base' ? companyBases.value.title :
    page.value.titleMode === 'custom' ? page.value.title : '')


const { t } = useI18n()

import HzQuickjump from '@/components/main/HzQuickjump.vue'


// 快捷跳转
const quickJump = computed(() => [
    { id: 1, name: t('company.quickJump.companyProfile'), target: 'Heziyun-concise' },
    { id: 2, name: t('company.quickJump.corporateCulture'), target: 'Heziyun-corporateCulture' },
    { id: 3, name: t('company.quickJump.qualifications'), target: 'Heziyun-qualifications' },
    { id: 4, name: t('company.quickJump.honorRoad'), target: 'Heziyun-pathwayToGlory' },
    { id: 5, name: t('company.quickJump.feedback'), target: 'Heziyun-consultationFeedback' },
].filter(item => [false, true, hasCulture.value, certificates.value.length, events.value.length, hasFeedback.value][item.id]))

// 智简登陆后缓存本地的token
const jwt = ref(localStorage.getItem('jwt') || null)

// 咨询反馈数据
const feedbackData = reactive({
    title: '',
    contact: '',
    description: ''
})

// 错误状态
const errors = reactive({
    title: false,
    contact: false,
    description: false
})

// 提交状态
const submitting = ref(false)

// 意见类型
const feedback_types = computed(() => Array.isArray(commonConfig.value.feedback_type)
    ? commonConfig.value.feedback_type : [])
const typeSelection = ref('')
let releaseCommon

watch(feedback_types, types => {
    if (!types.some(item => item.id === typeSelection.value)) {
        typeSelection.value = types[0]?.id || ''
    }
}, { immediate: true })

// 公司基本信息
const companyBases = ref({})
const companyTime = ref([])
const companyCert = ref([])

// 计算属性：获取激活样式
const getActiveStyle = computed(() => (id) => ({
    backgroundColor: id === typeSelection.value ? 'rgb(26, 92, 255)' : '',
    color: id === typeSelection.value ? '#fff' : '',
}))

// 获取完整的图片URL
const getFullImageUrl = (path) => {
    if (!path) return ''
    if (/^https?:\/\//.test(path)) {
        return path
    }
    return window.location.origin + path
}

// 提取警号中的数字
const policeNumber = (police) => {
    const match = police?.match(/\d+/)
    return match ? match[0] : ""
}

// 并发请求所有公司信息
const getCompanyData = async () => {
    const sources = [
        [getCompanyBase, companyBases, data => data || {}],
        [getCompanyTime, companyTime, data => Array.isArray(data?.list) ? data.list : []],
        [getCompanyCert, companyCert, data => Array.isArray(data?.list) ? data.list : []]
    ]
    await Promise.all(sources.map(async ([request, target, normalize]) => {
        try {
            const response = await request()
            target.value = normalize(response.data)
        } catch (error) {
            console.warn('公司信息加载失败', error)
        }
    }))
}

// 获取反馈类型
const feedbackType = async () => {
    try {
        await getProductCommon()
    } catch (error) {
        console.error('获取反馈类型失败:', error)
    }
}

// 验证联系人
const validateContact = () => {
    if (feedbackData.title) {
        errors.title = false
    }
}

// 验证内容
const validateContent = () => {
    if (feedbackData.description) {
        errors.description = false
    }
}

// 验证联系人信息（手机和邮箱）
const validateContactInfo = () => {
    const phoneValid = feedbackData.contact && /^1[3-9]\d{9}$/.test(feedbackData.contact)
    const emailValid = feedbackData.contact && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(feedbackData.contact)

    if (phoneValid || emailValid) {
        errors.contact = false
    } else {
        errors.contact = !!feedbackData.contact
    }
}

// 表单验证
const validateForm = () => {
    let isValid = true
    resetErrors()

    if (!feedbackData.title) {
        errors.title = true
        isValid = false
    }

    const phoneValid = feedbackData.contact && /^1[3-9]\d{9}$/.test(feedbackData.contact)
    const emailValid = feedbackData.contact && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(feedbackData.contact)

    if (!phoneValid && !emailValid) {
        errors.contact = true
        isValid = false
    }

    if (!feedbackData.description) {
        errors.description = true
        isValid = false
    }

    return isValid
}

// 重置表单
const resetForm = () => {
    feedbackData.title = ''
    feedbackData.contact = ''
    feedbackData.description = ''
    resetErrors()
}

// 重置错误状态
const resetErrors = () => {
    errors.title = false
    errors.contact = false
    errors.description = false
}

// 提交咨询反馈
const handleSubmit = async () => {
    if (submitting.value || !hasFeedback.value) return
    submitting.value = true

    try {
        if (!validateForm()) {
            submitting.value = false
            return
        }

        const formData = {
            type: typeSelection.value,
            title: feedbackData.title,
            contact: feedbackData.contact,
            description: feedbackData.description
        }

        const response = await axios.post('/console/v1/feedback', formData, {
            headers: {
                Authorization: `Bearer ${jwt.value}`
            }
        })


        if (response.data.status == 200) {
            resetForm()
            Message.success(response.data.msg || t('consult.submitSuccess'))
        } else {
            Message.error(response.data.msg || t('consult.formError.submitFailed'))
        }
    } catch {
        Message.error(t('consult.formError.networkError'))
    } finally {
        submitting.value = false
    }
}

// 生命周期钩子
onMounted(() => {
    releaseCommon = retainProductCommon()
    feedbackType()
    getCompanyData()
})
onBeforeUnmount(() => releaseCommon?.())
</script>
<template>

    <!-- banner图 -->
    <div class="Heziyun-banners">
        <picture>
            <source v-if="safeSiteUrl(page.mobileBanner)" media="(max-width: 768px)" :srcset="safeSiteUrl(page.mobileBanner)">
            <img :src="safeSiteUrl(page.banner) || getFullImageUrl(companyBases.img) || undefined" alt="" class="Heziyun-bannerImg">
        </picture>
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-banner-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">
                    {{ bannerTitle || [HeziyunData?.webname, $t('company.aboutUs')].filter(Boolean).join(' · ') }}
                </span>
                <p v-intersect="{ class: 'bottom-top', delay: 200 }">{{ page.intro || $t('company.bannerSlogan') }}
                </p>
            </div>
        </div>
    </div>

    <!-- nav 快捷跳转 -->
    <HzQuickjump :quickjump="quickJump"></HzQuickjump>

    <!-- 公司简介 -->
    <div id="profile" class="Heziyun-concise Heziyun-padding" :class="{ 'hx-profile': statRows.length > 4 }">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-content">
                <div class="Heziyun-left" v-intersect="{ class: 'left-right', delay: 0 }">
                    <span class="Heziyun-title"><i>{{ $t('company.companyProfile.title') }}</i> {{
                        $t('company.companyProfile.title2') }}</span>
                    <p>
                        {{ page.profile || companyBases.tips }}
                    </p>
                    <div v-if="statRows.length" class="Heziyun-option" :class="{ 'hx-stats': statRows.length > 4 }">
                        <div class="Heziyun-item" v-for="(item, index) in statRows" :key="item.id || index">
                            <span><i>{{ item.value }}{{ item.unit }}</i></span>
                            <p>{{ item.title }}</p>
                            <small v-if="item.note">{{ item.note }}</small>
                            <img src="@/static/img/company/dizuo.png" alt="">
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 企业文化 -->
    <div id="culture" v-if="hasCulture" class="Heziyun-corporateCulture Heziyun-padding">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-commodity-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{
                    page.cultureTitle || $t('company.corporateCulture.title') }}</span>
                <p v-intersect="{ class: 'bottom-top', delay: 100 }">{{
                    page.cultureIntro || $t('company.corporateCulture.subtitle') }}</p>
            </div>
            <div class="Heziyun-content">
                <div v-for="(item, index) in (page.customCulture ? page.culture : cultureKeys)" :key="item.id || item"
                    class="Heziyun-item" v-intersect="{ class: ['left-right', 'bottom-top', 'right-left'][index % 3], delay: 100 }">
                    <img :src="safeSiteUrl(item.image) || cultureIcons['/src/static/img/company/culture_' + (index % 3 + 1) + '.png']" alt="">
                    <div class="Heziyun-text">
                        <span>{{ page.customCulture ? item.title : $t(`company.corporateCulture.${item}.title`) }}</span>
                        <p>{{ page.customCulture ? item.description : $t(`company.corporateCulture.${item}.desc`) }}</p>
                        <a v-if="safeSiteUrl(item.url)" :href="safeSiteUrl(item.url)">{{ $t('index.goImmediately') }}</a>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 资质认证 -->
    <div id="certificates" v-if="certificates.length" class="Heziyun-qualifications Heziyun-padding">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-commodity-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{
                    $t('company.qualifications.title') }}</span>
                <p v-intersect="{ class: 'bottom-top', delay: 100 }"></p>
            </div>
            <div class="Heziyun-content" :class="{ 'hx-certificates': page.customCertificates }">
                <div class="Heziyun-dashedLine"><img src="@/static/img/company/auth_line.png" alt="">
                </div>
                <div class="Heziyun-location">
                    <div class="Heziyun-item" v-for="(item, index) in certificates" :key="item.id || index"
                        v-intersect="{ class: 'bottom-top', delay: index * 50 }">
                        <img v-if="!page.customCertificates" :src="getFullImageUrl(item.img)" alt="">
                        <img v-else-if="safeSiteUrl(item.image)" :src="safeSiteUrl(item.image)" :alt="item.title"
                            @click="preview = item" tabindex="0" role="button" @keydown.enter.prevent="preview = item">
                        <div class="Heziyun-flexmin">
                            <div class="Heziyun-time">{{ item.title }}</div>
                            <p v-if="page.customCertificates && item.issuer">{{ item.issuer }}</p>
                            <p>{{ page.customCertificates ? item.description : item.tips }}</p>
                            <a v-if="page.customCertificates && safeSiteUrl(item.url)" :href="safeSiteUrl(item.url)">{{ $t('index.goImmediately') }}</a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <AImagePreview v-if="preview" :visible="true" :src="safeSiteUrl(preview.image)" @update:visible="preview = null" />

    <!-- 荣誉之路 -->
    <div id="timeline" v-if="events.length" class="Heziyun-pathwayToGlory Heziyun-padding">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-commodity-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{ $t('company.honorRoad.title')
                }}</span>
                <p v-intersect="{ class: 'bottom-top', delay: 100 }">{{ $t('company.honorRoad.subtitle')
                }}</p>
            </div>
            <nav v-if="events.length > 5" class="hx-years">
                <a v-for="item in events" :key="item.id" :href="'#company-event-' + item.id">{{ item.date }}</a>
            </nav>
            <div class="Heziyun-content">
                <div class="Heziyun-item" v-for="(item, index) in events" :key="item.id" :id="'company-event-' + item.id"
                    v-intersect="{ class: 'left-right', delay: index * 50 }">
                    <div class="Heziyun-year">{{ item.date }}</div>
                    <div class="Heziyun-dividingLine">
                        <div class="Heziyun-circular"></div>
                        <div class="Heziyun-line"></div>
                    </div>
                    <div class="Heziyun-son">
                        <div class="Heziyun-itemSon">
                            <a v-if="itemHref(item)" :href="itemHref(item)">{{ item.title }}</a>
                            <span v-else>{{ item.title }}</span>
                            <p>{{ item.description || item.tips }}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 咨询反馈 -->
    <ContentRows v-if="page.offices?.length || page.contacts?.length" :rows="page.offices"
        :contacts="page.contacts" :title="page.feedbackIntro" />
    <ContentRows v-if="page.customFaq" faq :rows="page.faq" />
    <div id="feedback" v-if="hasFeedback" class="Heziyun-consultationFeedback Heziyun-padding">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-content">
                <div class="Heziyun-left" v-intersect="{ class: 'left-right', delay: 50 }">
                    <div class="Heziyun-title">{{ page.feedbackTitle || $t('company.feedback.title') }}</div>
                    <input type="text" :placeholder="$t('company.feedback.titlePlaceholder')"
                        v-model="feedbackData.title" :class="{ 'error': errors.title }" @input="validateContact">
                    <input type="text" :placeholder="$t('company.feedback.contactPlaceholder')"
                        v-model="feedbackData.contact" :class="{ 'error': errors.contact }"
                        @input="validateContactInfo">
                    <div class="Heziyun-title">{{ $t('company.feedback.descriptionLabel') }}</div>
                    <textarea :placeholder="$t('company.feedback.descriptionPlaceholder')"
                        v-model="feedbackData.description" :class="{ 'error': errors.description }"
                        @input="validateContent"></textarea>
                    <div class="Heziyun-submit">
                        <a-button @click="handleSubmit" :loading="submitting">{{ page.feedbackLabel || $t('company.feedback.submitButton') }}</a-button>
                    </div>
                </div>
                <div class="Heziyun-right">
                    <div class="Heziyun-title">
                        {{ $t('company.feedback.typeTitle') }}<i>{{ $t('company.feedback.required')
                        }}</i>
                    </div>
                    <div class="Heziyun-tyle">
                        <a-tooltip :content="item.name" v-for="(item, index) in feedback_types">
                            <div class="Heziyun-item Heziyun-textOverflow" :style="getActiveStyle(item.id)"
                                @click="typeSelection = item.id" :key="item.id"
                                v-intersect="{ class: 'right-left', delay: index * 50 }">
                                {{ item.name }}
                            </div>
                        </a-tooltip>
                    </div>
                </div>
            </div>
        </div>
    </div>

</template>

<style>
@import "@/static/css/color.css";
@import "@/static/font/font.css";
</style>

<style lang="less" scoped>
@font-face {
    font-family: "italices";
    font-weight: 400;
    src: url("@/static/font/file/italics.woff2") format("woff2");
    font-display: swap;
}

// banner图
.Heziyun-banners {
    position: relative;

    .Heziyun-bannerImg {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    .Heziyun-defaultWidth {
        position: relative;
        height: 100%;
        z-index: 1;

        .Heziyun-banner-title {
            color: #fff;
            align-items: center;

            p {
                text-align: center;
            }

            span {
                font-family: "italices";
            }
        }

    }
}


// 公司简介
.Heziyun-concise {
    background: url('@/static/img/company/summary.7fe07190.png') no-repeat;
    background-size: cover;
    height: 606px;
    position: relative;
    background-position: 50%;

    .Heziyun-defaultWidth {
        height: 100%;

        .Heziyun-content {
            display: flex;
            justify-content: space-between;
            height: 100%;

            .Heziyun-left {
                flex: 0.45;
                display: flex;
                flex-direction: column;
                gap: 1rem;

                .Heziyun-title {
                    color: rgba(9, 15, 25, 1);
                    font-size: 2rem;
                    font-family: "italices";

                    i {
                        color: #f39032;
                        font-style: normal;
                    }
                }

                p {
                    line-height: 1.8;
                    color: rgba(153, 153, 153, 1);
                    display: -webkit-box;
                    -webkit-box-orient: vertical;
                    -webkit-line-clamp: 10;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    word-break: break-all;
                }

                .Heziyun-option {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    width: 100%;
                    gap: 1rem;
                    position: absolute;
                    bottom: -1.5rem;

                    .Heziyun-item {
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        gap: 0.3rem;

                        span {
                            font-size: 0.8rem;
                            color: rgba(7, 70, 255, 1);
                            display: flex;
                            gap: 0.2rem;
                            align-items: flex-end;

                            i {
                                font-size: 1.3rem;
                                font-style: normal;
                            }
                        }

                        p {
                            color: rgba(102, 102, 102, 1);
                        }

                        img {
                            width: 5rem;
                        }
                    }
                }
            }

            .Heziyun-right {
                flex: 0.5;
                position: absolute;
                left: 0;
                top: 0;
                z-index: -1;
                width: 50%;
                mask-image: linear-gradient(to right, black 0%, black 75%, transparent 100%);

                img {
                    width: 100%;
                    box-shadow: 0px 1px 30px rgba(0, 0, 0, 0.1);
                }
            }
        }
    }
}

// 企业文化
.Heziyun-corporateCulture {
    background-color: rgb(243, 244, 247);

    .Heziyun-defaultWidth {
        .Heziyun-content {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 2rem;

            .Heziyun-item {
                background: linear-gradient(213.41deg, #f3f5f8 24.37%, #fff 80.13%), #fff;
                padding: 1.5rem 2rem;
                box-shadow: 27px 11px 24px rgba(210, 218, 227, .2), 0 24px 48px rgba(195, 203, 215, .14), -1px 1px 21px hsla(0, 0%, 100%, .9), inset -2px 2px 0 hsla(0, 0%, 100%, .94), inset 2px -2px 0 #fff;
                display: flex;
                align-items: center;
                gap: 0.5rem;
                border-radius: 8px;

                &:hover {
                    transform: scale(1.03);
                    box-shadow: 27px 8px 24px rgba(210, 218, 227, .14), 0 24px 48px rgba(195, 203, 215, .3), 27px 11px 24px rgba(210, 218, 227, .24), inset -3px 3px 0 hsla(0, 0%, 100%, .94), inset 4px -2px 0 #fff;
                }

                img {
                    width: 2.5rem;
                    height: 2.5rem;
                }

                .Heziyun-text {
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;

                    span {
                        font-size: 1.1rem;
                        font-weight: bold;
                    }

                    p {
                        color: #8c96a5;
                        font-size: 0.8rem;
                    }
                }
            }
        }
    }
}

// 资质认证
.Heziyun-qualifications {
    .Heziyun-defaultWidth {
        .Heziyun-content {
            height: 45rem;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;

            .Heziyun-dashedLine {
                img {
                    width: 100%;
                    height: 1.5rem;
                    object-fit: cover;
                }
            }

            .Heziyun-location {
                position: absolute;
                top: 1rem;
                left: 50%;
                transform: translateX(-50%);
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 7rem 2rem;
                width: 100%;
                flex-wrap: wrap;

                .Heziyun-item {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 0.5rem;
                    width: 10.5rem;
                    transition: all 0.3s ease;
                    -webkit-transition: all 0.3s ease;
                    -moz-transition: all 0.3s ease;
                    -ms-transition: all 0.3s ease;
                    -o-transition: all 0.3s ease;

                    &:hover {
                        filter: drop-shadow(27px 11px 24px rgba(210, 218, 227, .24)) drop-shadow(0 24px 48px rgba(195, 203, 215, .3)) drop-shadow(-1px 1px 21px rgba(255, 255, 255, .9));
                        margin-top: -20px;
                        transition: all 0.3s ease;
                        -webkit-transition: all 0.3s ease;
                        -moz-transition: all 0.3s ease;
                        -ms-transition: all 0.3s ease;
                        -o-transition: all 0.3s ease;
                    }

                    &:nth-child(6)~* {
                        flex-direction: column-reverse;
                    }

                    // 最后一个
                    &:last-child {
                        margin-right: 13rem;
                    }

                    img {
                        display: -ms-flexbox;
                        display: flex;
                        -ms-flex-align: center;
                        align-items: center;
                        width: 100%;
                        height: 260px;
                        padding: 11px;
                        background: radial-gradient(29.31% 101.63% at 72.5% -46.08%, rgba(253, 179, 255, .16) 12.47%, hsla(0, 0%, 100%, 0) 100%), radial-gradient(31.01% 107.52% at 88.92% -48.37%, rgba(179, 237, 255, .32) 12.47%, hsla(0, 0%, 100%, 0) 100%), linear-gradient(213.41deg, #f3f5f8 24.37%, #fff 80.13%), #fff;
                        box-shadow: 16px 7px 26px rgba(210, 218, 227, .37), 0 16px 30px rgba(195, 203, 215, .22), inset -2px 2px 0 hsla(0, 0%, 100%, .94), inset 2px -1px 0 #fff;
                        border-radius: 8px;
                        cursor: default;
                    }

                    .Heziyun-flexmin {
                        text-align: center;

                        .Heziyun-time {
                            font-weight: 600;
                            font-size: 1rem;
                            line-height: 1.7;
                            color: #161616;
                        }

                        p {
                            display: -webkit-box;
                            -webkit-box-orient: vertical;
                            -webkit-line-clamp: 2;
                            overflow: hidden;
                            text-overflow: ellipsis;
                            font-weight: 400;
                            font-size: 0.75rem;
                            line-height: 1.7;
                            text-align: center;
                            color: #8c96a5;
                        }
                    }


                }
            }
        }
    }
}

// 荣誉之路
.Heziyun-pathwayToGlory {
    background: url('@/static/img/company/pic_about_honor_bg@2x.webp') no-repeat center;
    background-size: cover;

    .Heziyun-defaultWidth {
        .Heziyun-content {
            display: flex;
            flex-direction: column;
            gap: 2rem;

            .Heziyun-item {
                display: flex;
                gap: 1rem;

                // 偶数
                &:nth-child(even) {
                    .Heziyun-dividingLine {
                        display: flex;
                        flex-direction: column;

                        .Heziyun-circular {
                            background-color: #1a66ff;
                        }
                    }
                }

                .Heziyun-year {
                    font-size: 2.3rem;
                    font-family: "din";
                    color: rgb(26, 102, 255);
                }

                .Heziyun-dividingLine {
                    display: flex;
                    flex-direction: column;

                    .Heziyun-circular {
                        width: 12px;
                        height: 12px;
                        border: 2px solid #1a66ff;
                        border-radius: 50%;
                        position: relative;
                        animation: pulses 2s infinite ease-in-out, rotate 4s infinite linear;
                        -webkit-animation: pulses 2s infinite ease-in-out, rotate 4s infinite linear;

                        &::before {
                            content: '';
                            position: absolute;
                            top: -4px;
                            left: -4px;
                            right: -4px;
                            bottom: -4px;
                            border: 2px solid rgba(26, 102, 255, 0.3);
                            border-radius: 50%;
                            animation: pulses 2s infinite 0.5s ease-in-out;
                            -webkit-animation: pulses 2s infinite 0.5s ease-in-out;
                        }
                    }

                    .Heziyun-line {
                        width: 2px;
                        height: calc(100% - 12px);
                        margin-left: 5px;
                        background: linear-gradient(1turn, hsla(0, 0%, 100%, 0), #1a66ff);
                        position: relative;
                        overflow: hidden;

                        &::after {
                            content: '';
                            position: absolute;
                            top: 0;
                            left: 0;
                            right: 0;
                            bottom: 0;
                            background: linear-gradient(to bottom,
                                    transparent 0%,
                                    rgba(26, 102, 255, 0.8) 50%,
                                    transparent 100%);
                            animation: shine 3s infinite linear;
                        }
                    }
                }

                @keyframes pulses {
                    0% {
                        transform: scale(1);
                        opacity: 1;
                    }

                    50% {
                        transform: scale(1.2);
                        opacity: 0.7;
                    }

                    100% {
                        transform: scale(1);
                        opacity: 1;
                    }
                }

                @keyframes rotate {
                    0% {
                        transform: rotate(0deg);
                    }

                    100% {
                        transform: rotate(360deg);
                    }
                }

                @keyframes shine {
                    0% {
                        transform: translateY(-100%);
                        opacity: 0;
                    }

                    20% {
                        opacity: 1;
                    }

                    100% {
                        transform: translateY(100%);
                        opacity: 0;
                    }
                }

                .Heziyun-son {
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;
                    width: 100%;

                    .Heziyun-itemSon {
                        border: 1.5px solid #fff;
                        border-radius: 4px;
                        box-shadow: 0 2px 4px 0 rgba(175, 190, 198, .15);
                        padding: 0.7rem 1rem;
                        display: flex;
                        flex-direction: column;
                        gap: 0.5rem;
                        background-color: #ffffff4a;

                        span {
                            font-size: 0.9rem;
                        }

                        p {
                            color: #858c99;
                            font-size: 0.7rem;
                        }
                    }
                }
            }


        }
    }
}

// 咨询反馈
.Heziyun-consultationFeedback {
    background: url('@/static/img/company/back3.jpg') no-repeat center;
    background-size: cover;

    .Heziyun-defaultWidth {
        .Heziyun-content {
            display: flex;
            justify-content: center;

            .Heziyun-left {
                width: 40%;
                display: flex;
                flex-direction: column;
                gap: 1rem;

                .Heziyun-title {
                    color: rgb(22, 32, 58);
                    font-size: 1rem;
                }

                input {
                    height: 2.2rem;
                    padding: 0 1rem;
                    width: 25rem;
                    border: 1px solid rgb(242, 245, 246);
                    background: radial-gradient(29.31% 101.63% at 72.5% -46.08%, rgba(253, 179, 255, 0.16) 12.47%, hsla(0, 0%, 100%, 0) 100%), radial-gradient(31.01% 107.52% at 88.92% -48.37%, rgba(179, 237, 255, 0.32) 12.47%, hsla(0, 0%, 100%, 0) 100%), linear-gradient(213.41deg, #f3f5f8 24.37%, #fff 80.13%), #fff;
                    box-shadow: 16px 7px 26px rgba(210, 218, 227, 0.37), 0 16px 30px rgba(195, 203, 215, 0.22), inset -2px 2px 0 hsla(0, 0%, 100%, 0.94), inset 2px -1px 0 #fff;

                    &::placeholder {
                        font-size: 0.788rem;
                    }

                    &:focus {
                        border-color: #1a66ff;

                        &::placeholder {
                            color: #1a66ff;
                        }
                    }
                }

                .error {
                    border: 1px solid red !important;
                    color: red;
                }

                .error::placeholder {
                    color: red !important;
                }


                textarea {
                    background: radial-gradient(29.31% 101.63% at 72.5% -46.08%, rgba(253, 179, 255, 0.16) 12.47%, hsla(0, 0%, 100%, 0) 100%), radial-gradient(31.01% 107.52% at 88.92% -48.37%, rgba(179, 237, 255, 0.32) 12.47%, hsla(0, 0%, 100%, 0) 100%), linear-gradient(213.41deg, #f3f5f8 24.37%, #fff 80.13%), #fff;
                    box-shadow: 16px 7px 26px rgba(210, 218, 227, 0.37), 0 16px 30px rgba(195, 203, 215, 0.22), inset -2px 2px 0 hsla(0, 0%, 100%, 0.94), inset 2px -1px 0 #fff;
                    padding: 1rem;
                    width: 25rem;
                    border: 1px solid rgb(242, 245, 246);
                    max-height: 12rem;
                    min-height: 12rem;
                    resize: none;
                    line-height: 1.7;

                    &::placeholder {
                        font-size: 0.788rem;
                    }

                    &:focus {
                        border-color: #1a66ff;

                        &::placeholder {
                            color: #1a66ff;
                        }
                    }

                    /* 滚动条样式 */
                    &::-webkit-scrollbar {
                        width: 4px;
                        height: 4px;
                    }

                    &::-webkit-scrollbar-thumb {
                        background-color: rgba(0, 0, 0, 0.6);
                        border-radius: 2px;
                    }

                    &::-webkit-scrollbar-track {
                        background-color: transparent;
                    }
                }

                .error {
                    border: 1px solid red !important;
                    color: red;
                }

                .error::placeholder {
                    color: red !important;
                }

                .Heziyun-submit {
                    width: fit-content;
                }

            }

            .Heziyun-right {
                width: 40%;
                display: flex;
                flex-direction: column;
                gap: 1rem;

                .Heziyun-title {
                    color: rgb(22, 32, 58);
                    font-size: 1rem;

                    i {
                        font-size: 0.8rem;
                        color: #1a66ff;
                        font-style: normal;
                    }
                }

                .Heziyun-tyle {
                    display: flex;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 0.5rem;

                    .Heziyun-item {
                        background-color: rgb(245, 247, 249);
                        color: rgb(40, 48, 70);
                        padding: 0.4rem 1rem;
                        font-size: 0.8rem;
                        cursor: pointer;
                        width: calc(100% / 4 - 1.5rem);
                        text-align: center;
                    }
                }
            }
        }
    }
}

/* Mobile Responsive Styles */
@media (max-width: 768px) {

    /* Banner Section */
    .Heziyun-banners {
        .Heziyun-defaultWidth {
            .Heziyun-banner-title {
                p {
                    font-size: 4vw;
                }
            }
        }
    }

    /* Company Introduction */
    .Heziyun-concise {
        background: transparent;
        padding: 0;
        height: auto;
        padding-bottom: 5vw;

        .Heziyun-defaultWidth {
            padding: 0;

            .Heziyun-content {
                flex-direction: column-reverse;

                .Heziyun-left {
                    flex: 1;
                    padding: 4vw;

                    .Heziyun-title {
                        font-size: 8vw;
                        text-align: center;
                    }

                    p {
                        font-size: 3.5vw;
                        text-align: center;
                    }

                    .Heziyun-option {
                        grid-template-columns: repeat(2, 1fr);
                        gap: 3vw;
                        margin-top: 4vw;
                        position: initial;

                        .Heziyun-item {
                            gap: 2vw;

                            span {
                                font-size: 3vw;

                                i {
                                    font-size: 4vw;
                                }
                            }

                            p {
                                font-size: 3.5vw;
                            }

                            img {
                                width: 15vw;
                            }
                        }
                    }
                }

                .Heziyun-right {
                    flex: 1;
                    position: absolute;
                    left: 0;
                    top: 0;
                    z-index: -1;
                    width: 100%;
                    height: 100%;
                    mask-image: linear-gradient(to top, black 0%, black 75%, transparent 100%);

                    img {
                        object-fit: cover;
                        height: 100%;
                    }
                }
            }
        }
    }

    /* Corporate Culture */
    .Heziyun-corporateCulture {
        .Heziyun-defaultWidth {
            .Heziyun-content {
                grid-template-columns: 1fr;
                gap: 3vw;
                padding: 4vw;

                .Heziyun-item {
                    padding: 3vw 4vw;
                    gap: 2vw;

                    img {
                        width: 8vw;
                        height: 8vw;
                    }

                    .Heziyun-text {
                        span {
                            font-size: 4vw;
                        }

                        p {
                            font-size: 3vw;
                        }
                    }
                }
            }
        }
    }

    /* Qualifications */
    .Heziyun-qualifications {
        .Heziyun-defaultWidth {
            .Heziyun-content {
                height: auto;
                padding: 6vw 0;

                .Heziyun-dashedLine {
                    display: none;
                    /* 移动端隐藏虚线 */
                }

                .Heziyun-location {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 4vw;
                    position: initial;
                    transform: translateX(0%);

                    .Heziyun-item {
                        width: auto;
                        flex-direction: column;
                        margin: 0 !important;

                        &:nth-child(6)~* {
                            flex-direction: column;
                            /* 统一方向 */
                        }

                        img {
                            height: 50vw;
                            width: 100%;
                            object-fit: contain;
                            padding: 2vw;
                        }

                        .Heziyun-flexmin {
                            width: 100%;

                            .Heziyun-time {
                                font-size: 4.5vw;
                                margin-bottom: 1vw;
                            }

                            p {
                                font-size: 3.5vw;
                                -webkit-line-clamp: 3;
                                /* 增加显示行数 */
                            }
                        }
                    }
                }
            }
        }
    }

    /* Pathway to Glory */
    .Heziyun-pathwayToGlory {
        .Heziyun-defaultWidth {
            .Heziyun-content {
                gap: 6vw;
                padding: 4vw;

                .Heziyun-item {
                    gap: 3vw;

                    .Heziyun-year {
                        font-size: 6vw;
                    }

                    .Heziyun-son {
                        .Heziyun-itemSon {
                            padding: 3vw;

                            span {
                                font-size: 3.5vw;
                            }

                            p {
                                font-size: 2.5vw;
                            }
                        }
                    }
                }
            }
        }
    }

    /* Consultation Feedback */
    .Heziyun-consultationFeedback {
        .Heziyun-defaultWidth {
            .Heziyun-content {
                flex-direction: column-reverse;
                /* 表单在下更符合移动端习惯 */
                padding: 6vw 4vw;
                gap: 8vw;

                .Heziyun-left {
                    width: 100%;

                    .Heziyun-title {
                        font-size: 5vw;
                        margin-bottom: 3vw;
                    }

                    input,
                    textarea {
                        width: 100%;
                        font-size: 4vw;
                        padding: 3vw 4vw;
                        margin-bottom: 3vw;
                        height: 10vw;

                        &::placeholder {
                            font-size: 3.5vw;
                        }
                    }

                    textarea {
                        min-height: 30vw;
                        max-height: 50vw;
                    }

                    .Heziyun-submit {
                        margin-top: 2vw;
                    }
                }

                .Heziyun-right {
                    width: 100%;


                    .Heziyun-title {
                        font-size: 5vw;
                        margin-bottom: 3vw;

                        i {
                            font-size: 4vw;
                        }
                    }

                    .Heziyun-tyle {
                        gap: 2vw;

                        .Heziyun-item {
                            width: 100%;
                            /* 全宽按钮更易点击 */
                            padding: 3vw;
                            font-size: 3.8vw;
                            border-radius: 1vw;
                            margin-bottom: 2vw;
                        }
                    }
                }
            }
        }
    }
}
</style>

<style scoped>
.Heziyun-banners picture { display: contents }
.Heziyun-concise .Heziyun-defaultWidth .Heziyun-content .Heziyun-left .hx-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr)); gap:24px; height:auto }
.Heziyun-concise.hx-profile { height:auto; min-height:min(606px,46vw) }
.hx-profile .Heziyun-defaultWidth .Heziyun-content .Heziyun-left { min-width:0; flex-basis:55% }
.hx-profile .Heziyun-defaultWidth .Heziyun-content .Heziyun-left > p { display:block; white-space:pre-line; overflow:visible }
.hx-profile .Heziyun-defaultWidth .Heziyun-content .Heziyun-left .Heziyun-option { position:static; margin-top:20px; overflow-wrap:anywhere }
@media (max-width:768px) {
    .hx-profile .Heziyun-defaultWidth .Heziyun-content .Heziyun-left { flex-basis:100% }
    .hx-profile .Heziyun-defaultWidth .Heziyun-content .Heziyun-left .hx-stats { grid-template-columns:repeat(auto-fit,minmax(min(100%,125px),1fr)); gap:18px }
}
.Heziyun-option small { display:block; margin-top:6px; font-size:13px; line-height:1.4 }
.Heziyun-qualifications .Heziyun-defaultWidth .hx-certificates { height:auto }
.Heziyun-qualifications .hx-certificates .Heziyun-dashedLine { position:absolute }
.Heziyun-qualifications .Heziyun-defaultWidth .hx-certificates .Heziyun-location { position:relative; top:0; left:0; transform:none }
.Heziyun-qualifications .Heziyun-defaultWidth .hx-certificates .Heziyun-location .Heziyun-item img { object-fit:contain; cursor:zoom-in }
.hx-years { display:flex; flex-wrap:wrap; gap:16px; justify-content:center; margin-block:20px }
.hx-years a,.hx-certificates a { color:var(--hz-primary,#235ed5) }
[id] { scroll-margin-top:125px }
</style>
