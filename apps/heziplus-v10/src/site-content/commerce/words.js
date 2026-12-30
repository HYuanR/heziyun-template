import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { withTraditional } from '@/i18n/traditional.js'

const messages = withTraditional({
    'zh-CN': {
        help: '查看帮助', price: '查询价格', noSuffix: '暂无可查询的后缀，请稍后再试。',
        sample: '导入样例', identity: '实名认证', template: '信息模板', register: '注册', renew: '续费',
        available: '可注册', inCart: '已入车', taken: '已注册', failed: '查询失败', retry: '只重试失败项', all: '全部', duplicate: '批量查询会自动合并重复域名。',
        updated: '报价已更新', before: '上次报价',
        stale: '购物车已有变动，请核对最新商品后重试。', related: '更改数量将同步调整', invalid: '重新选购时请重新核对规格和优惠。',
    },
    'en-US': {
        help: 'View help', price: 'Check price', noSuffix: 'No extensions available. Please try again later.',
        sample: 'Import example', identity: 'Identity verification', template: 'Domain contact template', register: 'Registration', renew: 'Renewal',
        available: 'Available', inCart: 'In cart', taken: 'Registered', failed: 'Failed', retry: 'Retry failed only', all: 'All', duplicate: 'Duplicate domains are merged automatically.',
        updated: 'Quote updated', before: 'Previous quote',
        stale: 'Cart contents changed. Review the updated items and try again.', related: 'Changing the quantity will also update', invalid: 'Review specifications and discounts before buying again.',
    },
})
export function useCommerceWords() {
    const { locale } = useI18n({ useScope: 'global' })
    return computed(() => messages[locale.value] || messages['zh-CN'])
}
