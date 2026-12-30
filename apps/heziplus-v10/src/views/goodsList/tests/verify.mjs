import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

// Start the project's regular Vite server first; isolated fixtures perform GET requests only.
const base = (process.argv[2] || 'http://127.0.0.1:5173').replace(/\/$/, '')
const richContentOnly = process.argv.includes('--rich-content')
const catalogOnly = process.argv.includes('--catalog-only')
const pageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const workspace = resolve(pageRoot, '../../..')
const output = resolve(workspace, '.tmp/goods-list-check')
await mkdir(output, { recursive: true })
const entry = await readFile(resolve(workspace, 'goodsList.html'), 'utf8')
const deployment = await readFile(resolve(workspace, '\u6253\u5305\u540e\u6587\u4ef6\u5939/HeziPlus/goodsList.html'), 'utf8')
const vite = await readFile(resolve(workspace, 'vite.config.js'), 'utf8')
assert.match(entry, /src=["']\/src\/views\/goodsList\/index\.js["']/)
assert.match(deployment, /\{include\s+file=["']header["']\}/)
assert.match(deployment, /\{include\s+file=["']footer["']\}/)
assert.match(vite, /goodsList\s*:\s*resolve\(__dirname,\s*['"]goodsList\.html['"]\)/)
const [homeSource, catalogSource, catalogEntry, cardSource] = await Promise.all([
  readFile(resolve(workspace, 'src/components/index/shopList.vue'), 'utf8'),
  readFile(resolve(pageRoot, 'components/CatalogView.vue'), 'utf8'),
  readFile(resolve(pageRoot, 'index.vue'), 'utf8'),
  readFile(resolve(workspace, 'src/components/catalog/ProductCards.vue'), 'utf8'),
])
assert.doesNotMatch(homeSource, /DomainCatalog|SslCatalog|specialGroup|props\.embedded|InputSearch/,
  'The homepage owns only its ordinary-product workflow')
assert.doesNotMatch(catalogEntry, /shopList\.vue|:embedded/,
  'The complete catalog has its own entry rather than switching homepage modes')
if (!richContentOnly && !catalogOnly) assert.match(homeSource, /components\/catalog\/ProductCards\.vue/)
assert.match(catalogSource, /components\/catalog\/ProductCards\.vue/)
assert.doesNotMatch(homeSource + catalogSource, /hz-catalog__card-heading/,
  'Hosts reuse product cards instead of copying their markup')
assert.match(cardSource, /v-html="product\.descriptionHtml"/)
assert.doesNotMatch(cardSource, /getFirstGroups|getSecondGroups|DomainCatalog|SslCatalog/,
  'The shared card view does not own classification or special-product workflows')
const groups = [{ id: 101, name: 'Hong Kong\uff08Hui-\u4e2d\u56fd\u9999\u6e2f\uff09\uff08HOT,Recommended\uff09\uff08Hui-Stable route\uff09', type: '' }, { id: 102, name: 'Beijing', type: '' }]
const series = {
  101: [{ id: 201, parent_id: 101, name: 'BGP\uff08\u7f8e\u56fd\uff09\uff08HOT\uff09', type: '' }, { id: 202, parent_id: 101, name: 'CN2\uff08\u4e2d\u7aef\uff09', type: 'normal' }, { id: 203, parent_id: 101, name: 'Empty series', type: '' }],
  102: [{ id: 301, parent_id: 102, name: 'General purpose(Hui-\u65e5\u672c)', type: '' }],
}
const specs = '<!doctype html><html><body>' + JSON.stringify([{ toConfigure: [
  { title: 'CPU', value: '2 vCPU' }, { title: '\u5185\u5b58', value: '4GB' },
  { title: '\u7cfb\u7edf\u76d8', value: '40GB' }, { title: '\u5e26\u5bbd', value: '10Mbps' },
  { title: '\u9632\u5fa1', value: '20Gbps' },
], label: [{ title: 'BGP' }], horizontalBar: 'Actual billing period' }]) + '</body></html>'
const products = [
  ...Array.from({ length: 125 }, (_, index) => ({
    id: 1001 + index, name: `BGP plan ${String(index + 1).padStart(2, '0')}`, product_group_id_first: 101,
    product_group_id_second: 201, price: String(30 + index), cycle: '\u6708', stock_control: 0, qty: 0, description: specs,
  })),
  ...Array.from({ length: 6 }, (_, index) => ({
    id: 2001 + index, name: `CN2 plan ${index + 1}`, product_group_id_first: 101,
    product_group_id_second: 202, price: String(90 + index), cycle: '\u6708', stock_control: 0, qty: 0, description: specs,
  })),
  ...Array.from({ length: 3 }, (_, index) => ({
    id: 3001 + index, name: `Beijing plan ${index + 1}`, product_group_id_first: 102,
    product_group_id_second: 301, price: String(60 + index), cycle: '\u6708', stock_control: 0, qty: 0, description: specs,
  })),
]
Object.assign(products[0], { name: 'Annual server', price: '1200.00', cycle: '\u5e74' })
Object.assign(products[1], { name: 'Zero discount', price: '100.00', price_discounted: 0 })
Object.assign(products[2], { name: 'Sold out without specs', description: '', stock_control: 1, qty: 0 })
Object.assign(products[124], { cycle: 'Half-year' })
const richDescription = theme => '<!doctype html><html><head></head><body>' + JSON.stringify([{
  theme, layout: 1,
  toConfigure: [
    { title: 'CPU', title_icon: '/verify-rich-icon.png', value: '2 vCPU', label: 'Xeon Platinum' },
    { title: '\u5185\u5b58', value: '4GB', label: '' },
    { title: '\u7cfb\u7edf\u76d8', value: '40GB', label: '' },
    { title: '\u5e26\u5bbd', value: '10Mbps', label: '' },
    { title: '\u9632\u5fa1', value: '20Gbps', label: '' },
  ],
  topLabel: [
    { title: 'CPU', text: ': 2C Intel&reg; Xeon&reg; E5 2680 V2 &quot;CPU&quot;', color: '#2e7d32', background: '#f9fff5', borderColor: '#c8e6c9', bold_title: 1, bold_text: 0 },
    { title: 'RAM', text: ': 8GB DDR4', color: '#7d2e2e', background: '#fff5f5', borderColor: '#e6c8c8', bold_title: 0, bold_text: 1 },
  ],
  label: ['Native IPv4', 'Native IPv4', 'Native IPv4', 'Native IPv4', 'Mainland optimized', 'IPv6 supported'].map(title => ({ title })),
  system: [{ title: 'Available systems', value: 'centos / windows' }, { title: 'Windows', value: 'Windows 2012 R2' }],
  horizontalBar: 'Shared bandwidth billing statement',
}]) + '</body></html>'
Object.assign(products[125], { description: richDescription(1) })
Object.assign(products[126], { description: richDescription(2) })
products[128].description = `<style>.item, h3 {color:rgb(113, 32, 145)} @media (min-width: 1px) { #units { padding-left: 9px } }</style>
  <body style="line-height:23px"><div class="Hui-toConfigure2"><div class="Hui-titleIcon"><div class="Hui-textimg"><span class="item">CPU</span></div><p id="units">2 cores</p><i>Premium</i></div></div></body>`
products[129].description = [{ theme: 1, toConfigure: [{ title: 'Memory', value: '4 GB' }] }]
products[130].description = await readFile(new URL('./server-config.fixture.html', import.meta.url), 'utf8')
Object.assign(products[127], { description: '<!doctype html><html><head><script>window.__catalogRichExecuted = true</script></head><body><p><strong style="color:#2e7d32;font-weight:700">Formatted product content</strong> <em>Emphasized content</em></p><table><tbody><tr><th>Rich table heading</th><td>Rich table value</td></tr></tbody></table><a href="/support.htm">Normal rich link</a><img src="/verify-rich-icon.png" alt="Normal rich icon" onload="window.__catalogRichExecuted = true"><a href="javascript:window.__catalogRichExecuted = true" onclick="window.__catalogRichExecuted = true">Unsafe link</a><p onmouseover="window.__catalogRichExecuted = true">Safe visible text</p><script>window.__catalogRichExecuted = true</script></body></html>' })

const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
let browser
try {
  browser = await puppeteer.launch({ headless: true, executablePath })
} catch (error) {
  console.error(`Browser verification did not run: ${error.message}`)
  process.exitCode = 1
}
if (browser) {
  const page = await browser.newPage()
  const runtimeErrors = []
  const requests = []
  let mode = 'success'
  let beforeSettle = false
  let delayCommon = false
  let failCommon = false
  let delayHongKong = false
  let pageTwoMode = ''
  let fixtureDirectory
  let fixtureUrl
  page.on('pageerror', error => runtimeErrors.push(error.message))
  await page.setRequestInterception(true)
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.pathname === '/verify-rich-icon.png' || url.pathname.startsWith('/upload/common/country/')) return request.respond({
      status: 200, contentType: 'image/png',
      body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9j8AAAAASUVORK5CYII=', 'base64'),
    })
    // Development HTML injects shared chrome. The isolated component fixture intentionally
    // skips those modules, while real goodsList.html keeps its normal authorization bootstrap.
    if (['/src/views/header/index.js', '/src/views/footer/index.js'].includes(url.pathname)) {
      return request.respond({ status: 200, contentType: 'application/javascript', body: '' })
    }
    if (!url.pathname.startsWith('/console/v1/')) return request.continue()
    requests.push({ method: request.method(), path: url.pathname, query: url.searchParams.toString() })
    if (request.method() !== 'GET') return request.abort()
    const respond = data => request.respond({
      status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(data),
    }).catch(() => {})
    if (url.pathname === '/console/v1/common') {
      const result = failCommon ? {status:500, data:{}} : { status: 200, data: { website_name: 'Hezi Test Cloud', currency_prefix: '\u00a5', currency_code: 'CNY', custom_fields: { before_settle: beforeSettle ? 1 : 0 } } }
      if (delayCommon) return setTimeout(() => respond(result), 1500)
      return respond(result)
    }
    if (url.pathname === '/console/v1/country') return respond({ status: 200, data: { list: [
      {name_zh: '\u4e2d\u56fd\u9999\u6e2f', iso: 'HK'},
      {name_zh: '\u7f8e\u56fd', iso: 'US'},
      {name_zh: '\u65e5\u672c', iso: 'JP'},
    ] } })
    if (url.pathname === '/console/v1/product/group/first') return respond({ status: 200, data: { list: groups, count: groups.length } })
    if (url.pathname === '/console/v1/product/group/second') {
      const list = series[url.searchParams.get('id')] || []
      return respond({ status: 200, data: { list, count: list.length } })
    }
    if (url.pathname === '/console/v1/product') {
      if (mode === 'failure') return respond({ status: 500, msg: 'Fixture service unavailable', data: {} })
      const id = url.searchParams.get('id')
      const keyword = (url.searchParams.get('keywords') || '').toLowerCase()
      const rows = mode === 'empty' ? [] : products.filter(product =>
        (!id || String(product.product_group_id_second) === id) && (!keyword || product.name.toLowerCase().includes(keyword)))
      const currentPage = Number(url.searchParams.get('page')) || 1
      const limit = Number(url.searchParams.get('limit')) || 12
      if (pageTwoMode === 'fail-once' && currentPage === 2) {
        pageTwoMode = ''
        return respond({ status: 500, msg: 'Fixture next page unavailable', data: {} })
      }
      const result = { status: 200, data: { list: rows.slice((currentPage - 1) * limit, currentPage * limit), count: rows.length } }
      if (pageTwoMode === 'delay' && currentPage === 2) return setTimeout(() => respond(result), 700)
      if (delayHongKong && (!id || Number(id) < 300)) return setTimeout(() => respond(result), 700)
      return respond(result)
    }
    return respond({ status: 404, msg: 'Unexpected fixture endpoint', data: {} })
  })

  const region = '.hz-catalog__regions .hz-catalog__region'
  const secondary = '.hz-catalog__series'
  const rowSelector = '.hz-catalog__cards > article'
  const active = selector => `${selector}[aria-pressed="true"]`
  const rowTexts = () => page.$$eval(rowSelector, nodes => nodes.map(node => node.textContent.trim()))
  const productRequests = (start = 0) => requests.slice(start).filter(request => request.path === '/console/v1/product').map(request => new URLSearchParams(request.query))
  const scrollBottom = () => page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
    window.dispatchEvent(new Event('scroll'))
  })
  const pressLabel = async (selector, text) => {
    await page.$$eval(selector, (nodes, text) => {
      const button = nodes.find(node => (node.querySelector('.hz-catalog__region-title') || node).textContent.trim() === text)
      if (!button) throw new Error(`Missing control ${text}`)
      button.click()
    }, text)
  }
  const waitRows = async () => { try { await page.waitForFunction(selector => document.querySelectorAll(selector).length > 0, {}, rowSelector) } catch (error) { console.error(JSON.stringify({runtimeErrors, body: await page.$eval('body', el => el.textContent.slice(-1500))})); await page.screenshot({path: resolve(output,'failure.png')}); throw error } }
  const open = async (query = '') => {
    await page.goto(`${fixtureUrl}${query}`, { waitUntil: 'networkidle0' })
    await waitRows()
  }
  const assertReducedMotion = async () => {
    const moving = await page.$$eval('.Heziyun-goodsList, .Heziyun-goodsList *', nodes => nodes.flatMap(node => {
      const style = getComputedStyle(node)
      const properties = ['transitionDuration', 'transitionDelay', 'animationDuration', 'animationDelay']
      return properties.some(property => style[property].split(',').some(value => Number.parseFloat(value) !== 0))
        ? [{ tag: node.tagName, class: node.getAttribute('class'), transition: style.transitionDuration, animation: style.animationDuration }]
        : []
    }))
    assert.deepEqual(moving, [], 'Reduced-motion disables full-page reveals and Arco descendant motion without hiding content')
  }
  const rowWith = name => page.evaluateHandle((selector, name) => [...document.querySelectorAll(selector)].find(node => node.textContent.includes(name)), rowSelector, name)
  const assertHiddenContentScrollbars = async selector => {
    const result = await page.$$eval(selector, nodes => {
      const overflowing = nodes.find(node => node.scrollHeight > node.clientHeight)
      let scrolled = false
      if (overflowing) {
        overflowing.scrollTop = 20
        scrolled = overflowing.scrollTop > 0
        overflowing.scrollTop = 0
      }
      return {
        styles: nodes.map(node => ({ width: getComputedStyle(node).scrollbarWidth, display: getComputedStyle(node, '::-webkit-scrollbar').display })),
        scrolled,
      }
    })
    assert.ok(result.styles.length > 0)
    assert.ok(result.styles.every(style => style.width === 'none' && style.display === 'none'), 'Product content hides standard and WebKit scrollbars')
    assert.equal(result.scrolled, true, 'Overflowing product content remains scrollable with hidden scrollbars')
  }
  const assertRichContent = async (selector, expanded = false) => {
    const content = await page.$$eval(selector, nodes => {
      const rich = name => nodes.find(node => node.textContent.includes(name))?.querySelector('.hz-catalog__rich-content')
      const first = rich('CN2 plan 1')
      const second = rich('CN2 plan 2')
      const html = rich('CN2 plan 3')
      const legacy = rich('CN2 plan 4')
      const documentCard = rich('CN2 plan 6')
      const footer = documentCard.closest('article').querySelector('.hz-catalog__primary-button')
      const footerTop = footer.getBoundingClientRect().top
      documentCard.scrollTop = documentCard.scrollHeight
      const notice = documentCard.querySelector('.server-config__notice').getBoundingClientRect()
      const bounds = documentCard.getBoundingClientRect()
      const noticeVisible = notice.top >= bounds.top && notice.bottom <= bounds.bottom + 1
      const scrolled = documentCard.scrollTop > 0
      const footerStayedInPlace = footer.getBoundingClientRect().top === footerTop
      documentCard.scrollTop = 0
      const styleOf = selector => getComputedStyle(documentCard.querySelector(selector))
      const topLabels = [...(first?.querySelectorAll('.hz-product-top-label') || [])]
      const tags = [...(second?.querySelectorAll('.hz-product-tags span') || [])].map(node => node.textContent.trim())
      return {
        roots: [first, second, html].every(Boolean),
        legacyColumns: getComputedStyle(legacy.querySelector('.Hui-titleIcon')).gridTemplateColumns.split(' ').length,
        legacyColor: getComputedStyle(legacy.querySelector('.item')).color,
        legacyPadding: getComputedStyle(legacy.querySelector('p')).paddingLeft,
        legacyLineHeight: getComputedStyle(legacy.querySelector('.item')).lineHeight,
        headingColor: getComputedStyle(legacy.closest('article').querySelector('h3')).color,
        nativeArray: rich('CN2 plan 5').querySelector('.hz-product-spec-value')?.textContent,
        documentStyles: {
          padding: styleOf('.demo-page').paddingTop,
          radius: styleOf('main.server-config').borderRadius,
          border: styleOf('.server-config').borderTopColor,
          numerals: styleOf('.server-config').fontVariantNumeric,
          color: styleOf('.server-config__capacity').color,
          size: styleOf('.server-config__capacity').fontSize,
          background: styleOf('.server-config__highlight').backgroundColor,
          columns: styleOf('.server-config__hardware').gridTemplateColumns.split(' ').length,
          rows: documentCard.querySelectorAll('.server-config__row').length,
          lastBorder: styleOf('.server-config__row:last-child').borderBottomWidth,
          noticeMargin: styleOf('.server-config__notice').marginTop,
          noticeVisible, scrolled, footerStayedInPlace,
        },
        theme1: !!first?.querySelector('.hz-product-description--theme-1'),
        theme2: !!second?.querySelector('.hz-product-description--theme-2'),
        topLabels: topLabels.map(node => {
          const title = node.querySelector('strong')
          const text = node.querySelector('span')
          const style = getComputedStyle(node)
          return {
            text: node.textContent.trim(), color: style.color, background: style.backgroundColor, border: style.borderTopColor,
            titleWeight: title ? getComputedStyle(title).fontWeight : '', textWeight: text ? getComputedStyle(text).fontWeight : '',
          }
        }),
        specs: first?.querySelectorAll('.hz-product-spec').length,
        icon: first?.querySelector('.hz-product-spec img')?.getAttribute('src'),
        firstNote: first?.textContent.includes('Xeon Platinum'),
        secondNote: second?.textContent.includes('Xeon Platinum'),
        systems: first?.querySelector('.hz-product-systems')?.textContent,
        statement: first?.querySelector('.hz-product-statement')?.textContent,
        theme2Statement: !!second?.querySelector('.hz-product-statement'),
        tags,
        schemaText: `${first?.textContent || ''} ${second?.textContent || ''}`,
        strong: html?.querySelector('strong')?.textContent,
        strongColor: html?.querySelector('strong') ? getComputedStyle(html.querySelector('strong')).color : '',
        emphasis: html?.querySelector('em')?.textContent,
        table: html?.querySelector('table td')?.textContent,
        link: [...(html?.querySelectorAll('a') || [])].find(node => node.textContent === 'Normal rich link')?.getAttribute('href'),
        image: html?.querySelector('img')?.getAttribute('src'),
        unsafeElements: html?.querySelectorAll('script, iframe, object, embed').length,
        unsafeAttributes: [...(html?.querySelectorAll('*') || [])].flatMap(node => [...node.attributes].filter(attribute => /^on/i.test(attribute.name) || (/^(href|src)$/i.test(attribute.name) && /^\s*javascript:/i.test(attribute.value))).map(attribute => attribute.name)),
        executed: window.__catalogRichExecuted === true,
      }
    })
    assert.equal(content.roots, true, 'JSON and ordinary HTML descriptions render through the rich content container')
    assert.equal(content.theme1, true)
    assert.equal(content.theme2, true)
    assert.equal(content.nativeArray, '4 GB')
    const mobile = page.viewport().width <= 420
    assert.deepEqual(content.documentStyles, {
      padding: mobile ? '12px' : '24px', radius: mobile ? '12px' : '16px',
      border: 'rgb(232, 236, 242)', numerals: 'tabular-nums', color: 'rgb(39, 93, 201)',
      size: mobile ? '26px' : '30px', background: 'rgb(247, 248, 250)', columns: 2,
      rows: 7, lastBorder: '0px', noticeMargin: '16px', noticeVisible: true, scrolled: !expanded, footerStayedInPlace: true,
    })
    const sizes = await page.$$eval(selector + ' .hz-catalog__rich-content', nodes =>
      nodes.map(node => [node.clientHeight, node.scrollHeight]))
    if (expanded) {
      assert.ok(sizes.every(([height, content]) => height >= content - 1))
      assert.ok(sizes.some(([height]) => height > 330) && sizes.some(([height]) => height < 330))
    } else {
      assert.ok(sizes.every(([height]) => height === 330))
      assert.ok(sizes.some(([height, content]) => content > height))
    }
    assert.equal(content.legacyColumns, 3)
    assert.equal(content.legacyColor, 'rgb(113, 32, 145)')
    assert.equal(content.legacyPadding, '9px')
    assert.equal(content.legacyLineHeight, '23px')
    assert.notEqual(content.headingColor, content.legacyColor)
    assert.equal(content.topLabels.length, 2, 'Top labels remain visible alongside configuration rows')
    assert.match(content.topLabels[0].text, /Intel\u00ae Xeon\u00ae/)
    assert.ok(content.topLabels[0].text.includes('"CPU"'), 'Encoded quotes inside wrapped JSON remain valid and decode correctly')
    assert.equal(content.topLabels[0].color, 'rgb(46, 125, 50)')
    assert.equal(content.topLabels[0].background, 'rgb(249, 255, 245)')
    assert.equal(content.topLabels[0].border, 'rgb(200, 230, 201)')
    assert.ok(Number(content.topLabels[0].titleWeight) >= 600 && Number(content.topLabels[0].textWeight) <= 500, 'Top label font weight flags are retained')
    assert.ok(Number(content.topLabels[1].titleWeight) <= 500 && Number(content.topLabels[1].textWeight) >= 600, 'Reversed font weight flags are retained')
    assert.equal(content.specs, 5)
    assert.equal(content.icon, '/verify-rich-icon.png')
    assert.equal(content.firstNote, false, 'Theme one preserves its configuration layout')
    assert.equal(content.secondNote, true, 'Theme two shows the optional configuration note')
    assert.match(content.systems, /centos \/ windows.*Windows 2012 R2/s)
    assert.match(content.statement, /Shared bandwidth billing statement/)
    assert.equal(content.theme2Statement, false)
    assert.deepEqual(content.tags, ['Native IPv4', 'Native IPv4', 'Native IPv4', 'Native IPv4', 'Mainland optimized', 'IPv6 supported'], 'Every repeated label is retained in its original order')
    assert.doesNotMatch(content.schemaText, /"(?:toConfigure|topLabel)"|&reg;/)
    assert.equal(content.strong, 'Formatted product content', 'Ordinary HTML retains its formatting elements')
    assert.equal(content.strongColor, 'rgb(46, 125, 50)')
    assert.equal(content.emphasis, 'Emphasized content')
    assert.equal(content.table, 'Rich table value')
    assert.equal(content.link, '/support.htm')
    assert.equal(content.image, '/verify-rich-icon.png')
    assert.equal(content.unsafeElements, 0)
    assert.deepEqual(content.unsafeAttributes, [])
    assert.equal(content.executed, false, 'HTML descriptions cannot execute scripts or event handlers')
  }

  async function runCatalog() {
    fixtureDirectory = await mkdtemp(resolve(pageRoot, '.verify-'))
    fixtureUrl = `${base}/src/views/goodsList/${basename(fixtureDirectory)}/index.html`
    const documentFor = (component, template) => `<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style></head><body><div id="app"></div><script type="module">import{createApp}from'vue';import'@arco-design/web-vue/dist/arco.css';import'@/static/css/import.css';import'@/static/font/font.css';import Component from'${component.startsWith('../../../') ? component : '../'+component}';import i18n from'@/i18n/index.js';createApp({components:{Component},template:${JSON.stringify(template)}}).use(i18n).mount('#app')</script></body></html>`
    await writeFile(resolve(fixtureDirectory, 'index.html'), documentFor('index.vue', '<Component />'))
    await writeFile(resolve(fixtureDirectory, 'embedded.html'), documentFor('../../../components/index/shopList.vue', '<Component />'))
    await page.setViewport({ width: 1440, height: 700 })
    if (richContentOnly) {
      await open('?fpg_id=101&spg_id=202')
      await assertRichContent(rowSelector)
      await (await page.$('.hz-catalog__card:has(.server-config)')).screenshot({ path: resolve(output, 'server-config-desktop.png') })
      await page.setViewport({ width: 390, height: 844 })
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.demo-page')).paddingTop === '12px')
      await assertRichContent(rowSelector, true)
      await (await page.$('.hz-catalog__card:has(.server-config)')).screenshot({ path: resolve(output, 'server-config-mobile.png') })
      for (const theme of [0, 1]) {
        await open('?fpg_id=101&spg_id=202&homeTheme=' + theme)
        const result = await page.$eval(rowSelector, async card => {
          const sort = document.querySelector('.hz-catalog__sort')
          const price = card.querySelector('.hz-catalog__price')
          const sidebar = document.querySelector('.catalog-sidebar')
          const offset = () => sidebar?.getBoundingClientRect().bottom ?? innerWidth * .15
          const scroll = async distance => {
            window.scrollBy({ top: distance, behavior: 'instant' })
            await new Promise(requestAnimationFrame)
          }
          await scroll(card.getBoundingClientRect().top + 180)
          const gap = sort.getBoundingClientRect().top - offset()
          await scroll(card.getBoundingClientRect().bottom)
          return {
            gap, nextGap: sort.getBoundingClientRect().top - offset(), sidebar: !!sidebar,
            priceBelowContent: price.getBoundingClientRect().top >= card.querySelector('.hz-catalog__rich-content').getBoundingClientRect().bottom - 1,
            headingGone: card.querySelector('h3').getBoundingClientRect().bottom <= offset(),
          }
        })
        assert.equal(result.sidebar, !!theme)
        assert.ok(Math.abs(result.gap) < 1 && Math.abs(result.nextGap) < 1, JSON.stringify(result))
        assert.ok(result.priceBelowContent && result.headingGone)
        await page.click('.hz-catalog__sort button:last-child')
        await page.waitForSelector('.hz-catalog__sort button:last-child[aria-pressed="true"]')
        await page.click('.hz-catalog__sort button:first-child')
        await page.waitForSelector('.hz-catalog__sort button:first-child[aria-pressed="true"]')
      }
      assert.deepEqual(runtimeErrors, [])
      console.log('PASS: desktop and mobile product cards render JSON arrays, legacy Hezi HTML, inline and scoped CSS')
      return
    }
    const initialRequestStart = requests.length
    await open()
    if (catalogOnly) {
      const selectedSeries = () => page.$eval(active(secondary), node => node.querySelector('.hz-catalog__region-title').textContent)
      assert.deepEqual(await page.$$eval(secondary, nodes => nodes.map(node => node.querySelector('.hz-catalog__region-title').textContent)), ['BGP', 'CN2', 'Empty series'])
      assert.equal(await selectedSeries(), 'BGP')
      assert.equal(await page.$$eval('.hz-catalog__filter-row', nodes => nodes.length), 2)
      assert.equal(await page.$('.hz-catalog__cycle-list'), null)
      assert.deepEqual(productRequests(initialRequestStart).map(params => params.get('id')), ['201'])
      await scrollBottom()
      await page.waitForFunction(selector => document.querySelectorAll(selector).length > 12, {}, rowSelector)
      assert.deepEqual(productRequests(initialRequestStart).map(params => [params.get('id'), params.get('page')]), [['201', '1'], ['201', '2']])
      await pressLabel(secondary, 'Empty series')
      await page.waitForSelector('.hz-catalog__state .arco-empty')
      assert.equal(await page.$(rowSelector), null)
      await pressLabel(region, 'Beijing')
      await waitRows()
      assert.equal(await selectedSeries(), 'General purpose')
      assert.equal((await rowTexts()).length, 3)
      assert.equal(new URL(page.url()).searchParams.get('spg_id'), '301')
      await open('?fpg_id=101&spg_id=202&cycle=Half-year')
      assert.equal(await selectedSeries(), 'CN2')
      assert.equal((await rowTexts()).length, 6)
      assert.equal(new URL(page.url()).searchParams.has('cycle'), false)
      await assertRichContent(rowSelector)
      await page.type('.hz-catalog__search input', 'CN2 plan 6')
      await page.waitForFunction(selector => document.querySelectorAll(selector).length === 1 && document.querySelector(selector).textContent.includes('CN2 plan 6'), {}, rowSelector)
      await page.setViewport({width:390, height:844})
      await open('?fpg_id=101&spg_id=missing&cycle=Half-year')
      assert.equal(await selectedSeries(), 'BGP')
      assert.ok((await rowTexts()).some(text => text.includes('Annual server')))
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      assert.deepEqual(runtimeErrors, [])
      console.log('PASS: actual series only, two filter rows, scoped paging and search, empty series, region switching, direct and legacy links, rich descriptions and mobile layout')
      return
    }
    assert.equal(requests.slice(initialRequestStart).filter(item => item.path === '/console/v1/country').length, 1,
      'Country metadata is fetched once for all category flags on this page')
    for (const selector of [
      '.hz-catalog__filters', '.hz-catalog__regions .hz-catalog__region', '.hz-catalog__series-list button',
      '.hz-catalog__search .arco-input-wrapper', '.hz-catalog__search button',
      '.hz-catalog__card', '.hz-catalog__card .hz-catalog__primary-button',
    ]) {
      const radii = await page.$$eval(`.Heziyun-goodsList ${selector}`, nodes => nodes.map(node => getComputedStyle(node).borderRadius))
      assert.ok(radii.length && radii.every(radius => radius === '0px'), `Full-page catalog ${selector} must have square corners: ${radii.join(', ')}`)
    }
    const categoryFlags = await page.evaluate(() => {
      const first = document.querySelector('.hz-catalog__regions .hz-catalog__flag')
      const second = document.querySelector('.hz-catalog__series-list .hz-catalog__flag')
      const unknown = [...document.querySelectorAll('.hz-catalog__series-list button')].find(node => node.textContent.trim() === 'CN2')
      return {
        first: first?.getAttribute('src'), second: second?.getAttribute('src'),
        width: first?.getBoundingClientRect().width, height: first?.getBoundingClientRect().height,
        beforeText: first?.nextElementSibling?.querySelector('.hz-catalog__region-title')?.textContent,
        description: first?.nextElementSibling?.querySelector('.hz-catalog__region-description')?.textContent,
        badges: [...document.querySelectorAll('.hz-catalog__regions .hz-catalog__region-badges > span')].map(node => node.textContent),
        regionHeight: first?.closest('button').getBoundingClientRect().height,
        regionWidth: first?.closest('button').getBoundingClientRect().width,
        titleTop: first?.nextElementSibling?.querySelector('.hz-catalog__region-title')?.getBoundingClientRect().top,
        badgesBottom: first?.closest('button').querySelector('.hz-catalog__region-badges')?.getBoundingClientRect().bottom,
        secondaryHeight: second?.closest('button').getBoundingClientRect().height,
        secondaryTileWidth: second?.closest('button').getBoundingClientRect().width,
        regionBackground: first ? getComputedStyle(first.closest('button')).backgroundImage : '',
        regionColor: first ? getComputedStyle(first.closest('button')).color : '',
        secondaryWidth: second?.getBoundingClientRect().width,
        unknown: Boolean(unknown?.querySelector('img')),
        text: [...document.querySelectorAll('.hz-catalog__region-title')].map(node => node.textContent).join(' '),
      }
    })
    assert.equal(categoryFlags.first, '/upload/common/country/HK.png')
    assert.equal(categoryFlags.second, '/upload/common/country/US.png')
    assert.equal(categoryFlags.width, 28)
    assert.equal(categoryFlags.height, 20)
    assert.equal(categoryFlags.beforeText, 'Hong Kong')
    assert.equal(categoryFlags.description, 'Stable route')
    assert.deepEqual(categoryFlags.badges, ['HOT', 'Recommended'])
    assert.equal(categoryFlags.regionHeight, 50)
    assert.equal(categoryFlags.regionWidth, 200)
    assert.equal(categoryFlags.secondaryHeight, 50)
    assert.equal(categoryFlags.secondaryTileWidth, 180)
    assert.ok(categoryFlags.titleTop >= categoryFlags.badgesBottom, 'Top-right badges leave room for two-line category copy')
    assert.match(categoryFlags.regionBackground, /linear-gradient/)
    assert.equal(categoryFlags.regionColor, 'rgb(255, 255, 255)')
    assert.equal(categoryFlags.secondaryWidth, 24, 'Secondary flags retain their compact size')
    assert.equal(categoryFlags.unknown, false)
    assert.doesNotMatch(categoryFlags.text, /Hui-|HOT|\uff08|\uff09/,
      'Bracket metadata stays out of clean names and secondary labels')
    const dailyPrices = await page.evaluate(async () => {
      const { normalizeProduct } = await import('/src/views/goodsList/utils/catalog.js')
      return [
        { price: '610.00', cycle: '\u6708' },
        { price: '76.00', cycle: '\u6708' },
        { price: '100.00', price_discounted: 0, cycle: '\u6708' },
        { cycle: '\u6708' },
        { price: '610.00', cycle: 'custom' },
        { price: '1200.00', cycle: '\u5e74' },
        { price: '-1', cycle: '\u6708' },
        { price: 'invalid', cycle: '\u6708' },
        { price: '76.00', cycle: '' },
      ].map(product => normalizeProduct({ id: 1, description: '', ...product }).dailyPrice)
    })
    assert.deepEqual(dailyPrices, ['20.33', '2.53', '0.00', '', '', '', '', '', ''], 'Daily estimates use the actual monthly price divided by thirty, including a zero discount, and skip undefined billing rules')
    const encodedContent = await page.evaluate(async () => {
      const {renderJsonDescription,sanitizeDescriptionHtml} = await import('/src/views/goodsList/utils/product-description.js')
      const payload = 'var(--x, "red&quot;);position:fixed;inset:0;z-index:9999;--tail:&quot;")'
      const holder = document.createElement('div')
      holder.innerHTML = renderJsonDescription([{theme:1, topLabel:[{title:'CPU',text:'Safe label',color:payload}], toConfigure:[{title:'CPU',value:'2',title_icon:'java&#x73;cript:alert(1)'}]}])
      const label = holder.querySelector('.hz-product-top-label')
      const raw = document.createElement('div')
      raw.innerHTML = sanitizeDescriptionHtml('<a href="java&#x73;cript:alert(1)" onclick="alert(1)" style="color:red;position:fixed">raw</a>')
      return {position:label.style.position,inset:label.style.inset,images:holder.querySelectorAll('img').length,href:raw.querySelector('a').getAttribute('href'),handler:raw.querySelector('a').getAttribute('onclick'),rawPosition:raw.querySelector('a').style.position}
    })
    assert.deepEqual(encodedContent, {position:'',inset:'',images:0,href:null,handler:null,rawPosition:''}, 'Attribute validation cannot be bypassed with encoded quotes or URL schemes')
    assert.equal(await page.$$eval(region, nodes => nodes.length), 2)
    assert.match(await page.$eval(active(region), node => node.textContent), /Hong Kong/)
    assert.deepEqual(await page.$$eval(secondary, nodes => nodes.map(node => node.querySelector('.hz-catalog__region-title').textContent.trim())), ['BGP', 'CN2', 'Empty series'])
    assert.equal(new URL(page.url()).searchParams.get('spg_id'), '201')
    assert.equal(await page.$('.hz-catalog__cycle-list'), null)
    const initialRows = await rowTexts()
    assert.equal(initialRows.length, 12, 'The full catalog initially requests and displays twelve products')
    assert.ok(initialRows.some(text => text.includes('Annual server')))
    assert.ok(initialRows.some(text => text.includes('Zero discount')))
    const annual = await rowWith('Annual server')
    assert.match(await annual.evaluate(node => node.textContent), /1,?200(?:\.00)?/)
    assert.match(await annual.evaluate(node => node.textContent), /\u5e74/)
    const zero = await rowWith('Zero discount')
    assert.ok(await zero.evaluate(node => /(?:\u00a5|\uffe5)\s*0(?:\.00)?\b/.test(node.textContent)), 'Zero discounted price remains zero')
    const sold = await rowWith('Sold out without specs')
    assert.ok(await sold.evaluate(node => [...node.querySelectorAll('button')].some(button => button.disabled)))
    assert.equal(await sold.evaluate(node => !!node.querySelector('.hz-catalog__fallback')), true, 'A product without description uses the shared empty-content state')
    assert.deepEqual(await page.$eval('.hz-catalog__cards', node => ({
      overflow: getComputedStyle(node).overflowY,
      naturalHeight: node.scrollHeight <= node.clientHeight + 1,
      columns: getComputedStyle(node).gridTemplateColumns.split(' ').length,
    })), { overflow: 'visible', naturalHeight: true, columns: 4 }, 'The desktop catalog uses four columns and grows naturally without an internal scrollbar')
    assert.equal(await page.$('.hz-catalog__overview .hz-catalog__count'), null, 'The full-page overview does not show loaded product counts')
    assert.doesNotMatch(await page.$eval('.hz-catalog__overview', node => node.textContent), /已加载\s*\d+|\d+\s*(?:products?\s*)?loaded/i)
    assert.equal(await page.$('.hz-catalog__pagination'), null, 'The catalog loads more products by scrolling')
    assert.deepEqual(productRequests(initialRequestStart).map(params => [params.get('id'), params.get('page'), params.get('limit')]), [['201', '1', '12']], 'The first screen requests only one backend page; other groups and page two are not prefetched');
    await page.screenshot({ path: resolve(output, 'desktop.png'), fullPage: true });
    assert.match(await page.$eval('.hz-catalog__card a.hz-catalog__primary-button', node => node.getAttribute('href')), /^\/goods\.html\?id=/);
    beforeSettle = true;
    await open();
    await page.waitForFunction(() => document.querySelector('.hz-catalog__card a.hz-catalog__primary-button')?.getAttribute('href') === '/clientarea.html?view=account');
    beforeSettle = false;
    await open();

    // Currency and pre-checkout rules must be loaded before any price or purchase link.
    beforeSettle = true
    delayCommon = true
    await page.goto(fixtureUrl, {waitUntil:'domcontentloaded'})
    await page.waitForSelector(region)
    assert.equal(await page.$('.hz-catalog__card a.hz-catalog__primary-button'), null)
    assert.equal(await page.$('.hz-catalog__price'), null)
    await waitRows()
    assert.equal(await page.$eval('.hz-catalog__card a.hz-catalog__primary-button', node => node.getAttribute('href')), '/clientarea.html?view=account')
    beforeSettle = false
    delayCommon = false
    failCommon = true
    await page.goto(fixtureUrl, {waitUntil:'networkidle0'})
    await page.waitForSelector('.hz-catalog__state[role="alert"]')
    assert.equal(await page.$('.hz-catalog__card a.hz-catalog__primary-button'), null)
    failCommon = false
    await page.click('.hz-catalog__state button')
    await waitRows()

    // A search entered during the initial request remains the user's current query.
    delayHongKong = true
    await page.goto(`${fixtureUrl}?keywords=Annual`, {waitUntil:'domcontentloaded'})
    await page.waitForSelector('.hz-catalog__search input')
    await page.$eval('.hz-catalog__search input', node => { node.value='BGP'; node.dispatchEvent(new Event('input',{bubbles:true})) })
    await waitRows()
    assert.equal(await page.$eval('.hz-catalog__search input', node => node.value), 'BGP')
    assert.ok((await rowTexts()).every(text => text.includes('BGP')))
    delayHongKong = false
    await open()

    // A tall viewport keeps appending until the sentinel is below the loading threshold.
    await page.setViewport({ width: 1440, height: 3000 })
    await open('?page=3')
    await page.waitForFunction(selector => {
      const rows = document.querySelectorAll(selector).length
      const sentinel = document.querySelector('.hz-catalog__sentinel')
      return rows === 125 || (rows > 12 && sentinel?.getBoundingClientRect().top > innerHeight + 200)
    }, {}, rowSelector)
    assert.ok((await rowTexts()).length > 12, 'Tall screens request more backend pages only while the sentinel remains near the viewport')
    assert.equal(new URL(page.url()).searchParams.has('page'), false, 'Obsolete page query state is removed')
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.setViewport({ width: 1440, height: 700 })
    await open()
    const firstBatch = await rowTexts()
    assert.equal(firstBatch.length, 12)
    await page.evaluate(selector => {
      window.__fullInitialCards = [...document.querySelectorAll(selector)]
      window.__fullAppendAnimated = false
      new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) {
          if (node.nodeType === 1 && node.matches('.hz-catalog__card.catalog-card-enter-active')) {
            const duration = getComputedStyle(node).transitionDuration.split(',').some(value => Number.parseFloat(value) > 0)
            window.__fullAppendAnimated ||= duration
          }
        }
      }).observe(document.querySelector('.hz-catalog__cards'), { childList: true })
    }, rowSelector)

    // A failed next page keeps current rows and retries the same page, even during repeated scroll events.
    const appendRequestStart = requests.length
    pageTwoMode = 'fail-once'
    await scrollBottom()
    await page.waitForSelector('.hz-catalog__more-retry')
    assert.deepEqual(await rowTexts(), firstBatch, 'A next-page failure never removes the existing product rows')
    assert.deepEqual(productRequests(appendRequestStart).map(params => params.get('page')), ['2'])
    pageTwoMode = 'delay'
    await page.click('.hz-catalog__more-retry')
    await new Promise(resolve => setTimeout(resolve, 120))
    await page.evaluate(() => { for (let i = 0; i < 10; i++) window.dispatchEvent(new Event('scroll')) })
    assert.deepEqual(productRequests(appendRequestStart).map(params => params.get('page')), ['2', '2'], 'Repeated scrolling does not create concurrent duplicate requests or skip the failed page')
    await page.waitForFunction(selector => document.querySelectorAll(selector).length === 24, {}, rowSelector)
    assert.equal(await page.evaluate(selector => window.__fullInitialCards.every((node, index) => document.querySelectorAll(selector)[index] === node), rowSelector), true,
      'Full-page append preserves the existing keyed product elements')
    assert.equal(await page.evaluate(() => window.__fullAppendAnimated), true,
      'Full-page appended products receive an entrance transition')
    pageTwoMode = ''

    // Every append keeps existing rows and eventually exposes all products without duplicates.
    for (let attempt = 0; attempt < 20; attempt++) {
      const before = (await rowTexts()).length
      if (before === 125) break
      await scrollBottom()
      await page.waitForFunction((selector, before) => document.querySelectorAll(selector).length > before, {}, rowSelector, before)
      assert.deepEqual((await rowTexts()).slice(0, firstBatch.length), firstBatch, 'Appending preserves the first product rows')
    }
    assert.equal((await rowTexts()).length, 125, 'All products in the selected series become reachable by scrolling')
    const renderedNames = await page.$$eval(`${rowSelector} h3`, nodes => nodes.map(node => node.textContent.trim()))
    const idsByName = new Map(products.map(product => [product.name, product.id]))
    assert.ok(renderedNames.every(name => idsByName.has(name)))
    assert.equal(new Set(renderedNames.map(name => idsByName.get(name))).size, 125, 'No product ID appears twice')
    await scrollBottom()
    await scrollBottom()
    await page.waitForFunction(() => !document.querySelector('.hz-catalog__sentinel'))
    await page.evaluate(() => window.scrollTo(0, 0))
    await pressLabel(secondary, 'CN2')
    await page.waitForFunction(selector => [...document.querySelectorAll(selector)].every(node => node.textContent.includes('CN2 plan')), {}, rowSelector)
    assert.equal((await rowTexts()).length, 6)
    await assertRichContent(rowSelector)
    await assertHiddenContentScrollbars(`${rowSelector} .hz-catalog__rich-content`)
    assert.equal((await rowTexts()).length, 6, 'Rich content tables do not add catalog product rows')
    await page.screenshot({ path: resolve(output, 'rich-catalog.png'), fullPage: true })
    await page.$$eval(secondary, nodes => nodes[0].click())
    await page.waitForFunction(selector => document.querySelectorAll(selector).length === 12, {}, rowSelector)
    assert.ok((await rowTexts()).some(text => text.includes('Annual server')), 'Returning to the first series resets its visible batch')
    await pressLabel(secondary, 'CN2')
    await page.waitForFunction(selector => document.querySelectorAll(selector).length === 6, {}, rowSelector)
    await pressLabel(secondary, 'Empty series')
    await page.waitForSelector('.hz-catalog__state')
    assert.equal(await page.$(rowSelector), null)
    await pressLabel(region, 'Beijing')
    await waitRows()
    assert.equal((await rowTexts()).length, 3)
    assert.ok((await rowTexts()).every(text => text.includes('Beijing plan')))

    await open('?fpg_id=101&spg_id=202')
    assert.match(await page.$eval(active(region), node => node.textContent), /Hong Kong/)
    assert.match(await page.$eval(active(secondary), node => node.textContent), /CN2/)
    assert.equal((await rowTexts()).length, 6)
    await page.focus(`${region}[aria-pressed="false"]`)
    await page.keyboard.press('Enter')
    await page.waitForFunction(selector => document.querySelector(selector)?.textContent.includes('Beijing'), {}, active(region))
    await waitRows()

    // An in-flight append from the previous series cannot mix into a newer region.
    await open('?fpg_id=101&spg_id=201')
    pageTwoMode = 'delay'
    const staleAppend = page.waitForRequest(request => {
      const url = new URL(request.url())
      return url.pathname === '/console/v1/product' && url.searchParams.get('id') === '201' && url.searchParams.get('page') === '2'
    })
    await scrollBottom()
    await staleAppend
    await pressLabel(region, 'Beijing')
    await waitRows()
    await new Promise(resolve => setTimeout(resolve, 900))
    assert.equal((await rowTexts()).length, 3)
    assert.ok((await rowTexts()).every(text => text.includes('Beijing plan')), 'A stale next-page response cannot enter the selected region')
    pageTwoMode = ''

    // Delayed Hong Kong replies must not overwrite a newer Beijing selection.
    delayHongKong = true
    await pressLabel(region, 'Hong Kong')
    await new Promise(resolve => setTimeout(resolve, 80))
    await pressLabel(region, 'Beijing')
    await new Promise(resolve => setTimeout(resolve, 900))
    assert.ok((await rowTexts()).every(text => text.includes('Beijing plan')))
    delayHongKong = false

    mode = 'failure'
    await pressLabel(region, 'Hong Kong')
    await page.waitForSelector('.hz-catalog__state button')
    assert.equal(await page.$(rowSelector), null)
    mode = 'success'
    await page.click('.hz-catalog__state button')
    await waitRows()
    assert.ok((await rowTexts()).some(text => text.includes('Annual server')))

    // IME intermediate text, including Enter used to confirm a composition, is not a search.
    const compositionRequestStart = requests.length
    await page.$eval('.hz-catalog__search input', node => {
      node.focus()
      node.dispatchEvent(new CompositionEvent('compositionstart', {bubbles: true}))
      node.value = 'CN'
      node.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertCompositionText', data: 'CN', isComposing: true}))
      node.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Enter', isComposing: true}))
    })
    await new Promise(resolve => setTimeout(resolve, 350))
    assert.equal(productRequests(compositionRequestStart).length, 0, 'IME intermediate input and composition Enter never request products')
    const searchRequestStart = requests.length
    await page.$eval('.hz-catalog__search input', node => {
      node.value = 'BGP plan 06'
      node.dispatchEvent(new CompositionEvent('compositionend', {bubbles: true, data: 'BGP plan 06'}))
      node.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: 'BGP plan 06'}))
    })
    await page.keyboard.press('Enter')
    await page.waitForFunction(selector => document.querySelectorAll(selector).length === 1 && document.querySelector(selector)?.textContent.includes('BGP plan 06'), {}, rowSelector)
    await new Promise(resolve => setTimeout(resolve, 350))
    const committedSearchPages = productRequests(searchRequestStart).map(params => [params.get('id'), params.get('page')])
    assert.deepEqual(committedSearchPages, [['201', '1']], 'Committed search requests only the selected series')
    assert.ok(productRequests(searchRequestStart).filter(params => params.get('keywords')).every(params => params.get('page') === '1'), 'A changed keyword starts every queried series at backend page one, including the debounce interval')
    await page.$$eval('.hz-catalog__search button, .hz-catalog__search [role="button"], .hz-catalog__search .arco-input-clear-btn', nodes => {
      const button = nodes.find(node => /clear|\u6e05(?:\u9664|\u7a7a)/i.test(node.getAttribute('aria-label') || '') || node.classList.contains('arco-input-clear-btn'))
      if (!button) throw new Error('Search clear button is required')
      button.click()
    })
    await page.waitForFunction(selector => document.querySelectorAll(selector).length > 1, {}, rowSelector)
    assert.equal(await page.$eval('.hz-catalog__search input', node => node.value), '')
    assert.equal(await page.$eval('.hz-catalog__search input', node => document.activeElement === node), true, 'Clear returns keyboard focus to search')
    await page.evaluate(selector => {
      window.__sortCards = new Map([...document.querySelectorAll(selector)].map(node => [node.querySelector('h3').textContent, node]))
    }, rowSelector)
    await page.$$eval('.hz-catalog__sort button', nodes => {
      const button = nodes.find(node => /price|\u4ef7\u683c/i.test(node.textContent))
      if (!button) throw new Error('Price sort control is required')
      button.click()
    })
    await page.waitForFunction(selector => document.querySelector(selector)?.textContent.includes('Zero discount'), {}, rowSelector)
    assert.equal(await page.$$eval(rowSelector, nodes => nodes.every(node => window.__sortCards.get(node.querySelector('h3').textContent) === node)), true,
      'Sorting preserves keyed cards instead of destroying and replaying every card entrance')

    await open('?cycle=Half-year&spg_id=missing')
    assert.equal(new URL(page.url()).searchParams.has('cycle'), false)
    assert.equal(new URL(page.url()).searchParams.get('spg_id'), '201')
    assert.ok((await rowTexts()).some(text => text.includes('Annual server')))

    await open()
    await page.setViewport({ width: 390, height: 844 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Phone page does not overflow')
    assert.deepEqual(await page.$eval('.hz-catalog__regions .hz-catalog__region', node => ({
      height: node.getBoundingClientRect().height,
      width: node.querySelector('.hz-catalog__region-flag')?.getBoundingClientRect().width,
      columns: getComputedStyle(node.parentElement).gridTemplateColumns.split(' ').length,
    })), {height:60,width:24,columns:2}, 'Mobile primary categories use compact two-column tiles')
    assert.deepEqual(await page.$eval('.hz-catalog__cards', node => ({
      overflow: getComputedStyle(node).overflowY,
      naturalHeight: node.scrollHeight <= node.clientHeight + 1,
      columns: getComputedStyle(node).gridTemplateColumns.split(' ').length,
    })), { overflow: 'visible', naturalHeight: true, columns: 1 }, 'The mobile catalog has one natural-height column and no internal scrollbar')
    assert.equal(await page.$eval('.hz-catalog__search input', node => {
      const bounds = node.closest('.hz-catalog__search').getBoundingClientRect()
      return bounds.left >= 0 && bounds.right <= innerWidth && bounds.height >= 36
        && node.closest('.arco-input-outer')?.classList.contains('arco-input-outer-size-large')
    }), true, 'Search stays inside the mobile viewport using the existing Arco large control size')
    await page.screenshot({ path: resolve(output, 'mobile.png'), fullPage: true })
    await page.evaluate(() => localStorage.setItem('arco-locale', 'en-US'))
    await page.reload({ waitUntil: 'networkidle0' })
    await waitRows()
    assert.match(await page.$eval('h1', node => node.textContent), /cloud|server|choose/i)
    assert.doesNotMatch(await page.$$eval('.hz-catalog__filter-label', nodes => nodes.map(node => node.textContent).join(' ')), /[\u3400-\u9fff]/u, 'Filter UI labels use English while API-provided cycle data remains unchanged')
    assert.doesNotMatch(await page.$eval('.hz-catalog__search input', node => node.placeholder), /[\u3400-\u9fff]/u)

    const embeddedRequestStart = requests.length
    await page.goto(fixtureUrl.replace(/index\.html$/, 'embedded.html'), { waitUntil: 'networkidle0' })
    await page.waitForSelector('.hz-catalog__cards > article')
    assert.match(await page.$eval('.hz-catalog__primary', node => getComputedStyle(node).backgroundImage), /linear-gradient/,
      'The homepage retains its original blue navigation bar')
    assert.equal(await page.$eval('.hz-catalog__regions .hz-catalog__region', node => getComputedStyle(node).borderRadius), '24px',
      'Full-page category tiles do not replace the homepage pill navigation')
    assert.equal(await page.$eval('body', body => {
      const table = body.querySelector('.hz-catalog__table')
      return !table || table.getBoundingClientRect().height === 0
    }), true, 'Embedded mode uses product cards')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(await page.$$eval('.hz-catalog__cards > article', nodes => nodes.length), 12, 'The homepage initially displays twelve products')
    assert.deepEqual(productRequests(embeddedRequestStart).map(params => [params.get('id'), params.get('page'), params.get('limit')]), [['201', '1', '12']], 'The homepage requests its first twelve products without prefetching a second page')
    assert.deepEqual(await page.$eval('.hz-catalog__cards', node => ({
      height: node.clientHeight, overflow: getComputedStyle(node).overflowY,
      scrollable: node.scrollHeight > node.clientHeight,
    })), { height: 560, overflow: 'auto', scrollable: true }, 'The phone homepage uses a fixed-height internal scroll container')
    assert.equal(await page.$eval('.hz-catalog__cards', node => getComputedStyle(node, '::-webkit-scrollbar-button').display), 'none', 'The card scrollbar has no arrow buttons')
    await scrollBottom()
    await new Promise(resolve => setTimeout(resolve, 250))
    assert.equal(productRequests(embeddedRequestStart).length, 1, 'Window scrolling does not request homepage product pages')
    assert.equal(await page.$('.hz-catalog__pagination'), null, 'The homepage has no pagination controls')
    const initialDailyPrices = await page.$$eval('.hz-catalog__cards > article', nodes => nodes.slice(0, 2).map(node => ({
      text: node.querySelector('.hz-catalog__daily-price')?.textContent || '',
      color: node.querySelector('.hz-catalog__daily-price em') ? getComputedStyle(node.querySelector('.hz-catalog__daily-price em')).color : '',
    })))
    assert.equal(initialDailyPrices[0].text, '', 'Annual prices are not treated as monthly prices')
    assert.match(initialDailyPrices[1].text, /0\.00/)
    assert.equal(initialDailyPrices[1].color, 'rgb(243, 77, 77)', 'The estimated daily amount uses the reference red')
    const firstCards = await page.$$eval('.hz-catalog__cards > article h3', nodes => nodes.map(node => node.textContent))
    const embeddedAppendStart = requests.length
    await page.evaluate(() => {
      window.__newCardsAnimated = false
      const observer = new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) {
          if (node.nodeType === 1 && node.matches('.hz-catalog__card.catalog-card-enter-active')) window.__newCardsAnimated = true
        }
      })
      observer.observe(document.querySelector('.hz-catalog__cards'), {childList: true})
    })
    pageTwoMode = 'delay'
    const homepageAppend = page.waitForRequest(request => {
      const url = new URL(request.url())
      return url.pathname === '/console/v1/product' && url.searchParams.get('id') === '201' && url.searchParams.get('page') === '2'
    })
    await page.$eval('.hz-catalog__cards', node => {
      node.scrollTop = node.scrollHeight
      node.dispatchEvent(new Event('scroll'))
    })
    await homepageAppend
    await page.waitForSelector('.hz-catalog__append-status.is-floating .arco-spin', {visible: true})
    await (await page.$('.hz-catalog')).screenshot({path: resolve(output, 'embedded-loading.png')})
    await page.$eval('.hz-catalog__cards', node => { for (let i = 0; i < 10; i++) node.dispatchEvent(new Event('scroll')) })
    await new Promise(resolve => setTimeout(resolve, 120))
    assert.deepEqual(productRequests(embeddedAppendStart).map(params => [params.get('page'), params.get('limit')]), [['2', '12']], 'Homepage internal bottom scrolling sends page two once with twelve products per request')
    await page.waitForFunction(() => document.querySelectorAll('.hz-catalog__cards > article').length === 24)
    assert.equal(await page.evaluate(() => window.__newCardsAnimated), true, 'Newly appended cards have an entrance transition')
    assert.equal(await page.$$eval('.hz-catalog__cards > article', nodes => nodes.slice(0, 12).some(node => node.classList.contains('catalog-card-enter-active'))), false, 'Existing cards do not replay their entrance transition')
    await page.waitForSelector('.hz-catalog__cards .catalog-card-enter-active', {hidden: true})
    await page.waitForSelector('.hz-catalog__append-status', {hidden: true})
    pageTwoMode = ''
    assert.deepEqual(await page.$$eval('.hz-catalog__cards > article h3', nodes => nodes.slice(0, 12).map(node => node.textContent)), firstCards, 'Homepage append preserves every first-page card')
    assert.equal(await page.$eval('.hz-catalog__cards', node => node.clientHeight), 560, 'Appending never increases the product container height')
    await page.evaluate(() => window.scrollTo(0, 0))
    await pressLabel(region, 'Hong Kong')
    await page.waitForSelector('.hz-catalog-popup', { visible: true })
    assert.equal(await page.$eval('.hz-catalog-popup__options .hz-catalog__flag', node => node.getAttribute('src')),
      '/upload/common/country/US.png', 'Homepage secondary popovers use the same country mapping')
    assert.equal(await page.$eval('.hz-catalog-popup .hz-catalog__series[aria-pressed="true"]', node => getComputedStyle(node).backgroundColor), 'rgb(237, 243, 255)',
      'The homepage series popup retains its original light-blue selection')
    assert.equal(await page.$eval('.hz-catalog-popup', popup => {
      const bounds = popup.getBoundingClientRect()
      const trigger = document.querySelector('.hz-catalog__region[aria-expanded="true"]').getBoundingClientRect()
      return bounds.left >= 0 && bounds.right <= innerWidth && bounds.top >= 0 && bounds.bottom <= innerHeight
        && (bounds.top >= trigger.bottom - 1 || bounds.bottom <= trigger.top + 1)
    }), true, 'Series popover stays inside the viewport beside its trigger')
    await pressLabel('.hz-catalog-popup .hz-catalog__series', 'CN2')
    await page.waitForFunction(() => {
      const cards = [...document.querySelectorAll('.hz-catalog__cards > article')]
      return cards.length === 6 && cards.every(node => node.textContent.includes('CN2 plan'))
    })
    assert.equal(await page.$$eval('.hz-catalog__cards > article', nodes => nodes.length), 6)
    assert.equal(await page.$eval('.hz-catalog__cards', node => node.scrollTop), 0, 'Changing series resets the internal scroll position')
    await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'reduce'}])
    assert.equal(await page.$eval('.hz-catalog__card', node => {
      node.classList.add('catalog-card-enter-active')
      const duration = getComputedStyle(node).transitionDuration
      node.classList.remove('catalog-card-enter-active')
      return duration
    }), '0s', 'Reduced-motion preferences disable card transitions')
    await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'no-preference'}])
    await assertRichContent('.hz-catalog__cards > article')
    assert.match(await page.$eval('.hz-catalog__daily-price', node => node.textContent), /3\.00/)
    await assertHiddenContentScrollbars('.hz-catalog__cards > article .hz-catalog__rich-content')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rich descriptions remain inside the mobile cards')
    assert.match(await page.$eval('.hz-catalog__view-all', node => node.href), /fpg_id=101.*spg_id=202/)
    await pressLabel(region, 'Hong Kong')
    await page.waitForSelector('.hz-catalog-popup', { visible: true })
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => document.activeElement?.classList.contains('hz-catalog__region'))
    await page.waitForSelector('.hz-catalog-popup', {hidden:true});
    await (await page.$('.hz-catalog')).screenshot({ path: resolve(output, 'embedded-mobile.png') });
    await page.evaluate(() => localStorage.setItem('arco-locale', 'zh-CN'));
    await page.setViewport({width:1819,height:1000});
    await page.reload({waitUntil:'networkidle0'});
    await page.waitForSelector('.hz-catalog__cards > article');
    assert.equal(await page.$eval('.hz-catalog__cards', node => node.clientHeight), 600, 'The desktop homepage uses a fixed six-hundred-pixel product container')
    await pressLabel(region,'Hong Kong');
    await page.waitForSelector('.hz-catalog-popup',{visible:true});
    await pressLabel('.hz-catalog-popup .hz-catalog__series','CN2');
    await pressLabel(region,'Hong Kong');
    await page.waitForSelector('.hz-catalog-popup',{visible:true});
    await page.evaluate(async () => {
      const popup=document.querySelector('.hz-catalog-popup');
      const layer=popup?.closest('.arco-trigger-popup') || popup?.parentElement;
      if (layer) await Promise.all(layer.getAnimations({subtree:true}).map(animation=>animation.finished.catch(()=>{})));
    });
    await (await page.$('.hz-catalog')).screenshot({path:resolve(output,'embedded-desktop.png')});
    const referencePath='C:/Users/49390/.codex/generated_images/01a17166-c603-7e81-bc00-8febf5ea5f36/exec-e74b88b9-6bea-401b-9b5e-2e7c5bfc5a70.png';
    if(existsSync(referencePath)){
      const comparison=await browser.newPage();await comparison.setViewport({width:1900,height:1100});
      const reference=(await readFile(referencePath)).toString('base64');
      const actual=(await readFile(resolve(output,'embedded-desktop.png'))).toString('base64');
      await comparison.setContent('<html><body style="margin:0;padding:16px;display:grid;grid-template-columns:1fr 1fr;gap:20px;font:18px Arial"><section>Reference<img style="width:100%;display:block;margin-top:12px" src="data:image/png;base64,'+reference+'"></section><section>Implementation<img style="width:100%;display:block;margin-top:12px" src="data:image/png;base64,'+actual+'"></section></body></html>');
      await comparison.screenshot({path:resolve(output,'comparison.png'),fullPage:true});await comparison.close();
    }
    await open()
    await page.$eval('.hz-catalog__regions .hz-catalog__flag', node => node.dispatchEvent(new Event('error')))
    await page.waitForFunction(() => !document.querySelector('.hz-catalog__regions .hz-catalog__flag'))
    assert.equal(await page.$eval('.hz-catalog__region-title', node => node.textContent.trim()), 'Hong Kong',
      'Broken country images disappear without removing the category name or leaving a flag slot')
    assert.equal(await page.$$eval('.catalog-breadcrumb, .catalog-heading, .hz-catalog__filters', nodes => nodes.some(node => {
      const style = getComputedStyle(node)
      return style.animationName !== 'none' && style.animationDuration.split(',').some(value => Number.parseFloat(value) > 0)
    })), true, 'The full-page introduction has a deliberate reveal sequence')
    await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'reduce'}])
    await open()
    await assertReducedMotion()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true,
      'Reduced motion preserves the natural full-page grid geometry')
    await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'no-preference'}])
    assert.deepEqual(runtimeErrors, [], 'No runtime errors')
    assert.ok(requests.every(request => request.method === 'GET'), 'Verification performs no purchase or cart mutations')
    assert.ok(productRequests().every(params => params.get('limit') === '12'), 'Every product request uses backend pages of twelve')
    console.log('PASS: two-level categories, selected-series backend paging, initial twelve products, scroll-only page two, append failure retry without page skipping, duplicate-scroll locking, stale-page isolation, 125 unique products in the selected series, tall screens, exact prices/cycles, monthly daily estimates, natural-height catalog grid, hidden scrollbars with functional content scrolling, stock, search/clear, sort, direct links, keyboard, mobile, English, homepage backend paging, JSON rich content themes/entities/labels/styles, keyed append/sort motion, page reveals, reduced-motion Arco descendants and sanitized HTML in shared cards.')
    console.log(`Screenshots: ${output}`)
  }
  try {
    await runCatalog()
  } finally {
    await browser.close()
    if (fixtureDirectory) {
      assert.equal(dirname(resolve(fixtureDirectory)), pageRoot)
      assert.ok(basename(fixtureDirectory).startsWith('.verify-'))
      await rm(fixtureDirectory, { recursive: true, force: true })
    }
  }
}
