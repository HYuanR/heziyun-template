import fs from 'node:fs'
import assert from 'node:assert/strict'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'
import { computed, nextTick, ref } from 'vue'
import { quotePreviews, sameCartItem } from '../../commerce/utils.js'
import { settlePromises } from '../../../utils/compat.js'
import { createQuoteReader, hasPromotion } from '../../commerce/product-quotes.js'
import messages from '../locales.js'

// Exercise the actual setup code with isolated storage and mocked APIs; no orders are sent.
const filename = new URL('../index.vue', import.meta.url).pathname
const { descriptor, errors } = parse(fs.readFileSync(new URL('../index.vue', import.meta.url), 'utf8'), { filename })
assert.deepEqual(errors, [])
const compiled = compileScript(descriptor, { id: 'settlement-check' })
const template = compileTemplate({ source: descriptor.template.content, filename, id: 'settlement-check', compilerOptions: { bindingMetadata: compiled.bindings } })
assert.deepEqual(template.errors, [])
assert.deepEqual(Object.keys(messages['zh-CN']).sort(), Object.keys(messages['en-US']).sort())
const setupSource = compiled.content.replace(/^import[\s\S]*?from ['"][^'"]+['"];?\r?\n/gm, '').replace('export default', 'return')
const copy = value => JSON.parse(JSON.stringify(value))
const quoteResult = { price: '100.00', price_total: '80.00', price_client_level_discount: '5', price_promo_code_discount: '10', price_event_promotion_discount: '5', preview: [{ name: 'CPU', value: '2' }] }

function scenario({ search = '', stored = {}, cart = [], quote, batchProductQuotes, checkout, failCart = false } = {}) {
    const storage = new Map(Object.entries(stored).map(([key, value]) => [key, copy(value)]))
    const calls = { quote: [], cart: [], product: [], opened: [], reads: 0 }
    const commonData = ref({ currency_prefix: '$', custom_fields: {} })
    const deps = {
        checkoutOwner: () => 'fixture', checkoutReference: () => '', readCheckout: () => null, clearCheckout() {},
        computed, nextTick, ref, quotePreviews, sameCartItem, settlePromises, batchProductQuotes, createQuoteReader, hasPromotion,
        siteContext: () => 'web', useCommerceWords: () => ref({}),
        onBeforeUnmount() {}, onMounted() {}, watch() {},
        useI18n: () => ({ t: key => key }),
        useCommerceCommon: () => ({ commonData, currency: ref('$'), settingsLoading: ref(false), settingsFailed: ref(false), loadSettings: async () => {} }),
        readSession: (key, fallback) => copy(storage.get(key) ?? fallback),
        writeSession: (key, value) => { storage.set(key, copy(value)); return true },
        safeLink: value => /^https?:/.test(value) ? value : '',
        formatMoney: value => Number(value).toFixed(2),
        calcPrice: async data => { calls.quote.push(copy(data)); return quote ? quote(data) : copy(quoteResult) },
        getCart: async () => { calls.reads++; if (failCart) throw new Error('cart unavailable'); return { list: copy(cart) } },
        getProductDetail: async () => ({ product: { name: 'Cloud server' } }),
        cartCheckout: async data => { calls.cart.push(copy(data)); return checkout ? checkout(data) : { order_id: 7, amount: '80.00' } },
        productCheckout: async data => { calls.product.push(copy(data)); return checkout ? checkout(data) : { order_id: 7, amount: '80.00' } },
        location: { search, href: '' }, window: { open: (...args) => calls.opened.push(args) },
        sessionStorage: { removeItem: key => storage.delete(key) },
        CommercePage: {}, PaymentDialog: {}, messages: {},
    }
    for (const name of ['AAlert', 'AButton', 'ACard', 'ACheckbox', 'ADescriptions', 'ADescriptionsItem', 'AEmpty', 'ASpin', 'ATable']) deps[name] = {}
    const component = new Function(...Object.keys(deps), setupSource)(...Object.values(deps))
    return { api: component.setup({}, { expose() {} }), calls, commonData, storage, cart }
}

