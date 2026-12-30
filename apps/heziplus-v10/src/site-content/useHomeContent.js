import { computed } from 'vue'
import { useScreen } from './useScreen.js'
import { safeSiteUrl, useSiteSection } from './useSiteSection'

const rows = list => Array.isArray(list) ? list : []
const target = item => /^\d+$/.test(item.product) ? '/goods.html?id=' + item.product : safeSiteUrl(item.url)

export function composeHome(original, legacyBanners, config, mobile) {
    const { hero, campaigns, homeCloud: cloud, homeCard: card, homePartners: partners = {} } = config
    const device = mobile ? 'mobile' : 'desktop'
    const match = item => !item.device || item.device === 'all' || item.device === device
    const media = item => (mobile && item.mobile) || item.img
    // Rules only decorate existing IDs. They never restore deleted rows or change the original order.
    const withRules = (list, rules, apply) => {
        if (!rules?.length) return rows(list)
        const byId = new Map(rules.map(rule => [String(rule.id), rule]))
        return rows(list).flatMap(item => {
            const rule = byId.get(String(item.id))
            if (!rule) return [item]
            if (rule.hidden || !match(rule)) return []
            return [apply(item, rule)]
        })
    }
    const editLink = (item, rule) => ({
        ...item, button: rule.button || item.button, url: target({ product: rule.product }) || item.url,
    })
    const active = rows(campaigns.items).filter(match).sort((a, b) => (+b.priority || 0) - (+a.priority || 0))
    const promoted = active.filter(x => x.banner && media(x))
    const bannerItems = promoted.concat(hero.customBanners ? rows(hero.banners).filter(match) : [])
    const banners = hero.hideBanner ? [] : bannerItems.map(x => ({
        ...x, managed: true, id: 'managed-' + x.id, img: media(x), url: target(x),
        extraUrl: safeSiteUrl(x.extraUrl), small: Array.from(x.small || '').slice(0, 6).join(''),
    })).concat(hero.customBanners ? [] : withRules(legacyBanners, hero.bannerRules, (item, rule) => ({
        ...editLink(item, rule), img: (mobile && safeSiteUrl(rule.mobile)) || item.img,
        poster: safeSiteUrl(rule.poster) || item.poster, focus: rule.focus || item.focus,
        extraButton: rule.extraButton, extraUrl: safeSiteUrl(rule.extraUrl),
    })))
    const quick = active.filter(x => x.quick && target(x)).map(x => ({
        ...x, id: 'campaign-' + x.id, img: x.icon, title: x.quickTitle || x.title, tips: x.details, url: target(x),
    }))
    const block = hero.hideQuick ? [] : quick.concat(hero.customQuick
        ? rows(hero.quick).filter(match).map(x => ({ ...x, url: target(x) })) : withRules(original.block, hero.quickRules, editLink))
    const promo = !card.skipCampaign && active.find(x => x.card && target(x))
    const base = original.global || {}
    const global = {
        ...base,
        cloud_app_tips: cloud.intro || base.cloud_app_tips,
        card_title: promo?.cardTitle || promo?.title || card.title || base.card_title,
        card_img: (mobile && promo?.mobile) || promo?.cardImage || promo?.img || media(card) || base.card_img,
        card_btnname: promo?.cardButton || promo?.button || card.button || base.card_btnname,
        card_btnurl: (promo && target(promo)) || target(card) || base.card_btnurl,
        card_align: card.align || base.card_align,
        card_tips: promo?.details || card.details || base.card_tips,
        showTips: card.showTips,
    }
    const cloud_app = cloud.custom ? rows(cloud.items) : withRules(original.cloud_app, cloud.appRules, (item, rule) => ({
        ...item, purpose: rule.purpose, environment: rule.environment, category: rule.category,
        categoryParent: rule.categoryParent, tutorial: rule.tutorial, demo: rule.demo, primary: rule.primary,
    }))
    const originals = rows(original.cooperate).filter(row => Number(row.status) === 1 || (row.status == null && !partners.partnerRules?.length))
    const cooperate = partners.partnerRules?.length && !partners.custom
        ? withRules(originals, partners.partnerRules, (item, rule) => ({
            ...item, category: rule.category, darkImage: rule.darkImage, description: rule.description,
            newTab: rule.newTab ?? true,
        })).map(item => ({ ...item, title: item.name, image: item.img, newTab: item.newTab ?? true }))
        : originals
    const data = { ...original, global, block, cloud_app, cooperate }
    return { data, banners, active }
}

export function useHomeContent(original, legacyBanners) {
    const mobile = useScreen()
    const names = ['campaigns', 'hero', 'homeGoods', 'homeCloud', 'homeSolutions', 'homeAdvantages',
        'homePartners', 'homeMap', 'homeCard']
    const sections = names.map(name => [name, useSiteSection(name)])
    const config = computed(() => Object.fromEntries(sections.map(([name, section]) => [name, section.value])))
    const result = computed(() => composeHome(original, legacyBanners, config.value, mobile.value))
    return {
        config,
        data: computed(() => result.value.data),
        banners: computed(() => result.value.banners),
        active: computed(() => result.value.active),
    }
}
