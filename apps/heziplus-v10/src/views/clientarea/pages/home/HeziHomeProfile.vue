<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AccountAvatar from '@/components/AccountAvatar.vue'
import { clientHref } from '../../routes.js'
import warningIcon from './hezi-assets/profile/exclamationMark.svg'
import ipIcon from './hezi-assets/profile/ip.svg'
import emailIcon from './hezi-assets/profile/mailbox.svg'
import phoneIcon from './hezi-assets/profile/phone.svg'
import timeIcon from './hezi-assets/profile/time.svg'
import userIcon from './hezi-assets/profile/user.svg'
import scoreLevelOne from './hezi-assets/profile/itemDivid1.svg'
import scoreLevelTwo from './hezi-assets/profile/itemDivid2.svg'
import scoreLevelThree from './hezi-assets/profile/itemDivid3.svg'
import scoreLevelFour from './hezi-assets/profile/itemDivid4.svg'

const props = defineProps({
    profile: { type: Object, required: true },
    certification: Object,
    certificationHref: String,
    activity: Object,
    date: { type: Function, required: true },
    labels: { type: Function, required: true },
})
defineEmits(['copy'])

const { locale } = useI18n({ useScope: 'global' })
const messages = {
    'zh-CN': {
        id: '账户 ID', email: '邮箱', phone: '电话', lastTime: '登录时间', lastIp: '登录IP',
        editEmail: '修改邮箱', bindEmail: '绑定邮箱', editPhone: '修改手机', bindPhone: '绑定手机',
        verify: '去实名', verifyCompany: '企业去认证', verified: '已实名', goVerify: '前往实名认证',
        reminder: '温馨提醒：为共同守护您的账号安全，防范支付风险，我们需要您完成实名认证后再购买云服务。这既是法规要求，也能为您的资产安全多加一道保障。',
        bands: '安全分等级：低于 40 分为裸奔状态，40 分起基本防护，70 分起铜墙铁壁，90 分起金刚不坏。',
    },
    'zh-HK': {
        id: '帳戶 ID', email: '郵箱', phone: '電話', lastTime: '登入時間', lastIp: '登入 IP',
        editEmail: '修改郵箱', bindEmail: '綁定郵箱', editPhone: '修改手機', bindPhone: '綁定手機',
        verify: '去實名', verifyCompany: '企業去認證', verified: '已實名', goVerify: '前往實名認證',
        reminder: '溫馨提醒：為共同守護您的帳號安全，防範支付風險，我們需要您完成實名認證後再購買雲端服務。這既是法規要求，也能為您的資產安全多加一道保障。',
        bands: '安全分等級：低於 40 分為裸奔狀態，40 分起基本防護，70 分起銅牆鐵壁，90 分起金剛不壞。',
    },
    'en-US': {
        id: 'Account ID', email: 'Email', phone: 'Phone', lastTime: 'Last login', lastIp: 'Login IP',
        editEmail: 'Edit email', bindEmail: 'Link email', editPhone: 'Edit phone', bindPhone: 'Link phone',
        verify: 'Verify identity', verifyCompany: 'Verify company', verified: 'Identity verified', goVerify: 'Verify identity',
        reminder: 'Complete identity verification before purchasing cloud services to meet regulatory requirements and protect your account and funds.',
        bands: 'Security score: Unprotected below 40, basic from 40, strong from 70, and highest from 90.',
    },
}
const text = computed(() => messages[locale.value] || messages['zh-CN'])
const companyVerified = computed(() => Number(props.certification?.company?.status) === 1)
const verified = computed(() => Number(props.certification?.is_certification) === 1 || Number(props.certification?.person?.status) === 1 || companyVerified.value)
const verificationId = computed(() => companyVerified.value
    ? props.certification?.company?.certify_id
    : Number(props.certification?.certification_show_certify_id) === 1 ? props.certification?.person?.certify_id : '')
