import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    commonConfig as commonData,
    commonReady,
    commonError,
    getProductCommon,
    getCountry,
    retainProductCommon,
} from '/api/product.js'

export function useCatalogCommon() {
    const { t } = useI18n()
    const countries = ref(new Map())
    const failedFlags = ref(new Set())
    const settingsLoading = computed(() => !commonReady.value && !commonError.value)
    const settingsFailed = computed(() => Boolean(commonError.value) && !commonReady.value)
    const currency = computed(() => commonData.value.currency_prefix ?? commonData.value.currency_code ?? '')
    const navigationNames = computed(() => {
        const { first_navigation: first, second_navigation: second } = commonData.value
        return {
            first: (typeof first === 'string' ? first.trim() : '') || t('catalog.region'),
            second: (typeof second === 'string' ? second.trim() : '') || t('catalog.series'),
        }
    })
    let releaseCommon
    let stopped = false

    function countryFlag(group) {
        const iso = group?.countryName && countries.value.get(group.countryName)
        const src = iso ? `/upload/common/country/${iso}.png` : ''
        return failedFlags.value.has(src) ? '' : src
    }

    function hideCountryFlag(event) {
        failedFlags.value.add(event.currentTarget.getAttribute('src'))
    }

    function loadSettings(force = false) {
        return getProductCommon({ force }).catch(() => {})
    }

    onMounted(async () => {
        releaseCommon = retainProductCommon()
        loadSettings()
        try {
            const list = await getCountry()
            if (stopped) return
            countries.value = new Map(list
                .filter(item => typeof item?.name_zh === 'string' && item.name_zh.trim() && /^[a-z]{2}$/i.test(item.iso))
                .map(item => [item.name_zh.trim(), item.iso]))
        } catch { /* Optional country images do not block the catalog. */ }
    })
    onBeforeUnmount(() => {
        stopped = true
        releaseCommon?.()
    })

    return {
        commonData, settingsLoading, settingsFailed, currency, navigationNames,
        countryFlag, hideCountryFlag, loadSettings,
    }
}
