import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import puppeteer from 'puppeteer'

const base = (process.argv[2] || 'http://127.0.0.1:5173').replace(/\/+$/, '')
const origin = new URL(base).origin
const output = resolve('.tmp/bt-check')
await mkdir(output, { recursive: true })
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const page = await browser.newPage()
const errors = []
const failedAssets = []
await page.setRequestInterception(true)
page.on('request', request => {
  const url = new URL(request.url())
  if (url.protocol === 'data:' || url.protocol === 'blob:') return request.continue()
  if (url.origin !== origin || request.method() !== 'GET') return request.abort()
  if (url.pathname.startsWith('/src/utils/jwtVerifier')) {
    return request.respond({ contentType: 'text/javascript', body: 'export default { install() {} }' })
  }
  if (url.pathname.startsWith('/console/v1/')) {
    return request.respond({ contentType: 'application/json', body: JSON.stringify({ status: 200, data: { list: [], count: 0 } }) })
  }
  return request.continue()
})
page.on('pageerror', error => errors.push(error.message))
page.on('response', response => {
  if (response.status() >= 400 && /\.(svg|png|webp|woff2?|css|vue)(\?|$)/.test(response.url())) {
    failedAssets.push(`${response.status()} ${response.url()}`)
  }
})

async function checkFaqTitle(title) {
  await page.waitForFunction(expected => document.querySelector('.faq-panel h2')?.textContent.trim() === expected, {}, title)
  assert.deepEqual(await page.$$eval('.faq-panel h2', headings => headings.map(heading => heading.textContent.trim())), [title])
  assert.equal(await page.$eval('.faq-panel', (section, expected) => [...section.querySelectorAll('*')].filter(node => !node.children.length && node.getClientRects().length && node.textContent.trim() === expected).length, title), 1)
  assert.equal(await page.$('.bt-page .section-kicker'), null)
}

