<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { fromEntries } from '@/utils/compat.js'
import { Alert as AAlert, Button as AButton, Spin as ASpin } from '@arco-design/web-vue'
import { catalogHref, clientHref } from '../../routes.js'
import emptyProducts from './hezi-assets/details/wu.webp'
import emptyContact from './hezi-assets/details/beAboutTo.webp'
import qrIcon from './hezi-assets/details/qrCode.svg'
import referralImage from './hezi-assets/details/credit-card.png'
import enrollmentImage from './hezi-assets/details/recommend-img.png'
import rewardIcon from './hezi-assets/details/reword.png'

const props = defineProps({
    products: { type: Array, required: true },
    productsLoading: Boolean,
    productsError: String,
    contact: { type: Object, required: true },
    contactImage: String,
    contactTips: { type: Array, required: true },
    referralAllowed: Boolean,
    promoter: Object,
    referralHref: String,
    copyLink: { type: Function, required: true },
    money: { type: Function, required: true },
    date: { type: Function, required: true },
    labels: { type: Function, required: true },
})
defineEmits(['reload-products', 'start-referral'])

const { locale } = useI18n({ useScope: 'global' })
const messages = {
    'zh-CN': { products: '产品列表', product: '产品名', contact: '联系我们', rewards: '查看奖励', link: '推介链接', copy: '复制链接', withdrawable: '可提现奖励金额', invite: '发送推介链接给有需要的人，邀请他人购买商品时，', send: '请将以下链接发给被推介者', enroll: '商品推介计划', benefit: '开通推介计划，享受推介奖励', start: '立刻开启' },
    'zh-HK': { products: '產品清單', product: '產品名稱', contact: '聯絡我們', rewards: '查看獎勵', link: '推介連結', copy: '複製連結', withdrawable: '可提現獎勵金額', invite: '發送推介連結給有需要的人，邀請他人購買商品時，', send: '請將以下連結發給被推介者', enroll: '商品推廣計劃', benefit: '開通推介計劃，享受推介獎勵', start: '立刻開啟' },
    'en-US': { products: 'Product list', product: 'Product name', contact: 'Contact us', rewards: 'View rewards', link: 'Referral link', copy: 'Copy link', withdrawable: 'Withdrawable rewards', invite: 'Invite others to purchase products by sharing your referral link.', send: 'Send them the link below.', enroll: 'Product referral program', benefit: 'Join the referral program to earn rewards.', start: 'Open now' },
}
const text = computed(() => messages[locale.value] || messages['zh-CN'])
const copied = ref(false)
let copyTimer
let mounted = true

function clearCopied() {
    clearTimeout(copyTimer)
    copied.value = false
}

async function copyReferralLink() {
    const url = props.promoter?.url
    if (!url || !await props.copyLink(url) || !mounted || props.promoter?.url !== url) return
    clearTimeout(copyTimer)
    copied.value = true
    copyTimer = setTimeout(clearCopied, 1800)
}

watch(() => props.promoter?.url, clearCopied)
onBeforeUnmount(() => {
    mounted = false
    clearTimeout(copyTimer)
})

const dueFormatter = computed(() => new Intl.DateTimeFormat(locale.value, {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}))

