import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'

const output = '.tmp/catalog-hover'
const fixtureModule = `
    import {createApp,h} from 'vue';
    import CategoryTile from '/src/components/catalog/CategoryTile.vue';
    import {setTheme} from '/src/theme/index.js';
    import '/src/views/migrated-interactions.js';
    window.setTheme=setTheme;
    createApp({render:()=>h('main',{class:'Heziyun-goodsList'},[
        h('div',{class:'hz-catalog'},['first','second'].map((level)=>h('div',{class:'fixture-row '+level},[true,false].map((selected,index)=>h(CategoryTile,{
            group:{id:index+1,name:level+' category '+(index+1),navigationDescription:'Product route'},
            class:level==='second'?'hz-catalog__series':undefined,
            size:level==='second'?'small':'default',selected
        }))))),h('a',{href:'#fixture'},'Plain link')
    ])}).mount('#app');`
const server = await createServer({
    configFile: false, appType: 'custom', plugins: [vue(), {
        name: 'catalog-hover-fixture',
        resolveId(id) { if (id === '/__catalog-hover-entry.js') return id },
        load(id) { if (id === '/__catalog-hover-entry.js') return fixtureModule },
    }],
    resolve: { alias: { '@': resolve('src') } },
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
server.middlewares.use('/__catalog-hover.html', (_request, response) => {
    response.setHeader('Content-Type', 'text/html')
    response.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{margin:0;padding:32px;font:14px Arial}.fixture-row{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0}a{display:inline-block;padding:8px}</style>
        <div id="app"></div><script type="module" src="/__catalog-hover-entry.js"></script>`)
})
await server.listen()
const base = server.resolvedUrls.local[0]
const results = [], errors = []
let browser
try {
    await mkdir(output, { recursive: true })
    browser = await puppeteer.launch({ headless: true, executablePath: [
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ].find(existsSync) })
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    page.on('pageerror', cause => errors.push(cause.message))
    await page.setViewport({ width: 1100, height: 700 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await page.goto(new URL('__catalog-hover.html', base).href)
    await page.waitForSelector('.second .hz-catalog__region')
    const colors = selector => page.$eval(selector, node => {
        const style = getComputedStyle(node)
        return {
            background: style.backgroundColor, image: style.backgroundImage,
            color: style.color, border: style.borderColor, filter: style.filter,
            description: getComputedStyle(node.querySelector('.hz-catalog__region-description')).color,
        }
    })
    const colorTransitions = selector => page.$eval(selector, async node => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        return node.getAnimations().map(animation => animation.transitionProperty)
            .filter(property => /color|background|border/.test(property || ''))
    })
    for (const mode of ['light', 'dark']) {
        await page.evaluate(mode => window.setTheme(mode), mode)
        for (const level of ['first', 'second']) for (const selected of [true, false]) {
            const selector = `.${level} .hz-catalog__region${selected ? '.is-selected' : ':not(.is-selected)'}`
            await page.mouse.move(0, 0)
            await page.evaluate(() => document.activeElement.blur())
            await page.waitForFunction(selector => !document.querySelector(selector).getAnimations().length, {}, selector)
            const before = await colors(selector)
            if (selected) {
                await page.hover(selector)
                assert.deepEqual(await colorTransitions(selector), [], `${mode}/${level}: selected hover has no color transition`)
                const hovered = await colors(selector)
                assert.deepEqual(hovered, before, `${mode}/${level}: selected hover keeps all colors`)
                await page.mouse.move(0, 0)
                await page.keyboard.press('Tab')
                await page.focus(selector)
                assert.equal(await page.$eval(selector, node => node.matches(':focus-visible')), true, 'Selected focus uses keyboard modality')
                assert.deepEqual(await colorTransitions(selector), [], `${mode}/${level}: selected focus has no color transition`)
                const focused = await colors(selector)
                assert.deepEqual(focused, before, `${mode}/${level}: selected focus keeps all colors`)
                assert.equal(hovered.filter, 'none')
                results.push({ mode, level, selected, before, hovered, focused })
                continue
            }
            await page.$eval(selector, node => {
                window.hoverSample = null
                const sample = event => {
                    if (event.target !== node || event.propertyName !== 'background-color') return
                    node.removeEventListener('transitionrun', sample)
                    const animation = node.getAnimations().find(item => item.transitionProperty === 'background-color')
                    animation.pause()
                    animation.currentTime = animation.effect.getTiming().duration / 2
                    window.hoverAnimation = animation
                    window.hoverSample = { background: getComputedStyle(node).backgroundColor, filter: getComputedStyle(node).filter }
                }
                node.addEventListener('transitionrun', sample)
            })
            await page.hover(selector)
            await page.waitForFunction(() => window.hoverSample !== null)
            const middle = await page.evaluate(() => window.hoverSample)
            assert.notEqual(middle.background, before.background, `${mode}/${level}/${selected}: background interpolates`)
            assert.notEqual(middle.background, 'rgb(255, 255, 255)', 'The midpoint is distinct from white')
            assert.equal(middle.filter, 'none')
            await page.$eval(selector, node => node.getAnimations().forEach(animation => animation.finish()))
            await page.waitForFunction(selector => getComputedStyle(document.querySelector(selector)).backgroundColor === 'rgb(255, 255, 255)', {}, selector)
            const hovered = await page.$eval(selector, node => ({
                background: getComputedStyle(node).backgroundColor,
                image: getComputedStyle(node).backgroundImage,
                color: getComputedStyle(node).color,
                filter: getComputedStyle(node).filter,
                transition: getComputedStyle(node).transitionProperty,
                description: getComputedStyle(node.querySelector('.hz-catalog__region-description')).color,
            }))
            assert.equal(hovered.image, 'none')
            assert.equal(hovered.color, 'rgb(22, 112, 255)')
            assert.equal(hovered.filter, 'none')
            assert.ok(!hovered.transition.split(',').map(value => value.trim()).includes('filter'))
            assert.notEqual(hovered.description, 'rgb(255, 255, 255)', 'Description stays readable on white')
            await page.mouse.move(0, 0)
            await page.keyboard.press('Tab')
            await page.$eval(selector, node => node.focus())
            assert.equal(await page.$eval(selector, node => node.matches(':focus-visible')), true, 'Unselected focus uses keyboard modality')
            await page.waitForFunction(selector => getComputedStyle(document.querySelector(selector)).backgroundColor === 'rgb(255, 255, 255)', {}, selector)
            results.push({ mode, level, selected, before, middle, hovered })
        }
        await page.mouse.move(0, 0)
        await page.evaluate(() => document.activeElement.blur())
        await page.evaluate(() => document.getAnimations().forEach(animation => animation.finish()))
        await page.screenshot({ path: `${output}/${mode}.png` })
        await page.hover('a')
        assert.equal(await page.$eval('a', node => getComputedStyle(node).filter), 'none', 'Global plain-link feedback has no filter')
    }
    assert.deepEqual(errors, [])
    await writeFile(`${output}/results.json`, JSON.stringify(results, null, 2))
    console.log('PASS catalog hover: both category levels, light/dark; selected hover/focus preserves colors without transitions; unselected white hover/focus with a real background-color midpoint; no filter; readable descriptions.')
} catch (cause) {
    console.error(JSON.stringify({ errors, results }, null, 2))
    const page = (await browser?.pages())?.at(-1)
    if (page) console.error(await page.$$eval('.hz-catalog__region', nodes => nodes.map(node => ({
        class: node.className, hovered: node.matches(':hover'), focused: node.matches(':focus-visible'),
        background: getComputedStyle(node).backgroundColor, transition: getComputedStyle(node).transition,
    }))))
    throw cause
} finally {
    await browser?.close()
    await server.close()
}
