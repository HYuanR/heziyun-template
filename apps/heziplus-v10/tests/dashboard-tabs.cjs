const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const puppeteer = require('puppeteer')

const read = file => fs.readFileSync(path.join(__dirname, '../src/site-content/admin', file), 'utf8')
const css = read('dashboard.css')
const script = read('dashboard.js')
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(fs.existsSync)
const index = fs.readFileSync(path.join(__dirname, '../outputs/page-control-20261219/网站内容更新/idcsmart_huixinyun/template/admin/js/index_new.js'), 'utf8')
const labels = JSON.parse(index.match(/var CATEGORIES = (\[[\s\S]*?\]);/)[1]).map(category => category.name)
const last = labels.length - 1
const focusTarget = Math.max(1, last - 2)
assert.ok(labels.length > 3 && new Set(labels).size === labels.length, 'distinct dashboard categories')
const fixture = [
  '<!doctype html><html lang="zh-CN"><head><meta name="viewport" content="width=device-width, initial-scale=1">',
  '<style>', css,
  'body { margin:0; height:2200px; padding-top:640px }',
  '.hy-module-toolbar {display:flex;align-items:center;gap:22px;margin:0 12px}',
  '.hy-tabs {display:flex;gap:9px;min-width:0;overflow-x:auto}',
  '.hy-tab {flex:none;height:35px;width:120px}',
  '.hy-filter-group {flex:none;width:230px}',
  '@media(max-width:1180px){.hy-module-toolbar{align-items:flex-start;flex-direction:column}.hy-tabs{max-width:100%}}',
  '</style></head><body><div class="hy-dashboard"><section class="hy-module-toolbar">',
  '<div class="hy-tabs" role="tablist" aria-label="模块分类"><span class="huixin-tab-indicator" hidden></span>',
  ...labels.map((title,i) => '<button type="button" class="hy-tab" role="tab" aria-selected="' + (i === last) + '"><span>' + title + '</span></button>'),
  '</div><div class="hy-filter-group"><input aria-label="搜索"></div></section></div>',
  '<script>window.onload = function () {',
  'window.scrollTo(0,500);',
  'window.selectTab = i => document.querySelectorAll(".hy-tab").forEach((el,k) => el.setAttribute("aria-selected", k===i));',
  'document.querySelectorAll(".hy-tab").forEach((el,k) => el.onclick = () => window.selectTab(k));',
  '}</script><script>',script,'</script></body></html>',
].join('\n')

async function run() {
  const browser = await puppeteer.launch({ executablePath, headless: true })
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(4000)
    await page.setRequestInterception(true)
    page.on('request', request => request.abort())
    const resize = width => page.setViewport({width, height:720, hasTouch:true})
    await resize(390)
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
    await page.setContent(fixture)
    const check = async i => {
      await page.waitForFunction(index => {
        const list = document.querySelector('.hy-tabs')
        const tab = list.querySelectorAll('.hy-tab')[index]
        const item = tab.getBoundingClientRect()
        const area = list.getBoundingClientRect()
        return item.left >= area.left - 1 && item.right <= area.right + 1
      }, {}, i)
      assert.equal(await page.evaluate(() => window.scrollY), 500)
    }
    await page.waitForSelector('.hx-category-arrow', {visible:true})
    await check(last)
    assert.equal(await page.$eval('.hy-tabs', el => getComputedStyle(el).scrollbarWidth), 'none')
    assert.equal(await page.$eval('.hy-tabs', el => getComputedStyle(el, '::-webkit-scrollbar').display), 'none')
    assert.equal(await page.$eval('.hx-category-arrow.is-next', el => el.disabled), true)
    await page.evaluate(() => selectTab(0))
    await check(0)
    await page.evaluate(i => document.querySelectorAll('.hy-tab')[i].focus({preventScroll:true}), focusTarget)
    await check(focusTarget)
    await page.keyboard.press('End')
    await check(last)
    assert.equal(await page.$eval('.hy-tab[aria-selected=true]', el=>el.textContent), labels[last])
    await page.keyboard.press('ArrowRight')
    await check(0)
    await page.keyboard.press('ArrowLeft')
    await check(last)
    await page.keyboard.press('Home')
    await check(0)
    const right = await page.$('.hx-category-arrow.is-next')
    const position = await right.boundingBox()
    for (let i = 0; i < labels.length; ++i) await page.mouse.click(position.x + 14, position.y + 14)
    await check(last)
    assert.equal(await page.$eval('.hy-tab[aria-selected=true]', el=>el.textContent), labels[0])
    await page.$eval('.hy-tab:last-child span', el=>el.click())
    await check(last)

    await resize(Math.max(1650, labels.length * 129 + 320))
    await page.waitForFunction(() => [...document.querySelectorAll('.hx-category-arrow')].every(el => el.hidden))
    await resize(390)
    await check(last)
    await page.evaluate(() => selectTab(0))
    await check(0)
    const session = await page.createCDPSession()
    const touch = (type, x) => session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y:159 }] : [] })
    await touch('touchStart', 290)
    for (const x of [260,220,180,140,100,65]) await touch('touchMove',x)
    await touch('touchEnd')
    await page.waitForFunction(() => document.querySelector('.hy-tabs').scrollLeft > 35)
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}])
    await page.evaluate(i => selectTab(i), last)
    await check(last)
    await page.evaluate(() => selectTab(1))
    await check(1)
    await page.addScriptTag({content:script})
    assert.equal(await page.$$eval('.hx-category-arrow',els=>els.length),2)
    assert.deepEqual(errors,[])
    console.log('PASS dashboard tabs: hidden scrollbars, first render, selection, focus, keyboard, mouse arrows, touch, resize, reduced motion, no document movement')
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
