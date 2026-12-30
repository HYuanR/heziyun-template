import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import vm from 'node:vm'
import { THEME_BOOTSTRAP, THEME_KEY, injectThemeBootstrap } from '../src/theme/bootstrap.js'
import { themeHtmlPlugin } from '../build/themeHtmlPlugin.js'

for (const value of ['dark', 'light', 'invalid', null, 'blocked']) {
    const listeners = []
    const document = { documentElement:{dataset:{},style:{}},body:null,addEventListener:(_name, callback) => listeners.push(callback) }
    const localStorage = { getItem:key => { assert.equal(key, THEME_KEY); if (value === 'blocked') throw new Error('blocked'); return value } }
    vm.runInNewContext(THEME_BOOTSTRAP, { document,localStorage })
    const expected = value === 'dark' ? 'dark' : 'light'
    assert.equal(document.documentElement.dataset.theme, expected)
    assert.equal(document.documentElement.style.colorScheme, expected)
    let bodyMode
    document.body = { setAttribute:(name, mode) => { assert.equal(name,'arco-theme'); bodyMode=mode } }
    // A theme change before DOMContentLoaded must win over the captured startup value.
    document.documentElement.dataset.theme = 'dark'
    listeners.forEach(callback => callback())
    assert.equal(bodyMode, 'dark')
}
const html = injectThemeBootstrap('<!DOCTYPE html><html><head><title>Fixture</title></head><body></body></html>')
assert.ok(html.indexOf('data-hezi-theme-init') < html.indexOf('<title>'))
assert.equal(injectThemeBootstrap(html), html)
assert.equal(injectThemeBootstrap('{include file="header"}'), '{include file="header"}')

const entries = new Set()
for (const file of readdirSync('.').filter(name => name.endsWith('.html'))) {
    for (const match of readFileSync(file,'utf8').matchAll(/<script\b[^>]*\bsrc=["'](\/src\/[^"']+\.js)["'][^>]*>/g)) {
        const entry = resolve('.' + match[1])
        entries.add(entry)
        const source = readFileSync(entry, 'utf8')
        if (file === 'product-module.html') {
            assert.doesNotMatch(source, /import ['"]@\/theme\/index\.js['"]/, 'The static module does not mount the parent theme runtime')
            assert.match(source, /import themeVariables from ['"]@\/theme\/base\.less\?inline['"]/)
            assert.match(source, /import moduleTheme from ['"]@\/theme\/module\.less\?inline['"]/)
            const [bootstrap] = themeHtmlPlugin().transformIndexHtml('', {})
            assert.equal(bootstrap.attrs['data-hezi-theme-init'], '')
            assert.equal(bootstrap.children, THEME_BOOTSTRAP)
            assert.equal(bootstrap.injectTo, 'head-prepend')
        } else {
            assert.match(source, /import ['"]@\/theme\/index\.js['"]/, `${file}: shared theme entry`)
        }
    }
}
assert.equal(entries.size,27)
console.log('PASS global theme startup: dark/light/invalid/blocked storage, pre-paint color scheme, DOM-ready race, idempotent HTML bootstrap, and all 27 page entries/documents.')
