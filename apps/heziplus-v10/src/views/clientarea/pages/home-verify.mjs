import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'
import QRCode from 'qrcode'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const filename = path.join(root, 'src/views/clientarea/pages/HomePage.vue')
const { descriptor, errors: parseErrors } = parse(fs.readFileSync(filename, 'utf8'))
assert.deepEqual(parseErrors, [])
const script = compileScript(descriptor, { id: 'home-verify' })
assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename, id: 'home-verify', compilerOptions: { bindingMetadata: script.bindings } }).errors, [])
const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#f2f4f8;font-family:Arial,"Microsoft YaHei",sans-serif}#app{padding:20px;box-sizing:border-box}@media(max-width:600px){#app{padding:16px}}</style></head><body class="hezi-clientarea"><div id="app" class="clientarea-app"></div><script type="module">
import {createApp} from 'vue';import Home from '/src/views/clientarea/pages/HomePage.vue';import {useClientareaContext} from '/src/views/clientarea/context.js';import i18n from '/src/i18n/index.js';import {setTheme} from '/src/theme/index.js';import '/node_modules/@arco-design/web-vue/dist/arco.css';import '/src/views/clientarea/styles.less';import '/src/views/clientarea/dark.less';
const params=new URLSearchParams(location.search);const context=useClientareaContext();Object.assign(context,{authenticated:true,permissions:'all',permissionsLoaded:params.get('permissions')!=='0',addonsLoaded:params.get('ready')!=='0',account:{id:1,username:'Fixture account'},commonData:{currency_prefix:'¥',recharge_open:1},addons:JSON.parse(params.get('addons')||'[]').map((name,index)=>({name,id:index+1}))});localStorage.setItem('hezi.clientarea.recent.v1',JSON.stringify(Array.from({length:10},(_,index)=>({title:'Fixture visited page '+(index+1),url:'/clientarea.html?view=productdetail&id='+(index+1)}))));i18n.global.locale.value=params.get('lang')||'zh-CN';setTheme('light');window.setTheme=setTheme;window.context=context;window.home=createApp(Home).use(i18n).mount('#app');
</script></body></html>`
const server = await createServer({ root, configFile: false, appType: 'custom', cacheDir: path.join(root, '.tmp/clientarea-home-vite'), plugins: [vue()], resolve: { alias: { '@': path.join(root, 'src') } }, server: { host: '127.0.0.1', port: 0, watch: null, hmr: false } })
server.middlewares.use(async (request, response, next) => {
    if (request.url.startsWith('/__home_verify')) { response.setHeader('Content-Type', 'text/html'); response.end(await server.transformIndexHtml(request.url, html)) }
    else next()
})
await server.listen()
const origin = server.resolvedUrls.local[0]
let browser
const failures = []
const checks = []
const allAddons = ['IdcsmartNews', 'IdcsmartAnnouncement', 'IdcsmartTicket', 'IdcsmartCertification', 'CreditLimit', 'Coin', 'IdcsmartRecommend', 'IdcsmartVoucher']
const account = { id: 1, username: 'Fixture account', email: 'fixture@example.test', phone: '13800000000', credit: '123.45', consume: '50.00', this_month_consume: '20.00', host_active_num: 11, host_num: 14, unpaid_order: 3, credit_remind: 1, credit_remind_amount: '27.50' }
const product = { id: 8, product_name: 'Fixture server', name: 'Fixture instance', ip: '192.0.2.1', due_time: 1900000000, status: 'Active' }
const contactQr = await QRCode.toDataURL('https://support.example.test/fixture')
const deferred = () => { let resolve; const promise = new Promise(yes => { resolve = yes }); return { promise, resolve } }
let fixture
function reset(options = {}) { fixture = { addons: allAddons, promoter: { permission: 1 }, calls: [], failures: new Set(), account: { ...account }, ...options } }
function calls(route, method = 'GET') { return fixture.calls.filter(item => item.route === route && item.method === method) }
try {
    const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 1000 })
    page.setDefaultTimeout(12000)
    page.on('pageerror', error => failures.push(error.message))
    await page.setRequestInterception(true)
    page.on('request', async request => {
        const url = new URL(request.url())
        if (url.pathname.startsWith('/console/v1/')) {
            const route = url.pathname.replace('/console/v1', '')
            const method = request.method()
            const body = request.postData() ? JSON.parse(request.postData()) : null
            fixture.calls.push({ route, method, body, params: Object.fromEntries(url.searchParams) })
            const reply = (data, status = 200, msg = 'Fixture response') => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, data, msg }) })
            if (fixture.failures.has(route)) return reply({}, 500, 'Fixture failure')
            if (route === '/index') {
                await fixture.indexHold?.promise
                return reply({ account: fixture.account })
            }
            if (route === '/account') return reply({ account: fixture.account })
            if (route === '/heziplus/account/avatar') return reply({ id: 'home-fixture', animation: { v: '5.12.1', w: 64, h: 64, fr: 30, ip: 0, op: 30, assets: [], layers: [] } })
            if (route === '/index/host') {
                const list = fixture.products || [product]
                return reply({ list, count: list.length })
            }
            if (route === '/client/host') {
                const limit = Number(url.searchParams.get('limit'))
                const start = (Number(url.searchParams.get('page')) - 1) * limit
                const direction = url.searchParams.get('sort') === 'asc' ? 1 : -1
                const rows = [...(fixture.products || [product])].filter(row => row.status === url.searchParams.get('status')).sort((a,b) => direction * (a.due_time - b.due_time))
                return reply({ list: rows.slice(start, start+limit), count: rows.length })
            }
            if (route === '/news/index' || route === '/announcement') return reply({ list: fixture.news || [7, 8, 9].map((id,index) => ({ id, title: 'Fixture ' + route + ' ' + (index+1), create_time: 1700000000 + index * 86400 })) })
            if (route === '/ticket') return reply({ list: fixture.tickets || [6972869,5790025].map((number,index) => ({ id: index + 7, ticket_num: number, title: 'Fixture ticket ' + number, status: '待接单', color: '#679100', name: '技术支持', post_time: 1700000000, last_reply_time: 0, last_urge_time: 1700000000 })) })
            if (route === '/ticket/statistic') return reply({ 1: 1 })
            if (route === '/log') return reply({ list: [{ ip: '192.0.2.50', create_time: 1700000000 }] })
            if (route === '/certification/info') return reply({ is_certification: fixture.certified ? 1 : 0, certification_open: 1, person: {}, company: {} })
            if (route === '/huixin/getMy') return request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: fixture.contactCode ?? 200, data: { img: contactQr, introduce: 'Fixture support hours', tips1: '<strong>Fixture customer support</strong><script>window.contactInjected=true</script>', tips2: '<a href="javascript:alert(1)">Fixture service hours</a>', tips3: '<span style="color:#333;background-color:#fff">Service details from configuration</span>', commitment: 'Fixture service commitment', ...fixture.contact } }) })
            if (route === '/huixin/getVipLevel') return request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, data: { list: [100, 200, 300, 400, 500, 1561].map((money, index) => ({ id: index + 1, leve: index + 1, money, Instructions: 'Fixture level' })) } }) })
            if (route === '/mp_weixin_notice/client') return reply({ is_subscribe: fixture.subscribed ? 1 : 0 })
            if (route === '/mp_weixin_notice/qrcode') return reply({ img_url: contactQr })
            if (route === '/credit_limit') return reply({ credit_limit: { remaining_amount: '9500.00', status: fixture.creditStatus } })
            if (route === '/coin/client/coupon') return reply({ name: 'FixtureCoin', leave_amount: '234.56', amount: '999.99' })
            if (route === '/coin/recharge') return reply({ coins: [] })
            if (route === '/voucher') return reply({ list: fixture.availableVouchers || [{ id: 3, is_get: 0 }] })
            if (route === '/voucher/mine') return reply({ list: [{ id: 3 }], count: fixture.voucherCount ?? 7 })
            if (route === '/recommend/promoter') {
                if (method === 'POST') { await fixture.referralHold?.promise; fixture.promoter = { permission: 1, url: 'https://referral.example.test/recommend/fixture', withdrawable_amount: '12.34', pending_amount: '5.00' }; return reply({}) }
                await fixture.promoterHold?.promise
                return reply({ promoter: fixture.promoter })
            }
            if (route === '/account/credit/remind') {
                await fixture.reminderHold?.promise
                if (fixture.reminderFailure) return reply({}, 400, 'Fixture save failure')
                Object.assign(fixture.account, body)
                return reply({})
            }
            failures.push('Unexpected API request: ' + method + ' ' + route)
            return reply({}, 404)
        }
        if (url.origin !== new URL(origin).origin && !request.url().startsWith('data:')) return request.abort()
        return request.continue()
    })
    async function open(lang = 'zh-CN', wait = true) {
        const mode = fixture.homeTheme === undefined ? '' : `&homeTheme=${encodeURIComponent(fixture.homeTheme)}`
        await page.goto(`${origin}__home_verify?addons=${encodeURIComponent(JSON.stringify(fixture.addons))}&ready=${fixture.metadataReady === false ? 0 : 1}&permissions=${fixture.permissionsReady === false ? 0 : 1}&lang=${lang}${mode}`, { waitUntil: wait ? 'networkidle0' : 'domcontentloaded' })
        await page.waitForSelector(fixture.homeTheme === '0' ? '.hezi-home-layout .hezi-home-products' : '.hp-finance-stats')
        if (wait) { await page.waitForFunction(() => !window.home.$.setupState.loading); await settled() }
    }
    async function settled() { await page.waitForFunction(() => !document.getAnimations().some(animation => animation.playState === 'running')) }
    async function checkDarkDetails() {
        const colors = await page.evaluate(() => {
            const style = selector => getComputedStyle(document.querySelector(selector))
            const backgrounds = selector => [...document.querySelectorAll(selector)].map(node => getComputedStyle(node).backgroundColor)
            const contact = style('.hezi-home-contact-description span')
            return {
                panel: style('.hezi-home-layout').backgroundColor,
                cards: backgrounds('.hezi-home-details .hezi-home-card'),
                rewards: backgrounds('.hezi-home-referral-stats > div'),
                header: style('.hezi-home-product-table th').backgroundColor,
                text: style('.hezi-home-details').color,
                contact: contact.color,
                fill: contact.backgroundColor,
            }
        })
        assert.notEqual(colors.panel, 'rgb(255, 255, 255)')
        assert.deepEqual(colors.cards, Array(3).fill(colors.panel))
        assert.deepEqual(colors.rewards, Array(2).fill(colors.header))
        assert.equal(colors.contact, colors.text)
        assert.equal(colors.fill, 'rgba(0, 0, 0, 0)')
    }
    async function click(text, scope = '') {
        assert.equal(await page.evaluate(({ text, scope }) => { const parents = scope ? [...document.querySelectorAll(scope)] : [document]; const button = parents.flatMap(node => [...node.querySelectorAll('button')]).find(node => node.textContent.trim() === text && !node.disabled && node.getClientRects().length); if (!button) return false; button.click(); return true }, { text, scope }), true, `Enabled button: ${text}`)
    }
    async function reminder() { await click('余额提醒'); await page.waitForFunction(() => window.home.$.setupState.reminderReady); await page.waitForSelector('.client-balance-reminder input') }
    async function homeTextTabs(context) {
        const sample = await page.evaluate(() => {
            const home=document.querySelector('.hp-home'),probe=document.createElement('span')
            probe.style.color='var(--hp-blue)';home.append(probe);const blue=getComputedStyle(probe).color;probe.remove()
            const groups=['.hp-products','.hp-news'].map(selector=>({selector,tabs:[...document.querySelectorAll(selector+' .arco-tabs-tab')].map(tab=>{
                const title=tab.querySelector('.arco-tabs-tab-title'),style=getComputedStyle(title),line=getComputedStyle(title,'::after'),titleRect=title.getBoundingClientRect(),tabRect=tab.getBoundingClientRect()
                return{title:title.textContent.trim(),active:tab.classList.contains('arco-tabs-tab-active'),color:style.color,font:parseFloat(style.fontSize),weight:Number(style.fontWeight),line:{content:line.content,height:parseFloat(line.height),background:line.backgroundColor,position:line.position,bottom:parseFloat(line.bottom),fits:titleRect.bottom-parseFloat(line.bottom)<=tabRect.bottom+1}}
            })}))
            const links=['.hp-view-all','.hp-news-more'].map(selector=>{
                const link=document.querySelector(selector),nav=link.closest('.arco-tabs-nav'),track=nav.querySelector('.arco-tabs-nav-tab')
                const rect=link.getBoundingClientRect(),header=nav.getBoundingClientRect(),clip=track.getBoundingClientRect()
                const overlap=[...nav.querySelectorAll('.arco-tabs-tab')].some(tab=>{
                    const target=tab.getBoundingClientRect(),left=Math.max(target.left,clip.left),right=Math.min(target.right,clip.right)
                    return right>left&&Math.min(rect.right,right)-Math.max(rect.left,left)>1&&Math.min(rect.bottom,target.bottom)-Math.max(rect.top,target.top)>1
                })
                return{selector,rightGap:header.right-parseFloat(getComputedStyle(nav).paddingRight)-rect.right,overlap,track:getComputedStyle(track).backgroundColor,baseline:getComputedStyle(nav,'::before').display}
            })
            return{blue,groups,links,noSlider:!home.querySelector('.arco-tabs-nav-ink')}
        })
        assert.ok(sample.noSlider,context+' text tabs have no moving slider')
        for(const group of sample.groups){
            assert.equal(group.tabs.filter(tab=>tab.active).length,1,context+' '+group.selector+' has one selected tab')
            for(const tab of group.tabs){
                assert.equal(tab.font,16,context+' '+tab.title+' uses compact 16px type')
                if(tab.active){assert.equal(tab.weight,700);assert.equal(tab.color,sample.blue);assert.ok(!['none','normal'].includes(tab.line.content));assert.equal(tab.line.height,3);assert.equal(tab.line.position,'absolute');assert.equal(tab.line.background,tab.color);assert.ok(tab.line.fits,context+' selected line stays beneath its title')}
                else{assert.ok(tab.weight<700,context+' unselected tab is regular weight');assert.equal(tab.line.content,'none',context+' unselected tab has no line')}
            }
        }
        assert.ok(sample.links.every(link=>Math.abs(link.rightGap)<=1&&!link.overlap&&link.track==='rgba(0, 0, 0, 0)'&&link.baseline==='none'),context+' links remain at the far right without a grey track or baseline: '+JSON.stringify(sample.links))
        return sample
    }

    reset(); await open()
    await page.evaluate(() => window.setTheme('dark'))
    await settled()
    const darkColors = await page.evaluate(() => {
        const style = selector => getComputedStyle(document.querySelector(selector))
        const ticket = style('.hp-ticket-status')
        const contact = style('.hp-contact-text span')
        return { text: style('.hp-home').color, ticket: ticket.color, border: ticket.borderTopColor, contact: contact.color, background: contact.backgroundColor }
    })
    assert.equal(darkColors.ticket, darkColors.text)
    assert.equal(darkColors.border, 'rgb(103, 145, 0)')
    assert.equal(darkColors.contact, darkColors.text)
    assert.equal(darkColors.background, 'rgba(0, 0, 0, 0)')
    await page.evaluate(() => window.setTheme('light'))
    await settled()
    assert.equal(await page.$eval('.hp-ticket-status', node => getComputedStyle(node).color), 'rgb(103, 145, 0)')
    assert.equal(await page.$eval('.hp-contact-text span', node => getComputedStyle(node).color), 'rgb(51, 51, 51)')
    checks.push('theme 2 adapts ticket and contact text in dark mode and restores configured colors in light mode')
    assert.deepEqual(await page.$$eval('.hp-finance-stats strong', nodes => nodes.map(node => node.textContent)), ['11', '14', '3'])
    assert.match(await page.$eval('.client-home-coin', node => node.textContent), /FixtureCoin.*234\.56/)
    assert.match(await page.$eval('.client-home-vouchers', node => node.textContent), /7\s*张/)
    assert.match(await page.$eval('.client-home-vouchers', node => node.getAttribute('href')), /tab=vouchers/)
    assert.equal(calls('/voucher/mine')[0].params.limit, '1')
    assert.equal(await page.$eval('.client-home-finance-links', node => [...node.querySelectorAll('a')].find(link => link.textContent === '交易记录').getAttribute('href')).then(value => value.endsWith('tab=transactions')), true)
    assert.deepEqual(await page.$eval('.client-page-alert a',node=>Object.fromEntries(new URL(node.href).searchParams)),{view:'plugin',page:'/plugin/4/authentication_select.htm'})
    assert.match(await page.$eval('.hp-right', node => node.textContent), /9500\.00/)
    assert.equal(await page.$eval('.hp-security-score', node => node.textContent), '60')
    assert.match(await page.$eval('.hp-profile', node => node.textContent), /192\.0\.2\.50/)
    assert.match(await page.$eval('.hp-contact', node => node.textContent), /Fixture service commitment/)
    assert.equal(await page.evaluate(() => window.contactInjected), undefined)
    assert.equal(await page.$eval('.hp-contact', node => [...node.querySelectorAll('a')].some(link => link.getAttribute('href')?.startsWith('javascript:'))), false)
    assert.equal(await page.$('.client-page-heading,.client-home-stats'), null)
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.hp-card,.hp-home button')].every(node => getComputedStyle(node).borderRadius === '0px')), true)
    assert.equal(await page.$eval('.hp-small-title', node => getComputedStyle(node).fontSize), '14.5px')
    assert.equal(await page.$eval('.hp-products .arco-table-td', node => getComputedStyle(node).fontSize), '12.5px')
    assert.equal(await page.$$eval('.hp-recent>a', nodes => new Set(nodes.map(node => Math.round(node.getBoundingClientRect().top))).size), 2)
    assert.ok(await page.$$eval('.hp-recent>a', nodes => nodes.every(node => {
        const style = getComputedStyle(node)
        return node.target === '' && node.getBoundingClientRect().height <= 28 && style.fontSize === '12px' && style.lineHeight === '20px'
    })))
    assert.deepEqual(await page.$eval('.hp-news-list a', node => ({
        destination: new URL(node.href).pathname,
        type: node.querySelector('.hp-news-type').textContent,
        date: node.querySelector('time').textContent,
        datetime: node.querySelector('time').dateTime,
        divider: getComputedStyle(node,'::after').height,
        color: getComputedStyle(node).color,
    })).then(item=>({...item,date:/^\d{4}-\d{2}-\d{2}$/.test(item.date),datetime:item.date===item.datetime})), {
        destination: '/news/7.html', type: '新闻公告', date:true, datetime:true, divider:'1px', color:'rgb(51, 51, 51)',
    })
    assert.match(await page.$eval('.hp-news-more', node=>node.textContent), /查看更多/)
    assert.equal(await page.$('.arco-tabs-nav-ink'), null, 'Home text tabs do not render a slider')
    checks.push('index statistics, credit wrapper, Coin leave_amount, voucher server count, and installed certification route')
    assert.match(await page.$eval('.hp-certification-hint',node=>node.innerText),/温馨提醒：为保障您的账户及资产安全/)
    assert.equal(await page.$eval('.hp-certification-hint strong',node=>node.innerText),'您需要完成实名认证后，方可购买或续费云服务')
    const noticeGeometry = await page.$eval('.hp-certification-hint', node => {
        const banner = node.getBoundingClientRect()
        const close = node.querySelector('button').getBoundingClientRect()
        const icon = node.querySelector('.arco-alert-icon svg')
        return { height: banner.height, closeInset: banner.right - close.right, centerOffset: (banner.top + banner.bottom - close.top - close.bottom) / 2, iconColor: getComputedStyle(icon).color }
    })
    assert.deepEqual(noticeGeometry, { height: 40, closeInset: 12, centerOffset: 0, iconColor: 'rgb(0, 52, 181)' })
    const ticketColumns = await page.$eval('.hp-ticket-list a', node => getComputedStyle(node).gridTemplateColumns.split(' '))
    assert.equal(ticketColumns.length, 4)
    assert.equal(ticketColumns[1], '140px')
    assert.equal(await page.$eval('.hp-tickets .arco-card-body', node => getComputedStyle(node).padding), '20px')
    assert.equal(await page.$eval('.hp-ticket-list a',node=>getComputedStyle(node).color),'rgb(51, 51, 51)')
    assert.match(await page.$eval('.hp-tickets',node=>getComputedStyle(node).backgroundImage),/back\.webp/)
    assert.equal(await page.$eval('.hp-ticket-status',node=>getComputedStyle(node).borderColor),'rgb(103, 145, 0)')
    assert.match(await page.$eval('.hp-ticket-list a',node=>node.textContent),/6972869.*工单类型：技术支持.*上次回复：—.*上次催单/u)
    await page.click('.hp-certification-hint button'); await open()
    assert.equal(await page.$('.hp-certification-hint'),null)
    await page.evaluate(()=>localStorage.removeItem('tips'))
    checks.push('unverified banner highlights the service requirement and remembers dismissal; ticket rows use four fields and server status colors')

    const productIds = selector => page.$$eval(selector, links => links.map(link=>Number(new URL(link.href).searchParams.get('id'))))
    const range = (first,count,step=1) => Array.from({ length:count },(_,index)=>first+index*step)
    const visibleProducts = () => productIds('.hp-products tbody a')
    reset({ products: [
        ...range(13,13,-1).map(id=>({...product,id,name:'Instance '+id,due_time:1800000000+id*86400})),
        {...product,id:14,status:'Suspended'},
    ] })
    await open()
    assert.deepEqual(calls('/client/host').at(-1).params,{page:'1',limit:'5',keywords:'',orderby:'due_time',sort:'asc',status:'Active'})
    assert.deepEqual(await visibleProducts(), [1,2,3,4,5])
    assert.equal(await page.$eval('.hp-due-sort .is-active', node=>node.classList.contains('arco-icon-caret-up')), true)
    await page.click('.hp-products .arco-pagination-item-next')
    await page.waitForFunction(() => window.home.$.setupState.products[0]?.id===6)
    assert.deepEqual(await visibleProducts(), [6,7,8,9,10])
    await page.click('.hp-products .arco-pagination-item-next')
    await page.waitForFunction(() => window.home.$.setupState.products[0]?.id===11)
    assert.deepEqual(await visibleProducts(), [11,12,13])
    await page.focus('.hp-due-sort')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => window.home.$.setupState.products[0]?.id===13)
    assert.deepEqual(await visibleProducts(), [13,12,11,10,9])
    assert.deepEqual(calls('/client/host').at(-1).params,{page:'1',limit:'5',keywords:'',orderby:'due_time',sort:'desc',status:'Active'})
    assert.equal(await page.$eval('.hp-due-sort .is-active', node=>node.classList.contains('arco-icon-caret-down')), true)
    await page.click('.hp-products .arco-pagination-item-next')
    await page.waitForFunction(() => window.home.$.setupState.products[0]?.id===8)
    assert.deepEqual(await visibleProducts(), [8,7,6,5,4])
    await page.click('.hp-due-sort')
    await page.waitForFunction(() => window.home.$.setupState.products[0]?.id===1)
    assert.deepEqual(await visibleProducts(), [1,2,3,4,5])
    checks.push('Home loads five active products per page and sorts the complete set by due date on the server before paging')

    for (const promoter of [{ permission: 0, url: 'https://referral.example.test/existing' }, {}, null]) {
        reset({ promoter }); await open()
        assert.equal(await page.$('.client-home-referral'), null)
        assert.equal(await page.evaluate(() => window.home.$.setupState.startReferral()), false)
        assert.equal(calls('/recommend/promoter', 'POST').length, 0)
    }
    checks.push('denied, absent, and unknown referral permissions never expose or submit enrollment')

    reset({ failures: new Set(['/recommend/promoter']) }); await open()
    assert.equal(await page.$('.client-home-referral'), null)
    assert.equal(await page.evaluate(() => window.home.$.setupState.startReferral()), false)
    assert.equal(await page.$('.hp-load-note'), null)
    checks.push('unavailable promoter lookup hides the referral card without a plugin warning')

    reset({ promoterHold: deferred() }); await open('zh-CN', false)
    assert.equal(await page.$('.client-home-referral'), null)
    assert.equal(await page.evaluate(() => window.home.$.setupState.startReferral()), false)
    fixture.promoterHold.resolve(); await page.waitForSelector('.client-home-referral')
    checks.push('pending promoter lookup denies enrollment until permission is confirmed')

    fixture.referralHold = deferred(); await click('开通推介计划'); await click('开通', '.arco-modal')
    await page.waitForFunction(() => window.home.$.setupState.referralBusy)
    assert.equal(await page.evaluate(() => window.home.$.setupState.startReferral()), false)
    assert.equal(calls('/recommend/promoter', 'POST').length, 1)
    fixture.referralHold.resolve(); await page.waitForFunction(() => Boolean(document.querySelector('.hp-referral-url a')))
    assert.equal(await page.$eval('.hp-referral-url a', node => node.href), 'https://referral.example.test/recommend/fixture')
    assert.match(await page.$eval('.hp-referral-stats', node => node.textContent), /12\.34/)
    checks.push('enrollment submits once and reads the server-confirmed promoter afterward')

    reset({ addons: [] }); await open()
    assert.equal(fixture.calls.some(call => ['/announcement', '/voucher/mine', '/coin/client/coupon', '/recommend/promoter', '/certification/info', '/credit_limit', '/ticket', '/news/index'].includes(call.route)), false)
    assert.equal(await page.$('.client-home-vouchers'), null)
    assert.equal(await page.$('.client-home-referral'), null)
    assert.equal(await page.$('.hp-load-note'), null)
    checks.push('disabled plugins produce neither endpoint calls nor plugin sections')

    reset({ metadataReady: false, permissionsReady: false }); await open()
    assert.equal(calls('/index').length, 1)
    assert.equal(calls('/coin/client/coupon').length, 0)
    assert.equal(calls('/log').length, 0)
    assert.equal(await page.evaluate(() => window.home.$.setupState.startReferral()), false)
    await page.evaluate(() => { window.context.loading = true })
    await page.evaluate(() => { window.context.addonsLoaded = true; window.context.permissionsLoaded = true; window.context.loading = false })
    await page.waitForSelector('.client-home-coin')
    await page.waitForFunction(() => !window.home.$.setupState.loading && window.home.$.setupState.coin?.leave_amount === '234.56')
    assert.equal(calls('/index').length, 2)
    assert.equal(calls('/coin/client/coupon').length, 1)
    assert.equal(calls('/log').length, 1)
    await page.evaluate(() => { window.context.addonsLoaded = false; window.context.permissionsLoaded = false })
    await page.waitForFunction(() => !document.querySelector('.client-home-referral') && !window.home.$.setupState.loading)
    assert.equal(await page.evaluate(() => window.home.$.setupState.startReferral()), false)
    assert.equal(await page.$eval('.hp-profile', node => node.textContent.includes('192.0.2.50')), false)
    checks.push('trusted metadata and permission recovery reload widgets once, while unknown metadata disables referral enrollment')

    reset({ indexHold: deferred(), promoterHold: deferred() })
    await open('zh-CN', false)
    await page.waitForSelector('.hp-news-list a')
    await page.waitForSelector('.hp-ticket-list a')
    assert.equal(calls('/index').length, 1)
    assert.equal(calls('/news/index').length, 1)
    assert.equal(calls('/ticket').length, 1)
    assert.equal(await page.evaluate(() => window.home.$.setupState.account.id), undefined)
    assert.equal(await page.$('.client-home-referral'), null)
    fixture.indexHold.resolve()
    await page.waitForFunction(() => window.home.$.setupState.account.id === 1)
    assert.equal(await page.evaluate(() => window.home.$.setupState.loading), true)
    fixture.promoterHold.resolve()
    await page.waitForFunction(() => !window.home.$.setupState.loading)
    checks.push('independent widgets render while the overview and referral responses are still pending')

    reset({ voucherCount: 0 }); await open(); await reminder()
    const output = path.join(root, '.tmp/clientarea-home-check'); fs.mkdirSync(output, { recursive: true })
    await page.waitForFunction(() => document.getAnimations().every(animation => animation.playState !== 'running'))
    await page.screenshot({ path: path.join(output, 'balance-reminder.png') })
    assert.match(await page.$eval('.client-home-vouchers', node => node.textContent), /0\s*张/)
    assert.equal(await page.$eval('.client-balance-reminder input', node => Number(node.value)), 27.5)
    await page.evaluate(() => { window.home.$.setupState.reminder.credit_remind_amount = undefined })
    await click('保存', '.client-balance-reminder')
    await page.waitForFunction(() => document.body.textContent.includes('请输入不小于零'))
    assert.equal(calls('/account/credit/remind', 'POST').length, 0)
    await page.evaluate(() => { window.home.$.setupState.reminder.credit_remind_amount = 0 })
    await page.click('.client-balance-reminder .arco-switch')
    const reminderSaveStart = fixture.calls.length
    fixture.reminderHold = deferred(); await click('保存', '.client-balance-reminder')
    await page.waitForFunction(() => window.home.$.setupState.reminderBusy)
    assert.equal(await page.evaluate(() => window.home.$.setupState.saveReminder()), false)
    assert.equal(calls('/account/credit/remind', 'POST').length, 1)
    assert.deepEqual(calls('/account/credit/remind', 'POST')[0].body, { credit_remind: 0, credit_remind_amount: 0 })
    fixture.reminderHold.resolve(); await page.waitForFunction(() => !window.home.$.setupState.reminderVisible)
    assert.equal(calls('/index').length, 2)
    assert.deepEqual(fixture.calls.slice(reminderSaveStart).filter(call => call.method === 'GET').map(call => call.route), ['/index'])
    checks.push('balance reminder validates, preserves zero while disabled, prevents duplicate writes, and refreshes only the overview')

    reset({ reminderFailure: true }); await open(); await reminder(); await click('保存', '.client-balance-reminder')
    await page.waitForFunction(() => document.body.textContent.includes('Fixture save failure'))
    assert.equal(await page.evaluate(() => window.home.$.setupState.reminderVisible), true)
    fixture.reminderFailure = false; await click('保存', '.client-balance-reminder')
    await page.waitForFunction(() => !window.home.$.setupState.reminderVisible)
    assert.equal(calls('/account/credit/remind', 'POST').length, 2)
    checks.push('balance reminder failures stay visible and support an explicit retry')

    reset({ failures: new Set(['/account']) }); await open(); await click('余额提醒')
    await page.waitForFunction(() => document.querySelector('.client-balance-reminder')?.textContent.includes('Fixture failure'))
    assert.equal(await page.evaluate(() => window.home.$.setupState.saveReminder()), false)
    assert.equal(calls('/account/credit/remind', 'POST').length, 0)
    fixture.failures.clear(); await click('重试', '.client-balance-reminder'); await page.waitForFunction(() => window.home.$.setupState.reminderReady)
    checks.push('unread reminder settings cannot be overwritten and offer a read retry')

    reset({ certified: true, contactCode: 0 }); await open()
    assert.equal(await page.$eval('.hp-security-score', node => node.textContent), '100')
    assert.equal(await page.$('.hp-certification-hint'), null)
    assert.match(await page.$eval('.hp-contact', node => node.textContent), /Fixture service commitment/)
    checks.push('security score uses the real certification result and contact accepts the source plugin envelope')

    reset({ addons: [...allAddons, 'MpWeixinNotice'] }); await open()
    assert.equal(calls('/mp_weixin_notice/qrcode').length, 0)
    await page.hover('.hp-wechat')
    await page.waitForSelector('.hp-wechat-content>img')
    assert.equal(calls('/mp_weixin_notice/qrcode').length, 1)
    reset({ addons: [...allAddons, 'MpWeixinNotice'], subscribed: true }); await open()
    assert.equal(await page.$('.hp-wechat'), null)
    assert.equal(calls('/mp_weixin_notice/qrcode').length, 0)
    checks.push('WeChat follow prompt respects plugin and subscription state and fetches the QR only when opened')

    reset(); await page.setViewport({ width: 390, height: 844 }); await open('en-US')
    assert.match(await page.$eval('.client-home-vouchers', node => node.textContent), /7\s*vouchers/)
    assert.equal(await page.$eval('.hp-certification-hint', node => {
        const content = node.querySelector('.arco-alert-content')
        const close = node.querySelector('button')
        return node.getBoundingClientRect().height > 40 && content.scrollWidth <= content.clientWidth + 1 &&
            content.getBoundingClientRect().right < close.getBoundingClientRect().left
    }), true)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true)
    assert.equal(await page.evaluate(() => document.querySelector('.hp-profile').getBoundingClientRect().top < document.querySelector('.hp-products').getBoundingClientRect().top), true)
    await page.screenshot({ path: path.join(output, 'home-mobile-en.png'), fullPage: true })
    await page.setViewport({ width: 1440, height: 1000 }); await open()
    await page.screenshot({ path: path.join(output, 'home-desktop.png'), fullPage: true })
    checks.push('English mobile layout and Chinese desktop render without overflow')
    await page.addStyleTag({ content: '#app{width:calc(100% - 190px);margin-left:190px}@media(max-width:768px){#app{width:100%;margin-left:0}}' })
    const layouts = []
    for (const width of [1440, 1280, 1024, 768, 390, 360]) {
        await page.setViewport({ width, height: 1000 })
        for (const stress of [false, true]) {
            await page.evaluate(async stress => {
                const state = window.home.$.setupState
                const { default: i18n } = await import('/src/i18n/index.js')
                i18n.global.locale.value = stress ? 'en-US' : 'zh-CN'
                Object.assign(state.account, { username: stress ? 'FixtureAccountWithAnUnusuallyLongUnbrokenCustomerName' : 'Fixture account', email: stress ? 'verylongcustomeremailaddresswithmanycharacters@verylongcompanydomain.example.test' : 'fixture@example.test', phone: stress ? '00123456789012345678901234567890' : '13800000000', credit: stress ? '1234567890123.45' : '123.45' })
                state.products = Array.from({ length: stress ? 8 : 1 }, (_, index) => ({ ...state.products[0], id: index + 8, name: 'Fixture instance ' + (index + 1) }))
                state.tickets = Array.from({ length: stress ? 3 : 1 }, (_, index) => ({ ...state.tickets[0], id: index + 7, ticket_num: index + 1 }))
                state.aboutUs.tips2 = stress ? '<p>https://support.example.test/verylongunbrokenconfigurationvaluewithmanycharactersandadditionalinformation</p>' : '<p>Fixture service hours</p>'
                state.aboutUs.commitment = stress ? 'Configured service terms remain readable when the contact card becomes narrow.' : 'Fixture service commitment'
                await window.home.$nextTick()
            }, stress)
            await settled()
            const geometry = await page.evaluate(() => {
                const issues = []
                const overflow = selector => [...document.querySelectorAll(selector)].some(node => node.scrollWidth > node.clientWidth + 1)
                if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('page-overflow')
                if (overflow('.hp-contact-content,.hp-contact-text')) issues.push('contact-overflow')
                if (overflow('.hp-profile-grid dd,.hp-profile-name>strong')) issues.push('profile-overflow')
                if (overflow('.hp-balance-row,.hp-balance-value')) issues.push('balance-overflow')
                const productBody = document.querySelector('.hp-products .arco-table-body') || document.querySelector('.hp-products tbody')
                const productRows = [...productBody.querySelectorAll('tr')].filter(node => node.getBoundingClientRect().height > 0)
                const rowHeight = productRows.reduce((total, node) => total + node.getBoundingClientRect().height, 0)
                if (productRows.length === 1 && productBody.clientHeight - rowHeight > 20) issues.push('sparse-product-table-empty-space')
                productBody.scrollTop = productBody.scrollHeight
                if (productRows.at(-1).getBoundingClientRect().bottom > productBody.getBoundingClientRect().bottom + 1) issues.push('product-last-row-unreachable')
                productBody.scrollTop = 0
                const ticketList = document.querySelector('.hp-ticket-list')
                ticketList.scrollTop = ticketList.scrollHeight
                if (ticketList.lastElementChild.getBoundingClientRect().bottom > ticketList.getBoundingClientRect().bottom + 1) issues.push('ticket-last-row-unreachable')
                ticketList.scrollTop = 0
                const security = document.querySelector('.hp-security')
                security.scrollTop = security.scrollHeight
                if (document.querySelector('.hp-security-guide').getBoundingClientRect().bottom > security.getBoundingClientRect().bottom + 1) issues.push('security-guide-unreachable')
                if (security.scrollWidth > security.clientWidth + 1) issues.push('security-horizontal-overflow')
                security.scrollTop = 0
                const extra = document.querySelector('.hp-news-more').getBoundingClientRect()
                const newsClip = document.querySelector('.hp-news .arco-tabs-nav-tab').getBoundingClientRect()
                for (const tab of document.querySelectorAll('.hp-news .arco-tabs-tab')) {
                    const rect = tab.getBoundingClientRect()
                    const left = Math.max(rect.left, newsClip.left), right = Math.min(rect.right, newsClip.right)
                    if (right > left && Math.min(right, extra.right) - Math.max(left, extra.left) > 1 && Math.min(rect.bottom, extra.bottom) - Math.max(rect.top, extra.top) > 1) issues.push('news-tab-overlap')
                }
                if (overflow('.hp-news .arco-tabs-nav')) issues.push('news-nav-overflow')
                const numbers = [...document.querySelectorAll('.hp-balance-value,.hp-security-score,.hp-voucher-tile strong')].map(node => parseFloat(getComputedStyle(node).fontSize))
                if (numbers.some(size => size > 30)) issues.push('oversized-numbers')
                const titleSizes = [...document.querySelectorAll('.hp-card h2')].map(node => parseFloat(getComputedStyle(node).fontSize))
                if (titleSizes.some(size => size > 16)) issues.push('oversized-heading')
                const height = selector => Math.round(document.querySelector(selector).getBoundingClientRect().height)
                const dimensions = { products: height('.hp-products'), productBody: Math.round(productBody.getBoundingClientRect().height), productRows: productRows.length, security: height('.hp-security'), tickets: height('.hp-tickets'), contact: height('.hp-contact'), referral: height('.hp-referral'), topUp: height('.hp-balance-row>.arco-btn'), financeTile: height('.hp-finance-metrics>*') }
                return { numbers, dimensions, issues }
            })
            layouts.push({ width, stress, ...geometry })
            if (!stress || width === 360 || width === 1024) await page.screenshot({ path: path.join(output, `home-layout-${width}${stress ? '-long' : ''}.png`), fullPage: true })
        }
    }
    fs.writeFileSync(path.join(output, 'home-layout-results.json'), JSON.stringify(layouts, null, 2))
    for (const { width, dimensions } of layouts) assert.equal(dimensions.security, dimensions.tickets, `Security and tickets card heights at ${width}px`)
    assert.deepEqual(layouts.filter(row => row.issues.length), [])
    checks.push('six viewport widths with long account values preserve compact text, reachable security content, contact layout and news tab hit targets')
    const securityMeters = []
    const grades = { 'zh-CN':['极低','中等','安全'], 'en-US':['Low','Medium','Secure'], 'zh-HK':['極低','中等','安全'] }
    for (const width of [1440, 360]) for (const language of ['zh-CN', 'en-US', 'zh-HK']) for (const theme of ['light', 'dark']) for (const reduced of [false, true]) {
        await page.setViewport({ width, height: 1000 })
        await page.emulateMediaFeatures([{ name:'prefers-reduced-motion',value:reduced ? 'reduce' : 'no-preference' }])
        await page.evaluate(async ({ language,theme }) => { const {default:i18n}=await import('/src/i18n/index.js');i18n.global.locale.value=language;window.setTheme(theme);await window.home.$nextTick() }, { language,theme })
        for (const score of [0, 35, 60, 100]) {
            await page.evaluate(async score => {
                const state=window.home.$.setupState
                Object.assign(state.account,{credit:score ? '1.00' : '0',email:score ? 'fixture@example.test' : '',phone:score >= 60 ? '13800000000' : ''})
                state.certification={is_certification:score === 100 ? 1 : 0,person:{},company:{}}
                await window.home.$nextTick()
            },score)
            await settled()
            const sample = await page.$eval('.hp-security', card => {
                const meter=card.querySelector('.hp-security-meter'),svg=meter.querySelector('.hp-gauge'),score=meter.querySelector('.hp-security-score'),level=meter.querySelector('.hp-security-level'),fill=meter.querySelector('.hp-gauge-progress'),track=meter.querySelector('.hp-gauge-track')
                const rect=node=>{const {left,top,right,bottom,width,height}=node.getBoundingClientRect();return{left,top,right,bottom,width,height}}
                const inside=(inner,outer)=>inner.left>=outer.left-1&&inner.right<=outer.right+1&&inner.top>=outer.top-1&&inner.bottom<=outer.bottom+1
                const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
                const meterRect=rect(meter),scoreRect=rect(score),levelRect=rect(level),ticks=[...svg.querySelectorAll('text')].map(node=>({text:node.textContent.trim(),...rect(node)}))
                const rgb=value=>value.match(/[\d.]+/g).slice(0,3).map(Number).map(channel=>{const c=channel/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4})
                const luminance=value=>rgb(value).reduce((sum,c,index)=>sum+c*[.2126,.7152,.0722][index],0)
                const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
                const background=getComputedStyle(card).backgroundColor,progress=getComputedStyle(fill)
                return {
                    score:score.textContent,label:level.textContent.trim(),role:meter.getAttribute('role'),min:meter.getAttribute('aria-valuemin'),max:meter.getAttribute('aria-valuemax'),now:meter.getAttribute('aria-valuenow'),accessible:meter.getAttribute('aria-valuetext'),
                    meter:meterRect,chart:rect(svg),cardHeight:rect(card).height,centered:Math.abs((scoreRect.left+scoreRect.right-meterRect.left-meterRect.right)/2)<=1,
                    scoreInside:inside(scoreRect,meterRect),levelInside:inside(levelRect,meterRect),ticksInside:ticks.every(tick=>inside(tick,meterRect)),overlap:ticks.some(tick=>overlap(tick,scoreRect)||overlap(tick,levelRect))||overlap(scoreRect,levelRect),
                    ticks:ticks.map(tick=>tick.text),dash:parseFloat(fill.getAttribute('stroke-dasharray')),offset:parseFloat(progress.strokeDashoffset),scoreFont:parseFloat(getComputedStyle(score).fontSize),levelFont:parseFloat(getComputedStyle(level).fontSize),
                    scoreContrast:contrast(getComputedStyle(score).color,background),levelContrast:contrast(getComputedStyle(level).color,background),track:getComputedStyle(track).stroke,
                    transition:progress.transitionDuration,guide:card.querySelector('.hp-security-guide').textContent,overflow:card.scrollWidth>card.clientWidth+1,theme:document.documentElement.dataset.theme,arcoTheme:document.body.getAttribute('arco-theme'),
                }
            })
            const expectedGrade=grades[language][score>=80?2:score>=40?1:0],context=JSON.stringify({width,language,theme,reduced,score})
            assert.equal(sample.score,String(score),context);assert.equal(sample.label,expectedGrade,context)
            assert.equal(sample.role,'meter');assert.equal(sample.min,'0');assert.equal(sample.max,'100');assert.equal(sample.now,String(score));assert.ok(sample.accessible.includes(String(score))&&sample.accessible.includes(expectedGrade))
            assert.deepEqual(sample.ticks,['0','100']);assert.ok(sample.centered&&sample.scoreInside&&sample.levelInside&&sample.ticksInside&&!sample.overlap,context+' score/level/ticks geometry')
            assert.ok(sample.meter.width<=160.5&&sample.meter.height<=92.5&&sample.chart.width<=160.5&&sample.chart.height<=92.5,context+' compact meter dimensions')
            assert.equal(sample.scoreFont,28);assert.equal(sample.levelFont,12);assert.ok(sample.scoreContrast>=4.5&&sample.levelContrast>=4.5,context+' readable text')
            assert.ok(Math.abs(sample.dash-Math.PI*68)<.02&&Math.abs(sample.offset-Math.PI*68*(1-score/100))<.02,context+' score arc ratio')
            assert.ok(!sample.overflow&&!/0[–-]39|40[–-]79/.test(sample.guide));assert.equal(sample.theme,theme);assert.equal(sample.arcoTheme,theme)
            if(reduced)assert.ok(sample.transition.split(',').every(value=>parseFloat(value)===0),context+' reduced motion')
            securityMeters.push({width,language,theme,reduced,...sample})
            if(score===60&&!reduced)await(await page.$('.hp-security')).screenshot({path:path.join(output,`home-security-${width}-${language}-${theme}.png`)})
        }
        const help=await page.$('.hp-security-help');assert.ok(await help.evaluate(node=>Boolean(node.getAttribute('aria-label'))));await help.focus();await page.keyboard.press('Enter')
        await page.waitForFunction(()=>[...document.querySelectorAll('.arco-popover-content')].some(node=>node.getClientRects().length&&/0[–-]39/.test(node.textContent)&&/40[–-]79/.test(node.textContent)&&/80[–-]100/.test(node.textContent)))
        await page.keyboard.press('Enter');await page.mouse.move(0,0)
    }
    fs.writeFileSync(path.join(output,'home-security-results.json'),JSON.stringify(securityMeters,null,2))
    await page.evaluate(async account=>{Object.assign(window.home.$.setupState.account,account);window.home.$.setupState.certification={is_certification:0,person:{},company:{}};window.setTheme('light');await window.home.$nextTick()},account)
    checks.push('security meter preserves 0/35/60/100 scores and grades, centered readable values and non-overlapping endpoint ticks within compact dimensions across three languages, light/dark, 1440/360px and reduced motion; keyboard help exposes thresholds')
    const motions = []
    for (const width of [1440, 390]) for (const language of ['zh-CN', 'en-US', 'zh-HK']) for (const theme of ['light', 'dark']) for (const reduced of [false, true]) {
        await page.setViewport({ width, height: 1000 })
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }])
        await page.mouse.move(0, 0)
        await page.evaluate(async ({language,theme}) => {
            const { default: i18n } = await import('/src/i18n/index.js')
            i18n.global.locale.value = language
            window.setTheme(theme)
            window.home.$.setupState.newsTab = 'news'
            await window.home.$nextTick()
        }, {language,theme})
        await settled()
        const context=JSON.stringify({width,language,theme,reduced}),initialTabs=await homeTextTabs(context+' initial')
        const tabs=await page.$$('.hp-news .arco-tabs-tab')
        await tabs[1].hover();await settled()
        const tabHover = await tabs[1].evaluate(node=>[node,node.querySelector('.arco-tabs-tab-title')].map(target=>({background:getComputedStyle(target).backgroundColor,transition:getComputedStyle(target).transitionProperty})))
        assert.ok(tabHover.every(tab=>tab.background==='rgba(0, 0, 0, 0)'&&!tab.transition.includes('background')),context+' tabs have no hover fill or background transition')
        await tabs[1].click();await settled()
        assert.equal(await page.evaluate(()=>window.home.$.setupState.newsTab),'notices')
        const clickedTabs=await homeTextTabs(context+' click')
        await tabs[0].focus();await page.keyboard.press('Enter');await settled()
        assert.equal(await page.evaluate(()=>window.home.$.setupState.newsTab),'news')
        await homeTextTabs(context+' keyboard news')
        await page.keyboard.press('Tab')
        assert.equal(await tabs[1].evaluate(node=>document.activeElement===node),true)
        await page.keyboard.press('Enter');await settled()
        assert.equal(await page.evaluate(()=>window.home.$.setupState.newsTab),'notices')
        const keyboardTabs=await homeTextTabs(context+' keyboard notices')
        const hoverDuration=await page.$eval('.hp-recent>a',node=>getComputedStyle(node).transitionDuration)
        if(reduced)assert.equal(hoverDuration,'0s')
        else assert.match(hoverDuration,/0\.3s/)
        motions.push({width,language,theme,reduced,links:initialTabs.links,initialTabs,clickedTabs,keyboardTabs,keyboard:true,noSlider:true})
        if(!reduced&&language==='zh-CN')await(await page.$('.hp-news')).screenshot({path:path.join(output,`home-text-tabs-${width}-${theme}.png`)})
    }
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await page.mouse.move(0, 0); await settled()
    const hoverStart = await page.$eval('.hp-recent>a', node => getComputedStyle(node).backgroundColor)
    await page.hover('.hp-recent>a'); await settled()
    assert.notEqual(await page.$eval('.hp-recent>a', node => getComputedStyle(node).backgroundColor), hoverStart)
    await page.evaluate(async()=>{
        window.setTheme('light')
        window.home.$.setupState.newsTab = 'news'
        await window.home.$nextTick()
    })
    const newsLink = '.hp-news-list a[href="/news/7.html"]'
    await page.waitForSelector(newsLink,{visible:true})
    await page.hover(newsLink);await settled()
    const newsHover = await page.$eval(newsLink,node=>({background:getComputedStyle(node).backgroundColor,duration:getComputedStyle(node).transitionDuration,filter:getComputedStyle(node).filter}))
    assert.equal(newsHover.background,'rgb(248, 249, 252)')
    assert.equal(newsHover.filter,'none')
    assert.match(newsHover.duration,/0\.15s/)
    await(await page.$('.hp-news')).screenshot({path:path.join(output,'home-news-hover.png')})
    assert.match(await page.$eval('.hp-finance-stats>a', node => getComputedStyle(node).transitionDuration), /0\.15s/)
    fs.writeFileSync(path.join(output, 'home-motion-results.json'), JSON.stringify(motions, null, 2))
    checks.push('Home text tabs show 16px bold blue selected labels with a static 3px blue line and no unselected line, grey track or moving slider; both view-all links stay at the far right through click/keyboard switching across three languages, desktop/mobile, light/dark and reduced motion; other hover timings remain unchanged')

    await page.setViewport({ width: 1440, height: 1000 })
    for (const homeTheme of ['1', undefined]) {
        reset({ homeTheme }); await open()
        assert.equal(await page.$('.hezi-home-layout'), null)
        assert.ok(await page.$('.hp-profile'))
        assert.equal(calls('/client/host').length, 1)
        assert.equal(calls('/index/host').length, 0)
    }
    checks.push('the development URL previews theme 1 without server metadata and theme 2 is still the default')

    reset({ homeTheme: '0', account: { ...account, credit: '8112.04', consume: '1600.00' } }); await open()
    assert.equal(await page.$('.hp-profile'), null)
    assert.match(await page.$eval('.hezi-home-profile', node => node.textContent), /Fixture account.*192\.0\.2\.50/s)
    assert.ok(await page.$('.hezi-home-verification-banner'))
    assert.match(await page.$eval('.hezi-home-profile', node => getComputedStyle(node).backgroundImage), /banner-pcc\.webp/)
    assert.equal(await page.$eval('.hezi-home-profile-avatar', node => getComputedStyle(node).borderRadius), '50%')
    assert.ok(await page.$eval('.hezi-blue-card', node => parseFloat(getComputedStyle(node).borderRadius) > 0))
    assert.equal(await page.$$eval('.hezi-count-card', cards => cards.filter(card => {
        const style = getComputedStyle(card)
        return style.backgroundColor === 'rgb(255, 255, 255)' && style.backgroundImage === 'none' && getComputedStyle(card, '::after').content === 'none'
    }).length), 4)
    assert.match(await page.$eval('.hezi-latest', node => getComputedStyle(node).backgroundImage), /radial-gradient/)
    assert.match(await page.$eval('.hezi-home-verification-banner', node => getComputedStyle(node).backgroundImage), /59, 130, 246.*29, 78, 216/)
    assert.match(await page.$eval('.hezi-blue-card', node => getComputedStyle(node).backgroundImage), /45, 95, 254.*76, 125, 255/)
    assert.equal(await page.$eval('.hezi-home-contact-label', node => getComputedStyle(node).backgroundColor), 'rgb(50, 111, 213)')
    assert.match(await page.$eval('.hezi-wallet', node => node.textContent), /8112\.04/)
    assert.equal(await page.$eval('.hezi-vip-level', node => node.alt), 'V6')
    assert.deepEqual(await page.$$eval('.hezi-count-value strong', nodes => nodes.map(node => node.textContent.trim())), ['1', '3', '11', '14'])
    assert.deepEqual(await productIds('.hezi-home-products tbody a'), [8])
    assert.match(await page.$eval('.hezi-home-products tbody', node => node.textContent), /192\.0\.2\.1/)
    assert.match(await page.$eval('.hezi-home-contact', node => node.textContent), /Fixture service commitment/)
    assert.equal(calls('/index/host').length, 1)
    assert.equal(calls('/index/host')[0].params.limit, '10')
    assert.equal(calls('/client/host').length, 0)
    assert.equal(calls('/ticket/statistic').length, 1)
    assert.equal(calls('/huixin/getVipLevel').length, 1)
    assert.equal(calls('/voucher').length, 1)
    assert.equal(calls('/voucher/mine').length, 0)
    assert.ok(await page.$('.hezi-home-content a[href*="tab=vouchers"]'))
    assert.ok(await page.$('.hezi-home-content a[href*="view=ticketDetail&id=7"]'))
    assert.match(await page.$eval('.hezi-home-content', node => node.textContent), /Fixture \/news\/index 1/)
    await page.click('.hezi-credit-title button')
    await page.waitForSelector('.client-balance-reminder input', { visible: true })
    await click('取消', '.client-balance-reminder')
    await page.waitForSelector('.client-balance-reminder', { hidden: true })
    await click('充值', '.hezi-home-content')
    await page.waitForSelector('.finance-recharge-dialog', { visible: true })
    await click('取消', '.finance-recharge-dialog')
    await page.waitForSelector('.finance-recharge-dialog', { hidden: true })
    await page.click('.client-home-referral button')
    await page.waitForSelector('.hp-referral-modal', { visible: true })
    await click('开通', '.hp-referral-modal')
    await page.waitForFunction(() => document.querySelector('.client-home-referral')?.textContent.includes('referral.example.test/recommend/fixture'))
    assert.equal(calls('/recommend/promoter', 'POST').length, 1)
    assert.equal(await page.$eval('.hezi-home-referral-reward', node => getComputedStyle(node).color), 'rgb(255, 255, 255)')
    assert.match(await page.$eval('.hezi-home-referral-reward', node => getComputedStyle(node).backgroundImage), /225, 58, 58.*211, 67, 67/)
    await page.screenshot({ path: path.join(output, 'home-hezi-desktop.png'), fullPage: true })
    await page.evaluate(() => window.setTheme('dark'))
    await settled()
    await checkDarkDetails()
    await page.screenshot({ path: path.join(output, 'home-hezi-desktop-dark.png'), fullPage: true })
    await page.evaluate(() => window.setTheme('light'))
    await settled()
    assert.ok(await page.$$eval('.hezi-home-card', cards => cards.every(card => getComputedStyle(card).backgroundColor === 'rgb(255, 255, 255)')))
    checks.push('Hezi product, contact, referral and reward cards follow the desktop theme and restore light backgrounds')
    checks.push('theme 1 uses white statistics cards with the original banner, news, contact and referral palette and the Hezi endpoints')

    reset({ homeTheme: '0', failures: new Set(['/recommend/promoter']), availableVouchers: [{ id: 3, is_get: 1 }] }); await open()
    assert.equal(await page.$('.client-home-referral'), null)
    assert.equal(await page.$('.hp-load-note'), null)
    assert.equal(await page.$('.hezi-home-content a[href*="tab=vouchers"]'), null)
    await page.setViewport({ width: 390, height: 844 })
    reset({ homeTheme: '0', addons: [], products: [] }); await open('en-US')
    assert.equal(await page.$('.client-home-referral,.hp-load-note,.hezi-home-details.has-referral'), null)
    assert.equal(calls('/recommend/promoter').length, 0)
    assert.ok(await page.$('.hezi-home-products-empty'))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true)
    checks.push('Hezi mobile stays within the viewport and hides unavailable referral and coupons')

    reset({
        homeTheme: '0', addons: [...allAddons, 'MpWeixinNotice'],
        account: { ...account, username: 'Fixture account with a long name '.repeat(3), email: `${'long-email-'.repeat(6)}@example.test` },
        products: [{ ...product, product_name: 'An instance with a long product name '.repeat(3), ip: '2001:db8:abcd:0012:3456:7890:abcd:0012', client_notes: 'A long note with details '.repeat(6) }],
        promoter: { permission: 1, url: `https://referral.example.test/${'fixture-'.repeat(12)}`, withdrawable_amount: '12.34', pending_amount: '5.00' },
    }); await open('en-US')
    for (const width of [320, 375, 390, 457, 768, 1024, 1181, 1440]) {
        await page.setViewport({ width, height: width === 768 ? 480 : 844 })
        await page.$eval('#app', (app, desktop) => { app.style.marginInlineStart = desktop ? '220px' : '' }, width >= 1181)
        const layout = await page.evaluate(() => {
            const shown = selector => Boolean(document.querySelector(selector)?.getClientRects().length)
            return {
                overflow: document.documentElement.scrollWidth > innerWidth + 1,
                cards: shown('.hezi-home-product-list'), table: shown('.hezi-home-products table'),
                qrButton: document.querySelector('.hezi-home .hp-wechat').getBoundingClientRect().height,
            }
        })
        assert.equal(layout.overflow, false, `Theme 1 fits at ${width}px`)
        assert.equal(layout.cards, width < 768)
        assert.equal(layout.table, width >= 768)
        assert.ok(layout.qrButton >= 44)
    }
    await page.$eval('#app', app => { app.style.marginInlineStart = '' })
    await page.setViewport({ width: 390, height: 844 })
    assert.deepEqual(await productIds('.hezi-home-product-list > li a'), [8])
    assert.match(await page.$eval('.hezi-home-product-list', node => node.textContent), /2001:db8:abcd.*A long note/s)
    await page.click('.hezi-home .hp-wechat')
    await page.waitForSelector('.hp-wechat-content>img', { visible: true })
    assert.equal(calls('/mp_weixin_notice/qrcode').length, 1)
    await page.click('.hezi-home .hp-wechat')
    await page.waitForSelector('.hp-wechat-content', { hidden: true })
    await page.screenshot({ path: path.join(output, 'home-hezi-mobile.png'), fullPage: true })
    await page.evaluate(() => { window.setTheme('dark'); window.scrollTo(0, 0) })
    await settled()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true)
    assert.equal(await page.$eval('.hezi-count-card', node => getComputedStyle(node).backgroundColor), 'rgb(29, 40, 58)')
    await checkDarkDetails()
    assert.equal(await page.$eval('.hezi-count-card', node => getComputedStyle(node, '::after').content), '""')
    assert.equal(await page.$eval('.hezi-home-profile', node => getComputedStyle(node).backgroundImage), 'none')
    assert.match(await page.$eval('.hezi-home-profile-user', node => getComputedStyle(node).backgroundImage), /banner-pcc\.webp/)
    await page.screenshot({ path: path.join(output, 'home-hezi-mobile-dark.png'), fullPage: true })
    checks.push('theme 1 fits 320–1440px with long data and sidebar space on desktop, readable product cards and a tap-to-open QR code')

    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await page.setViewport({ width: 2269, height: 1850 })
    reset({
        homeTheme: '0', availableVouchers: [],
        account: { ...account, username: '示例用户', credit: '8112.04', consume: '1600.00', host_active_num: 12, host_num: 20, unpaid_order: 15 },
        products: ['商标注册', '魔方云自定义', 'DCIM自定义'].map((name, index) => ({ ...product, id: 8 + index, product_name: `${name}-示例`, due_time: 1675495920 + index * 86400, ip: index === 2 ? '192.0.2.1' : '', client_notes: ['--', '服务器备注', '测试备注'][index] })),
        tickets: [{ id: 7, ticket_num: 1000001, title: '示例', status: '待接单', color: '#679100', post_time: 1738454400 }],
        news: [{ id: 7, title: '示例', type: '新闻公告', create_time: 1736726400 }, { id: 8, title: '第二条动态', type: '新闻公告', create_time: 1736812800 }],
        contact: { introduce: '售后二维码', tips1: '全天候为您提供专业的技术支持和服务咨询', tips2: '扫描二维码，即刻获得专业的售后服务支持', tips3: '快速响应您的需求，提供高效的解决方案', commitment: '我们为您提供及时、专业的技术支持。' },
        promoter: { permission: 1, url: 'https://referral.example.test/recommend/fixture', withdrawable_amount: '0.00', pending_amount: '0.00' },
    }); await open()
    await page.evaluate(() => { document.getElementById('app').style.padding = '0' })
    const proportions = await page.evaluate(() => {
        const rect = selector => {
            const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect()
            return { x, y, width, height }
        }
        const fontSize = selector => parseFloat(getComputedStyle(document.querySelector(selector)).fontSize)
        return {
            hero: rect('.hezi-home-profile'), wallet: rect('.hezi-wallet'), updates: rect('.hezi-latest'),
            counts: rect('.hezi-count-cards'), products: rect('.hezi-home-products'), referral: rect('.hezi-home-referral'), contact: rect('.hezi-home-contact'),
            fonts: {
                account: fontSize('.hezi-home-profile-fields dd'),
                shortcut: fontSize('.hezi-account-shortcuts h2'),
                statistic: fontSize('.hezi-count-value strong'),
                product: fontSize('.hezi-home-product-table td'),
            },
            enters: [...document.querySelectorAll('.hezi-home-enter')].map(node => getComputedStyle(node).animationName),
        }
    })
    assert.ok(Math.abs(proportions.wallet.x - 50) <= 2)
    assert.ok(Math.abs(proportions.updates.width / proportions.wallet.width - 1.5) <= .04)
    assert.ok(Math.abs(proportions.products.width / proportions.referral.width - 1.92) <= .12)
    assert.ok(proportions.hero.y < proportions.wallet.y && proportions.wallet.y < proportions.counts.y && proportions.counts.y < proportions.products.y)
    assert.ok(Math.abs(proportions.wallet.y - 353) <= 4)
    assert.ok(Math.abs(proportions.wallet.height - 248) <= 4)
    assert.ok(Math.abs(proportions.counts.y - (proportions.wallet.y + proportions.wallet.height) - 24) <= 2)
    assert.ok(Math.abs(proportions.counts.height - 246) <= 4)
    assert.ok(Math.abs(proportions.products.height - 367) <= 5)
    assert.ok(Math.abs(proportions.contact.height - 440) <= 5)
    assert.ok(Math.abs(proportions.fonts.account - 16.8) < .5)
    assert.ok(Math.abs(proportions.fonts.shortcut - 22.9) < .5)
    assert.ok(Math.abs(proportions.fonts.statistic - 31.4) < .5)
    assert.ok(Math.abs(proportions.fonts.product - 18.3) < .5)
    assert.ok(proportions.enters.length === 3 && proportions.enters.every(name => name.startsWith('hezi-home-arrive')))
    await (await page.$('.hezi-home-layout')).screenshot({ path: path.join(output, 'home-hezi-shorter-cards.png') })
    fs.writeFileSync(path.join(output, 'home-hezi-shorter-cards-geometry.json'), JSON.stringify(proportions, null, 2))
    const indicators = await page.$$('.hezi-news-indicator')
    assert.equal(indicators.length, 2)
    assert.equal(await page.$eval('.hezi-news-article', node => new URL(node.href).pathname), '/news/7.html')
    await indicators[1].click()
    await page.waitForFunction(() => document.querySelector('.hezi-news-article[href="/news/8.html"]'))
    await settled()
    assert.equal(await indicators[1].evaluate(node => node.getAttribute('aria-current')), 'true')
    await indicators[1].focus()
    await page.keyboard.press('ArrowUp')
    await page.waitForFunction(() => document.querySelector('.hezi-news-article[href="/news/7.html"]'))
    await settled()
    assert.equal(await indicators[0].evaluate(node => node.getAttribute('aria-current')), 'true')
    const stat = '.hezi-count-cards a.hezi-count-card'
    await page.hover(stat)
    await page.waitForFunction(selector => getComputedStyle(document.querySelector(selector)).transform !== 'none', {}, stat)
    await settled()
    await page.mouse.move(0, 0)
    await page.waitForFunction(selector => getComputedStyle(document.querySelector(selector)).transform === 'none', {}, stat)
    const productRow = '.hezi-home-product-table tbody tr'
    const rowBackground = await page.$eval(productRow, row => getComputedStyle(row).backgroundColor)
    await page.hover(productRow)
    await settled()
    assert.notEqual(await page.$eval(productRow, row => getComputedStyle(row).backgroundColor), rowBackground)
    const copyButton = '.hezi-home-referral-url button'
    await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.testCopiedReferral = value } } })
    })
    await page.click(copyButton)
    await page.waitForFunction(selector => document.querySelector(selector)?.textContent.includes('已复制'), {}, copyButton)
    assert.equal(await page.evaluate(() => window.testCopiedReferral), fixture.promoter.url)
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    assert.ok(await page.$$eval('.hezi-home-enter', nodes => nodes.every(node => getComputedStyle(node).animationName === 'none')))
    await page.hover(stat)
    assert.equal(await page.$eval(stat, node => getComputedStyle(node).transform), 'none')
    checks.push('theme 1 uses shorter desktop cards with the same spacing and type, supports pointer and keyboard news navigation, confirms referral copying and respects reduced motion')

    const phoneReferenceWidth = 513
    await page.setViewport({ width: phoneReferenceWidth, height: 900, isMobile: true, hasTouch: true })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await open()
    await page.$eval('#app', app => {
        app.classList.add('client-content')
        app.style.padding = 'var(--client-content-default-padding)'
    })
    const phone = await page.evaluate(() => {
        const box = node => node.getBoundingClientRect().toJSON()
        const rect = selector => box(document.querySelector(selector))
        const boxes = selector => [...document.querySelectorAll(selector)].map(box)
        return {
            viewport: document.documentElement.scrollWidth,
            layout: rect('.hezi-home-layout'),
            banner: rect('.hezi-home-verification-banner'),
            certification: rect('.hezi-home-verification-banner a'),
            profile: rect('.hezi-home-profile-user'), avatar: rect('.hezi-home-profile-avatar'),
            name: rect('.hezi-home-profile-name'), fields: rect('.hezi-home-profile-fields'),
            emailValue: rect('.hezi-home-profile-email dd span'), emailAction: rect('.hezi-home-profile-email dd a'),
            profileActions: boxes('.hezi-home-profile-fields :is(a, button)'),
            shortcuts: boxes('.hezi-shortcuts > section'),
            updatesTitle: rect('.hezi-latest-heading'), updatesArticle: rect('.hezi-news-article'),
            stats: boxes('.hezi-count-card'),
            products: rect('.hezi-home-product-list'), contact: rect('.hezi-home-contact'),
            contactImage: rect('.hezi-home-contact-image'), referral: rect('.hezi-home-referral'),
            referralLink: rect('.hezi-home-referral-link'), copy: rect('.hezi-home-referral-url button'),
            rewards: boxes('.hezi-home-referral-stats > div'),
            rewardLabel: rect('.hezi-home-referral-stats > div > span'),
        }
    })
    assert.ok(phone.viewport <= phoneReferenceWidth + 1 && phone.layout.right <= phoneReferenceWidth + 1)
    assert.equal(await page.$eval('.hezi-home-profile', node => getComputedStyle(node).backgroundImage), 'none')
    assert.match(await page.$eval('.hezi-home-profile-user', node => getComputedStyle(node).backgroundImage), /banner-pcc\.webp/)
    assert.ok(phone.certification.right <= phone.banner.right && phone.certification.height >= 44)
    assert.ok(Math.abs(phone.banner.x - 18) <= 2)
    assert.ok(Math.abs(phone.banner.top - 21) <= 2 && Math.abs(phone.banner.height - 165) <= 6)
    assert.ok(Math.abs(phone.profile.x - phone.banner.x) <= 1 && Math.abs(phone.profile.right - phone.banner.right) <= 1)
    assert.ok(Math.abs(phone.avatar.x - 44) <= 2 && Math.abs(phone.avatar.width - 92) <= 2)
    assert.ok(Math.abs(phone.name.x - 161) <= 3 && phone.fields.x === phone.name.x)
    assert.ok(Math.abs(phone.avatar.top - phone.profile.top - 27) <= 2)
    assert.ok(Math.abs(phone.emailAction.x - phone.fields.x - 6) <= 1 && phone.emailAction.top >= phone.emailValue.bottom)
    assert.ok(phone.profileActions.length > 0 && phone.profileActions.every(action => action.height >= 44))
    assert.equal(phone.shortcuts.length, 4)
    assert.ok(phone.shortcuts.every((card, i) => card.x === phone.shortcuts[0].x && (!i || card.top > phone.shortcuts[i - 1].bottom)))
    assert.ok(phone.updatesArticle.left >= phone.updatesTitle.right)
    assert.equal(phone.stats.length, 4)
    assert.ok(phone.stats[0].x < phone.stats[1].x && phone.stats[0].y === phone.stats[1].y && phone.stats[0].y < phone.stats[2].y)
    assert.ok(phone.products.height > 0 && phone.products.bottom < phone.contact.top && phone.contact.bottom < phone.referral.top)
    assert.ok(Math.abs(phone.contactImage.x + phone.contactImage.width / 2 - (phone.contact.x + phone.contact.width / 2)) <= 1)
    assert.ok(phone.copy.height >= 44 && phone.copy.x >= phone.referralLink.right - 1 && phone.copy.right <= phone.referral.right)
    assert.equal(phone.rewards.length, 2)
    assert.ok(phone.rewards[0].x < phone.rewards[1].x && phone.rewards[0].y === phone.rewards[1].y)
    assert.ok(phone.rewardLabel.bottom < phone.rewards[0].bottom - phone.rewards[0].width * 61 / 333)
    await page.screenshot({ path: path.join(output, 'home-hezi-phone-layout.png'), fullPage: true })
    await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.testCopiedReferral = value } } })
    })
    await page.tap(copyButton)
    await page.waitForFunction(() => window.testCopiedReferral === document.querySelector('.hezi-home-referral-link').textContent)
    await page.tap('.hezi-news-indicator:nth-child(2)')
    await page.waitForSelector('.hezi-news-article[href="/news/8.html"]')
    checks.push('theme 1 at a real touch viewport fits the mobile reference sections and keeps the news and referral actions tappable')

    assert.deepEqual(failures, [])
    console.log(JSON.stringify({ passed: checks.length, checks, layoutCases:layouts.length, securityMeterCases:securityMeters.length, textTabCases:motions.length, runtimeErrors:failures, output }, null, 2))
} finally { await browser?.close(); await server.close() }