const snapshot = { id: 12, qty: 2, config_options: { cpu: 2 }, customfield: { promo_code: 'SAVE', event_promotion: 4 }, self_defined_field: { remark: 'keep' }, price_total: 99999 }
const direct = scenario({ stored: { product_information: snapshot } })
await direct.api.loadItems()
assert.equal(direct.api.items.value.length, 1)
assert.equal(direct.api.quotesReady.value, true)
assert.equal(direct.api.totals.value.total, 80)
assert.deepEqual(direct.api.discounts.value.map(discount => discount.amount), [5, 10, 5])
assert.deepEqual(direct.calls.quote[0], { id: 12, config_options: { cpu: 2, promo_code: 'SAVE', event_promotion: 4 }, qty: 2 })
assert.ok(direct.storage.has('settleItem'))
assert.equal(direct.storage.has('product_information'), false)
await direct.api.submit()
assert.equal(direct.calls.product.length, 0)
assert.equal(direct.api.agreementError.value, 'agreementRequired')
direct.api.accepted.value = true
await direct.api.submit()
assert.deepEqual(direct.calls.product[0], { product_id: 12, config_options: { cpu: 2 }, customfield: snapshot.customfield, self_defined_field: snapshot.self_defined_field, qty: 2, expected_amount: '80.00' })
assert.equal(direct.api.order.value.id, 7)
await direct.api.submit()
assert.equal(direct.calls.product.length, 1)

let quoteNumber = 0
const updated = scenario({ stored: { product_information: snapshot },
    quote: () => ({ ...quoteResult, price_total: ++quoteNumber === 1 ? '80.00' : '90.00' }) })
await updated.api.loadItems()
assert.ok(!updated.api.items.value[0].changed)
await updated.api.refreshQuotes()
assert.equal(updated.api.items.value[0].changed, true)
assert.equal(updated.api.items.value[0].before, '80.00')
assert.equal(updated.api.totals.value.total, 90)
await updated.api.refreshQuotes()
assert.equal(updated.api.items.value[0].changed, false)
assert.equal(updated.calls.product.length, 0)

const cached = scenario({ search: '?id=12', stored: { settleItem: snapshot } })
await cached.api.loadItems()
assert.equal(cached.api.items.value[0].product_id, '12')
const missing = scenario({ search: '?id=19', stored: { settleItem: snapshot } })
await missing.api.loadItems()
assert.equal(missing.api.items.value.length, 0)
assert.equal(missing.calls.quote.length, 0)

const cartRow = { product_id: 12, qty: 1, config_options: {}, customfield: {} }
let batches = 0
const discounted = scenario({
    search: '?cart=1', stored: { shoppingCartList: [0, 1, 2] },
    cart: [{ ...cartRow, customfield: { promo_code:'SAVE' } }, cartRow, { ...cartRow, customfield: { event_promotion: 4 } }],
    batchProductQuotes: async products => {
        batches++
        assert.equal(products.length, 2)
        assert.equal(products[0].config_options.promo_code, 'SAVE')
        assert.equal(products[1].config_options.event_promotion, 4)
        return { list: [batches === 1 ? '80.00' : '95.00', '100.00'].map(price_total => ({status:200, data:{price:'100', price_total}})) }
    },
    checkout: () => { throw Object.assign(new Error('Price changed'), { reason: 'quote_changed' }) },
})
await discounted.api.loadItems()
assert.equal(discounted.calls.quote.length, 1)
assert.equal(discounted.api.totals.value.total, 260)
discounted.api.accepted.value = true
await discounted.api.submit()
assert.deepEqual(discounted.calls.cart, [{positions:[0,1,2],expected_amount:'260.00'}])
assert.equal(batches, 2)
assert.equal(discounted.api.totals.value.total, 275)
assert.equal(discounted.api.submitError.value, 'Price changed')
for (const [response, allowLegacy] of [
    [{ status: 404 }, true],
    [{ status: 405 }, true],
    [{ status: 404, data: { status: 404, msg: 'Product missing' } }, false],
    [{ status: 503 }, false],
]) {
    const test = scenario({
        search: '?cart=1', stored: { shoppingCartList: [0, 1] }, cart: [snapshot, snapshot],
        batchProductQuotes: async () => { throw Object.assign(new Error('Quote error'), { response }) },
    })
    await test.api.loadItems()
    assert.equal(test.api.quotesReady.value, allowLegacy)
    assert.equal(test.calls.quote.length, allowLegacy ? 2 : 0)
    assert.equal(test.calls.cart.length, 0)
}
for (const failure of [{list:[]}, {list:[{status:500,msg:'Unavailable'}, {status:200,data:quoteResult}]}]) {
    const blocked = scenario({search:'?cart=1', stored:{shoppingCartList:[0,1]},cart:[snapshot,snapshot],batchProductQuotes:async()=>failure})
    await blocked.api.loadItems()
    assert.equal(blocked.api.quotesReady.value,false)
    assert.equal(blocked.calls.quote.length,0)
}
let finishCheckout
const cart = scenario({ search: '?cart=1', stored: { shoppingCartList: [0, 2, 0] }, cart: [cartRow, {}, { ...cartRow, product_id: 14 }], checkout: () => new Promise(resolve => { finishCheckout = resolve }) })
await cart.api.loadItems()
assert.equal(cart.api.items.value.length, 2)
assert.equal(cart.api.totals.value.total, 160)
cart.api.accepted.value = true
const submitting = cart.api.submit()
await Promise.resolve()
await cart.api.submit()
assert.equal(cart.calls.cart.length, 1)
assert.deepEqual(cart.calls.cart[0], { positions: [0, 2] })
assert.equal(cart.calls.reads, 2)
finishCheckout({ order_id: 8, amount: '160' })
await submitting
cart.api.paymentVisible.value = false
await cart.api.submit()
assert.equal(cart.calls.cart.length, 1)
assert.equal(cart.api.paymentVisible.value, true)

