import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { parseAst } from 'vite'
import { createSSRApp } from 'vue'
import { compileScript, parse } from 'vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'
import zh from '../src/lang/zh-CN.js'
import en from '../src/lang/en-US.js'

// Compile the actual page and component offline. Keep the original image paths as URLs.
const moduleUrl = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
function load(path) {
    if (path === 'vue') return import.meta.resolve('vue')
    // Keep the existing template contract independent of the live content endpoint.
    if (path === '@/site-content/useSiteSection.js') {
        return moduleUrl(`import { ref } from '${import.meta.resolve('vue')}'
            export const useSiteSection = () => ref({})
            export const safeSiteUrl = s => s || ''`)
    }
    if (path === '@/site-content/marketing/ContentRows.vue') return moduleUrl('export default {render(){return null}}')
    const file = path.replace(/^@\//, 'src/')
    assert.ok(existsSync(file), file)
    if (file.endsWith('.css')) return moduleUrl('')
    if (/\.(png|svg)$/.test(file)) return moduleUrl('export default ' + JSON.stringify(file))
    let code = readFileSync(file, 'utf8')
    if (file.endsWith('.vue')) {
        const { descriptor, errors } = parse(code, { filename: file })
        assert.deepEqual(errors, [])
        code = compileScript(descriptor, { id: 'solution', inlineTemplate: true }).content
    }
    for (const node of parseAst(code).body.reverse()) {
        if (node.type !== 'ImportDeclaration') continue
        const { start, end, value } = node.source
        code = code.slice(0, start) + JSON.stringify(load(value)) + code.slice(end)
    }
    return moduleUrl(code)
}

for (const page of ['website', 'finance', 'ecommerce', 'gamePlan', 'mobile']) {
    const game = page === 'gamePlan'
    const section = game ? 'game' : page
    const app = createSSRApp((await import(load(`src/views/${page}/index.vue`))).default)
    const keys = new Set()
    app.config.globalProperties.$t = key => {
        const [namespace, field] = key.split('.')
        assert.equal(namespace, section)
        for (const lang of [zh, en]) assert.ok(lang[section][field], key)
        keys.add(key)
        return key
    }
    app.directive('intersect', { getSSRProps: ({ value }) => ({ 'data-enter': value.class + ':' + value.delay }) })
    const html = await renderToString(app)
    assert.equal(keys.size, 32, page)
    assert.equal(html.match(/href="\/clientarea\.html\?view=home"/g)?.length, 2)
    const four = prefix => [1, 2, 3, 4].map(n => prefix + n + '.png')
    assert.deepEqual([...html.matchAll(/src="src\/static\/img\/solution\/([^"]+)"/g)].map(m => m[1]), [
        ...four(`${page}/itemSolve`),
        (page === 'website' ? 'gamePlan' : page) + '/back.png',
        ...Array(4).fill('website/checkMark.svg'),
        ...four((game ? 'gamePlan' : 'ecommerce') + '/itemNucleus'),
    ], page)
    const up = (...delays) => delays.map(delay => 'bottom-top:' + delay)
    assert.deepEqual([...html.matchAll(/data-enter="([^"]+)"/g)].map(m => m[1]), [
        ...up(0, 200, 300), ...up(0, 100, 200, 300, 400, 500), ...up(0, 100),
        'left-right:200', 'right-left:200', ...up(0, 100), ...(game ? [] : up(0, 50, 100, 150)),
    ], page)
}
console.log('PASS solution pages: translation keys, links, cross-directory images and entrance animations')
