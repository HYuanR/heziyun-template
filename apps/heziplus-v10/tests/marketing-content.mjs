import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import puppeteer from 'puppeteer'

const origin = 'http://127.0.0.1:5173'
const entries = [{ id: '1', title: 'A' }, { id: '2', title: 'B' }, { id: '3', title: 'C' }]
const pins = [{ article: '/news/3.html' }, { article: '/announcement/2.html' }, { article: '/news/404.html' }]

const content = {
    company: {
        titleMode: 'custom', title: 'CompanyFixture', customStats: true, customCulture: true,
        stats: Array.from({ length: 5 }, (_, i) => ({ id: String(i), title: 'metric' + i, value: String(i) })),
        customCertificates: true, certificates: [{ id: 'proof1', title: 'ProofFixture' }],
        customTimeline: true, timeline: [{ id: 'time1', date: '2025', title: 'Start' }],
    },
    guarantee: { title: 'GuaranteeFixture', customTerms: true, terms: [{ id: 'term1', title: 'RuleFixture' }], preUrl: '/company.html' },
    productIntro: { pages: [{
        file: 'theServer', headline: 'ProductFixture', product: '3', primaryLabel: 'Buy', secondaryHidden: true,
        customScenes: true, scenes: [{ id: 'install', title: 'InstallFixture', article: '/help/3.html', product: '8' }],
        customSteps: true, steps: [{ id: 'step', title: 'StepFixture', article: '/help/4.html' }],
    }] },
    agent: { title: 'AgentFixture', customsupport: true, support: [{ id:'s1', title:'SupportFixture', description:'SupportInfo' }], customproducts: true, products: [{ id: 'p', title: 'AgentProduct', intent: 'PartnerFixture' }] },
    cps: { title: 'CPSFixture', customsteps: true, steps: [{ id: 'c', title: 'CpsStepFixture' }] },
    bt: { title: 'BTFixture', customfeatures: true, features: [{ id: 'f1', title: 'FeatureTitle' }], customFaq: true, faq: [{ id:'q1', title:'QuestionOne', description:'Answer' }], demoHidden: true, customsystems: true, systems: [{ id: 'w', title: 'Windows', tab: 'windows' }] },
    domainIntro: { title: 'DomainFixture', items: [{suffix: '.test', reason:'Testing'}] },
    cloudGuide: { title: 'GuideFixture', customregions: true, regions: [{ id:'a', title:'AreaChoice' }], customFaq: true, faq: [{ id:'q',title:'CustomizeFAQ',description:'Answer' }], customColumns: true, columns: [{ id: 's', title: 'SceneFixture', product: '89', backup: '48' }] },
    news: { newsTitle: 'NewsFixture', source: 'current', pinned: pins, archivePinned: true, hideRecent: true, hideSharing: true, limit: 2 },
    document: { title: 'DocumentFixture', tasks: [{ id: 'd', title: 'DocTask', steps: [{ id: 'k', title: 'Read', article: '/help/1.html' }] }] },
    homeMap: { title: 'HomeMapFixture', customNodes: true, nodes: [{ node: '44', region: 'East', product: '11' }], customCertificates: true, certificates: ['proof1'] },
    homeNews: { hidden: true, title: 'HomeNewsFixture', defaultSource: 'onlyNews', newsType: '4', pinned: pins, limit: 2, cardLimit: 2 }
}
const paths = ['gamePlan', 'finance', 'mobile', 'ecommerce', 'website']
for (const name of paths) {
    content['solution' + name[0].toUpperCase() + name.slice(1)] = {
        title: name + 'Fixture', customAdvantages: true, advantages: [], certs: ['proof1'],
        scenarios: [{ id: 'a', title: 'ChooseA' }, { id: 'b', title: 'ChooseB', product: '88', backup: '28' }],
    }
}

