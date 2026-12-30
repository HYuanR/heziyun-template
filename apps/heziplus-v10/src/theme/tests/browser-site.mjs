import assert from 'node:assert/strict'
import fs from 'node:fs'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { ArcoResolver } from 'unplugin-vue-components/resolvers'
import AutoImport from 'unplugin-auto-import/vite'
import puppeteer from 'puppeteer'

// Private port, no watchers or proxy, and every backend request is a fixture.
const testRoot = path.dirname(fileURLToPath(import.meta.url))
const workspace = path.resolve(testRoot, '../../..')
const fixture = await mkdtemp(path.join(testRoot, '.site-'))
assert.ok(fixture.startsWith(testRoot + path.sep))
const fixturePath = `/${path.relative(workspace, fixture).split(path.sep).join('/')}`
const footerLogo = `${fixturePath}/footer-logo.svg`
const headerLogo = `${fixturePath}/header-logo.svg`
await Promise.all([['footer-logo.svg', 'white'], ['header-logo.svg', 'black']].map(([file, fill]) =>
    writeFile(path.join(fixture, file), `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="24"><rect width="96" height="24" fill="${fill}"/></svg>`),
))
const navigation = { global: { webname: 'Theme fixture', logo: footerLogo, logo1: headerLogo, weburl: 'https://example.test', phone: '400-000-0000' }, theme: { head: '1', footer: '2', side: '0' }, headTypeNew: [{ id: 1, title: 'Products', url: '/goodsList.html', isJump: 1 }], headType: [{ id: 2, types: 1, title: 'Cloud servers', style: 1 }], head: [{ id: 3, typeid: 2, title: 'Fixture server', tips: 'A readable description', url: '/goods.html?id=101' }] }
const dataScript = Object.entries(navigation).map(([key, value]) => `var ${key} = ${JSON.stringify(value)};`).join('\n')
await writeFile(path.join(fixture, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="Heziyun-data" type="application/json">${dataScript}</script><style>*,*::before,*::after{transition-duration:0s!important;animation-duration:.01ms!important}</style></head><body><header id="addons_js" addons_js="[]"></header><div id="app"></div><script type="module" src="./entry.js"></script></body></html>`)
await writeFile(path.join(fixture, 'entry.js'), `import{createApp}from'vue';import{setTheme}from'/src/theme/index.js';import'@arco-design/web-vue/dist/arco.css';import i18n from'/src/i18n/index.js';import Header1 from'/src/components/main/header/header.vue';import Header2 from'/src/components/main/header/headerTow.vue';import Catalog from'/src/views/goodsList/index.vue';import Cart from'/src/views/shoppingCar/index.vue';import Settlement from'/src/views/settlement/index.vue';import Footer1 from'/src/components/main/footer/footer.vue';import Footer2 from'/src/components/main/footer/footerTow.vue';window.setFixtureTheme=setTheme;const view=new URLSearchParams(location.search).get('view');createApp(({header1:Header1,header2:Header2,catalog:Catalog,cart:Cart,settlement:Settlement,footer1:Footer1,footer2:Footer2})[view],{common:${JSON.stringify(navigation.global)},friend:[]}).use(i18n).directive('intersect',{mounted(el){el.style.opacity='1'}}).mount('#app');`)
const server = await createServer({ configFile: false, root: workspace, cacheDir: path.join(fixture, '.vite'), logLevel: 'error', plugins: [vue(), AutoImport({ dts: false, imports: ['vue'] }), Components({ dts: false, dirs: [], resolvers: [ArcoResolver({ resolveIcons: true })] })], resolve: { alias: { '@': path.join(workspace, 'src'), vue: 'vue/dist/vue.esm-bundler.js' } }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, proxy: {} } })
await server.listen()
const base = `http://127.0.0.1:${server.httpServer.address().port}`
const target = `${base}${fixturePath}/index.html`
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
let browser
const mutations = [], errors = []
const snapshot = { product_id: 101, id: 101, qty: 1, config_options: {}, customfield: {}, self_defined_field: {} }
try {
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    page.setDefaultTimeout(15000)
    page.on('pageerror', error => errors.push(error.message))
    await page.evaluateOnNewDocument(snapshot => { localStorage.setItem('hezi.theme.mode', 'dark'); localStorage.setItem('arco-locale', 'en-US'); sessionStorage.setItem('product_information', JSON.stringify(snapshot)); sessionStorage.setItem('settleItem', JSON.stringify(snapshot)) }, snapshot)
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.origin !== base) return request.abort()
        if (!url.pathname.startsWith('/console/v1/')) return request.continue()
        // Original pricing is a read-only POST; cart/order/account writes remain forbidden.
        if (request.method() !== 'GET' && !/^\/console\/v1\/product\/\d+\/config_option$/.test(url.pathname)) mutations.push(request.method() + ' ' + url.pathname)
        const api = url.pathname.replace('/console/v1', '')
        const reply = data => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 200, msg: 'Fixture', data }) })
        if (api === '/common') return reply({ currency_prefix: '$', currency_code: 'USD', cart_change_product: 1, custom_fields: { before_settle: 0 }, terms_service_url: '/terms.html', terms_privacy_url: '/privacy.html' })
        if (api === '/country') return reply({ list: [{ iso: 'US', name: 'United States' }] })
        if (api === '/product/group/first') return reply({ list: [{ id: 1, name: 'Cloud servers' }], count: 1 })
        if (api === '/product/group/second') return reply({ list: [{ id: 2, name: 'General purpose', product_group_id_first: 1 }], count: 1 })
        if (api === '/product') return reply({ list: [{ id: 101, name: 'Fixture server', product_group_id_first: 1, product_group_id_second: 2, price: '30.00', cycle: 'month', description: '<p>2 vCPU / 4GB RAM</p>', stock_control: 0 }], count: 1 })
        if (api === '/product/101') return reply({ product: { id: 101, name: 'Fixture server' } })
        if (api === '/product/101/config_option') return reply({ price: '30.00', price_total: '30.00', billing_cycle: 'month', preview: [{ name: 'CPU', value: '2 vCPU' }] })
        if (api === '/cart') return reply({ list: [{ ...snapshot, name: 'Fixture server', product_name: 'Fixture server' }] })
        return reply({ list: [], count: 0 })
    })
    const read = selector => page.$eval(selector, node => { const style = getComputedStyle(node); return { background: style.backgroundColor, color: style.color, width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height } })
    const darkSurface = async selector => {
        const actual = await read(selector)
        assert.equal(actual.background, 'rgb(25, 28, 36)', selector + ' dark surface')
        return actual
    }
    const expectLogo = async (selector, expected) => {
        await page.waitForSelector(selector, { visible: true })
        assert.equal(await page.$eval(selector, image => image.getAttribute('src')), expected, `${selector} logo source`)
        await page.waitForFunction(selector => document.querySelector(selector)?.naturalWidth > 0, {}, selector)
    }
    const open = async view => { await page.goto(`${target}?view=${view}&id=101`, { waitUntil: 'networkidle0' }); await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark') }
    await page.setViewport({ width: 1440, height: 900 })
    for (const [view, selector, openMenu, panel, logo] of [
        ['header1', '.Heziyun-header .Heziyun-default', '.Heziyun-navjumpTo', '.Heziyun-dropDownContent', '.Heziyun-default .Heziyun-logo img'],
        ['header2', '.hy-header', '.hy-navigation__item', '.hy-mega-menu', '.hy-brand__image'],
    ]) {
        await open(view)
        await page.waitForSelector(selector)
        await expectLogo(logo, footerLogo)
        if (view === 'header1') await darkSurface(selector)
        else assert.equal(await page.$eval(selector, node => getComputedStyle(node, '::after').backgroundColor), 'rgb(25, 28, 36)')
        await page.hover(openMenu)
        await page.waitForSelector(panel, { visible: true })
        await darkSurface(panel)
        await page.evaluate(() => setFixtureTheme('light'))
        await expectLogo(logo, headerLogo)
        if (view === 'header1') assert.notEqual((await read(selector)).background, 'rgb(25, 28, 36)')
        else assert.notEqual(await page.$eval(selector, node => getComputedStyle(node, '::after').backgroundColor), 'rgb(25, 28, 36)')
        if (view === 'header2') {
            await page.evaluate(() => setFixtureTheme('dark'))
            await page.setViewport({ width: 390, height: 844 })
            await page.click('.hy-mobile-menu-button')
            await page.waitForSelector('.hy-mobile-panel', { visible: true })
            await darkSurface('.hy-mobile-panel')
            const drawerLogo = '.hy-mobile-panel__brand img'
            await expectLogo(logo, footerLogo)
            await expectLogo(drawerLogo, footerLogo)
            await page.evaluate(() => setFixtureTheme('light'))
            await expectLogo(drawerLogo, headerLogo)
            await page.evaluate(() => setFixtureTheme('dark'))
            await expectLogo(drawerLogo, footerLogo)
            await page.waitForFunction(() => { const r = document.querySelector('.hy-mobile-nav__main').getBoundingClientRect(); return r.width > 0 && r.x >= 0 && r.right <= innerWidth + 1 })
            await page.click('.hy-mobile-nav__main')
            await page.waitForSelector('.hy-mobile-nav__second', { visible: true })
            await page.waitForFunction(() => { const r = document.querySelector('.hy-mobile-nav__second').getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.x >= 0 && r.right <= innerWidth + 1 })
            await page.click('.hy-mobile-nav__second')
            await page.waitForSelector('.hy-mobile-nav__products a', { visible: true })
            await darkSurface('.hy-mobile-nav__products a')
            assert.equal((await read('.hy-mobile-nav__products a')).color, 'rgb(229, 232, 239)')
            await page.setViewport({ width: 1440, height: 900 })
        }
    }
    for (const [view, ready, panel, text] of [
        ['catalog', '.hz-catalog__card', '.hz-catalog__card', '.hz-catalog__card h3'],
        ['cart', '.cart-product-name', '.commerce-panel', '.cart-product-name'],
        ['settlement', '.product-panel', '.product-panel', '.product-panel .arco-card-header-title'],
        ['footer1', '.Heziyun-bottomFooter', '.Heziyun-bottomFooter', null],
        ['footer2', '.Heziyun-whiteFooter', '.Heziyun-whiteFooter', null],
    ]) {
        await open(view)
        await page.waitForSelector(ready)
        await darkSurface(panel)
        if (text) assert.equal((await read(text)).color, 'rgb(229, 232, 239)', text + ' dark text')
        if (view === 'footer1') await expectLogo('.Heziyun-logoCompany img', footerLogo)
        await page.evaluate(() => setFixtureTheme('light'))
        assert.notEqual((await read(panel)).background, 'rgb(25, 28, 36)', view + ' light restores original surface')
        if (view === 'footer1') await expectLogo('.Heziyun-logoCompany img', footerLogo)
        await page.evaluate(() => setFixtureTheme('dark'))
        await page.setViewport({ width: 390, height: 844 })
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), view + ' mobile width')
        await page.setViewport({ width: 1440, height: 900 })
    }
    assert.deepEqual(mutations, [])
    assert.deepEqual(errors, [])
    console.log('PASS site theme: actual Vue header variants/dropdowns, desktop and mobile logos, footer variants, catalog/cards, cart and settlement; dark/light restoration; 390px; private Vite; all APIs mocked, no mutations.')
} catch (error) {
    console.error('Page errors:', errors)
    throw error
} finally {
    await browser?.close()
    await server.close()
    await rm(fixture, { recursive: true, force: true })
}
