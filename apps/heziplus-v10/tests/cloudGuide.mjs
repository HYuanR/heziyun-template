import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import puppeteer from 'puppeteer'
import zh from '../src/lang/zh-CN.js'
import en from '../src/lang/en-US.js'

const base = process.argv[2] || 'http://127.0.0.1:5174'
const output = '.tmp/cloud-guide-check'
await mkdir(output, { recursive: true })
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const errors = [], warnings = [], report = []
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))
const jump = async (page, top) => page.evaluate(value => {
  window.scrollTo({ top: value, behavior: 'instant' })
}, top)

async function open(width, locale, { reduced = false, fallback = false } = {}) {
  const page = await browser.newPage()
  await page.setViewport({ width, height: 1000, deviceScaleFactor: 1 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }])
  await page.evaluateOnNewDocument((language, disableObserver) => {
    localStorage.setItem('arco-locale', language)
    if (disableObserver) delete window.IntersectionObserver
  }, locale, fallback)
  page.on('pageerror', error => errors.push({ width, locale, reduced, fallback, error: error.message }))
  page.on('console', message => {
    if (/Not found .* key|Message compilation error|Failed to resolve component/i.test(message.text())) warnings.push(message.text())
  })
  await page.setRequestInterception(true)
  page.on('request', request => {
    const url = new URL(request.url())
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== new URL(base).origin) return request.abort()
    // This suite checks the original copy. Custom guide content is covered in marketing-content.mjs.
    if (url.pathname === '/console/v1/huixin/siteContent') {
      return request.respond({ contentType:'application/json', body: JSON.stringify({ status:200, data:{} }) })
    }
    // No consultation request should leave this smoke test.
    if (url.pathname === '/console/v1/consult') return request.abort()
    request.continue()
  })
  await page.goto(`${base}/cloudGuide.html`, { waitUntil: 'networkidle0' })
  await page.waitForFunction(() => document.querySelector('#guide-title') && !document.querySelector('.Heziyun-loader-wrapper'), { timeout: 10000 })
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.$eval('#guide-title', el => el.textContent), (locale === 'zh-CN' ? zh : en).guide.title)
  assert.equal(await page.$eval('html', el => el.lang), locale)
  assert.equal(await page.$$eval('.guide-table thead th', els => els.length), 4)
  assert.equal(await page.$$eval('.guide-table tbody tr', els => els.length), 7)
  assert.equal(await page.$eval('.guide-hero .guide-button', el => el.getAttribute('href')), '/goodsList.html')
  const state = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth,
    tableScroll: document.querySelector('.guide-table-scroll').scrollWidth > document.querySelector('.guide-table-scroll').clientWidth,
    chinese: /[\u3400-\u9fff]/.test(document.querySelector('.cloud-guide').innerText),
    background: getComputedStyle(document.querySelector('.guide-hero')).backgroundImage,
  }))
  assert.equal(state.overflow, false, `Page overflow at ${width}, ${locale}`)
  assert.equal(state.tableScroll, width < 769, `Table scroll behavior at ${width}`)
  if (locale === 'en-US') assert.equal(state.chinese, false, 'Guide body must be fully translated')
  assert.match(state.background, /hero-background/)
  return { page, state }
}

async function capture(page, name) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let top = 0; top < height; top += 620) { await jump(page, top); await pause(100) }
  await pause(550)
  await jump(page, 0)
  await page.waitForFunction(() => window.scrollY === 0)
  await pause(500)
  assert.equal(await page.$eval('.guide-navigation [aria-current="location"]', element => element.dataset.target), 'guide-scenarios', 'Returning to top resets navigation to the first section')
  const layout = await page.evaluate(() => [...document.querySelectorAll('.cloud-guide, .guide-hero, .guide-navigation, .guide-section, .guide-cta')].map(el => {
    const rect = el.getBoundingClientRect()
    return { name: el.className, top: rect.top, height: rect.height, width: rect.width }
  }))
  await writeFile(`${output}/${name}-layout.json`, JSON.stringify(layout, null, 2))
  await page.screenshot({ path: `${output}/${name}.png`, fullPage: true })
  await page.$eval('.cloud-guide', element => { element.dataset.screenshot = 'guide' })
}