const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const page = await browser.newPage()
page.setDefaultTimeout(6500)
const errors = []
const feedRequests = []
let emptyNews = false
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => {
    if (/Failed to resolve component|Not found .* key|Message compilation error|Invalid prop:|is not defined on instance/.test(message.text())) errors.push(message.text())
})
await page.setViewport({ width: 390, height: 844 })
await page.setRequestInterception(true)
page.on('request', async request => {
    const url = new URL(request.url())
    if (['data:', 'blob:'].includes(url.protocol)) return request.continue()
    if (url.origin !== origin || request.method() !== 'GET') return request.abort()
    if (url.pathname === '/news/1.html') {
        const html = await (await fetch(origin + '/newsDetail.html')).text()
        return request.respond({ contentType: 'text/html', body: html.replace('<div id="app">',
            '<script id="Heziyun-data" type="application/json">{"global":{}}</script><div id="app">') })
    }
    if (url.pathname === '/index.html') {
        const mode = url.searchParams.get('variant')
        const html = await (await fetch(origin + '/index.html')).text()
        const mock = { global: {}, theme: { foundation: emptyNews ? 0 : mode, news: mode }, map: [{ id: '44', x: 42, y: 52, title: 'LocationFixture', tips: 'Datacenter' }] }
        return request.respond({ contentType: 'text/html', body: html.replace(/<script id="Heziyun-data">[\s\S]*?<\/script>/, '<script id="Heziyun-data" type="application/json">' + JSON.stringify(mock) + '</script>') })
    }
    if (!url.pathname.startsWith('/console/')) return request.continue()
    let data = { list: [] }
    if (url.pathname === '/console/v1/common') data = { currency_prefix: '¥', currency_code: 'CNY' }
    if (url.pathname === '/console/v1/product') data = { list: [
        ...[3, 8, 28, 48, 11].map(id => ({ id, name: 'Sample' + id })),
        { id: 88, name: 'Sold out', stock_control: 1, qty: 0 },
        { id: 89, name: 'Private', hidden: 1 },
    ] }
    if (url.pathname === '/console/v1/huixin/siteContent') data = content
    if (url.pathname === '/console/v1/idcsmart_domain/domain_suffix') data = [{ suffix: '.test' }]
    if (url.pathname === '/console/v1/help') data = { list: [{ id: 1, name: 'docs', helps: [{ id: 1, title: 'MatchedDoc', search: true }, { id: 2, title: 'SkipDoc', search: false }] }] }
    if (['/console/v1/news', '/console/v1/announcement'].includes(url.pathname)) {
        feedRequests.push([url.pathname, url.searchParams.get('limit')])
    }
    if (url.pathname === '/console/v1/announcement') data = { list: entries.map(item => ({ ...item, title: 'Announcement' + item.id, create_time: 1700000000 })), count: 3 }
    if (url.pathname === '/console/v1/news/1') data = { news: { id: 1, title: 'SystemArticle', type: 'Events', content: '<p>OriginalArticleBody</p>', create_time: 1700000000 } }
    if (url.pathname === '/console/v1/news') data = emptyNews ? { list: url.searchParams.get('limit') === '5' ? null : [], count: 0 } : { list: entries.map(item => ({ ...item, title: 'NewsEntry' + item.id, create_time: 1700000000 })), count: 3 }
    if (url.pathname === '/console/v1/news/type') data = { list: [{ id: 4, name: 'Events' }] }
    return request.respond({ contentType: 'application/json', body: JSON.stringify({ status: 200, code: 200, data }) })
})
async function open(path, expected) {
    await page.goto(origin + '/' + path, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(value => {
        window.scrollTo(0, document.body.scrollHeight)
        return document.body.textContent.includes(value)
    }, { timeout: 8000 }, expected)
    assert.deepEqual(errors, [], path)
    console.log('PASS', path, expected)
}
const size = selector => page.$$eval(selector, els => els.length)
async function verifyMarketing() {
    await open('company.html', 'CompanyFixture')
    assert.equal(await size('.hx-stats .Heziyun-item'), 5)
    assert.equal(await size('.Heziyun-corporateCulture .Heziyun-item'), 3)
    content.company.culture = []
    await open('company.html', 'CompanyFixture')
    assert.equal(await size('.Heziyun-corporateCulture'), 0)
    assert.equal(await size('.Heziyun-qualifications .Heziyun-location .Heziyun-item'), 1)
    content.company.customStats = false
    content.company.culture = [{ id:'culture1', title:'CultureFixture' }]
    await open('company.html', 'CultureFixture')
    assert.ok(await page.$eval('.Heziyun-corporateCulture .Heziyun-item img', el => el.src.includes('culture_1.png')))
    for (const name of paths) {
        await open(name + '.html', name + 'Fixture')
        assert.equal(await size('.Heziyun-serviceAdvantages'), 0)
        await page.$eval('.hx-choice button:nth-child(2)', el => el.click())
        await page.waitForSelector('.hx-links a[href="/goods.html?id=28"]')
        assert.ok(await page.evaluate(() => document.body.textContent.includes('ProofFixture')))
    }
    await open('guarantee.html', 'RuleFixture')
    assert.equal(await size('.Heziyun-Refund'), 0)
    await open('theServer.html', 'ProductFixture')
    await page.waitForSelector('.Heziyun-buttonArray a[href="/goods.html?id=3"]')
    assert.equal(await size('.Heziyun-quickStart a[href="/help/4.html"]'), 1)
    assert.equal(await size('.scenario-links a[href="/help/3.html"]'), 1)
    assert.equal(await size('.scenario-links a[href="/goods.html?id=8"]'), 1)
    await open('agent.html', 'AgentProduct')
    assert.ok(await page.$eval('.Heziyun-itemAbility img', el => el.src.includes('itemAbility1.png')))
    assert.equal(await size('.Heziyun-itemSupport .Heziyun-move'), 1)
    await page.$eval('.hx-links button', el => el.click())
    await page.waitForFunction(() => document.querySelector('.consulting-service-modal textarea')?.value === 'PartnerFixture', { timeout: 3000 })
    await open('cpsExtension.html', 'CpsStepFixture')
    assert.ok(await page.$eval('.Heziyun-itemExtension .Heziyun-ball img', el => el.src.includes('itemball1.webp')))
    await open('bt.html', 'BTFixture')
    assert.equal(await size('.feature-panel .feature-card'), 1)
    assert.equal(await size('.faq-panel .arco-collapse-item'), 1)
    assert.equal(await size('.ghost-btn'), 0)
    assert.equal(await size('[aria-labelledby="install-title"] .switch-tabs button'), 1)
    await open('cloudGuide.html', 'SceneFixture')
    assert.equal(await size('.guide-region-steps li'), 1)
    assert.equal(await size('.guide-faq .arco-collapse-item'), 1)
    assert.equal(await size('.guide-table thead th'), 2)
    await page.waitForSelector('.guide-table a[href="/goods.html?id=48"]')
    assert.equal(await size('.guide-table a[href="/goods.html?id=89"]'), 0)
    await open('document.html', 'DocTask')
    await page.waitForFunction(() => !document.querySelector('.Heziyun-loader-wrapper'))
    const search = page.waitForRequest(request => new URL(request.url()).searchParams.get('keywords') === 'a & b')
    await page.$eval('.Heziyun-banners .Heziyun-search input', el => {
        el.value = 'a & b'
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }))
    })
    await search
    await page.waitForSelector('.doc-summary', { timeout: 3500 })
    assert.equal(await size('.Heziyun-file-list a'), 1)
    assert.match(await page.$eval('.Heziyun-file-list a.matched', el => getComputedStyle(el).animationName), /^pulse/)
    await page.setViewport({width: 1440, height: 950})
    await open('domain.html', 'DomainFixture')
    await page.waitForSelector('.mySwiper.swiper-initialized .swiper-slide button')
    await page.waitForFunction(() => !document.querySelector('.Heziyun-loader-wrapper'))
    await page.$eval('.mySwiper .swiper-slide', el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const actionOpacity = () => page.$eval('.mySwiper .swiper-slide button', el => getComputedStyle(el).opacity)
    assert.equal(await actionOpacity(), '0')
    await page.hover('.mySwiper .swiper-slide')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.mySwiper .swiper-slide button')).opacity === '1')
    await page.mouse.move(4, 4)
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.mySwiper .swiper-slide button')).opacity === '0')
    console.log('PASS domain.html desktop hover and leave')
}