const showReminder = computed(() => Boolean(props.certificationHref && props.certification && Object.keys(props.certification).length && !verified.value))
const avatar = computed(() => ({ id: props.profile.id, avatar: props.profile.avatar, username: props.profile.username }))
const securityBadge = computed(() => {
    const { email, phone, credit } = props.profile
    const score = (email || phone ? 40 : 0) + (email && phone ? 30 : 0) + (verified.value ? 20 : 0) + (Number(credit) > 0 ? 10 : 0)
    if (score >= 90) return scoreLevelFour
    if (score >= 70) return scoreLevelThree
    return score >= 40 ? scoreLevelTwo : scoreLevelOne
})
</script>

<template>
    <section class="hezi-home-profile" :aria-label="labels('account')">
        <div v-if="showReminder" class="hezi-home-verification-banner">
            <p><img :src="warningIcon" alt="">{{ text.reminder }}</p>
            <a :href="certificationHref">{{ text.goVerify }}</a>
        </div>
        <div class="hezi-home-profile-user">
            <span class="hezi-home-profile-avatar"><AccountAvatar :account="avatar" /></span>
            <div class="hezi-home-profile-name">
                <strong>{{ profile.username || '—' }}</strong>
                <img v-if="profile.id" :src="securityBadge" :alt="text.bands" :title="text.bands">
            </div>
            <dl class="hezi-home-profile-fields">
                <div class="hezi-home-profile-row hezi-home-profile-id">
                    <dt><img :src="userIcon" alt="">{{ text.id }}<span class="hezi-profile-separator" aria-hidden="true">{{ labels('labelSeparator') }}</span></dt>
                    <dd>{{ profile.id ?? '—' }}</dd>
                </div>
                <div class="hezi-home-profile-row hezi-home-profile-contact hezi-home-profile-email">
                    <dt><img :src="emailIcon" alt="">{{ text.email }}<span class="hezi-profile-separator" aria-hidden="true">{{ labels('labelSeparator') }}</span></dt>
                    <dd><span :title="profile.email">{{ profile.email || '—' }}</span><a :href="clientHref('account')">{{ profile.email ? text.editEmail : text.bindEmail }}</a></dd>
                </div>
                <div class="hezi-home-profile-row hezi-home-profile-time">
                    <dt><img :src="timeIcon" alt="">{{ text.lastTime }}<span class="hezi-profile-separator" aria-hidden="true">{{ labels('labelSeparator') }}</span></dt>
                    <dd>{{ date(activity?.create_time) }}</dd>
                </div>
                <div v-if="certificationHref" class="hezi-home-profile-verification">
                    <dt>{{ labels('certification') }}</dt>
                    <dd>
                        <button v-if="verified && verificationId" type="button" :aria-label="`${text.verified} ${labels('copyId')}`" @click="$emit('copy', verificationId)">{{ text.verified }}</button>
                        <span v-else-if="verified">{{ text.verified }}</span>
                        <a v-else :href="certificationHref">{{ text.verify }}</a>
                        <button v-if="companyVerified && certification?.company?.certify_id" type="button" :aria-label="`${labels('companyCertified')} ${labels('copyId')}`" @click="$emit('copy', certification.company.certify_id)">{{ labels('companyCertified') }}</button>
                        <span v-else-if="companyVerified">{{ labels('companyCertified') }}</span>
                        <a v-else :href="certificationHref">{{ text.verifyCompany }}</a>
                    </dd>
                </div>
                <div class="hezi-home-profile-row hezi-home-profile-contact hezi-home-profile-phone">
                    <dt><img :src="phoneIcon" alt="">{{ text.phone }}<span class="hezi-profile-separator" aria-hidden="true">{{ labels('labelSeparator') }}</span></dt>
                    <dd><span :title="profile.phone">{{ profile.phone || '—' }}</span><a :href="clientHref('account')">{{ profile.phone ? text.editPhone : text.bindPhone }}</a></dd>
                </div>
                <div class="hezi-home-profile-row hezi-home-profile-ip">
                    <dt><img :src="ipIcon" alt="">{{ text.lastIp }}<span class="hezi-profile-separator" aria-hidden="true">{{ labels('labelSeparator') }}</span></dt>
                    <dd>{{ activity?.ip || '—' }}</dd>
                </div>
            </dl>
        </div>
    </section>
