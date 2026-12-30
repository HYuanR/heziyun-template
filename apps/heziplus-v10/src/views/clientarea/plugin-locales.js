import { withTraditional } from '@/i18n/traditional.js'

export default withTraditional({
    'zh-CN': {
        presales: '售前咨询', contact: '联系方式', qr: '咨询二维码', activity: '{coin}活动', coin: '平台币', current: '当前产品', all: '全部活动', scope: '活动范围',
        retry: '重试', retryTools: '重试咨询与活动配置', configFailed: '咨询或活动配置加载失败', rulesFailed: '活动规则加载失败，请重试。', empty: '暂无活动', loading: '正在加载活动规则', startsNow: '立即开始', longTerm: '长期有效', unspecified: '未提供',
        details: '活动详情', reward: '赠送数量', distribution: '发放限制', acquisition: '获取限制', useLimits: '使用限制', effective: '生效日期', validity: '有效时长 / 失效日期',
        publicClaim: '前往平台币页面领取', registration: '注册赠送', levelGift: '用户等级赠送', once: '一次性发放', periodic: '每 {count} {unit}发放一次', day: '天', month: '个月',
        award: '赠送 {amount} {coin}', levelAward: '{levels}：赠送 {amount} {coin}', recharge: '充值', rechargeAward: '充值 {amount}，赠送 {award} {coin}', rechargeProportion: '充值 {minimum} 及以上，按充值金额的 {percent}% 赠送 {coin}',
        consumption: '消费', endDistribution: '活动结束时发放', stageDistribution: '达到消费阶梯后，72 小时内发放', excludeBalance: '余额消费不计入', totalAward: '累计消费 {amount}，赠送 {award} {coin}', singleAward: '单笔消费满 {amount}，赠送 {award} {coin}',
        newOrder: '订购', renew: '续费', upgrade: '升降级', demandConversion: '按需转包年包月', afterOrder: '订购后发放', sameProductOnce: '多个相同商品仅赠送一次', scene: '触发场景', ruleOnce: '相同规则只赠送一次', activityOnce: '单用户单个活动只触发一次', multiple: '可多次触发',
        activityProducts: '活动商品', allProducts: '所有商品', applicableProducts: '可用商品', allProductsUsable: '所有商品均可使用', audience: '适用范围', unrestricted: '不限', clientOnly: '用户专属', levelOnly: '用户等级专属', defence: '仅用于防御',
        threshold: '单商品订单金额至少 {amount}', everyAward: '每满 {amount}，赠送 {award} {coin}', immediate: '发放后立即生效', afterEffective: '发放后 {count} {unit}生效', duration: '{count} {unit}',
        certification: '需要通过实名认证', noEvent: '不能与促销活动同时使用', noPromo: '不能与优惠码同时使用', noLevel: '不能与用户等级优惠同时使用', noVoucher: '不能与代金券同时使用', hostOnly: '仅可用于获得该 {coin} 的订单中包含的产品', scenes: '使用场景', cyclesLabel: '适用周期', unknownRule: '此活动的获取说明暂未提供。',
        cycles: { monthly: '月付', quarterly: '季付', semi_annually: '半年付', annually: '年付', biennially: '两年付', triennially: '三年付', onetime: '一次性', free: '免费', on_demand: '按量计费', hour: '小时', day: '天', month: '月', year: '年' },
    },
    'en-US': {
        presales: 'Sales support', contact: 'Contact', qr: 'Sales support QR code', activity: '{coin} activities', coin: 'Platform credits', current: 'Current product', all: 'All activities', scope: 'Activity scope',
        retry: 'Retry', retryTools: 'Retry support and activity settings', configFailed: 'Could not load support or activity settings', rulesFailed: 'Could not load the activity rules. Please retry.', empty: 'No activities available', loading: 'Loading activity rules', startsNow: 'Starts immediately', longTerm: 'No expiry', unspecified: 'Not provided',
        details: 'Activity details', reward: 'Reward', distribution: 'Distribution', acquisition: 'Eligibility and limits', useLimits: 'Usage restrictions', effective: 'Effective from', validity: 'Validity / expiry',
        publicClaim: 'Visit platform credits to claim', registration: 'Registration reward', levelGift: 'Customer level reward', once: 'Issued once', periodic: 'Issued once every {count} {unit}', day: 'days', month: 'months',
        award: 'Receive {amount} {coin}', levelAward: '{levels}: receive {amount} {coin}', recharge: 'Add funds', rechargeAward: 'Add {amount}, receive {award} {coin}', rechargeProportion: 'Add at least {minimum} and receive {percent}% of the amount in {coin}',
        consumption: 'Spending', endDistribution: 'Issued when the activity ends', stageDistribution: 'Issued within 72 hours of reaching the spending tier', excludeBalance: 'Balance payments are excluded', totalAward: 'Spend {amount} in total, receive {award} {coin}', singleAward: 'Spend {amount} in one transaction, receive {award} {coin}',
        newOrder: 'New order', renew: 'Renewal', upgrade: 'Upgrade / downgrade', demandConversion: 'Convert on-demand to prepaid', afterOrder: 'Issued after ordering', sameProductOnce: 'Identical products receive the reward only once', scene: 'Trigger', ruleOnce: 'Each rule rewards once', activityOnce: 'Each customer can trigger this activity once', multiple: 'May be triggered multiple times',
        activityProducts: 'Activity products', allProducts: 'All products', applicableProducts: 'Eligible products', allProductsUsable: 'Available for all products', audience: 'Eligible customers', unrestricted: 'Unrestricted', clientOnly: 'Specific customers', levelOnly: 'Specific customer levels', defence: 'Defence products only',
        threshold: 'The order amount per product must be at least {amount}', everyAward: 'For every {amount}, receive {award} {coin}', immediate: 'Effective immediately after issue', afterEffective: 'Effective {count} {unit} after issue', duration: '{count} {unit}',
        certification: 'Identity verification is required', noEvent: 'Cannot combine with promotions', noPromo: 'Cannot combine with promotion codes', noLevel: 'Cannot combine with customer level discounts', noVoucher: 'Cannot combine with vouchers', hostOnly: 'Only usable on products in the order that earned these {coin}', scenes: 'Eligible uses', cyclesLabel: 'Billing cycles', unknownRule: 'Earning instructions are not available for this activity.',
        cycles: { monthly: 'Monthly', quarterly: 'Quarterly', semi_annually: 'Semi-annually', annually: 'Annually', biennially: 'Biennially', triennially: 'Triennially', onetime: 'One-time', free: 'Free', on_demand: 'On demand', hour: 'Hour', day: 'Day', month: 'Month', year: 'Year' },
    },
})