async function interactions(page) {
  // Test section destinations without Puppeteer's own scrollIntoView changing the state.
  for (const target of ['guide-questions', 'guide-configuration', 'guide-regions', 'guide-questions', 'guide-scenarios']) {
    await page.$eval(`[data-target="${target}"]`, button => button.click())
    await pause(1050)
    const position = await page.evaluate(selector => {
      const nav = document.querySelector('.guide-navigation')
      const header = document.querySelector('.hy-header, .Heziyun-header-superclass, .Heziyun-header')
      return {
        navTop: nav.getBoundingClientRect().top,
        navBottom: nav.getBoundingClientRect().bottom,
        headerBottom: header?.getBoundingClientRect().bottom || 0,
        sectionTop: document.querySelector(`.${selector} h2`).getBoundingClientRect().top,
        active: nav.querySelector('[aria-current="location"]')?.dataset.target,
      }
    }, target)
    assert.ok(position.navTop >= position.headerBottom - 2, `Navigation covered by header: ${JSON.stringify(position)}`)
    assert.ok(position.sectionTop >= position.navBottom - 2, `Section covered by navigation: ${JSON.stringify(position)}`)
    assert.equal(position.active, target)
  }
  const first = '.guide-faq .arco-collapse-item:first-child .arco-collapse-item-header'
  const second = '.guide-faq .arco-collapse-item:nth-child(2) .arco-collapse-item-header'
  assert.equal(await page.$eval(first, el => el.getAttribute('aria-expanded')), 'true')
  await page.$eval(second, el => el.click())
  await pause(350)
  assert.equal(await page.$eval(first, el => el.getAttribute('aria-expanded')), 'false')
  assert.equal(await page.$eval(second, el => el.getAttribute('aria-expanded')), 'true')
  await page.focus(second)
  await page.keyboard.press('Space')
  await pause(350)
  assert.equal(await page.$eval(second, el => el.getAttribute('aria-expanded')), 'false')
  await page.keyboard.press('Enter')
  await pause(350)
  assert.equal(await page.$eval(second, el => el.getAttribute('aria-expanded')), 'true')
  await page.$eval(first, el => el.click())
  await page.$eval('.guide-hero button', button => button.click())
  await page.waitForSelector('.consulting-service-modal', { visible: true })
  const modal = await page.$eval('.consulting-service-modal', el => ({ left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right }))
  const width = await page.evaluate(() => innerWidth)
  assert.ok(modal.left >= 0 && modal.right <= width, 'Consultation modal must fit viewport')
  await page.$eval('.consulting-service-modal .arco-modal-footer .arco-btn-primary', button => button.click())
  await page.waitForSelector('.arco-message-error', { visible: true })
  await page.$eval('.consulting-service-modal .arco-modal-close-btn', button => button.click())
  await page.waitForSelector('.consulting-service-modal', { hidden: true })
  await page.evaluate(() => document.activeElement?.blur())
  await page.waitForSelector('.arco-message-error', { hidden: true })
}

try {
  for (const [width, locale] of [[1440, 'zh-CN'], [879, 'zh-CN'], [390, 'zh-CN'], [1440, 'en-US'], [390, 'en-US']]) {
    const { page, state } = await open(width, locale)
    await interactions(page)
    if (width === 390) {
      const sticky = await page.evaluate(() => {
        const wrapper = document.querySelector('.guide-table-scroll')
        wrapper.scrollLeft = 350
        return Math.abs(wrapper.querySelector('tbody th').getBoundingClientRect().left - wrapper.getBoundingClientRect().left) < 2
      })
      assert.equal(sticky, true, 'Table row labels remain visible while scrolling')
      await page.$eval('.guide-table-scroll', el => { el.scrollLeft = 0 })
    }
    await capture(page, `${width}-${locale}`)
    report.push({ width, locale, ...state, interactions: 'passed' })
    await page.close()
  }
  for (const options of [{ reduced: true }, { fallback: true }]) {
    const { page, state } = await open(390, 'en-US', options)
    await interactions(page)
    await capture(page, options.reduced ? 'reduced-motion' : 'observer-fallback')
    const hidden = await page.$$eval('.cloud-guide .Heziyun-hidden', elements => elements.length)
    assert.equal(hidden, 0, 'Content remains visible in accessibility/fallback modes')
    report.push({ width: 390, locale: 'en-US', ...options, ...state, interactions: 'passed' })
    await page.close()
  }
  assert.deepEqual(errors, [], 'No browser runtime errors')
  assert.deepEqual(warnings, [], 'No missing translations or unresolved components')
  console.log(`Cloud guide browser checks passed: ${report.length} viewport/language/motion combinations`)
} finally {
  await writeFile(`${output}/results.json`, JSON.stringify({ report, errors, warnings }, null, 2))
  await browser.close()
}
