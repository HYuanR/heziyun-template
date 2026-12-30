import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'
import less from 'less'
import QRCode from 'qrcode'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const darkFile = path.join(root, 'src/views/clientarea/dark.less')
const stylesheet = fs.readFileSync(darkFile, 'utf8')
assert.doesNotMatch(stylesheet, /color-mix\(|filter\s*:|font-size\s*:|border-radius\s*:/)
assert.doesNotMatch(stylesheet, /\.client-(?:header|sidebar)\s*\{/)
await less.render(stylesheet, { filename: darkFile })
const output = path.join(root, '.tmp/clientarea-dark-check')
fs.mkdirSync(output, { recursive: true })
const qr = await QRCode.toDataURL('https://support.example.test/dark-fixture')
const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body class="hezi-clientarea"><div id="app" class="clientarea-app"><div id="content" class="client-content"></div></div><script type="module">
import {createApp} from 'vue';import i18n from '/src/i18n/index.js';import {setTheme,theme} from '/src/theme/index.js';import {useClientareaContext} from '/src/views/clientarea/context.js';import '/node_modules/@arco-design/web-vue/dist/arco.css';import '/src/views/clientarea/styles.less';import '/src/views/clientarea/dark.less';
const params=new URLSearchParams(location.search),view=params.get('case')||'home';const names={home:'HomePage',account:'AccountPage',login:'AuthFlow',regist:'AuthFlow',forget:'AuthFlow',oauth:'AuthFlow',products:'ProductList',product:'ProductDetail',baidu:'ProductBaidu',security:'SecurityPage',rules:'SecurityRules',finance:'FinancePage',order:'OrderDetailPage',agreement:'AgreementPage',news:'NewsViewPage',status:'StatusPage',transfer:'TransferPage',withdrawal:'WithdrawalPage',captcha:'AuthCaptcha',securityDialog:'AuthSecurity'};
const extras={payment:'/src/views/commerce/components/PaymentDialog.vue',recharge:'/src/views/clientarea/pages/finance/RechargeDialog.vue'};const context=useClientareaContext();Object.assign(context,{account:{id:7,username:'Fixture customer',email:'fixture@example.test'},commonData:{currency_prefix:'¥',currency_code:'CNY',recharge_open:1,recharge_money_notice_content:'<p style="color:#000;background-color:#fff">Fixture recharge guidance</p>'},authenticated:true,permissions:'all',permissionsLoaded:true,addonsLoaded:true,addons:[{name:'IdcsmartNews',id:1},{name:'IdcsmartAnnouncement',id:2},{name:'IdcsmartTicket',id:3},{name:'IdcsmartCertification',id:4},{name:'CreditLimit',id:5},{name:'Coin',id:6},{name:'IdcsmartRecommend',id:7},{name:'IdcsmartVoucher',id:8},{name:'IdcsmartWithdraw',id:9}]});
const auth=['login','regist','forget','oauth'].includes(view);if(auth){localStorage.removeItem('jwt');document.querySelector('#app').classList.add('is-auth')}else localStorage.setItem('jwt','fixture-only-jwt');i18n.global.locale.value='en-US';sessionStorage.setItem('viewNewObjData',JSON.stringify({title:'Fixture announcement',content:'<p style="color:#000;background-color:#fff">Fixture rich content</p>'}));setTheme('light');window.setTheme=setTheme;window.theme=theme;
const module=await import(/* @vite-ignore */ extras[view]||('/src/views/clientarea/pages/'+names[view]+'.vue'));const props={view:view==='security'?'security':view,permissions:'all',addons:context.addons,commonData:context.commonData,account:context.account,context,mode:view==='login'?'login':view,visible:true,orderId:7,amount:'25.00'};window.pageVm=createApp(module.default,props).use(i18n).mount('#content');window.context=context;if(view==='captcha')window.pageVm.open().catch(()=>{});if(view==='securityDialog')window.pageVm.open([{value:'operate_password',label:'Operation password'}]).catch(()=>{});window.ready=true;
</script></body></html>`
const server = await createServer({ root, configFile: false, appType: 'custom', cacheDir: path.join(root, '.tmp/clientarea-dark-vite'), plugins: [vue()], resolve: { alias: { '@': path.join(root, 'src') } }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
server.middlewares.use(async (request, response, next) => { if (request.url.startsWith('/__member_dark')) { response.setHeader('Content-Type', 'text/html'); response.end(await server.transformIndexHtml(request.url, html)) } else next() })
await server.listen()
const origin = server.resolvedUrls.local[0]
let browser
const errors = [], requests = [], results = []
const account = { id: 7, username: 'Fixture customer', company: 'Fixture Cloud', email: 'fixture@example.test', phone: '13800000000', phone_code: 86, credit: '128.50', total_credit: '128.50', consume: '500', this_month_consume: '120', host_active_num: 2, host_num: 3, unpaid_order: 1, language: 'en-us', country_id: 1, notice_open: 1, notice_method: 'all', set_operate_password: 1, credit_remind: 1, credit_remind_amount: '10', customfield: { is_sub_account: 0 }, oauth: [] }
const host = { id: 7, name: 'fixture-01', product_name: 'Fixture cloud server', ip: '192.0.2.7', status: 'Active', active_time: 1700000000, due_time: 1900000000, order_id: 7, renew_amount: '25.00', billing_cycle: 'month', client_notes: 'Fixture notes' }
const order = { id: 7, client_name: 'Fixture customer', amount: '25.00', amount_unpaid: '25.00', credit: 0, status: 'Unpaid', type: 'new', create_time: 1700000000, voucher: [], items: [{ id: 1, product_name: 'Fixture server', description: 'Fixture service', amount: '25.00' }] }
const common = { website_name: 'Fixture Cloud', currency_prefix: '¥', register_email: 1, register_phone: 1, login_email_password: 1, login_phone_password: 1, login_phone_verify: 1, first_login_method: 'password', first_password_login_method: 'email', plugin_configuration: {}, recharge_open: 1 }
const cases = [
    ['home','.hp-profile',['.hp-card','.hp-recent>a','.hp-finance-metrics>*','.hp-home .arco-tabs-nav-ink']],
    ['account','.account-section',['.account-page','.account-summary','.account-section','.account-security-item>div','.account-form .arco-input-wrapper']],
    ['login','.client-auth__panel',['.client-auth__panel','.client-auth__language','.client-auth__tabs .client-tabs','.client-auth__panel .arco-input-wrapper']],
    ['regist','.client-auth__panel',['.client-auth__panel','.client-auth__panel .arco-input-wrapper']],
    ['forget','.client-auth__panel',['.client-auth__panel','.client-auth__panel .arco-input-wrapper']],
    ['oauth','.client-auth__panel',['.client-auth__panel','.client-auth__panel .arco-input-wrapper']],
    ['products','.products-page',['.products-page','.arco-table-th']],
    ['product','.original-product-detail',['.product-module-page']],
    ['baidu','.baidu-page',['.baidu-page']],
    ['security','.security-page',['.security-page']],
    ['rules','.rules-page',['.rules-page']],
    ['finance','.finance-panel',['.finance-heading','.finance-panel','.arco-table-th']],
    ['order','.order-document',['.order-document','.arco-table-th']],
    ['agreement','.agreement-content',['.agreement-page']],
    ['news','.client-news-preview__content',['.client-news-preview']],
    ['status','.client-status',['.client-status']],
    ['transfer','.destination',['.transfer-page','.destination']],
    ['withdrawal','.withdrawal-page',['.withdrawal-page .arco-card']],
    ['payment','.payment-method',['.arco-modal','.payment-method']],
    ['recharge','.finance-recharge-dialog',['.arco-modal','.recharge-notice']],
    ['captcha','.auth-captcha-image',['.arco-modal','.auth-captcha-image']],
    ['securityDialog','.auth-security-code',['.arco-modal']],
]
try {
    const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', error => errors.push(error.message))
    await page.setRequestInterception(true)
    page.on('request', async request => {
        const url = new URL(request.url())
        if (url.pathname.startsWith('/console/v1/')) {
            const endpoint = url.pathname.replace('/console/v1', '')
            requests.push({ endpoint, method: request.method() })
            const reply = data => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 200, data }) })
            if (request.method() !== 'GET') { errors.push('Unexpected mutation: ' + endpoint); return reply({}) }
            if (endpoint === '/common') return reply(common)
            if (endpoint === '/account' || endpoint === '/index') return reply({ account })
            if (endpoint === '/country') return reply({ list: [{ id: 1, name: 'China', name_zh: '中国', phone_code: 86 }] })
            if (endpoint === '/heziplus/productdetail') return request.respond({contentType:'text/html', body:'<main class="product_detail">Default detail</main>'})
            if (['/index/host','/client/host','/home/host','/host'].includes(endpoint)) return reply({ list: [host], count: 1 })
            if (endpoint === '/order/7') return reply({ order, self_defined_field: [] })
            if (endpoint === '/order') return reply({ list: [order], count: 1 })
            if (endpoint === '/gateway') return reply({ list: [{ name: 'WxPay', title: 'Fixture wallet' }, { name: 'UserCustom', title: 'Bank transfer' }] })
            if (endpoint === '/credit_limit') return reply({ credit_limit: { status: 'Active', remaining_amount: '1000.00', credit_limit: '2000.00' } })
            if (endpoint === '/coin/client/coupon') return reply({ name: 'Fixture credits', leave_amount: '15.00' })
            if (endpoint === '/certification/info') return reply({ certification_open: 1, certification_company_open: 1, is_certification: 0, company: {}, person: {} })
            if (endpoint === '/recommend/promoter') return reply({ promoter: { permission: 1, url: 'https://referral.example.test/fixture', withdrawable_amount: '12.50', pending_amount: '5.00' } })
            if (endpoint === '/huixin/getMy') return reply({ img: qr, introduce: 'Fixture support', tips1: '<span style="color:#000;background-color:#fff">Configured service guidance</span>', commitment: 'Fixture service commitment' })
            if (endpoint === '/huixin/getGroup') return request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, data: { login_tit: '<p style="color:#000">Fixture cloud services</p>', login_tips: '<p style="color:#000;background-color:#fff">Fixture account services</p>', login_urlname: 'Learn more', login_url: '/about.html', copyright: '<p>Fixture Cloud</p>' } }) })
            if (endpoint === '/news/index' || endpoint === '/announcement') return reply({ list: [{ id: 1, title: 'Fixture service update', create_time: 1700000000 }] })
            if (endpoint === '/ticket') return reply({ list: [{ id: 1, title: 'Fixture support ticket', status: 'Open' }] })
            if (endpoint === '/help/7') return reply({ help: { title: 'Fixture agreement', content: '<p style="color:#000;background-color:#fff">Fixture agreement content</p>', create_time: 1700000000 } })
            if (endpoint === '/log') return reply({ list: [{ id: 1, description: 'Fixture activity', ip: '192.0.2.7', create_time: 1700000000 }] })
            if (endpoint === '/withdraw/rule/credit') return reply({ status: 1, method: [] })
            if (endpoint === '/captcha') return reply({ html: '<img id="captcha-img" src="' + qr + '"><script>var tokenTag="fixture-token"; /* /captcha/tp_captcha/index/verify */</script>' })
            return reply({ list: [], count: 0 })
        }
        if (url.origin !== new URL(origin).origin && !request.url().startsWith('data:')) return request.abort()
        return request.continue()
    })
    await page.setViewport({ width: 1440, height: 1000 })
    async function paint() { await page.evaluate(() => window.pageVm.$nextTick()); await page.waitForFunction(() => !document.getAnimations().some(animation => animation.playState === 'running')) }
    async function dark() { await page.evaluate(() => window.setTheme('dark')); await paint() }
    for (const [view, marker, surfaces] of cases) {
        await page.goto(`${origin}__member_dark?case=${view}&view=${view}&id=7&target=${encodeURIComponent('/clientarea.html?view=home')}`, { waitUntil: 'networkidle0' })
        await page.waitForSelector(marker)
        await paint()
        const before = await page.$eval(marker, node => { const rect = node.getBoundingClientRect(); return { width: rect.width, height: rect.height } })
        await dark()
        const sample = await page.evaluate(({ marker, surfaces }) => {
            const brightness = color => { const values = color.match(/[\d.]+/g)?.slice(0, 3).map(Number) || [0,0,0]; return values.reduce((sum, value) => sum + value, 0) / 3 }
            const rect = document.querySelector(marker).getBoundingClientRect()
            const bright = surfaces.flatMap(selector => [...document.querySelectorAll(selector)].filter(node => node.getBoundingClientRect().width > 0 && getComputedStyle(node).backgroundColor !== 'rgba(0, 0, 0, 0)' && brightness(getComputedStyle(node).backgroundColor) > 100).map(node => ({ selector, background: getComputedStyle(node).backgroundColor })))
            return { width: rect.width, height: rect.height, bright, theme: document.documentElement.dataset.theme, arco: document.body.getAttribute('arco-theme'), imageFilters: [...document.images].map(node => getComputedStyle(node).filter).filter(value => value !== 'none') }
        }, { marker, surfaces })
        if (view === 'product') assert.equal(await page.$eval(marker, node => node.contentDocument.documentElement.dataset.theme), 'dark')
        assert.equal(sample.theme, 'dark', view)
        assert.equal(sample.arco, 'dark', view)
        assert.deepEqual(sample.bright, [], `${view} has no bright custom surface`)
        assert.equal(Math.abs(before.width - sample.width) <= 1 && Math.abs(before.height - sample.height) <= 1, true, `${view} theme does not change geometry`)
        assert.deepEqual(sample.imageFilters, [], `${view} does not invert images`)
        if (['home','account','login','finance','order','products','security','payment'].includes(view)) await page.screenshot({ path: path.join(output, `${view}-dark-desktop.png`), fullPage: !['payment'].includes(view) })
        if (['home','account','login'].includes(view)) {
            await page.setViewport({ width: 390, height: 844 }); await paint()
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, view + ' mobile width')
            await page.screenshot({ path: path.join(output, `${view}-dark-mobile.png`), fullPage: true })
            await page.setViewport({ width: 1440, height: 1000 }); await paint()
        }
        if (['home','login','agreement','news','recharge'].includes(view)) {
            const rich = await page.$$eval('[style^="color:rgb(0, 0, 0)"]', nodes => nodes.map(node => ({ color: getComputedStyle(node).color, html: node.outerHTML })))
            assert.equal(rich.every(item => item.color !== 'rgb(0, 0, 0)'), true, view + ' configured black text adapts: ' + JSON.stringify(rich))
        }
        if (view === 'login') {
            await page.evaluate(() => window.pageVm.$.setupState.formRef.validate())
            const invalid = await page.$('.client-auth__panel .arco-form-item-status-error .arco-input-wrapper')
            assert.ok(invalid)
            const colors = await invalid.evaluate(node => ({ border: getComputedStyle(node).borderColor, normal: getComputedStyle(document.querySelector('.client-auth__panel')).borderColor }))
            assert.notEqual(colors.border, colors.normal, 'Validation error keeps semantic border')
        }
        results.push({ view, surfaces: surfaces.length, geometryUnchanged: true, imagesUnfiltered: true })
    }
    assert.deepEqual(errors, [])
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify({ results, requests, errors }, null, 2))
    console.log(JSON.stringify({ passed: results.length, results, mutations: requests.filter(request => request.method !== 'GET'), runtimeErrors: errors, output }, null, 2))
} finally { await browser?.close(); await server.close() }
