import assert from 'node:assert/strict'
import fs from 'node:fs'
import { computed, reactive, ref } from 'vue'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'
import { settlePromises } from '../../../../utils/compat.js'

const filename = new URL('../ClientPluginTools.vue', import.meta.url).pathname
const { descriptor, errors } = parse(fs.readFileSync(new URL('../ClientPluginTools.vue', import.meta.url), 'utf8'), { filename })
assert.deepEqual(errors, [])
const script = compileScript(descriptor, { id: 'plugin-tools-test' })
assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename, id: 'plugin-tools-test', compilerOptions: { bindingMetadata: script.bindings } }).errors, [])
const source = script.content.replace(/^import[\s\S]*?from ['"][^'"]+['"];?\r?\n/gm, '').replace('export default', 'return')
const localeSource = fs.readFileSync(new URL('../../plugin-locales.js', import.meta.url), 'utf8').replace(/^import[^\n]+\n/, '').replace('export default', 'return')
const messages = new Function('withTraditional', localeSource)(value => value)
assert.deepEqual(Object.keys(messages['zh-CN']).sort(), Object.keys(messages['en-US']).sort())
const lookup = key => key.split('.').reduce((value, segment) => value?.[segment], messages['en-US'])
const t = (key, params = {}) => String(lookup(key) || key).replace(/\{(\w+)\}/g, (_, name) => params[name] ?? '')
const copy = value => JSON.parse(JSON.stringify(value))
function scenario({ authenticated = true, loaded = true, addons = [], hostId = '', request } = {}) {
    const calls = []
    const context = reactive({ authenticated, addonsLoaded: loaded, account: { id: authenticated ? 1 : null }, addons: addons.map(name => ({ name })), hasAddon(name) { return this.addons.some(addon => addon.name === name) } })
    const deps = { computed, reactive, ref, watch() {}, onBeforeUnmount() {}, useClientareaContext: () => context, useI18n: () => ({ t, te: key => lookup(key) !== undefined, locale: ref('en-US') }), clientRequest: async (path, options) => { calls.push({ path, options: copy(options) }); return request ? request(path, options) : path === '/presale_consult/config' ? { status: 1, contact: 'Fixture sales' } : path === '/coin/client/coupon' ? { name: 'Credits', home_show_coin_activity: 1 } : { list: [] } }, clientHref: (view, params = {}) => `/clientarea.html?${new URLSearchParams({ view, ...params })}`, SlidingTabs: {}, messages, location: { origin: 'https://console.example.test', search: '' }, AbortController, URL, URLSearchParams }
    for (const name of ['AAlert', 'AButton', 'ACollapse', 'ACollapseItem', 'ADescriptions', 'ADescriptionsItem', 'ADrawer', 'AEmpty', 'APopover', 'ASpin', 'IconCustomerService', 'IconGift', 'IconRefresh']) deps[name] = {}
    const component = new Function('settlePromises', ...Object.keys(deps), source)(settlePromises, ...Object.values(deps))
    return { state: component.setup({ hostId }, { expose() {} }), calls, context }
}
const unknown = scenario({ loaded: false, addons: ['Coin', 'PresaleConsult'] })
await unknown.state.loadConfiguration()
assert.equal(unknown.calls.length, 0)
assert.equal(Boolean(unknown.state.showActivity.value), false)
const guest = scenario({ authenticated: false, addons: ['Coin', 'PresaleConsult'] })
await guest.state.loadConfiguration()
assert.deepEqual(guest.calls.map(call => call.path), ['/presale_consult/config'])
assert.equal(guest.state.showService.value, true)
assert.equal(Boolean(guest.state.showActivity.value), false)
const coin = scenario({ addons: ['Coin'], hostId: 42 })
await coin.state.loadConfiguration()
assert.deepEqual(coin.calls.map(call => call.path), ['/coin/client/coupon'])
assert.equal(coin.state.showActivity.value, true)
coin.state.drawerVisible.value = true
await coin.state.loadRules()
assert.deepEqual(coin.calls.at(-1).options.params, { host_id: '42' })
coin.state.activeTab.value = 'all'; await coin.state.loadRules()
assert.deepEqual(coin.calls.at(-1).options.params, {})
const disabled = scenario({ addons: ['Coin'], request: () => ({ home_show_coin_activity: 0 }) })
await disabled.state.loadConfiguration()
assert.equal(disabled.state.showActivity.value, false)
const failure = scenario({ addons: ['Coin'], request: () => { throw new Error('Fixture failure') } })
await failure.state.loadConfiguration()
assert.equal(failure.state.showActivity.value, false)
assert.ok(failure.state.configError.value)
let resolveConfig
const stale = scenario({ addons: ['Coin'], request: () => new Promise(resolve => { resolveConfig = resolve }) })
const first = stale.state.loadConfiguration()
stale.context.addons = []; await stale.state.loadConfiguration()
resolveConfig({ home_show_coin_activity: 1 }); await first
assert.equal(Boolean(stale.state.showActivity.value), false)
const rows = item => coin.state.ruleRows(item)
const values = item => rows(item).map(row => row.value || '').join(' ')
assert.ok(rows({ type: 'default' }).some(row => row.wallet))
assert.match(values({ type: 'property', property_type: 'register', property_strategy: 'signal', property_amount: 25 }), /Registration reward.*Issued once.*25 Credits/)
assert.match(values({ type: 'property', property_type: 'level', property_cycle_num: 2, property_cycle_unit: 'month', property_level: [{ level_id_arr: [{ name: 'Gold' }], award: 50 }] }), /2 months.*Gold.*50 Credits/)
assert.match(values({ type: 'recharge', recharge_type: 'gradient', recharge_return: [{ amount: 100, award: 20 }] }), /Add 100, receive 20 Credits/)
assert.match(values({ type: 'recharge', recharge_min: 100, recharge_proportion: 10 }), /100.*10%/)
assert.match(values({ type: 'total_consume', total_consume_type: 'stage', credit_include: 1, total_consume_stage_return: [{ amount: 500, award: 30 }] }), /72 hours.*Balance payments are excluded.*500.*30 Credits/)
assert.match(values({ type: 'scene', gift_strategy: 'rule_once', rules: [{ notice_actions_arr: [{ name: 'order_pay', name_lang: 'Order paid' }], trigger_products: [{ id: 5, name: 'Cloud server' }], amount: 3 }] }), /Order paid.*3 Credits.*Each rule rewards once/)
assert.match(values({ type: 'single_consume', single_consume_return: [{ amount: 80, award: 8 }] }), /one transaction.*8 Credits/)
assert.match(values({ type: 'order', order_same_once: 1, order_return: [{ award: 12, product_ids_arr: [{ id: 7, name: 'SSL' }] }] }), /Issued after ordering.*only once.*12 Credits/)
assert.match(values({ type: 'full_gift', full_gift_client_limit_open: 1, full_gift_client_limit_type: 'client', full_gift_payment_threshold: 50, full_gift_threshold_amount: 100, full_gift_gift_amount: 10, full_gift_same_once: 1 }), /Specific customers.*at least 50.*only once.*every 100.*10 Credits/)
assert.match(values({ type: 'order', effective_time: 2, effective_time_unit: 'day', unlimit_efficient: 0, efficient_time: 3, efficient_time_unit: 'month', with_promo_code_use: 0, order_use_limit: 'host', cycle_limit: 1, cycle: ['monthly'] }), /2 days.*3 months.*promotion codes.*order that earned.*Monthly/)
assert.equal(coin.state.safeUrl('javascript:alert(1)'), '')
assert.equal(coin.state.productHref({ id: 'javascript:alert(1)' }), '')
assert.equal(coin.state.productHref({ id: 5 }), '/goods.html?id=5')
console.log('PASS plugin tools: SFC/locales; guest/plugin/config gates; current/all API parameters; failed/stale configs; all eight activity rule families and usage constraints; safe product/QR links. Mock GET only.')
