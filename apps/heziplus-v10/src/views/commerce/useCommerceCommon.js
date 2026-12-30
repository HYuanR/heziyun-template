import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    commonConfig as commonData, commonReady, commonError, getProductCommon, retainProductCommon,
} from '/api/product.js'

export function useCommerceCommon() {
    const { locale } = useI18n({ useScope: 'global' })
    watch(locale, value => {
        try { localStorage.setItem('lang', { 'en-US': 'en-us', 'zh-HK': 'zh-hk', 'zh-CN': 'zh-cn' }[value] || 'zh-cn') } catch { /* The current provider remains usable without storage. */ }
    }, { immediate: true, flush: 'sync' })
    let release
    onMounted(() => { release = retainProductCommon() })
    onBeforeUnmount(() => release?.())
    return {
        commonData,
        currency: computed(() => commonData.value.currency_prefix ?? commonData.value.currency_code ?? ''),
        settingsLoading: computed(() => !commonReady.value && !commonError.value),
        settingsFailed: computed(() => !commonReady.value && Boolean(commonError.value)),
        loadSettings: (force = false) => getProductCommon({ force }).catch(() => {}),
    }
}