const cartChanged = scenario({ search: '?cart=1', stored: { shoppingCartList: [0] }, cart: [copy(cartRow)] })
await cartChanged.api.loadItems()
cartChanged.cart[0].product_id = 99
cartChanged.api.accepted.value = true
await cartChanged.api.submit()
assert.equal(cartChanged.api.submitError.value, 'cartChanged')
assert.equal(cartChanged.calls.cart.length, 0)
const changedBeforeLoad = scenario({ search: '?cart=1', stored: { shoppingCartList: [0], shoppingCartSnapshot: [{ ...cartRow, position: 0, product_id: 99 }] }, cart: [cartRow] })
await changedBeforeLoad.api.loadItems()
assert.equal(changedBeforeLoad.api.loadError.value, 'cartChanged')
const fingerprintOrder = scenario({ search: '?cart=1', stored: { shoppingCartList: [0], shoppingCartSnapshot: [{ ...cartRow, position: 0, config_options: { memory: 4, cpu: 2 } }] }, cart: [{ ...cartRow, config_options: { cpu: 2, memory: 4 } }] })
await fingerprintOrder.api.loadItems()
assert.equal(fingerprintOrder.api.loadError.value, '')

const invalid = scenario({ stored: { product_information: snapshot }, quote: () => ({ price: 100, price_total: null }) })
await invalid.api.loadItems()
assert.equal(invalid.api.quotesReady.value, false)
assert.equal(invalid.api.items.value[0].quote, null)
assert.equal(invalid.api.items.value[0].error, 'invalidQuote')
invalid.api.accepted.value = true
await invalid.api.submit()
assert.equal(invalid.calls.product.length, 0)
const free = scenario({ stored: { product_information: snapshot }, quote: () => ({ price: 0, price_total: '0' }) })
await free.api.loadItems()
assert.equal(free.api.quotesReady.value, true)
const missingAmount = scenario({ stored: { product_information: snapshot }, checkout: () => ({ order_id: 9 }) })
await missingAmount.api.loadItems()
missingAmount.api.accepted.value = true
await missingAmount.api.submit()
assert.equal(missingAmount.api.order.value.id, 9)
await missingAmount.api.submit()
assert.equal(missingAmount.calls.product.length, 1)

const account = scenario({ stored: { product_information: snapshot } })
await account.api.loadItems()
account.api.accepted.value = true
account.commonData.value.custom_fields.before_settle = 1
await account.api.submit()
assert.equal(account.calls.opened[0][0], '/clientarea.html?view=account')
assert.equal(account.calls.product.length, 0)
const removed = scenario({ search: '?cart=1', stored: { shoppingCartList: [5] }, cart: [cartRow] })
await removed.api.loadItems()
assert.equal(removed.api.loadError.value, 'cartChanged')
const readFailed = scenario({ search: '?cart=1', stored: { shoppingCartList: [0] }, failCart: true })
await readFailed.api.loadItems()
assert.equal(readFailed.api.loadError.value, 'cart unavailable')

console.log('PASS settlement: SFC/locale parity; direct/cached/missing snapshots; authoritative prices/discounts; quote and checkout payloads; cart identity checks; terms/account/invalid-price gates; duplicate-submit and existing-order guards; load failure recovery.')