try {
    if (!process.argv.includes('--news-only')) await verifyMarketing()
    await page.setViewport({ width:390, height:844 })
    // Stale content settings must not hide or reorder the system's news.
    await open('new_Smell.html?Class=1', 'NewsEntry1')
    await page.waitForSelector('.Heziyun-allRankings a')
    await page.waitForSelector('.Heziyun-itemNews a')
    assert.doesNotMatch(await page.$eval('h1', el=>el.textContent), /NewsFixture/)
    assert.equal(await page.$eval('.Heziyun-allRankings a', el => el.getAttribute('href')), '/news/1.html')
    assert.equal(await page.$eval('.Heziyun-itemNews a', el => el.getAttribute('href')), '/news/1.html')
    await open('news/1.html', 'OriginalArticleBody')
    await page.waitForSelector('.Heziyun-allRankings a[href="/news/1.html"]')
    assert.equal(await size('.Heziyun-shareLink .Heziyun-item'), 3)
    for (const mode of [1, 2]) {
        feedRequests.length = 0
        await open('index.html?variant=' + mode, 'Announcement1')
        const tabs = mode === 1 ? '.Heziyun-journalism .t-tabs__nav-item' : '.news-showcase__tab'
        assert.equal(await size(tabs), 2)
        assert.doesNotMatch(await page.$eval('#app',el=>el.textContent), /HomeNewsFixture/)
        await page.waitForSelector('a[href="/new_Smell.html?Class=2"]')
        await page.$eval(tabs + ':last-child', el=>el.click())
        await page.waitForFunction(()=>document.body.textContent.includes('NewsEntry1'))
        await page.waitForSelector('.hx-nodes button', { timeout: 5000 })
        await page.$eval('.hx-nodes button', el => el.click())
        await page.waitForSelector('.hx-location a[href="/goods.html?id=11"]', { timeout: 3000 })
        await page.waitForSelector('a[href="/new_Smell.html?Class=1"]', { timeout: 3000 })
        assert.equal(await size('.hx-marks>div'), 1)
        await page.$eval(tabs, el => el.click())
        await page.waitForSelector('a[href="/new_Smell.html?Class=2"]')
        await page.waitForFunction(()=>document.body.textContent.includes('Announcement1'))
        const limit = mode === 1 ? '8' : '7'
        assert.deepEqual(feedRequests, [['/console/v1/announcement', limit], ['/console/v1/news', limit]])
    }
    // Change tabs before the initial 100 ms delayed hover callback.
    emptyNews = true
    await page.evaluateOnNewDocument(() => {
        const observer = new MutationObserver(() => {
            if (!document.querySelector('.Heziyun-premiere .Heziyun-title')) return
            observer.disconnect()
            setTimeout(() => document.querySelector('.t-tabs__nav-item:last-child').click(), 0)
        })
        observer.observe(document, { childList: true, subtree: true })
    })
    await page.goto(origin + '/index.html?variant=1', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.t-tabs__nav-item:last-child.t-tabs__nav-item--active')
    await page.waitForFunction(() => {
        const items = document.querySelector('.Heziyun-premiere')
        return items && !items.textContent.trim() && !document.querySelector('.Heziyun-newsContent[class*="fade-"]')
    })
    await open('news/1.html', 'OriginalArticleBody')
    await page.waitForFunction(() => {
        const target = document.querySelector('.Heziyun-allRankings')
        return target && !target.querySelector('a') && target.querySelector('.skeleton-placeholder')?.style.display === 'none'
    })
    console.log('PASS cached feeds, rapid switch to empty news and empty related articles')
    assert.deepEqual(errors, [])
} catch (error) {
    console.error(page.url(), errors, await page.evaluate(() => document.body.innerText.slice(0, 350)))
    throw error
} finally {
    await browser.close()
}
