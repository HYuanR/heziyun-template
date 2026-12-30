import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import puppeteer from 'puppeteer'

const base = new URL(process.argv[2] || 'http://127.0.0.1:5173').origin
const output = '.tmp/home-shop-two'
await mkdir(output, { recursive: true })
const data = {
    theme: { shop: '2' }, global: { webname: '盒子云' },
    shopType: [{ id: '1', title: '香港云服务器' }, { id: '8', title: '北京云服务器' }, { id: '9', title: '广州云服务器' }],
}
const html = readFileSync('index.html', 'utf8').replace('</head>', `
    <meta name="hezi-cart-url" content="1">
    <script type="application/json" id="Heziyun-data">${JSON.stringify(data)}</script>
    <script type="module" src="/src/utils/fontSize.js"></script></head>`)
const products = [
    ['北京云服务器 通用型 g5', '适合企业办公和网站部署', 4, 8, 80, '156.00', '7折', 8],
    ['云服务器 计算型 c4', '适合高并发网站、批量计算和视频处理', 6, 8, 40, '322.08', '6折', 1, { data_rom: 200, internet: 20, defense: 10 }],
    ['轻量服务器 标准型3', '适合个人博客、小程序和轻量应用', 2, 4, 80, '130', '0', 1, { internet: 10 }],
    ['云服务器 通用型 g4', '计算与内存均衡，适合企业网站和业务系统', 2, 8, 40, '230.76', '', 1, { data_rom: 100, internet: 15 }],
    ['轻量服务器 标准型1', '适合开发测试、学习实践和静态站点', 1, 1, 40, '42', '0.00'],
    ['北京云服务器 计算型 c5', '适合计算密集型任务', 4, 4, 40, '99.00', '6折', 8],
    ['轻量服务器 标准型2', '适合中小型网站和开发环境', 1, 2, 60, '80'],
    ['云服务器 内存型 m4', '适合数据库、缓存和数据分析', 2, 16, 200, '310.20', '7折', 1, { data_rom: 500, internet: 20 }],
    ['云服务器 内存型 m4', '适合分布式数据库和大规模数据处理', 24, 192, 200, '3502.40', '8折', 1, { data_rom: 1000, internet: 100, defense: 50 }],
    ['云服务器 计算型 c4', '适合游戏服务端、科学计算和实时渲染', 2, 4, 50, '181.04', '', 1, { internet: 10, defense: 20 }],
    ['北京轻量服务器 标准型', '适合小程序和个人博客', 2, 4, 60, '59.90', '', 8],
    ['云服务器 内存型 m4', '适合高性能内存计算', 16, 128, 200, '2391.66', '9折'],
    ['轻量服务器 标准型4', '适合应用开发和中小型电商平台', 4, 8, 80, '178.00'],
    ['云服务器 通用型 g5', '适合企业办公、网站和微服务', 8, 32, 100, '586.00', '8折'],
    ['云服务器 计算型 c5', '适合批量计算和视频转码', 8, 16, 80, '496.80'],
].map(([title, tips, cpu, ram, rom, money, discount, typeid = '1', extra], i) => ({
    id: 101 + i, typeid, title, tips, cpu, ram, rom, money, discount, ...extra,
    url: '/cart/goods.htm?id=' + (501 + i),
}))

