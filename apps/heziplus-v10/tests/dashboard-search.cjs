const assert = require('node:assert/strict')
const puppeteer = require('puppeteer')
const { controllerPage, launcher } = require('./helpers/admin-fixture.cjs')

const input = '.hy-search-control input'
const cards = '.hy-module-card[href]'
async function expectCards(page, expected, reason) {
  // A transitioning card stays in the DOM for the duration of its exit animation.
  await page.waitForFunction((selector, count) => document.querySelectorAll(selector).length === count,
    {}, cards, expected.length)
  assert.deepEqual(await page.$$eval(cards, els => els.map(el => el.getAttribute('href'))), expected, reason)
}

async function verify(browser, width) {
  const errors = []
  const page = await controllerPage(browser, errors)
  const mobile = width === 390
  const click = selector => mobile ? page.tap(selector) : page.click(selector)
  try {
    await page.setViewport({ width, height: mobile ? 844 : 940, hasTouch: mobile })
    await page.goto(launcher + 'index.htm')
    await page.waitForSelector(input, { visible: true })
    await page.waitForSelector(cards, { visible: true })
    const modules = await page.$$eval(cards, els => els.map(el => ({
      name: el.getAttribute('aria-label'), href: el.getAttribute('href'),
      description: el.querySelector('.hy-module-card__description').textContent.trim()
    })))
    assert.ok(modules.length > 0)
    const all = modules.map(m => m.href)
    const search = async (keyword, expected) => {
      await page.$eval(input, el => { el.focus(); el.select() })
      if (keyword) await page.keyboard.sendCharacter(keyword)
      else await page.keyboard.press('Backspace')
      await page.waitForFunction((s, text) => document.querySelector(s).value === text, {}, input, keyword)
      await expectCards(page, expected, 'search ' + keyword + ' at ' + width)
    }
    if (!mobile) {
      await page.keyboard.press('/')
      assert.ok(await page.$eval(input, el => document.activeElement === el), 'slash focuses search')
    } else await click(input)
    for (const item of modules) {
      const matches = modules.filter(m => (m.name + ' ' + m.description).includes(item.name)).map(m => m.href)
      await search(item.name, matches)
      assert.ok(matches.includes(item.href))
    }
    await search('   ', all)
    await search('  sEo  ', ['seo_new.htm'])
    await search('二维码', ['site_contacts_new.htm', 'footer_nav_new.htm'])
    await search('x-null-015未命中', [])
    await page.waitForSelector('.hy-empty-state button', { visible:true })
    await click('.hy-empty-state button')
    await expectCards(page, all)
    assert.equal(await page.$eval(input, el => el.value), '')
    await search('官网维护', ['site_notice_new.htm'])
    await click('.hy-tabs .hy-tab:nth-of-type(2)')
    await expectCards(page, ['site_notice_new.htm'])
    await click('.hy-tabs .hy-tab:nth-of-type(3)')
    await expectCards(page, [])
    await click('.hy-empty-state button')
    await expectCards(page, all)
    assert.ok(await page.$eval('.hy-tab[aria-selected=true]', el => el.textContent.includes('全部模块')))
    await search('  头部导航  ', ['head_new.htm'])
    await search('', all)
    await search('找回密码', ['group_new.htm?area=authCommon'])
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    assert.ok(await page.evaluate(() => !calls.some(url => url.startsWith('POST '))))
    await Promise.all([page.waitForNavigation(), click(cards)])
    assert.equal(page.url(), launcher + 'group_new.htm?area=authCommon')
    await page.waitForSelector('.hx-popup .hx-field', { visible:true })
    assert.ok(await page.evaluate(() => reads.includes('authCommon') && !calls.some(url => url.startsWith('POST '))))
    assert.deepEqual(errors, [])
    console.log('PASS dashboard search', width, modules.length, 'titles, keywords, categories, reset and deep link')
  } catch (error) {
    console.error(width, page.url(), errors, await page.evaluate(() => document.body.innerText.slice(0,190)))
    throw error
  } finally { await page.close() }
}

;(async () => {
  const browser = await puppeteer.launch({ headless: true, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
  try { for (const width of [1440,390]) await verify(browser, width) }
  finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
