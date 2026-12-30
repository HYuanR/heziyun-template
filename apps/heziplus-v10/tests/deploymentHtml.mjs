import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { deploymentHtmlPlugin } from '../build/deploymentHtmlPlugin.js'
import { themeHtmlPlugin } from '../build/themeHtmlPlugin.js'
import { renderClientareaTemplate } from './helpers/render-clientarea.mjs'

const templateRoot = resolve(import.meta.dirname, '../打包后文件夹/HeziPlus')
const pages = readdirSync(templateRoot).filter(name => name.endsWith('.html') && !['header2.html', 'footer2.html'].includes(name))
const entry = name => `<script type="module" crossorigin src="/web/HeziPlus/assets/js/${name}.js"></script>`
const sharedStyle = '<link rel="stylesheet" href="/web/HeziPlus/assets/css/shared.css">'
const pageStyle = name => `<link rel="stylesheet" href="/web/HeziPlus/assets/css/${name}.css">`
const makeBundle = () => Object.fromEntries(pages.map(fileName => {
    const name = fileName.replace('.html', '')
    return [fileName, { type: 'asset', fileName, source: `<html><head><title>${name}</title>${name === 'goodsList' ? '\n' : ''}${entry(name)}\n<link rel="modulepreload" href="/web/HeziPlus/assets/js/vendor.js">\n${sharedStyle}\n${pageStyle(name)}\n</head><body><div id="app"></div></body></html>` }]
}))
const emitted = []
const context = { emitFile: item => emitted.push(item) }
const bundle = makeBundle()
const moduleDocument = '<!doctype html><html><head>' + entry('product-module') + sharedStyle + '</head><body></body></html>'
bundle['product-module.html'] = { type: 'asset', fileName: 'product-module.html', source: moduleDocument }
deploymentHtmlPlugin().generateBundle.call(context, {}, bundle)
assert.deepEqual(emitted.find(item => item.fileName === 'theme.jpg')?.source, readFileSync(resolve(import.meta.dirname, '..', 'theme.jpg')), 'The package includes the original theme preview at its root')
assert.equal(bundle['product-module.html'].source, moduleDocument, 'Static module document keeps its complete generated entry without a PHP deployment template')