</template>

<style scoped>
.hezi-home-profile {
    --font-scale: var(--hezi-home-font-scale, 1);
    --hezi-profile-name: #232630;
    --hezi-profile-label: #454d5a;
    --hezi-profile-link: #005cff;
    --hezi-profile-art: linear-gradient(to bottom, transparent 70%, var(--client-panel, #fff)), url('./hezi-assets/profile/banner-pcc.webp');
    padding: var(--hezi-home-gap, 16px) var(--hezi-home-inset, 14px) var(--hezi-home-gap, 16px);
    color: #242a35;
    background-image: var(--hezi-profile-art);
    background-position: center, 70% top;
    background-size: auto, auto 226px;
    background-repeat: no-repeat;
}
.hezi-home-verification-banner {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: var(--hezi-home-gap, 16px);
    padding: 12px;
    color: #fff;
    background: linear-gradient(90deg, #3b82f6d4, #1d4ed8db);
    border: 1.5px solid #ffffffb3;
    border-radius: 12px !important;
    box-shadow: 0 8px 18px #12224b27;
    font-size: 14px;
    line-height: 1.55;
    overflow-wrap: anywhere;
}
.hezi-home-verification-banner p { display: flex; align-items: flex-start; gap: 8px; margin: 0; }
.hezi-home-verification-banner img { flex: none; width: 15px; height: 15px; margin-top: 3px; }
.hezi-home-profile .hezi-home-verification-banner a {
    align-self: flex-end;
    display: inline-flex;
    align-items: center;
    flex: none;
    min-height: 44px;
    padding: 6px 12px;
    border-radius: 8px !important;
    background: #5182ef;
    color: #fff;
    font-weight: 600;
    text-decoration: none;
}
.hezi-home-profile .hezi-home-verification-banner a:hover { color: #1d4ed8; background: #fff; }
.hezi-home-profile-user {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 12px;
}
.hezi-home-profile-avatar {
    width: 52px;
    height: 52px;
    overflow: hidden;
    border: 2px solid #fff;
    border-radius: 50% !important;
    background: #e9f1ff;
    color: #174cba;
    box-shadow: 8px 8px 20px #3763aa65;
}
.hezi-home-profile-avatar :deep(img) { display: block; width: 100%; height: 100%; object-fit: cover; }
.hezi-home-profile-name { display: flex; min-width: 0; flex-wrap: wrap; align-items: center; gap: 4px 8px; color: var(--hezi-profile-name); font-size: clamp(18px, 1.75vw, 24px); line-height: 1.28; }
.hezi-home-profile-name strong { overflow-wrap: anywhere; }
.hezi-home-profile-name img { width: 86px; max-width: 100%; height: 26px; object-fit: contain; }
.hezi-home-profile-fields {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
    grid-template-areas: 'id time' 'ip ip' 'email email' 'verification verification' 'phone phone';
    gap: 12px;
    align-items: start;
    min-width: 0;
    margin: 0;
    padding: 12px;
    color: var(--hezi-profile-label);
}
.hezi-home-profile-row,
.hezi-home-profile-verification { display: grid; align-content: start; min-width: 0; gap: 3px; }
.hezi-home-profile-id { grid-area: id; }
.hezi-home-profile-email { grid-area: email; }
.hezi-home-profile-time { grid-area: time; }
.hezi-home-profile-verification { grid-area: verification; }
.hezi-home-profile-phone { grid-area: phone; }
.hezi-home-profile-ip { grid-area: ip; }
.hezi-profile-separator { display: none; }
.hezi-home-profile-fields dt { display: flex; align-items: center; gap: 5px; color: var(--hezi-profile-label); font-size: 12px; font-weight: 500; }
.hezi-home-profile-row dt img { flex: none; width: 14px; height: 14px; }
.hezi-home-profile-fields dd { min-width: 0; margin: 0; font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
.hezi-home-profile-contact dd { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.hezi-home-profile-contact dd span { min-width: 0; }
.hezi-home-profile-verification dd { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.hezi-home-profile .hezi-home-profile-fields :is(a, button),
.hezi-home-profile .hezi-home-profile-verification dd span {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 5px 10px;
    border: 0;
    border-radius: 8px !important;
    background: transparent;
    color: var(--hezi-profile-link);
    font: inherit;
    font-size: 13px;
    line-height: 1.3;
    text-decoration: none;
}
.hezi-home-profile-contact dd a { flex: none; white-space: nowrap; }
.hezi-home-profile .hezi-home-profile-contact a:hover { text-decoration: underline; }
.hezi-home-profile .hezi-home-profile-fields .hezi-home-profile-verification :is(a, span, button) { color: #fff; background: #888e96; }
.hezi-home-profile .hezi-home-profile-fields .hezi-home-profile-verification :is(span, button) { background: #3371db; }
.hezi-home-profile .hezi-home-profile-fields .hezi-home-profile-verification a:hover { background: #626c7a; }
.hezi-home-profile .hezi-home-profile-verification dd span { min-height: 28px; }
.hezi-home-profile .hezi-home-profile-fields :is(a, button):focus-visible { outline: 2px solid var(--hezi-profile-link); outline-offset: 2px; }
.hezi-home-profile .hezi-home-verification-banner a:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

html[data-theme='dark'] .hezi-home-profile {
    --hezi-profile-name: var(--client-text);
    --hezi-profile-label: var(--client-text);
    --hezi-profile-link: #89b9ff;
    --hezi-profile-art: linear-gradient(to bottom, #11192560, var(--client-panel)), linear-gradient(#131a2a93, #131a2a93), url('./hezi-assets/profile/banner-pcc.webp');
    color: var(--client-text);
    background-position: center, center, 70% top;
    background-size: auto, auto, auto 226px;
}
html[data-theme='dark'] .hezi-home-profile-row dt img { filter: invert(1); }

@media (min-width: 720px) {
    .hezi-home-profile {
        padding: var(--hezi-home-gap, 16px) var(--hezi-home-inset, 30px) max(24px, var(--hezi-home-gap, 16px));
        background-position: center;
        background-size: cover;
    }
    .hezi-home-verification-banner { flex-direction: row; align-items: center; justify-content: space-between; padding: 8px 12px; }
    .hezi-home-verification-banner p { max-width: 75ch; }
    .hezi-home-profile .hezi-home-verification-banner a { align-self: center; min-height: 36px; }
    .hezi-home-profile-user { align-items: start; gap: 8px var(--hezi-home-gap, 16px); }
    .hezi-home-profile-avatar { grid-row: span 2; width: 64px; height: 64px; }
    .hezi-home-profile-fields {
        grid-column: 2;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-template-areas: 'id time' 'email email' 'verification verification' 'phone ip';
        gap: 10px 16px;
        max-width: 50rem;
        padding: 0;
    }
    .hezi-home-profile-contact dd { flex-wrap: wrap; justify-content: flex-start; gap: 4px 8px; }
    .hezi-home-profile .hezi-home-profile-fields :is(a, button) { min-height: 28px; }
    html[data-theme='dark'] .hezi-home-profile { background-position: center; background-size: cover; }
}

@media (min-width: 1024px) {
    .hezi-home-profile {
        min-height: clamp(206px, 14.5vw, 329px);
        padding: clamp(13px, .93vw, 21px) var(--hezi-home-inset, 30px) clamp(26px, 2vw, 45px);
    }
    .hezi-home-verification-banner {
        min-height: clamp(44px, 3vw, 68px);
        margin-bottom: clamp(20px, 1.37vw, 31px);
        padding: 6px clamp(14px, 1vw, 23px);
        font-size: max(12px, calc(clamp(13px, .9vw, 20px) * var(--font-scale)));
    }
    .hezi-home-verification-banner p { max-width: none; align-items: center; }
    .hezi-home-verification-banner img { width: clamp(14px, .95vw, 22px); height: auto; margin-top: 0; }
    .hezi-home-profile .hezi-home-verification-banner a {
        min-height: clamp(28px, 1.59vw, 36px);
        padding: 2px clamp(10px, .68vw, 15px);
        border-radius: 0 !important;
        font-weight: 400;
        white-space: nowrap;
    }
    .hezi-home-profile-user {
        grid-template-columns: auto minmax(0, 1fr);
        gap: clamp(8px, .77vw, 17px) clamp(27px, 1.98vw, 45px);
    }
    .hezi-home-profile-avatar {
        --avatar-size: clamp(64px, 4.6vw, 104px);
        width: var(--avatar-size);
        height: var(--avatar-size);
    }
    .hezi-home-profile-name { gap: 10px; padding-top: clamp(1px, .16vw, 4px); font-size: max(16px, calc(clamp(18px, 1.17vw, 27px) * var(--font-scale))); }
    .hezi-home-profile-name img { width: clamp(87px, 5.84vw, 133px); height: auto; }
    .hezi-home-profile-fields {
        grid-template-columns: minmax(0, .65fr) minmax(0, 1.25fr) minmax(0, 1.1fr);
        grid-template-areas: 'id email time' 'verification phone ip';
        align-items: center;
        gap: clamp(5px, .48vw, 11px) clamp(13px, 1.41vw, 32px);
        width: min(100%, clamp(600px, 44vw, 1000px));
        max-width: none;
        font-size: max(12px, calc(clamp(13px, .9vw, 20px) * var(--font-scale)));
    }
    .hezi-home-profile-row { display: flex; align-items: baseline; gap: 6px; }
    .hezi-home-profile-fields dt, .hezi-home-profile-fields dd { font-size: inherit; font-weight: 600; }
    .hezi-home-profile-row dt { display: inline-flex; flex: none; gap: 0; white-space: nowrap; }
    .hezi-home-profile-row dt img { width: clamp(14px, .91vw, 21px); height: clamp(14px, .91vw, 21px); margin-right: 6px; }
    .hezi-profile-separator { display: inline; }
    .hezi-home-profile-contact dd { align-items: baseline; flex-wrap: nowrap; gap: 4px clamp(8px, .7vw, 16px); }
    .hezi-home-profile-contact dd span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hezi-home-profile .hezi-home-profile-fields :is(a, button),
    .hezi-home-profile .hezi-home-profile-verification dd span { min-height: 0; padding: 0; font-size: inherit; }
    .hezi-home-profile-verification dt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .hezi-home-profile-verification dd { gap: 6px clamp(10px, 1vw, 23px); }
    .hezi-home-profile .hezi-home-profile-verification dd :is(a, span, button) {
        padding: 3px clamp(8px, .52vw, 12px);
        border-radius: 3px !important;
        font-size: clamp(11px, .72vw, 16px);
        white-space: nowrap;
    }
}

@media (max-width: 768px) {
    .hezi-home-profile {
        padding: clamp(12px, 4.1vw, 22px) var(--hezi-home-inset, 14px) 0;
        background-color: var(--client-panel, #fff);
        background-image: none;
    }
    .hezi-home-profile-user {
        --hezi-profile-art-height: clamp(465px, 129vw, 600px);
        --hezi-profile-art-offset: calc(-.28 * var(--hezi-profile-art-height));
        --hezi-profile-tint: #eff6ff91;
        padding: clamp(19px, 5.3vw, 30px) clamp(16px, 5.1vw, 30px) 16px;
        align-items: start;
        gap: clamp(12px, 5vw, 24px) clamp(14px, 4.9vw, 25px);
        /* Fade at the image edge even when account details wrap to multiple lines. */
        background-image: linear-gradient(var(--hezi-profile-tint), var(--client-panel, #fff) 98%), url('./hezi-assets/profile/banner-pcc.webp');
        background-position: center top, center var(--hezi-profile-art-offset);
        background-size: 100% calc(var(--hezi-profile-art-height) + var(--hezi-profile-art-offset) + 2px), auto var(--hezi-profile-art-height);
        background-repeat: no-repeat;
    }
    html[data-theme='dark'] .hezi-home-profile-user {
        --hezi-profile-tint: #101a30ca;
    }
    .hezi-home-verification-banner {
        flex-direction: column;
        align-items: stretch;
        gap: clamp(8px, 3.3vw, 17px);
        margin-bottom: 0;
        padding: clamp(12px, 3.1vw, 16px);
        padding-block-end: clamp(10px, 2.1vw, 12px);
        border-radius: 0 !important;
        font-size: clamp(14px, 3.15vw, 16px);
    }
    .hezi-home-verification-banner p { min-width: 0; max-width: none; }
    .hezi-home-profile .hezi-home-verification-banner a,
    .hezi-home-profile .hezi-home-profile-fields .hezi-home-profile-verification dd :is(a, button) {
        position: relative;
        isolation: isolate;
        background: transparent;
        border-radius: 0 !important;
    }
    .hezi-home-profile .hezi-home-verification-banner a::before,
    .hezi-home-profile .hezi-home-profile-fields .hezi-home-profile-verification dd :is(a, button)::before {
        content: '';
        position: absolute;
        z-index: -1;
        inset: var(--hezi-profile-action-inset, 7px) 0;
        border-radius: inherit;
        background-color: var(--hezi-profile-action-fill, #526784);
    }
    .hezi-home-profile .hezi-home-verification-banner a {
        --hezi-profile-action-fill: #fff;
        --hezi-profile-action-inset: 4px;
        color: #1d4ed8;
        align-self: flex-end;
        justify-content: center;
        min-height: 44px;
        min-width: clamp(112px, 28.8vw, 148px);
        padding: 4px 14px;
        font-size: clamp(13px, 3vw, 16px);
    }
    .hezi-home-profile .hezi-home-verification-banner a:hover { --hezi-profile-action-fill: #eef4ff; background: transparent; }
    .hezi-home-profile .hezi-home-profile-fields .hezi-home-profile-verification dd a:hover { --hezi-profile-action-fill: #626c7a; background: transparent; }
    .hezi-home-profile-verification dd button { --hezi-profile-action-fill: #3371db; }
    .hezi-home-profile-verification dd { gap: 8px clamp(8px, 3.7vw, 19px); }
    .hezi-home-profile-verification dd > :is(a, button, span) { min-width: clamp(58px, 14.4vw, 74px); }
    .hezi-home-profile-verification dd > :nth-child(2) { min-width: clamp(80px, 20.5vw, 105px); }
    .hezi-home-profile-avatar {
        --avatar-size: clamp(64px, 18vw, 92px);
        grid-row: span 2;
        width: var(--avatar-size);
        height: var(--avatar-size);
    }
    .hezi-home-profile-name { font-size: clamp(19px, 4.5vw, 24px); }
    .hezi-home-profile-name strong { min-width: 0; max-width: 100%; }
    .hezi-home-profile-name img { width: clamp(84px, 24.5vw, 128px); height: auto; }
    .hezi-home-profile-fields {
        grid-column: 2;
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas: 'id' 'email' 'time' 'verification' 'phone' 'ip';
        gap: clamp(7px, 1.8vw, 9px);
        padding: 0;
        font-size: clamp(13px, 3vw, 15px);
    }
    .hezi-home-profile-row { display: flex; align-items: baseline; gap: 6px; }
    .hezi-home-profile-row dt { flex: none; font-weight: 600; font-size: inherit; gap: 0; white-space: nowrap; }
    .hezi-home-profile-row dt img { margin-inline-end: 5px; }
    .hezi-home-profile-row dd { flex: 1 1 0; font-size: inherit; }
    .hezi-profile-separator { display: inline; }
    .hezi-home-profile-contact dd { flex-wrap: wrap; justify-content: flex-start; align-items: baseline; gap: 0 8px; }
    .hezi-home-profile .hezi-home-profile-fields :is(a, button) { min-height: 44px; font-size: 13px; }
    .hezi-home-profile .hezi-home-profile-verification dd span { border-radius: 0 !important; }
    .hezi-home-profile .hezi-home-profile-contact a { padding: 0; }
    .hezi-home-profile-email { position: relative; padding-bottom: 44px; }
    .hezi-home-profile-email dd { display: block; }
    .hezi-home-profile-email dd a { position: absolute; inset-block-end: 0; inset-inline-start: 6px; }
    .hezi-home-profile-verification dt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
}
@media (max-width: 479px) {
    .hezi-home-profile-user { padding: 16px 12px 8px; align-items: center; gap: 14px 12px; }
    .hezi-home-profile-avatar { grid-row: auto; --avatar-size: clamp(54px, 16vw, 68px); }
    .hezi-home-profile-fields {
        grid-column: 1 / -1;
        gap: 4px;
        border-top: 1px solid var(--client-border, #d4deea);
        padding-top: 10px;
        line-height: 1.55;
    }
    .hezi-home-profile-row {
        display: grid;
        grid-template-columns: 6.7em minmax(0, 1fr);
        align-items: baseline;
        min-height: 28px;
    }
    .hezi-home-profile-row dt { font-size: 12px; font-weight: 500; }
    .hezi-home-profile-contact dd { display: flex; justify-content: space-between; }
    .hezi-home-profile-email { padding-bottom: 0; }
    .hezi-home-profile-email dd a { position: static; }
    .hezi-home-profile-verification dd { gap: 0 8px; }
    .hezi-home-profile .hezi-home-profile-fields .hezi-home-profile-verification dd :is(a, button, span) {
        flex: 1 1 0;
        padding-inline: 5px;
        text-align: center;
        font-size: 12px;
    }
}
@media (min-width: 600px) and (max-width: 768px) {
    .hezi-home-verification-banner { flex-direction: row; align-items: center; }
    .hezi-home-profile .hezi-home-verification-banner a { align-self: center; }
    .hezi-home-profile-email { padding-bottom: 0; }
    .hezi-home-profile-email dd { display: flex; }
    .hezi-home-profile-email dd a { position: static; }
}
@media (min-width: 769px) and (pointer: coarse) {
    .hezi-home-profile .hezi-home-verification-banner a,
    .hezi-home-profile .hezi-home-profile-fields :is(a, button) { min-height: 14px; }
}
@media (prefers-reduced-motion: no-preference) {
    .hezi-home-profile .hezi-home-verification-banner a,
    .hezi-home-profile .hezi-home-profile-fields :is(a, button) {
        transition: color var(--hezi-home-motion, 180ms ease), background-color var(--hezi-home-motion, 180ms ease), transform var(--hezi-home-motion, 180ms ease);
    }
    .hezi-home-profile .hezi-home-verification-banner a:active,
    .hezi-home-profile .hezi-home-profile-fields :is(a, button):active { transform: scale(.97); }
    @media (hover: hover) {
        .hezi-home-profile .hezi-home-verification-banner a:hover:not(:active),
        .hezi-home-profile .hezi-home-profile-verification dd :is(a, button):hover:not(:active) { transform: translateY(-1px); }
    }
}
</style>
