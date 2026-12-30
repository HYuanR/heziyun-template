import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import puppeteer from 'puppeteer'

const templateTheme = name => readFileSync(`打包后文件夹/HeziPlus/${name}.html`, 'utf8').match(/data-home-theme="[^"]+"/)?.[0]
assert.match(templateTheme('goodsList'), /hui_set_theme\('client_url'\)/)
assert.equal(templateTheme('goodsList'), templateTheme('clientarea'))

// Run against the local Vite server. Mount the catalog alone and intercept every API request.
const base = new URL(process.argv[2] || 'http://127.0.0.1:5173').origin
const developmentTheme = readFileSync('dev/heziyunData.js', 'utf8').match(/var\s+client_url\s*=\s*['"]([01])['"]/)[1]
const paths = ['/goodsList.html', '/goodsList.html?fpg_id=1&spg_id=2']
if (process.platform === 'win32') paths.push('/goodslist.html')
for (const path of paths) {
    const html = await (await fetch(base + path)).text()
    assert.ok(html.includes(`name="hezi-client-url" content="${developmentTheme}"`), path + ' uses the configured member theme')
}
const output = '.tmp/goods-list-sidebar'
await mkdir(output, { recursive: true })
const fixture = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="hezi-client-url" content="${developmentTheme}"></head><body>
    <div id="app"></div><script type="module">
        import { createApp } from '/node_modules/.vite/deps/vue.js'
        import '/src/utils/fontSize.js'
        import '/src/theme/index.js'
        import '/src/views/migrated-interactions.js'
        import App from '/src/views/goodsList/index.vue'
        import i18n from '/src/i18n/index.js'
        createApp(App).use(i18n).mount('#app')
    </script></body></html>`
const flag = readFileSync('plugins/server/mf_cloud/template/clientarea/pc/default/img/common/CN.png')
const groups = [{ id: 1, name: '云产品（中国）' }, { id: 2, name: '域名', type: 'domain' }]
const series = {
    1: [{ id: 11, name: '云（中国）' }],
    2: [{ id: 21, name: '域名', type: 'domain' }],
    3: [{ id: 31, name: '通用型（中国）' }, { id: 32, name: '计算型' }, { id: 33, name: '通用型(美国)' }],
}
const notice = `<div class="tips-container">
    <div class="tip-horizontal"><span class="label label-default">应用上新</span><p>轻量应用服务器新增 MCP Server 应用模板，支持一键云端部署 MCP Server，欢迎体验！</p></div>
    <div class="tip-horizontal"><span class="label label-red">焕新上线</span><p>搭建专属游戏服，就来轻量云·游戏服专区！热门游戏一键开服，即刻畅玩！ <a href="/goodsList.html">立即体验</a></p></div>
    <div class="tip-horizontal"><span class="label label-green">专属优惠</span><p>轻量应用服务器 Lighthouse 跨境电商用户专属优惠活动，免费提供固定独立的公网 IP，专享每地域最高 500 台优惠配额。 <a href="/goodsList.html">了解更多</a></p></div>
    <div class="tip-vertical green"><p>不同地域的轻量应用服务器之间默认内网不互通，建议选择最靠近您客户的地域，可降低访问时延。创建成功后不支持切换地域。</p></div>
    <div class="tip-vertical red"><p>当您使用中国大陆（境内）地域的轻量应用服务器对外提供服务时，应当依法履行备案手续。</p></div>
</div>`
const description = JSON.stringify([{ theme: 1,
    topLabel: [{ title: 'CPU', text: '：2C 英特尔® 至强® E5 2680 V2', color: '#2e7d32', background: '#f9fff5', borderColor: '#c8e6c9' },
        { title: '内存', text: '：8G DDR4', color: '#7d2e2e', background: '#fff5f5', borderColor: '#e6c8c8' }],
    toConfigure: [{ title: '处理核心', value: '1~2vCPU' }, { title: '内存配置', value: '1~4GB DDR4' },
        { title: '流出带宽', value: '100~300Mbps' }, { title: '流入带宽', value: '300Mbps' }, { title: '安全防御', value: '5G DDoS防御' }],
    system: [{ title: '可选系统', value: 'centos / windows' }],
}])
const products = ['DCIM自定义-示例', '魔方云自定义-示例', '商标注册-示例', '裸金属通用型', '裸金属计算型'].map((name, i) => ({
    id: i + 1, name, product_group_id_first: i < 3 ? 1 : 3, product_group_id_second: [11, 11, 11, 31, 32][i], cycle: '月',
    price: [610, 76, 156, 230, 420][i].toFixed(2), description,
}))
products.push({ id: 6, name: '域名', product_group_id_first: 2, product_group_id_second: 21 })
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
try {
    const page = await browser.newPage()
    const errors = [], searches = [], groupRequests = []
    page.on('pageerror', error => errors.push(error.message))
    const motion = value => page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value }])
    await motion('reduce')
    let held
    await page.setRequestInterception(true)
    page.on('request', request => {
        const { origin, pathname, searchParams } = new URL(request.url())
        if (origin !== base || request.method() !== 'GET') return request.abort()
        if (pathname === '/goodsList.html') return request.respond({ contentType: 'text/html', body: fixture })
        if (pathname === '/upload/common/country/CN.png') return request.respond({ contentType: 'image/png', body: flag })
        if (/^\/(src|api|@[^/]*|node_modules)\//.test(pathname)) return request.continue()
        const reply = data => {
            const send = () => request.respond({ contentType: 'application/json', body: JSON.stringify({ status: 200, data }) })
            if (held?.path === pathname) held.send = send
            else return send()
        }
        const id = searchParams.get('id')
        if (pathname === '/console/v1/common') return reply({ currency_prefix: '￥', cart_instruction: 1, cart_instruction_content: notice })
        if (pathname === '/console/v1/country') return reply({ list: [{ name_zh: '中国', iso: 'CN' }] })
        if (pathname === '/console/v1/cart') return reply({ list: [] })
        if (pathname === '/console/v1/idcsmart_domain/config') return reply({ default_search_domain: '.com' })
        if (pathname === '/console/v1/idcsmart_domain/domain_suffix') return reply([{ suffix: '.com' }])
        if (pathname === '/console/v1/idcsmart_ssl/brand') return reply({ list: [] })
        if (pathname === '/console/v1/idcsmart_ssl/product') return reply({
            products: [{ id: 901, name: '证书（单域名）(DV)', prices: [] }],
        })
        if (pathname === '/console/v1/product/group/first') return reply({ list: groups })
        if (pathname === '/console/v1/product/group/second') {
            groupRequests.push(id)
            return reply({ list: series[id] })
        }
        if (pathname === '/console/v1/product') {
            const keywords = searchParams.get('keywords') || ''
            searches.push(keywords)
            return reply({ list: products.filter(row => (!id || row.product_group_id_second === Number(id)) && row.name.includes(keywords)) })
        }
        return request.abort()
    })
    const open = async query => {
        await page.goto(`${base}/goodsList.html?${query}`, { waitUntil: 'networkidle0' })
        await page.waitForSelector('.hz-catalog__card', { visible: true })
    }
    const capture = async name => {
        await page.evaluate(async () => {
            const transitions = document.getAnimations().filter(a => a.effect.getTiming().iterations < Infinity)
            await Promise.allSettled(transitions.map(a => a.finished))
        })
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' horizontal overflow')
        await page.screenshot({ path: `${output}/${name}.png` })
    }
    const press = async (selector, text) => {
        const target = await page.waitForFunction((selector, text) => [...document.querySelectorAll(selector)]
            .find(el => el.offsetWidth && el.textContent.trim() === text), {}, selector, text)
        await target.asElement().click()
    }
    const pressWithMotion = async (selector, text, target = selector) => {
        assert.ok(await page.$eval(target, el => {
            const style = getComputedStyle(el)
            return [style.animationDuration, style.transitionDuration].every(d => d.split(',').every(t => parseFloat(t) === 0))
        }), target + ' respects reduced motion')
        await motion('no-preference')
        await page.evaluate(target => {
            window.sawMotion = false
            const record = event => { if (event.target.matches(target)) window.sawMotion = true }
            document.addEventListener('transitionrun', record)
            document.addEventListener('animationstart', record)
        }, target)
        await press(selector, text)
        await page.waitForFunction(() => window.sawMotion, { timeout: 3000 })
        await motion('reduce')
    }
    // Hold the response until the pending UI has painted, independent of network and animation speed.
    const whilePending = async (path, action, expected = products[0].name) => {
        const endpoint = '/console/v1' + path
        const initialY = await page.evaluate(() => scrollY)
        held = { path: endpoint }
        const started = page.waitForRequest(request => new URL(request.url()).pathname === endpoint)
        await action()
        await started
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        assert.doesNotMatch(await page.$eval('body', el => el.innerText), /正在加载/)
        assert.ok(await page.$$eval('.hz-catalog__stage :is(.arco-spin, .arco-icon-loading)', nodes =>
            nodes.every(node => !node.getClientRects().length)))
        assert.equal(await page.$eval('.hz-catalog__stage', el => el.inert), path !== '/product/group/second')
        assert.ok((await page.$eval('.hz-catalog__stage', el => el.innerText)).includes(expected))
        if (page.viewport().width <= 768) assert.equal(await page.evaluate(() => scrollY), initialY, 'Wait for the requested series')
        await held.send()
        held = null
    }
    const checkSelection = async (first, second, name) => {
        await page.waitForFunction(name => document.querySelector('.hz-catalog__card h3')?.textContent === name, {}, name)
        const params = new URL(page.url()).searchParams
        assert.deepEqual([params.get('fpg_id'), params.get('spg_id')], [first, second])
    }
    const stickyBottom = async () => {
        const bar = await page.$eval('.catalog-sidebar__inner', node => node.getBoundingClientRect().toJSON())
        assert.ok(Math.abs(bar.top - page.viewport().width * 0.15) <= 2, 'Filter stays below the mobile header')
        const sort = await page.$('.hz-catalog__sort')
        if (!sort) return bar.bottom
        const row = await sort.evaluate(node => node.getBoundingClientRect().toJSON())
        assert.ok(Math.abs(row.top - bar.bottom) <= 2, 'Sorting stays below the filter')
        return row.bottom
    }
    const checkScroll = async (label, shouldReveal, initialY = 0) => {
        // Allow smooth scrolling to settle without assuming a particular transition duration.
        await page.waitForFunction(async shouldReveal => {
            const start = scrollY
            if (shouldReveal && !start) return false
            for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
            return start === scrollY
        }, { timeout: 4000 }, shouldReveal)
        const { y, top, atEnd } = await page.evaluate(() => ({
            y: scrollY,
            top: document.querySelector('.hz-catalog__stage').getBoundingClientRect().top,
            atEnd: scrollY + innerHeight >= document.scrollingElement.scrollHeight - 2,
        }))
        if (!shouldReveal) return assert.equal(y, initialY, label)
        const gap = top - await stickyBottom()
        assert.ok(gap >= -2 && (gap <= 12 || atEnd), `${label}: result starts ${gap}px below the filter`)
        return y
    }
    await page.setViewport({ width: 1440, height: 900 })
    await open('')
    assert.equal(Boolean(await page.$('.catalog-sidebar')), developmentTheme === '1')
    await open('homeTheme=0')
    assert.ok(await page.$('.hz-catalog__filters'))
    assert.equal(await page.$('.catalog-sidebar'), null)
    await open('homeTheme=1')
    await page.waitForSelector('.catalog-sidebar__series[aria-pressed="true"]', { visible: true })
    await capture('desktop')
    await page.setViewport({ width: 1700, height: 850, deviceScaleFactor: 1.5 })
    await capture('wide')
    const input = '[data-testid="catalog-search"] input'
    searches.length = 0
    await page.type(input, 'DCIM')
    await page.waitForFunction(() => document.querySelectorAll('.hz-catalog__card').length === 1)
    assert.deepEqual(searches, ['DCIM'])
    await page.hover(input)
    await page.click('[data-testid="catalog-search"] .arco-input-clear-btn')
    await page.waitForFunction(() => document.querySelectorAll('.hz-catalog__card').length === 3)
    assert.equal(new URL(page.url()).searchParams.has('keywords'), false)
    await page.type(input, '域名')
    await page.waitForSelector('.hz-catalog__card a[href*="spg_id=21"]')
    await page.click('.hz-catalog__card a')
    await page.waitForSelector('.domain-search-form')
    assert.equal(await page.$(input), null)
    assert.equal(new URL(page.url()).searchParams.has('keywords'), false)
    await page.setViewport({ width: 375, height: 815, deviceScaleFactor: 1.36, isMobile: true, hasTouch: true })
    await open('homeTheme=1')
    await capture('mobile')
    await page.click('.catalog-sidebar__filter')
    await page.waitForSelector('.catalog-filter__series', { visible: true })
    await capture('filter')
    await pressWithMotion('.catalog-filter__nav button', '域名')
    assert.equal(await page.$eval('.catalog-filter__nav [aria-current=true]', el => el.textContent), '域名')
    await page.click('.catalog-filter__back')
    await page.waitForSelector('.catalog-filter', { hidden: true })
    await checkSelection('1', '11', products[0].name)
    await checkScroll('Back preserves the page position', false)

    groups.push({ id: 3, name: '裸金属' })
    groupRequests.length = 0
    await open('homeTheme=1&fpg_id=3&spg_id=32')
    assert.deepEqual(groupRequests, ['3'])
    await checkSelection('3', '32', '裸金属计算型')
    await motion('no-preference')
    await page.click('.catalog-sidebar__filter')
    await page.waitForSelector('.catalog-filter__back:focus')
    assert.deepEqual(await page.$$eval('.catalog-filter__series', nodes => nodes
        .map(node => node.textContent.trim()).filter(name => name.includes('通用型'))), ['通用型', '通用型'])
    await press('.catalog-filter__nav button', '云产品')
    await page.evaluate(() => {
        window.addEventListener('scroll', () => {
            const rect = document.querySelector('.catalog-filter')?.getBoundingClientRect()
            window.scrolledBehindFilter = Boolean(rect?.width && rect.left < innerWidth - 1 && rect.right > 1)
        }, { once: true })
    })
    await press('.catalog-filter__series', '云')
    await page.waitForSelector('.catalog-filter', { hidden: true })
    await checkSelection('1', '11', products[0].name)
    await checkScroll('Product list with motion', true)
    assert.equal(await page.evaluate(() => window.scrolledBehindFilter), false, 'Wait for the drawer to leave the viewport')
    await motion('reduce')
    assert.deepEqual(groupRequests.sort(), ['1', '2', '3'])
    await page.setViewport({ width: 1440, height: 900 })
    await page.evaluate(() => localStorage.setItem('hezi.theme.mode', 'dark'))
    await open('homeTheme=1')
    await whilePending('/product/group/second', () =>
        pressWithMotion('.catalog-sidebar__group', '裸金属', '.catalog-sidebar__group .arco-icon'))
    await page.waitForSelector('.catalog-sidebar__group[aria-expanded="true"]')
    await checkSelection('1', '11', products[0].name)
    await whilePending('/product', () => press('.catalog-sidebar__series', '计算型'))
    await checkSelection('3', '32', '裸金属计算型')
    await checkScroll('Desktop selection keeps the announcement in view', false)
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark')
    await capture('dark')
    await page.setViewport({ width: 390, height: 844 })
    await page.waitForSelector('.catalog-sidebar__filter', { visible: true })
    await page.click('.catalog-sidebar__filter')
    await page.waitForSelector('.catalog-filter__back:focus')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.catalog-filter', { hidden: true })
    await checkSelection('3', '32', '裸金属计算型')
    await checkScroll('Escape preserves the page position', false)
    const chooseMobile = async name => {
        await page.click('.catalog-sidebar__filter')
        await page.waitForSelector('.catalog-filter__back:focus')
        if (name) await press('.catalog-filter__series', name)
        else await page.click('.catalog-filter__back')
        await page.waitForSelector('.catalog-filter', { hidden: true })
    }
    await whilePending('/product', () => chooseMobile('云'), '裸金属计算型')
    await checkSelection('1', '11', products[0].name)
    const listY = await checkScroll('Delayed product list', true)
    const lowerY = await page.evaluate(() => { scrollBy({ top: 320, behavior: 'instant' }); return scrollY })
    assert.ok(lowerY > listY)
    await stickyBottom()
    await chooseMobile()
    await checkScroll('Back preserves the scrolled product list', false, lowerY)
    await chooseMobile('云')
    await checkScroll('Reselecting the current series', true)
    // Supply footer space so even a short domain panel can align with the header.
    const footer = await page.addStyleTag({ content: '#app::after { content: ""; display: block; height: 100vh; }' })
    await whilePending('/idcsmart_domain/config', () => chooseMobile('域名'))
    await page.waitForSelector('.domain-search-form', { visible: true })
    assert.equal(await page.$eval('.hz-catalog__stage', el => el.inert), false)
    await checkScroll('Domain search', true)
    await footer.evaluate(node => node.remove())
    series[3].push({ id: 34, name: '证书', type: 'ssl' })
    products.push({ id: 7, name: '证书', product_group_id_first: 3, product_group_id_second: 34 })
    await open('homeTheme=1')
    await whilePending('/idcsmart_ssl/product', () => chooseMobile('证书'))
    await page.waitForSelector('.hz-ssl__selected-name', { visible: true })
    assert.equal(await page.$eval('.hz-ssl__selected-name', el => el.innerText), '证书')
    await checkScroll('SSL selection', true)
    await page.setViewport({ width: 1024, height: 768 })
    await page.waitForFunction(() => document.querySelector('.hz-ssl__selected-name')?.innerText === '证书（单域名）(DV)')
    await page.setViewport({ width: 390, height: 844 })
    for (let id = 4; id <= 16; id++) {
        groups.push({ id, name: `区域 ${id}` })
        series[id] = [{ id: id * 10, name: `系列 ${id}` }]
    }
    await open('homeTheme=1')
    await page.click('.catalog-sidebar__filter')
    await page.waitForSelector('.catalog-filter__back:focus')
    await press('.catalog-filter__nav button', '区域 12')
    await page.waitForFunction(() => document.querySelector('.catalog-filter .catalog-sections').scrollTop > 0)
    assert.equal(await page.$eval('.catalog-filter__nav [aria-current=true]', el => el.textContent), '区域 12')
    await page.$eval('.catalog-filter .catalog-sections', el => { el.scrollTop = 0 })
    await page.waitForFunction(() => document.querySelector('.catalog-filter__nav [aria-current=true]')?.textContent === '云产品')
    await page.setViewport({ width: 1024, height: 768 })
    await page.waitForSelector('.catalog-sidebar__group')
    assert.equal(await page.$('.catalog-filter'), null)
    assert.deepEqual(errors, [])
    console.log('Catalog sidebar checks passed', output)
} finally {
    await browser.close()
}