for (const fileName of pages) {
    const html = bundle[fileName].source
    const name = fileName.replace('.html', '')
    if (fileName === 'index.html' || fileName === 'clientarea.html') {
        assert.ok(html.includes(`<script type="module">import "/web/HeziPlus/assets/js/${name}.js";</script>`), `${fileName}: entry imports the same canonical URL as other chunks`)
        assert.doesNotMatch(html, /<script\b[^>]*\btype="module"[^>]*\bsrc=/, `${fileName}: PHP cannot append a second module URL through entry src`)
    } else {
        assert.ok(html.includes(entry(name)), `${fileName}: module entry survives inline head/title markup`)
    }
    assert.equal((html.match(/<script\b[^>]*\btype="module"/g) || []).length, fileName === 'new_Smell.html' ? 2 : 1, `${fileName}: expected module entry groups`)
    assert.ok(html.includes(pageStyle(name)), `${fileName}: page stylesheet survives`)
    const standalone = ['header.html', 'new_Smell.html', 'goods_iframe.html', 'clientarea.html'].includes(fileName)
    assert.equal((html.match(/rel="modulepreload" href="\/web\/HeziPlus\/assets\/js\/vendor.js"/g) || []).length,
        Number(standalone), `${fileName}: shared module preload occurs once per document`)
    assert.equal(html.includes(sharedStyle), standalone, `${fileName}: inherited header stylesheet deduplication`)
}
assert.ok(bundle['new_Smell.html'].source.includes(entry('header')), 'News template keeps both module entry groups')
const home = bundle['index.html'].source
assert.match(home, /<div id="app"><\/div>\s*<noscript>\{\$data\.seo_content\|default=''\|raw\}<\/noscript>/, 'Homepage startup keeps the SEO preview available with JavaScript disabled')
assert.match(home, /<script\b(?=[^>]*\bid="hezi-home-banners")(?=[^>]*\btype="application\/json")[^>]*>\s*\{\$homeBannerPayload\|raw\}\s*<\/script>/, 'Homepage banner data ships as inert JSON')
const bannerFlags = home.match(/\$homeBannerPayload\s*=\s*json_encode\(\$homeBanners,\s*([^)]+)\)/)?.[1].trim().split(/\s*\|\s*/)
for (const flag of ['JSON_UNESCAPED_UNICODE', 'JSON_HEX_TAG', 'JSON_HEX_AMP', 'JSON_HEX_APOS', 'JSON_HEX_QUOT', 'JSON_INVALID_UTF8_SUBSTITUTE']) {
    assert.ok(bannerFlags?.includes(flag), `Homepage banner JSON uses ${flag}`)
}
for (const footer of [bundle['footer.html'], emitted.find(item => item.fileName === 'footer2.html')]) {
    assert.match(footer.source, /<script\b(?=[^>]*\bid="Heziyun-data")(?=[^>]*\btype="application\/json")[^>]*>\s*\{\$themePayload\|raw\}\s*<\/script>/, `${footer.fileName}: shared site data ships as inert JSON`)
    const encoder = footer.source.match(/\$themePayload\s*=\s*\\template\\HeziPlus\\controller\\ThemePayload::encode\(\$data(,\s*true)?\)\s*;/)
    assert.ok(encoder, `${footer.fileName}: shared site data uses the PHP encoder`)
    assert.equal(Boolean(encoder[1]), footer.fileName === 'footer2.html', `${footer.fileName}: correct layout data shape`)
    assert.doesNotMatch(footer.source, /\b(?:var|let|const)\s+(?:headTypeNew|headType|head|banner|block|shopType|shop|cloud_app|cooperate|map|friend|theme|global|lateral|globalcode)\s*=|\{\$(?:value|item)\.|\$data\.banner\b/, `${footer.fileName}: legacy executable CMS interpolation stays out of the bundle`)
}
for (const name of ['new_Smell.html', 'newsDetail.html']) {
    const html = bundle[name].source
    assert.match(html, /id="app">\{\$data\.seo_content/)
    assert.match(html, /id="hezi-seo-news" type="application\/json">\{\$data\.seo_payload/)
}
for (const name of ['clientarea.html', 'goods_iframe.html']) {
    assert.match(bundle[name].source, /name="robots" content="noindex, follow"/)
}
for (const name of ['Seo.php', 'SeoContent.php', 'hooks.php', 'router.php']) {
    assert.ok(emitted.some(item => item.fileName === `controller/${name}`), `${name}: SEO PHP must ship with the templates`)
}
assert.ok(emitted.some(item => item.fileName === 'controller/ThemePayload.php'), 'The theme JSON encoder ships with both footer templates')
for (const [alias, owner] of [['header2.html', 'header'], ['footer2.html', 'footer']]) {
    assert.ok(emitted.find(item => item.fileName === alias)?.source.includes(entry(owner)), `${alias}: shared entry`)
}
assert.ok(bundle['goods_iframe.html'].source.includes('<!DOCTYPE html>'), 'Embedded page remains standalone')
assert.match(bundle['clientarea.html'].source, /addons_js='\{:json_encode\(\$addons, 15\)\}'/, 'Console preserves trustworthy server addon metadata')
const clientarea = bundle['clientarea.html'].source
assert.match(clientarea, /data-home-theme="\{:[^"]*hui_set_theme\('client_url'\)[^"]*\}"/)
assert.match(renderClientareaTemplate(clientarea, { homeTheme: 0 }), /data-home-theme="0"/)
assert.match(renderClientareaTemplate(clientarea), /data-home-theme="1"/)
assert.ok(bundle['goods.html'].source.includes('{include file="header"}'), 'Backend includes remain intact')
for (const name of ['header.html','clientarea.html','goods_iframe.html']) {
    assert.equal((bundle[name].source.match(/data-hezi-theme-init/g) || []).length,1, `${name}: one pre-paint theme bootstrap`)
}
assert.match(emitted.find(item => item.fileName === 'header2.html').source,/data-hezi-theme-init/, 'Alternate header preserves global theme startup')
const maintenanceScript = /<script defer src="\/web\/HeziPlus\/maintenance\.js" data-hezi-maintenance><\/script>/g
for (const name of ['header.html', 'clientarea.html', 'goods_iframe.html', 'new_Smell.html']) {
    assert.equal((bundle[name].source.match(maintenanceScript) || []).length, 1, `${name}: one maintenance monitor`)
}
assert.equal((emitted.find(item => item.fileName === 'header2.html').source.match(maintenanceScript) || []).length, 1, 'Alternate header includes the maintenance monitor')
const monitorTag = themeHtmlPlugin().transformIndexHtml('', { server: {} }).find(tag => Object.hasOwn(tag.attrs, 'data-hezi-maintenance'))
assert.equal(monitorTag.attrs.src, '/maintenance.js', 'Development pages load the monitor from Vite public assets')

for (const source of ['', sharedStyle, `${sharedStyle}\n<link rel="modulepreload" href="vendor.js">`]) {
    const invalid = makeBundle()
    invalid['goods.html'].source = source
    assert.throws(() => deploymentHtmlPlugin().generateBundle.call(context, {}, invalid), /No generated module entry script found in goods\.html/)
}
const missingTemplate = makeBundle()
missingTemplate['unknown.html'] = { type: 'asset', source: entry('unknown') }
assert.throws(() => deploymentHtmlPlugin().generateBundle.call(context, {}, missingTemplate), /Missing deployment templates: unknown\.html/)
console.log(`PASS deployment HTML: inline/multiline asset extraction, ${pages.length} page entries, stylesheet inheritance, template aliases, homepage banner and shared theme JSON, missing-entry guard`)

if (process.argv.includes('--build')) {
    const readBuilt = name => readFileSync(resolve('HeziPlus', name), 'utf8')
    assert.ok(readBuilt('maintenance.js').includes('/heziplus/maintenance-status'), 'The maintenance monitor is packaged as a static asset')
    assert.match(readBuilt('product-module.html'), /<script[^>]+src="\/web\/HeziPlus\/maintenance\.js"[^>]*>/, 'Standalone production documents can check maintenance')
    const templateAliases = { $header_path: 'header2', $footer_path: 'footer2' }
    const otherEntries = new Set(['clientarea.html', 'goods.html', 'goodsList.html', 'goods_iframe.html', 'index_iframe.html', 'shoppingCar.html', 'settlement.html', 'footer.html'])
    const originalPages = [...pages.filter(name => !otherEntries.has(name)), 'header2.html']
    const failures = []
    const sharedPaths = new Set()
    for (const name of originalPages) {
        const html = readBuilt(name).replace(/\{include file="([^"]+)"\}/g, (_, include) => readBuilt(`${templateAliases[include] || include}.html`))
        const paths = [...html.matchAll(/<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="\/web\/HeziPlus\/([^"?]+)"/g)].map(match => match[1])
        const common = paths.flatMap(path => (readBuilt(path).match(/\.Heziyun-defaultWidth\{margin:0 auto!important/g) || []).map(() => path))
        if (common.length !== 1) failures.push(`${name}: ${common.length} copies (${common.join(', ')})`)
        else sharedPaths.add(common[0])
    }
    assert.deepEqual(failures, [], 'Each original page has exactly one copy of the shared site CSS')
    assert.equal(sharedPaths.size, 1, 'All original pages use the same shared stylesheet asset')
    console.log(`PASS production shared stylesheet: ${originalPages.length} original pages and header layouts`)
}