const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
try {
    const page = await browser.newPage()
    let list = products
    const errors = [], requests = []
    const root = '.Heziyun-commodityTwo'
    const cards = root + ' .shop-ranking__grid .shop-card'
    const tabs = root + ' .shop-ranking__categories > button.Heziyun-itemButton'
    const ranking = root + ' .shop-ranking__list'
    page.on('pageerror', error => errors.push(error.message))
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.setRequestInterception(true)
    page.on('request', request => {
        const { origin, pathname, searchParams } = new URL(request.url())
        if (pathname === '/console/v1/huixin/shop' && request.method() === 'GET') {
            requests.push(Object.fromEntries(searchParams))
            return request.respond({ contentType: 'application/json', headers: { 'access-control-allow-origin': base },
                body: JSON.stringify({ code: 200, data: { list } }) })
        }
        if (origin !== base || request.method() !== 'GET') return request.abort()
        if (pathname === '/index.html') return request.respond({ contentType: 'text/html', body: html })
        if (pathname.startsWith('/src/utils/jwtVerifier')) return request.respond({ contentType: 'application/javascript', body: 'export default {install(){}}' })
        if (/^\/(?:src\/|api\/|@|node_modules\/)/.test(pathname)) return request.continue()
        return request.abort()
    })
    async function open(rows) {
        list = rows
        requests.length = 0
        await page.goto(base + '/index.html', { waitUntil: 'domcontentloaded' })
        await page.waitForSelector(rows.length ? cards : root + ' .Heziyun-noDataAvailable', { visible: true })
        await page.evaluate(() => document.fonts.ready)
        assert.deepEqual(requests, [{ limit: '1000', orderby: 'id', sort: 'asc' }])
    }
    async function readCards() {
        const layout = await page.$$eval(cards, nodes => nodes.map(node => ({
            x: Math.round(node.getBoundingClientRect().left), text: node.innerText,
            y: Math.round(node.getBoundingClientRect().top),
            priceY: node.querySelector('.shop-card__price strong').getBoundingClientRect().top,
            amount: node.querySelector('.shop-card__price strong').textContent.trim(),
            discount: node.querySelector('.shop-card__discount')?.textContent.trim(),
            rank: node.querySelector('.shop-card__rank').textContent.replace(/\s/g, ''),
            specs: node.querySelector('dl.shop-card__specs') && [...node.querySelectorAll('.shop-card__specs > div')].map(item =>
                [item.querySelector('dt').textContent.trim(), item.querySelector('dd').textContent.trim()]),
            links: [...node.querySelectorAll('.shop-card__actions > a')].map(link => link.getAttribute('href')),
            fits: node.getBoundingClientRect().left >= -1 && node.getBoundingClientRect().right <= innerWidth + 1 &&
                node.querySelector('.shop-card__rank').offsetWidth < node.clientWidth / 2 &&
                [node, ...node.querySelectorAll('.shop-card__specs, dt, dd')].every(el => el.scrollWidth <= el.clientWidth + 1),
        })))
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        const priceByRow = new Map()
        for (const { y, priceY, fits, text } of layout) {
            assert.ok(fits, text)
            if (!priceByRow.has(y)) priceByRow.set(y, priceY)
            assert.ok(Math.abs(priceByRow.get(y) - priceY) <= 1, `Misaligned price at ${page.viewport().width}px: ${text}`)
        }
        return layout
    }
    async function checkCategory(index) {
        const expected = products.filter(item => String(item.typeid) === data.shopType[index].id)
        assert.deepEqual(await page.$$eval(tabs, nodes => nodes.map(node => [
            node.textContent.trim(), node.getAttribute('aria-pressed'), node.classList.contains('Heziyun-select'),
        ])), data.shopType.map(({ title }, i) => [title, String(i === index), i === index]))
        assert.ok(await page.$eval(tabs + '.Heziyun-select', button => {
            const strip = button.parentElement.getBoundingClientRect()
            const rect = button.getBoundingClientRect()
            return rect.left >= strip.left - 1 && rect.right <= strip.right + 1
        }), 'The active category stays in view')
        if (!expected.length) await page.waitForSelector(root + ' .Heziyun-noDataAvailable', { visible: true })
        const layout = await readCards()
        assert.equal(layout.length, expected.length)
        layout.forEach(({ rank, specs, links, text, amount, discount }, i) => {
            const row = expected[i]
            assert.ok([row.title, row.tips].every(value => text.includes(value)), text)
            assert.equal(amount, String(Number(row.money)))
            assert.equal(rank, 'TOP' + (i + 1))
            const expectedSpecs = [['CPU', row.cpu + '核'], ['内存', row.ram + 'G'], ['系统盘', row.rom + 'GB']]
            if (row.data_rom != null) expectedSpecs.push(['数据盘', row.data_rom + 'GB'])
            if (row.internet != null) expectedSpecs.push(['带宽', row.internet + 'M'])
            if (row.defense != null) expectedSpecs.push(['防御', row.defense + 'G'])
            assert.deepEqual(specs, expectedSpecs)
            assert.deepEqual(links, ['/goodsList.html', row.url.replace('/cart/goods.htm', '/goods.html')])
            assert.equal(discount, row.discount?.endsWith('折') ? row.discount : undefined)
            assert.doesNotMatch(text, /(?:热度|销量|已售)\s*[:：]?\s*\d/)
        })
        return new Set(layout.map(card => card.x)).size
    }
    for (const [width, height, columns] of [
        [1920, 1200, 4], [1440, 900, 4], [1200, 800, 4], [1199, 800, 3], [1024, 768, 3],
        [1023, 768, 2], [768, 1024, 2], [661, 900, 2], [660, 900, 1], [320, 568, 1], [390, 844, 1],
    ]) {
        await page.setViewport({ width, height, deviceScaleFactor: 1 })
        await open(products)
        const section = await page.$(root)
        const bounds = await section.boundingBox()
        await page.setViewport({ width, height: Math.ceil(bounds.y + bounds.height + 20), deviceScaleFactor: 1 })
        await page.waitForFunction(selector => [...document.querySelectorAll(selector)].every(node => getComputedStyle(node).opacity === '1'), {}, cards)
        assert.equal(await checkCategory(0), columns)
        const metrics = await page.$eval(cards, card => {
            const width = node => node.getBoundingClientRect().width
            const size = node => parseFloat(getComputedStyle(node).fontSize)
            return {
                rem: size(document.documentElement), grid: width(card.parentElement),
                title: size(card.querySelector('h3')), price: size(card.querySelector('strong')),
                buttons: [...card.querySelectorAll('.shop-card__actions a')].map(node => node.getBoundingClientRect().height),
                height: card.getBoundingClientRect().height,
            }
        })
        console.log(width, metrics)
        if (width >= 1280) {
            assert.ok(Math.abs(metrics.grid - 80 * metrics.rem) < 1)
            assert.ok(Math.abs(metrics.title - metrics.rem) < .1)
            assert.ok(Math.abs(metrics.price - 1.2 * metrics.rem) < .1)
        }
        assert.ok(metrics.buttons.every(height => Math.abs(height - Math.max(30, 2.1 * metrics.rem)) < .1), `Action height at ${width}px`)
        assert.equal(await section.$eval('.shop-ranking__heading a', a => a.getAttribute('href')), '/clientarea.html?view=cart')
        if ([1920, 1440, 390].includes(width)) await section.screenshot({ path: `${output}/shop-${width}.png` })
        if (width === 1920) {
            await page.setViewport({ ...page.viewport(), deviceScaleFactor: .25 })
            await section.screenshot({ path: `${output}/shop-comparison.png` })
        }
        for (const index of [1, 2, 0]) {
            await (await page.$$(tabs))[index].click()
            await checkCategory(index)
        }
        assert.equal(requests.length, 1, 'Category switching reuses the initial response')
    }
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
    for (const motion of ['no-preference', 'reduce']) {
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion }])
        await open(products)
        const settled = selector => {
            const list = document.querySelector(selector)
            const grid = list.querySelector('.shop-ranking__grid')
            return grid?.getBoundingClientRect().height > 0 && getComputedStyle(grid).opacity === '1' &&
                grid.children.length === 12 && !list.querySelector('.Heziyun-noDataAvailable') &&
                !list.getAnimations({ subtree: true }).some(animation => animation.playState === 'running')
        }
        await page.waitForFunction(settled, {}, ranking)
        const animated = await page.$$eval(tabs, async (buttons, selector) => {
            const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
            buttons[1].click()
            await frame()
            await frame()
            const list = document.querySelector(selector)
            const moving = list.getAnimations({ subtree: true }).some(animation =>
                animation instanceof CSSAnimation && animation.playState === 'running')
            buttons[2].click()
            await frame()
            if (buttons[2].getAttribute('aria-pressed') !== 'true' || !list.querySelector('.Heziyun-noDataAvailable')) {
                throw new Error('Empty category did not activate')
            }
            buttons[0].click()
            return moving
        }, ranking)
        assert.equal(animated, motion === 'no-preference', `List motion with prefers-reduced-motion: ${motion}`)
        await page.waitForFunction(settled, { timeout: 1100 }, ranking)
        await checkCategory(0)
        assert.equal(requests.length, 1, 'Rapid switches reuse the initial response')
    }
    await open([{ id: 1, typeid: 1, title: '免费商品', money: 0, discount: 0 }])
    assert.equal(await page.$eval(cards + ' .shop-card__price strong', el => el.textContent), '0')
    assert.equal(await page.$(cards + ' .shop-card__discount'), null)
    const purchaseUrl = 'https://store.example.test/order?plan=42#buy'
    await open([
        { id: 1, typeid: 1, title: '待配置商品', url: '' },
        { id: 2, typeid: 1, title: '自定义购买地址', url: purchaseUrl },
    ])
    assert.deepEqual(await page.$$eval(cards + ' .shop-card__actions a', links => links.map(a => a.getAttribute('href'))),
        ['/goodsList.html', null, '/goodsList.html', purchaseUrl])
    assert.equal(await page.$(cards + ' :is(.shop-card__price, .shop-card__specs)'), null)

    const customSpecs = [
        ['处理器', 'AMD EPYC'], ['内存', '16 GB ECC'], ['存储', '500 GB NVMe'], ['快照', '每日'],
        ['线路', 'BGP'], ['流量', '不限量'], ['备份区域', 'ap-southeast-extended-zone-001'], ['额外费用', '0'],
    ]
    const variants = [
        { cpu: 16, rom: 100, specs: customSpecs.map(([label, value]) => ({ label, value: value === '0' ? 0 : value })) },
        { cpu: null, ram: '  ', rom: '', data_rom: '50', internet: 0, defense: '0' },
        { cpu: '4 核', ram: '8G', rom: '80GB', data_rom: '1 TB SSD', internet: '100 Mbps', defense: '基础防护' },
        { cpu: '\t', ram: null, rom: '', internet: '   ' },
        { cpu: 0, ram: '0', rom: 0, data_rom: '0', internet: 0, defense: '0' },
        { ram: 8, defense: 10 },
    ].map((fields, index) => ({ id: index + 1, typeid: 1, title: '规格测试 ' + index, money: '29.90', ...fields }))
    await open(variants)
    for (const width of [1440, 661, 320]) {
        await page.setViewport({ width, height: 900, deviceScaleFactor: 1 })
        assert.deepEqual((await readCards()).map(card => card.specs), [
            customSpecs,
            [['数据盘', '50GB']],
            [['CPU', '4 核'], ['内存', '8G'], ['系统盘', '80GB'], ['数据盘', '1 TB SSD'], ['带宽', '100 Mbps'], ['防御', '基础防护']],
            null,
            null,
            [['内存', '8G'], ['防御', '10G']],
        ], `Dynamic specifications at ${width}px`)
    }
    await open([])
    assert.ok(await page.$(root + ' .Heziyun-noDataAvailable'))
    assert.equal(await page.$(root + ' .shop-card__rank'), null)
    assert.deepEqual(errors, [])
    console.log('PASS category switching and motion, ranking, one request, dynamic specs, aligned prices, grid breakpoints, action height and empty states')
} finally {
    await browser.close()
}
