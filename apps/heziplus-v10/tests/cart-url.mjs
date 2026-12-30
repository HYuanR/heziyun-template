import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalogHref, clientHref, migratedHref, migratedPageHref, migratedPages, pluginPagePath } from '../src/views/clientarea/routes.js'

globalThis.location = { origin: 'https://example.test' }
let setting = '0'
let embedded = false
globalThis.document = { querySelector: () => ({ content: setting }) }
globalThis.window = { get frameElement() { return embedded ? { classList: { contains: name => name === 'client-cart-catalog' } } : null } }

for (const [value, expected] of [['0', '/goodsList.html'], [0, '/goodsList.html'], ['1', '/clientarea.html?view=cart'], [1, '/clientarea.html?view=cart'], ['', '/goodsList.html']]) {
    setting = value
    assert.equal(catalogHref(), expected)
    const suffix = expected.includes('?') ? '&' : '?'
    assert.equal(catalogHref({ fpg_id: 8, spg_id: 12 }), expected + suffix + 'fpg_id=8&spg_id=12')
    assert.equal(migratedHref('/cart/goodsList.htm?fpg_id=8&spg_id=12#plans'), expected + suffix + 'fpg_id=8&spg_id=12#plans')
    assert.equal(migratedHref('/goodsList.html'), expected)
    assert.equal(migratedHref('/clientarea.html?view=cart'), expected)
    assert.equal(migratedHref('/clientarea.html?view=cart&checkout=cart#checkout=saved'), '/clientarea.html?view=cart&checkout=cart#checkout=saved')
    assert.equal(migratedHref('/cart/shoppingCar.htm'), '/shoppingCar.html')
    assert.equal(migratedHref('/cart/goods.htm?id=5'), '/goods.html?id=5')
    assert.equal(migratedHref('https://other.test/goodsList.html'), 'https://other.test/goodsList.html')
    assert.equal(clientHref('cart', { checkout: 'direct' }), '/clientarea.html?view=cart&checkout=direct')
}
setting = '1'
assert.equal(catalogHref(new URLSearchParams('view=home&tag=a&tag=b')), '/clientarea.html?view=cart&tag=a&tag=b')
embedded = true
assert.equal(catalogHref(), '/goodsList.html')
assert.equal(migratedHref('/goodsList.html?fpg_id=8'), '/goodsList.html?fpg_id=8')
// The serialized module runtime retains its independent, self-contained URL mapper.
const serialized = new Function('return (' + migratedPageHref.toString() + ')')()
assert.equal(serialized(new URL('/cart/goodsList.htm?fpg_id=8', location.origin), { ...migratedPages, origin: location.origin }, pluginPagePath), '/goodsList.html?fpg_id=8')
for (const name of ['header', 'header2', 'clientarea', 'new_Smell']) {
    assert.match(readFileSync('打包后文件夹/HeziPlus/' + name + '.html', 'utf8'), /<meta name="hezi-cart-url" content="\{:hui_set_theme\('cart_url'\)\}">/)
}
console.log('PASS cart_url 0/1, catalog and configured navigation, query/hash preservation, checkout, embedded catalog and serialized module isolation')
