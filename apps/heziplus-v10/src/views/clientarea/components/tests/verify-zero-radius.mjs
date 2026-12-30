import assert from 'node:assert/strict'
import fs from 'node:fs'
import { existsSync } from 'node:fs'
import less from 'less'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

const filename = new URL('../../zero-radius.less', import.meta.url)
const css = (await less.render(fs.readFileSync(filename, 'utf8'), { filename: fileURLToPath(filename) })).css
const arco = fs.readFileSync('node_modules/@arco-design/web-vue/dist/arco.css', 'utf8')
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
try {
    const page = await browser.newPage()
    await page.setRequestInterception(true)
    page.on('request', request => request.abort())
    const classes = ['arco-card', 'arco-btn arco-btn-round', 'client-tabs__slider', 'arco-input-wrapper', 'arco-select-view', 'arco-dropdown-option', 'arco-drawer', 'arco-modal', 'arco-avatar arco-avatar-circle', 'arco-checkbox-icon', 'arco-radio-icon', 'arco-switch', 'arco-switch-handle', 'arco-slider-btn', 'arco-tooltip', 'client-preset-swatch']
    await page.setContent(`<!doctype html><html><head></head><body><section id="client-root" class="clientarea-app">${classes.map((value, index) => `<div data-radius-case="${index}" class="fixture ${value}" style="border-radius:27px"></div>`).join('')}<input class="fixture" type="color"><input class="fixture" type="file"></section><section id="marketing" class="fixture">Marketing</section><section class="commerce-page"><button id="cart" class="fixture">Cart</button><button id="settlement" class="fixture">Settlement</button></section><section id="portal" class="fixture arco-modal"><span class="fixture arco-radio-icon">Portal radio</span><span class="fixture commerce-payment-dialog">Payment</span></section></body></html>`)
    await page.addStyleTag({ content: arco })
    await page.addStyleTag({ content: '.fixture{border-radius:14px}.fixture::before,.fixture::after{content:"";display:block;width:8px;height:8px;border-radius:50%}.arco-modal{--border-radius-medium:35px}' })
    const readUnrelated = () => page.evaluate(() => Object.fromEntries(['marketing', 'cart', 'settlement', 'portal'].map(id => [id, getComputedStyle(document.getElementById(id)).borderRadius])))
    const baseline = await readUnrelated()
    await page.addStyleTag({ content: css })
    await page.evaluate(() => {
        for (const id of ['client-root', 'marketing', 'portal']) {
            const link = document.createElement('a')
            link.href = '#fixture'
            link.textContent = 'Fixture link'
            link.style.textDecoration = 'underline'
            document.getElementById(id).append(link)
        }
    })
    for (const mode of ['hover', 'focus']) {
        if (mode === 'hover') await page.hover('#client-root a')
        else await page.focus('#client-root a')
        assert.equal(await page.$eval('#client-root a', node => getComputedStyle(node).textDecorationLine), 'none', 'Migrated links never add an underline')
        assert.equal(await page.$eval('#marketing a', node => getComputedStyle(node).textDecorationLine), 'underline', 'Unrelated marketing links retain their style')
    }
    const assertSquare = async selector => {
        await page.waitForFunction(target => [...document.querySelectorAll(target)].every(node => [null, '::before', '::after'].every(pseudo => {
            const style = getComputedStyle(node, pseudo)
            return ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].every(key => style[key] === '0px')
        })), { timeout: 2000 }, selector)
        const nonzero = await page.$$eval(selector, nodes => nodes.flatMap(node => [null, '::before', '::after'].flatMap(pseudo => {
            const style = getComputedStyle(node, pseudo)
            return ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].filter(key => style[key] !== '0px').map(key => ({ class: node.className, pseudo, key, value: style[key] }))
        })))
        assert.deepEqual(nonzero, [])
    }
    await assertSquare('#client-root, #client-root *')
    assert.deepEqual(await readUnrelated(), baseline, 'Other page roots retain their original corners')
    await page.evaluate(() => document.body.classList.add('hezi-clientarea'))
    await page.focus('#portal a')
    assert.equal(await page.$eval('#portal a', node => getComputedStyle(node).textDecorationLine), 'none', 'Body portals share the no-underline policy')
    await assertSquare('#portal, #portal *')
    assert.equal(await page.$eval('#portal', node => getComputedStyle(node).getPropertyValue('--border-radius-medium').trim()), '0')
    for (const pseudo of ['::-webkit-color-swatch', '::-webkit-color-swatch-wrapper']) {
        const radius = await page.$eval('input[type=color]', (node, name) => getComputedStyle(node, name).borderRadius, pseudo)
        if (radius) assert.equal(radius, '0px')
    }
    await page.evaluate(() => { document.body.classList.remove('hezi-clientarea'); document.getElementById('client-root').remove() })
    assert.deepEqual(await readUnrelated(), baseline, 'Leaving the clientarea scope restores unrelated/portal styling')
    console.log('PASS zero radius: Less; cards/buttons/tabs/inputs/menu/avatar/check/radio/switch/slider/tooltip/swatch; before/after; body portals/payment; Arco tokens; marketing/cart/settlement isolation. No HTTP requests.')
} finally { await browser.close() }
