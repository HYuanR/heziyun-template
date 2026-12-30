import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import puppeteer from 'puppeteer'

// Run against local Vite. All public content and catalog responses are isolated fixtures.
const base = new URL(process.argv[2] || 'http://127.0.0.1:5173').origin
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const image = '/src/static/img/domain/banner.webp'
const hero = {
    customBanners: true, customQuick: true,
    banners: [{ id: 'main', title: 'Regular promotion', details: 'Host your app', button: 'Choose', product: '103',
        img: image, extraUrl: '/document.html', extraButton: 'Read docs' }],
    quick: [{ id: 'help', title: 'Help desk', tips: 'Guidance', url: '/document.html' }],
}
const campaign = { id: 'sale', title: 'Winter sale', priority: 5, img: image, product: '101', banner: true, quick: true, card: true,
    quickTitle: 'Winter offer', cardTitle: 'Get started this winter', cardButton: 'Open sale', button: 'Buy now', details: 'Seasonal' }
const content = {
    hero, campaigns: { items: [campaign] },
    homeGoods: { custom: true, title: 'Cloud picks', items: [
        { id: 'starter', activity: 'sale', product: '101', reason: 'Fast start', badge: 'Limited' },
        { id: 'alternative', product: '102', backup: '103', title: 'Old plan', reason: 'Old reason' },
        { id: 'unlisted', product: '104' },
        { id: 'docs', kind: 'info', title: 'Safe guide', url: 'javascript:alert(1)' },
    ] },
    homeCloud: { custom: true, title: 'Marketplace', intro: 'Ready to use', items: [
        { id: 'app', name: 'Demo app', category: '7', categoryParent: '3', tutorial: '/document.html?id=12',
            demo: 'https://example.test/demo', primary: 'tutorial', position: '1' },
        { id: 'tool', name: 'Helper', position: '2', demo: '/company.html', tutorial: 'javascript:alert(2)' },
    ] },
    homeSolutions: { custom: true, items: [
        { industry: 'GamePlan', title: 'Gaming' }, { industry: 'Finance', title: 'Skipped' },
        { industry: 'Website', title: 'Web hosting', first: true }, { industry: 'Website', title: 'Duplicate' },
    ] },
    solutionWebsite: { homeTitle: 'Build your site', homeText: 'Start from a template' },
    solutionGamePlan: { homeTitle: 'Host a game' }, solutionFinance: { homeHidden: true },
    homeCard: { title: 'Regular card', img: image, button: 'Learn more', url: '/company.html', showTips: true },
}
const products = [
    { id: 101, name: 'Launch plan', price: '100.00', price_discounted: '69.00', cycle: 'Month' },
    { id: 102, name: 'Sold out', stock_control: 1, qty: 0 },
    { id: 103, name: 'Backup plan', price: '', cycle: 'Month' },
    { id: 104, name: 'Unlisted', hidden: 1, price: '1' },
]
const browser = await puppeteer.launch({ executablePath, headless: true })
const page = await browser.newPage()
const errors = []
let settings, original, refresh, reads, catalogReads
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
page.on('pageerror', error => errors.push(error.message))
page.setDefaultTimeout(10000)
await page.setRequestInterception(true)
page.on('request', request => {
    const { origin, pathname } = new URL(request.url())
    if (origin !== base || request.method() !== 'GET') return request.abort()
    if (pathname === '/index.html') {
        const data = '<script type="application/json" id="Heziyun-data">' + JSON.stringify(original) + '</script>'
        const snapshot = refresh ? '' : '<script type="application/json" id="huixin-site-content">' + JSON.stringify(settings) + '</script>'
        return request.respond({ contentType: 'text/html', body: html.replace('</head>', data + snapshot + '<script type="module" src="/src/utils/fontSize.js"></script></head>') })
    }
    const reply = (data, extra = {}) => request.respond({ contentType: 'application/json', body: JSON.stringify({ status: 200, data, ...extra }) })
    if (pathname === '/console/v1/huixin/siteContent') {
        reads++
        // The server filters expired rows on the next scheduled refresh.
        return reads === 1 ? reply(settings, { refreshAfter: 1 }) : reply({ ...settings, campaigns: { items: [] } })
    }
    if (pathname === '/console/v1/common') return reply({ currency_prefix: '$', currency_code: 'USD', custom_fields: {} })
    if (pathname === '/console/v1/product') { catalogReads++; return reply({ list: products, count: products.length }) }
    if (pathname === '/console/v1/huixin/shop') return reply({ list: [] }, { code: 200 })
    if (pathname.startsWith('/src/utils/jwtVerifier')) return request.respond({ contentType: 'application/javascript', body: 'export default {install(){}}' })
    if (/^\/(?:src\/|api\/|@|node_modules\/)/.test(pathname)) return request.continue()
    return request.abort()
})
async function open(theme, data, timed = false, legacy = {}) {
    original = { theme, global: {}, block: [], banner: [], shopType: [], cloud_app: [], ...legacy }
    settings = data
    refresh = timed
    reads = catalogReads = 0
    await page.goto(base + '/index.html', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('#app')?.hasAttribute('data-v-app'))
}
const links = selector => page.$$eval(selector, anchors => anchors.map(node => node.getAttribute('href')))
const text = selector => page.$eval(selector, node => node.textContent.trim())
async function reveal() {
    for (let index = 0; index < 8; index++) {
        const pending = await page.$('.home-section-placeholder')
        if (!pending) return
        await pending.evaluate(node => node.scrollIntoView({ block: 'center' }))
        await page.waitForFunction(node => !node.isConnected || node.querySelector('.home-section-retry'), {}, pending)
        assert.equal(await page.$('.home-section-retry'), null)
    }
}
try {
    await page.setViewport({ width: 1440, height: 1000 })
    for (const [banner, block] of [['1', '1'], ['2', '2'], ['2', '3']]) {
        await open({ banner, block }, content)
        const root = banner === '1' ? '.Heziyunswiper' : '.hz-banner2'
        await page.waitForSelector(root + ' a.secondary')
        await page.waitForSelector('.Heziyun-itemBlock')
        assert.match(await text(root), /Winter sale/)
        assert.match(await text(root), /Regular promotion/)
        assert.ok((await links(root + ' a')).includes('/goods.html?id=101'))
        assert.ok((await links(root + ' a.secondary')).includes('/document.html'))
        assert.deepEqual(await links('.Heziyun-itemBlock'), ['/goods.html?id=101', '/document.html'])
        assert.match(await text('.Heziyun-itemBlock'), /Winter offer/)
    }
    await open({ shop: '1', cloudshop: '1', scheme: '1', footerCart: '1' }, content)
    await page.waitForSelector('.home-recommendations .Heziyun-itemServer .Heziyun-price i')
    await reveal()
    assert.equal(catalogReads, 1)
    assert.match(await text('.home-recommendations'), /\$69\.00/)
    assert.doesNotMatch(await text('.home-recommendations'), /Old plan|Old reason|Sold out|Unlisted|\$0\.00/)
    assert.deepEqual(await links('.home-recommendations .Heziyun-amountOfMoney a'), ['/goods.html?id=101', '/goods.html?id=103'])
    assert.match(await text('.home-recommendations'), /Backup plan/)
    assert.deepEqual(await links('.Heziyun-grid .Heziyun-itemN a'), ['/document.html?id=12', '/goodsList.html?fpg_id=3&spg_id=7', 'https://example.test/demo'])
    assert.deepEqual(await links('.Heziyun-quartile a'), ['/company.html'])
    const tabs = '.Heziyun-solution .Heziyun-tabar button'
    assert.deepEqual(await page.$$eval(tabs + ' span', nodes => nodes.map(node => node.textContent)), ['Gaming', 'Web hosting'])
    assert.match(await text(tabs + '[aria-pressed=true]'), /Web hosting/)
    assert.match(await text('.Heziyun-introduce'), /Build your site/)
    assert.deepEqual(await links('.Heziyun-introduce a'), ['/website.html'])
    const previousPanel = await page.$('.Heziyun-tabarItem')
    await page.$eval(tabs, node => node.click())
    assert.equal(await previousPanel.evaluate(node => node.isConnected), false, 'switching panels restarts the entrance animation')
    assert.match(await text('.Heziyun-introduce'), /Host a game/)
    assert.deepEqual(await links('.Heziyun-introduce a'), ['/gamePlan.html'])
    assert.match(await text('.Heziyun-bottomCard'), /Get started this winter/)
    assert.deepEqual(await links('.Heziyun-bottomCard a'), ['/goods.html?id=101'])

    assert.ok(await page.$('.Heziyun-primaryCoverage .Heziyun-itemServer'))
    await open({ shop: '2' }, content)
    await page.waitForSelector('.home-recommendations .shop-ranking__grid .shop-card__price')
    assert.match(await text('.shop-ranking__grid'), /Launch plan.*Backup plan/s)
    assert.doesNotMatch(await text('.shop-ranking__grid'), /Old reason|Unlisted|Sold out/)
    assert.deepEqual(await links('.shop-card__actions a[href^="/goods.html"]'), ['/goods.html?id=101', '/goods.html?id=103'])
    await open({ banner: '2', block: '1', shop: '1', footerCart: '1' }, content, true)
    await page.waitForFunction(() => document.querySelector('.hz-banner2')?.textContent.includes('Winter sale'))
    await reveal()
    await page.waitForFunction(() => document.querySelector('.Heziyun-bottomCard')?.textContent.includes('Regular card'))
    await page.waitForFunction(() => document.querySelector('.home-recommendations')?.textContent.includes('Backup plan'))
    assert.equal(reads, 2)
    assert.doesNotMatch(await text('#app'), /Winter sale|Winter offer|Launch plan|Fast start|Get started this winter/)
    assert.match(await text('.hz-banner2'), /Regular promotion/)
    assert.deepEqual(await links('.Heziyun-itemBlock'), ['/document.html'])
    assert.deepEqual(await links('.Heziyun-bottomCard a'), ['/company.html'])
    assert.deepEqual(await links('.home-recommendations .Heziyun-amountOfMoney a'), ['/goods.html?id=103'])

    await open({ banner: '1', block: '1', shop: '1', cloudshop: '1', scheme: '1', footerCart: '1' }, {
        hero: { ...hero, banners: [], quick: [] }, homeGoods: { custom: true, items: [] },
        homeCloud: { custom: true, items: [] }, homeSolutions: { custom: true, items: [] }, homeCard: { hidden: true },
    })
    await reveal()
    assert.equal(await page.$('#app section,#app .Heziyun-cloudMarket,#app .Heziyun-solution,#app .Heziyun-bottomCard,#app .home-section-placeholder'), null)
    assert.equal(catalogReads, 0)
    const phoneImage = '/src/static/img/bt/hero.webp'
    const legacy = {
        banner: [{ id: 11, img: image, title: 'Original slide', details: 'Kept copy', url: '/company.html' },
            { id: 12, img: image, title: 'Hidden slide' }],
        block: [{ id: 21, title: 'Original shortcut', tips: 'Original intro', url: '/company.html' },
            { id: 22, title: 'Hidden shortcut' }, { id: 23, title: 'Mobile shortcut', url: '/document.html' }],
        cloud_app: [{ id: 31, name: 'Original app', position: '1' }, { id: 32, name: 'Hidden app', position: '2' }],
        cooperate: [{ id: 41, name: 'Original partner', url: '/company.html', img: image, status: '1' },
            { id: 42, name: 'Disabled partner', url: '/off', img: image, status: 0 },
            { id: 43, name: 'Expired partner', img: image, status: 1 },
            { id: 44, name: 'Mobile partner', img: image, status: 1 },
            { id: 45, name: 'Unverified partner', img: image }],
    }
    const rules = {
        hero: {
            bannerRules: [{ id: '11', mobile: phoneImage, focus: 'right', button: 'Configure', extraButton: 'See docs', extraUrl: '/document.html', product: '103' },
                { id: '12', hidden: true }, { id: '99', title: 'Deleted slide' }],
            quickRules: [{ id: '21', button: 'Choose plan', product: '101' }, { id: '22', hidden: true }, { id: '23', device: 'mobile' }],
        },
        homeCloud: { appRules: [{ id: '31', purpose: 'App purpose', environment: 'Linux', categoryParent: '3', category: '7', primary: 'tutorial', tutorial: '/help/6.html' },
            { id: '32', hidden: true }] },
        homePartners: { showNames: true, partnerRules: [{ id: '41', category: 'Cloud', newTab: false, description: 'Partner intro' },
            { id: '42', description: 'Never show' }, { id: '43', hidden: true }, { id: '44', device: 'mobile' }] },
    }
    for (const [banner, block] of [['1', '1'], ['2', '2'], ['2', '3']]) {
        await page.setViewport({ width: 1440, height: 1000 })
        await open({ banner, block, cloudshop: '1', cooperation: banner }, rules, false, legacy)
        const root = banner === '1' ? '.Heziyunswiper' : '.hz-banner2'
        await page.waitForSelector(root + ' a.secondary')
        await page.waitForSelector('.Heziyun-itemBlock')
        await reveal()
        assert.match(await text(root), /Original slide/)
        assert.match(await text(root), /Configure/)
        assert.ok((await links(root + ' a')).includes('/goods.html?id=103'))
        assert.deepEqual(await links('.Heziyun-itemBlock'), ['/goods.html?id=101'])
        assert.match(await text('.Heziyun-itemBlock'), /Choose plan/)
        assert.deepEqual(await links('.Heziyun-grid .Heziyun-itemN a'), ['/help/6.html', '/goodsList.html?fpg_id=3&spg_id=7'])
        assert.match(await text('.Heziyun-grid'), /Original app.*App purpose.*Linux/s)
        if (banner === '1') {
            assert.equal(await page.$$eval('.partners-track > div', list => list.length), 2)
            assert.equal(await page.$eval('.partners-track > div', el => getComputedStyle(el).animationDuration), '20s')
            await page.$eval('.partners-section', el => el.scrollIntoView({behavior:'instant',block:'center'}))
            await page.waitForFunction(() => getComputedStyle(document.querySelector('.partners-section')).opacity === '1')
            await page.hover('.partners-section')
            await page.waitForSelector('.partners-section:hover')
            assert.equal(await page.$eval('.partners-track > div', el => getComputedStyle(el).animationPlayState), 'paused')
        } else assert.ok(await page.$('.Heziyun-partners-list .arco-image'))
        assert.deepEqual(await links('.hx-brand-grid a'), ['/company.html'])
        assert.equal(await page.$eval('.hx-brand-grid a', el => el.getAttribute('target')), null)
        assert.match(await text('.hx-brand-grid'), /Original partner.*Partner intro/s)
        assert.doesNotMatch(await text('#app'), /Deleted slide|Hidden (slide|shortcut|app)|Disabled partner|Unverified partner|Expired partner|Mobile (shortcut|partner)|Never show/)
        await page.setViewport({ width: 390, height: 844 })
        await page.waitForFunction(src => {
            const image = document.querySelector('.creative-fullpage--slider img[src="' + src + '"]')
            return image && getComputedStyle(image).objectPosition === '100% 50%'
        }, {}, phoneImage)
        await page.waitForFunction(() => document.querySelector('.hx-brand-grid')?.textContent.includes('Mobile partner'))
        await page.waitForFunction(() => document.querySelector('.Heziyun-blockBackground')?.textContent.includes('Mobile shortcut'))
        assert.doesNotMatch(await text('#app'), /Hidden (slide|shortcut|app)|Disabled partner|Unverified partner|Expired partner/)
    }
    await page.setViewport({ width: 1440, height: 1000 })
    await open({ banner: '1', block: '1', cloudshop: '1', cooperation: '1' }, {
        ...rules, hero: { ...rules.hero, ...hero }, campaigns: { items: [campaign] }, homeCloud: content.homeCloud,
        homePartners: { ...rules.homePartners, custom: true, items: [{ id: 'custom', title: 'Replacement partner' }] },
    }, false, legacy)
    await page.waitForSelector('.Heziyun-itemBlock')
    await reveal()
    assert.match(await text('#app'), /Winter sale/)
    assert.match(await text('#app'), /Regular promotion/)
    assert.match(await text('#app'), /Replacement partner/)
    assert.doesNotMatch(await text('#app'), /Original (slide|shortcut|app|partner)/)
    const allHidden = items => items.map(item => ({ id: String(item.id), hidden: true }))
    await open({ banner: '1', block: '1', cloudshop: '1', cooperation: '1' }, {
        hero: { bannerRules: allHidden(legacy.banner), quickRules: allHidden(legacy.block) },
        homeCloud: { appRules: allHidden(legacy.cloud_app) },
        homePartners: { partnerRules: allHidden(legacy.cooperate) },
    }, false, legacy)
    await reveal()
    assert.equal(await page.$('#app .creative-fullpage--slider, #app .Heziyun-cloudMarket, #app .Heziyun-partners, #app .home-section-placeholder'), null)
    for (const variant of ['1', '2']) {
        const map = [{ id: '44', x: 42, y: 52, title: 'Datacenter', tips: 'East' }]
        const settings = {
            homeAdvantages: { custom: true, items: [{ id: 'a', title: 'Secure', description: 'Always on' }] },
            homeMap: { customNodes: true, nodes: [{ node: '44', region: 'East', product: '101' }],
                customCertificates: true, certificates: ['proof1'] },
            company: { customCertificates: true, certificates: [{ id: 'proof1', title: 'Accreditation' }] },
        }
        await open({ selectMy: variant, foundation: variant }, settings, false, { map })
        await reveal()
        await page.waitForSelector('.Heziyun-selectContent .Heziyun-itemChoose img')
        assert.match(await text('.Heziyun-selectContent'), /Secure/)
        assert.equal(await text('.Heziyun-mark .Heziyun-itemMark'), 'Accreditation')
        assert.equal(await page.$$eval('.hx-nodes button', nodes => nodes.length), 1)
        if (variant === '2') assert.ok(await page.$('.node-list button'))
        await page.$eval('.hx-nodes button', node => node.click())
        await page.waitForSelector('.hx-location a[href="/goods.html?id=101"]')
    }
    console.log('PASS original row overlays: original media, device changes, disabled and expired rows, partner status, market links, replacement precedence.')
    assert.deepEqual(errors, [])
    console.log('PASS home content: two banner styles, three shortcut styles, scheduled campaign expiry, catalog fallback, market actions, industry order/default, promo card and empty lists.')
} catch (error) {
    console.error({ errors, reads, catalogReads, body: await page.evaluate(() => document.body.innerText.slice(0, 600)) })
    throw error
} finally { await browser.close() }