function dueDate(value, fallback) {
    const time = new Date(Number(value) * 1000)
    if (!(Number(value) > 0) || !Number.isFinite(time.getTime())) return '--'
    if (!locale.value.startsWith('zh')) return fallback(value)
    const parts = fromEntries(dueFormatter.value.formatToParts(time).map(({ type, value }) => [type, value]))
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`
}

function dueSoon(value) {
    const time = Number(value)
    return time > 0 && time - Date.now() / 1000 <= 864000
}

const productRows = computed(() => props.products.map(product => ({
    id: product.id,
    name: product.product_name,
    href: clientHref('productdetail', { id: product.id }),
    ip: product.ip || '--',
    due: dueDate(product.due_time, props.date),
    dueSoon: dueSoon(product.due_time),
    note: product.client_notes || '--',
})))
</script>

<template>
    <div class="hezi-home-details" :class="{ 'has-referral': referralAllowed }">
        <div class="hezi-home-detail-column">
            <section class="hezi-home-card hezi-home-products" aria-labelledby="hezi-home-products-title">
                <h2 id="hezi-home-products-title">{{ text.products }}</h2>
                <AAlert v-if="productsError" type="error">
                    {{ productsError }}
                    <template #action><AButton size="mini" type="text" @click="$emit('reload-products')">{{ labels('retry') }}</AButton></template>
                </AAlert>
                <ASpin :loading="productsLoading" class="hezi-home-product-state">
                    <template v-if="productRows.length">
                        <div class="hezi-home-product-table" role="region" aria-labelledby="hezi-home-products-title" tabindex="0">
                            <table>
                                <thead><tr><th scope="col">{{ text.product }}</th><th scope="col"><span class="hezi-home-ip-heading">{{ labels('ip') }}</span></th><th scope="col">{{ labels('due') }}</th><th scope="col">{{ labels('note') }}</th></tr></thead>
                                <tbody>
                                    <tr v-for="product in productRows" :key="product.id">
                                        <td><a :href="product.href" :title="product.name">{{ product.name }}</a></td>
                                        <td :title="product.ip">{{ product.ip }}</td>
                                        <td :class="{ 'due-soon': product.dueSoon }">{{ product.due }}</td>
                                        <td :title="product.note">{{ product.note }}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <ul class="hezi-home-product-list" role="list">
                            <li v-for="product in productRows" :key="product.id">
                                <a :href="product.href">{{ product.name }}</a>
                                <dl>
                                    <div><dt>{{ labels('ip') }}</dt><dd>{{ product.ip }}</dd></div>
                                    <div><dt>{{ labels('due') }}</dt><dd :class="{ 'due-soon': product.dueSoon }">{{ product.due }}</dd></div>
                                    <div><dt>{{ labels('note') }}</dt><dd>{{ product.note }}</dd></div>
                                </dl>
                            </li>
                        </ul>
                    </template>
                    <div v-else-if="!productsLoading && !productsError" class="hezi-home-products-empty hezi-home-detail-empty">
                        <img :src="emptyProducts" alt="">
                        <p>{{ labels('noProducts') }}</p>
                        <AButton :href="catalogHref()" type="primary">{{ labels('buy') }}</AButton>
                    </div>
                </ASpin>
            </section>

            <section class="hezi-home-card hezi-home-contact" aria-labelledby="hezi-home-contact-title">
                <h2 id="hezi-home-contact-title">{{ text.contact }}</h2>
                <div v-if="contactImage || contactTips.length || contact.commitment" class="hezi-home-contact-content" :class="{ 'has-image': contactImage }">
                    <div v-if="contactImage" class="hezi-home-contact-qr">
                        <img class="hezi-home-contact-image" :src="contactImage" :alt="labels('contactQr')" referrerpolicy="no-referrer" loading="lazy" decoding="async">
                        <span class="hezi-home-contact-label"><img :src="qrIcon" alt="">{{ labels('contactQr') }}</span>
                        <span v-if="contact.introduce" class="hezi-home-contact-caption">{{ contact.introduce }}</span>
                    </div>
                    <div class="hezi-home-contact-description">
                        <div v-for="(tip, index) in contactTips" :key="index" v-html="tip"></div>
                        <div v-if="contact.commitment" class="hezi-home-contact-commitment">
                            <strong>{{ labels('commitment') }}</strong>
                            <p>{{ contact.commitment }}</p>
                        </div>
                    </div>
                </div>
                <div v-else class="hezi-home-detail-empty">
                    <img :src="emptyContact" alt="">
                    <p>{{ labels('noContact') }}</p>
                </div>
            </section>
        </div>

        <section v-if="referralAllowed" class="hezi-home-card hezi-home-referral client-home-referral" aria-labelledby="hezi-home-referral-title">
            <template v-if="promoter?.url">
                <div class="hezi-home-referral-intro">
                    <div>
                        <div class="hezi-home-referral-title">
                            <h2 id="hezi-home-referral-title">{{ labels('referral') }}</h2>
                            <a v-if="referralHref" class="hezi-home-referral-reward" :href="referralHref"><img :src="rewardIcon" alt="">{{ text.rewards }}</a>
                        </div>
                        <h3>{{ text.link }}</h3>
                        <p>{{ text.invite }}<br>{{ text.send }}</p>
                    </div>
                    <img class="hezi-home-referral-image" :src="referralImage" alt="" loading="lazy" decoding="async">
                </div>
                <div class="hezi-home-referral-url">
                    <span class="hezi-home-referral-link" :title="promoter.url">{{ promoter.url }}</span>
                    <button type="button" :class="{ 'is-copied': copied }" @click="copyReferralLink"><span aria-live="polite">{{ copied ? labels('copied') : text.copy }}</span></button>
                </div>
                <div class="hezi-home-referral-stats">
                    <div><strong>{{ money(promoter.withdrawable_amount) }}</strong><span>{{ text.withdrawable }}</span></div>
                    <div><strong>{{ money(promoter.pending_amount) }}</strong><span>{{ labels('pendingReferral') }}</span></div>
                </div>
            </template>
            <div v-else class="hezi-home-referral-enrollment">
                <img :src="enrollmentImage" alt="">
                <h2 id="hezi-home-referral-title">{{ text.enroll }}</h2>
                <p>{{ text.benefit }}</p>
                <AButton type="primary" @click="$emit('start-referral')">{{ text.start }}</AButton>
            </div>
        </section>
    </div>
</template>

<style scoped>
.hezi-home-details {
    --font-scale: var(--hezi-home-font-scale, 1);
    --detail-gap: var(--hezi-home-gap, 16px);
    --detail-padding: clamp(16px, 1.42vw, 32px);
    --detail-card: #fff;
    --detail-border: #fff;
    --detail-text: #1e2736;
    --detail-muted: #667796;
    --detail-label: #62738a;
    --detail-link: #165dff;
    --detail-pale: #f5f6fa;
    --detail-line: #e2e5ec;
    --detail-callout: #eff6ff;
    --detail-row: #ffffff80;
    --detail-hover: #edf4ff;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--detail-gap);
    color: var(--detail-text);
    font-size: max(13px, calc(clamp(14px, .96vw, 22px) * var(--font-scale)));
    line-height: 1.6;
}
.hezi-home-details.has-referral { grid-template-columns: minmax(0, 1.92fr) minmax(0, 1fr); }
.hezi-home-detail-column { display: grid; gap: var(--detail-gap); min-width: 0; }
.hezi-home-card {
    box-sizing: border-box;
    min-width: 0;
    padding: var(--detail-padding);
    border: 1px solid var(--detail-border);
    border-radius: 6px !important;
    background: var(--detail-card);
    box-shadow: 0 2px 15px #80808033;
}
.hezi-home-card h2 { margin: 0 0 clamp(16px, 1.22vw, 28px); font-size: max(17px, calc(clamp(19px, 1.28vw, 30px) * var(--font-scale))); font-weight: 700; line-height: 1.35; overflow-wrap: anywhere; }
.hezi-home-details .hezi-home-card :is(a, button, [tabindex]):focus-visible { outline: 2px solid var(--detail-link); outline-offset: 3px; }
.hezi-home-product-state { display: block; width: 100%; min-height: 45px; }
.hezi-home-product-table { max-height: clamp(220px, 16vw, 364px); overflow: auto; }
.hezi-home-product-table table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 0; text-align: start; }
.hezi-home-product-table :is(th, td) { box-sizing: border-box; padding: 8px clamp(10px, 1.06vw, 24px); text-align: start; overflow-wrap: anywhere; }
.hezi-home-product-table th { height: clamp(43px, 2.95vw, 67px); position: sticky; z-index: 1; top: 0; background: var(--detail-pale); color: var(--detail-label); font-weight: 500; }
.hezi-home-product-table td { height: clamp(40px, 2.83vw, 64px); }
.hezi-home-product-table th:first-child { border-radius: 6px 0 0 6px !important; }
.hezi-home-product-table th:last-child { border-radius: 0 6px 6px 0 !important; }
.hezi-home-ip-heading { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.hezi-home-product-table tbody tr { background-color: var(--detail-row); transition: background-color 170ms ease-out; }
.hezi-home-product-table tbody tr:focus-within { background-color: var(--detail-hover); }
.hezi-home-product-list { display: none; }
.hezi-home-products :is(.hezi-home-product-table, .hezi-home-product-list) a, .hezi-home-referral-url button { color: var(--detail-link); }
.hezi-home-products :is(.hezi-home-product-table, .hezi-home-product-list) a:hover { text-decoration: underline; }
.hezi-home-products .due-soon { color: #d83b36; }
.hezi-home-detail-empty { display: grid; justify-items: center; gap: 8px; padding: 10px 0; text-align: center; color: var(--detail-muted); }
.hezi-home-detail-empty img { width: clamp(86px, 10vw, 165px); height: clamp(65px, 7vw, 115px); object-fit: contain; }
.hezi-home-detail-empty p, .hezi-home-contact-description :deep(p), .hezi-home-referral p { margin: 0; }
.hezi-home-contact { display: flex; flex-direction: column; min-height: clamp(260px, 20.52vw, 466px); }
.hezi-home-contact-content { flex: 1; display: grid; align-items: center; gap: 18px; min-width: 0; }
.hezi-home-contact-content.has-image { grid-template-columns: minmax(0, 29fr) minmax(0, 71fr); }
.hezi-home-contact-qr { display: grid; justify-items: center; gap: clamp(8px, .75vw, 17px); min-width: 0; }
.hezi-home-contact-image { width: clamp(112px, 8.2vw, 186px); max-width: 100%; aspect-ratio: 1; object-fit: contain; }
.hezi-home-contact-label { display: inline-flex; align-items: center; gap: 5px; box-sizing: border-box; padding: clamp(6px, .6vw, 14px) clamp(12px, 1vw, 23px); border-radius: 99px !important; background: #326fd5; box-shadow: 0 10px 14px #0b53ff3d; color: #fff; text-align: center; overflow-wrap: anywhere; }
.hezi-home-contact-label img { width: 1.15em; height: 1.15em; }
.hezi-home-contact-caption { color: var(--detail-label); text-align: center; overflow-wrap: anywhere; }
.hezi-home-contact-description { display: grid; gap: clamp(12px, 1.05vw, 24px); min-width: 0; overflow-wrap: anywhere; }
.hezi-home-contact-description :deep(img) { max-width: 100%; height: auto; }
.hezi-home-contact-commitment { padding: clamp(12px, 1.2vw, 27px); background: var(--detail-callout); }
.hezi-home-contact-commitment strong { display: block; margin-bottom: 5px; font-size: 1.07em; font-weight: 600; }
.hezi-home-contact-commitment p { color: var(--detail-label); }
.hezi-home-referral { display: flex; flex-direction: column; justify-content: space-evenly; gap: clamp(16px, 1.4vw, 32px); }
.hezi-home-referral-intro { display: grid; grid-template-columns: minmax(0, 1fr) minmax(70px, 31%); align-items: start; gap: 10px; }
.hezi-home-referral-title { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 1.25em; }
.hezi-home-referral-title h2, .hezi-home-referral-enrollment h2 { margin: 0; }
.hezi-home-referral-title .hezi-home-referral-reward { position: relative; display: inline-flex; align-items: center; min-height: 28px; border-radius: 3px !important; padding: 2px .48em 2px 1.25em; background: linear-gradient(#e13a3a, #d34343); color: #fff; font-size: .9em; text-decoration: none; overflow-wrap: anywhere; }
.hezi-home-referral-title .hezi-home-referral-reward:is(:hover, :focus-visible) { color: #fff; }
.hezi-home-referral-reward img { position: absolute; inset-inline-start: -.9em; width: 2.2em; height: 2.2em; object-fit: contain; }
.hezi-home-referral-intro h3 { margin: clamp(16px, 1.7vw, 39px) 0 clamp(8px, .8vw, 18px); font-size: 1.05em; }
.hezi-home-referral-intro p { color: var(--detail-muted); }
.hezi-home-referral-image { width: 100%; }
.hezi-home-referral-url { display: flex; align-items: stretch; min-width: 0; border: 1px solid var(--detail-line); border-radius: 3px !important; }
.hezi-home-referral-link { flex: 1; align-self: center; min-width: 0; padding: 9px clamp(12px, .95vw, 22px); color: var(--detail-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hezi-home-referral-url button { flex: 0 0 auto; min-width: 7em; min-height: clamp(44px, 2.7vw, 62px); padding: 0 .7em; border: 0; border-inline-start: 1px solid var(--detail-line); border-radius: 0 3px 3px 0 !important; background: var(--detail-callout); font: inherit; cursor: pointer; }
.hezi-home-referral-url button.is-copied { background: var(--detail-hover); }
.hezi-home-referral-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(12px, 2.1vw, 48px); }
.hezi-home-referral-stats > div {
    box-sizing: border-box;
    min-height: clamp(130px, 12.2vw, 277px);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
    padding: clamp(12px, 1.23vw, 28px) clamp(12px, 1.23vw, 28px) clamp(28px, 2.6vw, 59px);
    border: 1px solid transparent;
    border-radius: 5px !important;
    background: url('./hezi-assets/details/top1.png') center bottom / 100% auto no-repeat;
    box-shadow: 0 1px 4px #15223214;
    overflow-wrap: anywhere;
}
.hezi-home-referral-stats > div + div { background-image: url('./hezi-assets/details/top3.png'); }
.hezi-home-referral-stats strong { font-size: max(19px, calc(clamp(20px, 1.48vw, 34px) * var(--font-scale))); line-height: 1.3; }
.hezi-home-referral-stats span { color: var(--detail-muted); font-size: .9em; }
.hezi-home-referral-enrollment { display: grid; justify-items: center; align-content: center; gap: 14px; text-align: center; }
.hezi-home-referral-enrollment img { width: min(100%, 245px); object-fit: contain; }
.hezi-home-referral-url button,
.hezi-home-referral-title .hezi-home-referral-reward,
.hezi-home-contact-description :deep(a),
.hezi-home-products :is(.hezi-home-product-table, .hezi-home-product-list) a {
    transition: background-color 170ms ease-out, color 170ms ease-out, filter 170ms ease-out, transform 140ms ease-out;
}
.hezi-home-referral-url button:active,
.hezi-home-referral-title .hezi-home-referral-reward:active { transform: translateY(1px); }
@media (hover: hover) and (pointer: fine) {
    .hezi-home-product-table tbody tr:hover { background-color: var(--detail-hover); }
    .hezi-home-referral-url button:hover { background: var(--detail-hover); }
    .hezi-home-referral-title .hezi-home-referral-reward:hover { filter: brightness(1.1); }
    .hezi-home-contact-description :deep(a:hover) { text-decoration: underline; }
}
html[data-theme='dark'] .hezi-home-details {
    --detail-card: var(--client-panel, #20242e);
    --detail-border: var(--client-border, #353b48);
    --detail-text: var(--color-text-1, #f2f3f5);
    --detail-muted: #a9b6d0;
    --detail-label: #b2bdd1;
    --detail-link: #87adff;
    --detail-pale: #252b37;
    --detail-line: #3a4254;
    --detail-callout: #26354c;
    --detail-row: transparent;
    --detail-hover: #2c3c57;
}
html[data-theme='dark'] .hezi-home-card { box-shadow: 0 2px 15px #0002; }
html[data-theme='dark'] .hezi-home-referral-stats > div {
    background-color: var(--detail-pale);
    border-color: var(--detail-line);
    box-shadow: none;
}
html[data-theme='dark'] .hezi-home-products .due-soon { color: #ff8f8f; }
html[data-theme='dark'] .hezi-home-contact-image { background-color: #fff; }
@media (min-width: 1024px) and (pointer: fine) {
    .hezi-home-product-table { max-height: clamp(210px, 15.15vw, 344px); }
    .hezi-home-product-table th { height: clamp(41px, 2.7vw, 61px); }
    .hezi-home-product-table td { height: clamp(39px, 2.62vw, 60px); }
    .hezi-home-contact { min-height: clamp(250px, 19.4vw, 440px); }
    .hezi-home-referral-stats > div { min-height: clamp(124px, 11.5vw, 261px); }
}
@media (max-width: 1120px) {
    .hezi-home-details.has-referral { grid-template-columns: minmax(0, 1fr); }
    .hezi-home-referral { justify-content: start; }
}
@media (max-width: 768px) {
    .hezi-home-details { --detail-border: #dfe6ef; --detail-label: #526580; --detail-muted: #566987; }
    .hezi-home-card { box-shadow: 0 2px 8px #1e426712; }
    .hezi-home-card, .hezi-home-referral-stats > div, .hezi-home-referral-url,
    .hezi-home-referral-url button, .hezi-home-referral-title .hezi-home-referral-reward {
        border-radius: 0 !important;
    }
    .hezi-home-referral-stats > div {
        min-width: 0;
        min-height: 110px;
        /* Reserve the scaled height of the 333 × 61 chart beneath the label. */
        padding: 10px 10px calc(18.3% + 6px);
        border-color: var(--detail-line);
        box-shadow: none;
    }
    .hezi-home-referral-stats strong { font-size: clamp(16px, 4.6vw, 20px); font-variant-numeric: tabular-nums; }
    .hezi-home-contact-qr, .hezi-home-contact-description { grid-template-columns: minmax(0, 1fr); }
    .hezi-home-contact-description :deep(a[href]) { display: inline-flex; align-items: center; min-height: 44px; max-width: 100%; }
    .hezi-home-contact-description :deep(a:not([href])) { color: inherit; }
    .hezi-home-referral-intro { grid-template-columns: minmax(0, 1fr) minmax(52px, min(25%, 132px)); }
    .hezi-home-referral-title .hezi-home-referral-reward { min-height: 44px; box-sizing: border-box; }
    .hezi-home-referral-enrollment :deep(button), .hezi-home-detail-empty :deep(a) { min-height: 44px; }
    .hezi-home-product-table th:is(:first-child, :last-child) { border-radius: 0 !important; }
    .hezi-home-ip-heading { position: static; width: auto; height: auto; overflow: visible; clip-path: none; }
    .hezi-home-product-table td a { display: flex; align-items: center; min-height: 44px; }
}
@media (max-width: 767px) {
    .hezi-home-details { --detail-padding: clamp(10px, 3.5vw, 16px); font-size: 14px; }
    .hezi-home-card h2 { margin-bottom: 12px; }
    .hezi-home-product-table { display: none; }
    .hezi-home-product-list { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; margin: 0; padding: 0; list-style: none; }
    .hezi-home-product-list li { min-width: 0; padding: 0 12px 12px; border: 1px solid var(--detail-line); background: var(--detail-pale); }
    .hezi-home-product-list li > a {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        min-height: 44px;
        padding: 8px 2px 8px 0;
        border-bottom: 1px solid var(--detail-line);
        font-size: 15px;
        font-weight: 600;
        overflow-wrap: anywhere;
    }
    .hezi-home-product-list li > a::after {
        content: '';
        flex: none;
        width: 7px;
        height: 7px;
        border: solid currentColor;
        border-width: 1.5px 1.5px 0 0;
        transform: rotate(45deg);
    }
    .hezi-home-product-list dl { display: grid; gap: 6px; margin: 9px 0 0; }
    .hezi-home-product-list dl > div { display: grid; grid-template-columns: minmax(4.7em, 24%) minmax(0, 1fr); align-items: baseline; gap: 6px; }
    .hezi-home-product-list dt { color: var(--detail-label); font-size: 13px; overflow-wrap: anywhere; }
    .hezi-home-product-list dd { margin: 0; overflow-wrap: anywhere; }
    .hezi-home-contact { min-height: 0; }
    .hezi-home-contact-content.has-image { grid-template-columns: minmax(0, 1fr); gap: 16px; }
    .hezi-home-contact-qr { padding-block: 8px; }
    .hezi-home-contact-image { width: clamp(104px, 30vw, 132px); }
    .hezi-home-contact-label { max-width: 100%; min-height: 44px; }
    .hezi-home-contact-label img { flex: none; }
    .hezi-home-contact-description { text-align: center; }
    .hezi-home-contact-commitment { text-align: start; }
    .hezi-home-referral-intro h3 { margin: 14px 0 8px; }
    .hezi-home-referral-link { overflow-wrap: anywhere; white-space: normal; user-select: text; padding-inline: 9px; }
    .hezi-home-referral-url button { min-width: 6em; white-space: nowrap; }
    .hezi-home-referral-stats { gap: 8px; }
}
@media (prefers-reduced-motion: reduce) {
    .hezi-home-details :is(.hezi-home-product-table tr, a, button) { transition: none; }
    .hezi-home-referral-url button:active,
    .hezi-home-referral-title .hezi-home-referral-reward:active { transform: none; }
}
</style>