try {
  await page.setViewport({ width: 941, height: 1672, deviceScaleFactor: 1 })
  await page.goto(`${base}/bt.html`, { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForSelector('.hero-art')
  assert.ok(await page.$eval('.hero', element => {
    const header = document.querySelector('#header .hy-header, #header .Heziyun-header')
    return !header || element.getBoundingClientRect().top >= header.getBoundingClientRect().bottom - 1
  }), 'Hero clears the shared header')
  await page.addStyleTag({ content: '#header, #footer { display: none !important } .bt-page { margin-top: 0 !important }' })
  await page.$$eval('.bt-page img', images => Promise.all(images.map(image => {
    image.loading = 'eager'
    return image.decode().catch(() => {})
  })))
  const brokenImages = await page.$$eval('.bt-page img', images => images.filter(image => !image.complete || image.naturalWidth === 0).map(image => image.src))
  assert.deepEqual(brokenImages, [], 'Every illustration and icon must load')
  assert.equal(await page.$eval('.ghost-btn', link => link.href), 'https://demo.bt.cn/login')
  for (const selector of ['.hero .hero-stats', '.intro-grid .why-card', '.intro-grid .experience-card .cube-art']) {
    assert.ok(await page.$(selector), `Preserve ${selector} from the original layout`)
  }
  await checkFaqTitle('常见问题')
  await page.screenshot({ path: resolve(output, 'desktop.png'), fullPage: true })
  await (await page.$('.hero')).screenshot({ path: resolve(output, 'hero.png') })
  await (await page.$('.intro-grid')).screenshot({ path: resolve(output, 'intro.png') })
  const sections = await page.$$eval('.hero, .intro-grid, .feature-panel, .support-panel, .command-panel, .faq-panel', nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect()
    return { name: node.className, x: rect.x, y: rect.y, width: rect.width, height: rect.height }
  }))

  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.click('.primary-btn')
  assert.ok(await page.$eval('[aria-labelledby="install-title"]', el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.bottom <= innerHeight
  }), 'Install action scrolls its section into view')

  const linuxInstall = 'if [ -f /usr/bin/curl ];then curl -sSO https://download.bt.cn/install/install_panel.sh;else wget -O install_panel.sh https://download.bt.cn/install/install_panel.sh;fi;bash install_panel.sh rU2tN9mZ'
  for (const [section, tab, expected] of [
    ['install', 2, linuxInstall],
    ['install', 3, linuxInstall],
    ['install', 4, 'Start-Process "https://www.bt.cn/download/panel"'],
    ['install', 1, 'url=https://download.bt.cn/install/install_panel.sh;if [ -f /usr/bin/curl ];then curl -sSO $url;else wget -O install_panel.sh $url;fi;bash install_panel.sh rU2tN9mZ'],
    ['mount', 2, 'wget -O disk.sh https://download.bt.cn/tools/disk.sh && bash disk.sh'],
    ['mount', 3, 'mount /dev/sdb1 /www && echo "/dev/sdb1 /www ext4 defaults 0 0" >> /etc/fstab'],
    ['mount', 1, 'wget -O auto_disk.sh https://download.bt.cn/tools/auto_disk.sh && bash auto_disk.sh'],
  ]) {
    const panel = `[aria-labelledby="${section}-title"]`
    await page.click(`${panel} .switch-tabs button:nth-child(${tab})`)
    await page.waitForFunction((selector, value) => document.querySelector(selector)?.textContent === value, {}, `${panel} .code-box code`, expected)
    assert.equal(await page.$eval(`${panel} .switch-tabs button:nth-child(${tab})`, button => button.getAttribute('aria-pressed')), 'true')
  }

  await browser.defaultBrowserContext().overridePermissions(origin, ['clipboard-read', 'clipboard-sanitized-write'])
  const command = await page.$eval('[aria-label="安装命令"]', el => el.textContent)
  await page.click('[aria-label="复制安装命令"]')
  await page.waitForFunction(() => document.querySelector('[aria-label="复制安装命令"]').textContent.includes('已复制'))
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), command)
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new Error('Clipboard unavailable') }
  })
  await page.click('[aria-label="复制挂载命令"]')
  await page.waitForFunction(() => document.body.textContent.includes('复制失败，请手动复制'))

  const faqRows = '.faq-collapse .arco-collapse-item'
  const firstFaq = `${faqRows}:first-child .arco-collapse-item-header[role="button"]`
  const secondFaq = `${faqRows}:nth-child(2) .arco-collapse-item-header[role="button"]`
  assert.equal(await page.$eval(firstFaq, el => el.getAttribute('aria-expanded')), 'true')
  await page.focus(secondFaq)
  await page.keyboard.press('Enter')
  await page.waitForSelector(`${faqRows}:nth-child(2) .faq-answer`, { visible: true })
  assert.equal(await page.$eval(secondFaq, el => el.getAttribute('aria-expanded')), 'true')
  assert.equal(await page.$eval(firstFaq, el => el.getAttribute('aria-expanded')), 'false')
  await page.keyboard.press('Space')
  assert.equal(await page.$eval(secondFaq, el => el.getAttribute('aria-expanded')), 'false')
  await page.click(firstFaq)
  await page.waitForFunction(() => !document.querySelector('.arco-message'))

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewport({ width, height: 844, deviceScaleFactor: 1 })
    await new Promise(resolve => setTimeout(resolve, 350))
    await page.evaluate(() => window.scrollTo(0, 0))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `No document overflow at ${width}px`)
    assert.ok(await page.$$eval('.code-box code', nodes => nodes.every(node => {
      const bounds = node.getBoundingClientRect()
      return bounds.left >= 0 && bounds.right <= innerWidth + 1 && ['auto', 'scroll'].includes(getComputedStyle(node).overflowX)
    })), `Command stays in its own scroll area at ${width}px`)
    if (width === 390 || width === 1440) await page.screenshot({ path: resolve(output, `${width === 390 ? 'mobile' : 'wide'}.png`), fullPage: true })
  }
  const lightBackground = await page.$eval('.bt-page', node => getComputedStyle(node).backgroundColor)
  await page.evaluate(() => {
    localStorage.setItem('hezi.theme.mode', 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: 'hezi.theme.mode', newValue: 'dark' }))
  })
  await page.waitForFunction(background => {
    return document.documentElement.dataset.theme === 'dark' && getComputedStyle(document.querySelector('.bt-page')).backgroundColor !== background
  }, {}, lightBackground)
  await page.setViewport({ width: 1440, height: 920, deviceScaleFactor: 1 })
  await page.waitForFunction(() => document.querySelector('.bt-page').getAnimations({ subtree: true }).every(animation => animation.playState !== 'running'))
  await page.screenshot({ path: resolve(output, 'dark.png'), fullPage: true })

  for (const [locale, title] of [['en-US', 'Frequently asked questions'], ['zh-HK', '常見問題']]) {
    await page.evaluate(language => localStorage.setItem('arco-locale', language), locale)
    await page.reload({ waitUntil: 'networkidle0' })
    await checkFaqTitle(title)
  }
  assert.deepEqual(failedAssets, [])
  assert.deepEqual(errors, [])
  const results = { status: 'passed', sections, errors, failedAssets, checked: ['original hero and two-panel intro', 'all image assets', 'demo URL', 'install scroll', 'all install/mount commands', 'clipboard success/failure', 'keyboard FAQ', 'one FAQ heading per language', '941/1440/768/390/320px layout', 'dark theme', 'reduced motion'] }
  await writeFile(resolve(output, 'results.json'), JSON.stringify(results, null, 2))
  console.log(JSON.stringify(results, null, 2))
} finally {
  await browser.close()
}
