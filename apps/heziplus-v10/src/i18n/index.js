import { createI18n } from 'vue-i18n'
import enUS from '../lang/en-US'
import zhCN from '../lang/zh-CN'
import { toTraditional } from './traditional.js'
import { watch } from 'vue'
import { addI18nMessages, useLocale } from '@arco-design/web-vue/es/locale'

// 导入 Arco Design 的国际化文件
import enUSArco from '@arco-design/web-vue/es/locale/lang/en-us'
import zhCNArco from '@arco-design/web-vue/es/locale/lang/zh-cn'
import zhTWArco from '@arco-design/web-vue/es/locale/lang/zh-tw'

// 支持的语言列表
export const languages = [
    { label: '中国站', value: 'zh-CN' },
    { label: 'English', value: 'en-US' },
    { label: '繁體中文', value: 'zh-HK' }
]

// 合并 Arco Design 和自定义的国际化内容
let traditionalMessages
const messages = {
    'zh-CN': { ...zhCNArco, ...zhCN },
    'en-US': { ...enUSArco, ...enUS },
    get 'zh-HK'() {
        return traditionalMessages ||= { ...zhTWArco, ...toTraditional(zhCN) }
    }
}

// 获取本地存储的语言设置
const getSavedLanguage = () => {
    try {
        const saved = localStorage.getItem('arco-locale')
        return languages.some(language => language.value === saved) ? saved : ({ 'en-us': 'en-US', 'zh-hk': 'zh-HK', 'zh-cn': 'zh-CN' }[localStorage.getItem('lang')] || 'zh-CN')
    } catch {
        return 'zh-CN'
    }
}

// 创建 i18n 实例
const i18n = createI18n({
    locale: getSavedLanguage(),
    fallbackLocale: 'zh-CN',
    messages,
    legacy: false, // 使用 Composition API
    globalInjection: true, // 全局注入 $t
    silentTranslationWarn: true
})

// Arco 组件与页面文案共用当前语言，包括分页、空状态和弹窗按钮。
addI18nMessages({ 'zh-CN': zhCNArco, 'en-US': enUSArco, 'zh-HK': zhTWArco })
watch(i18n.global.locale, locale => {
    useLocale(locale)
    document.documentElement.lang = locale
    try { localStorage.setItem('lang', { 'en-US': 'en-us', 'zh-HK': 'zh-hk', 'zh-CN': 'zh-cn' }[locale] || 'zh-cn') } catch { /* Runtime locale still works when storage is disabled. */ }
}, { immediate: true })

export default i18n
