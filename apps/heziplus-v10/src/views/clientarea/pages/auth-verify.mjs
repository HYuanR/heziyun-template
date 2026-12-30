import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'
import CryptoJS from 'crypto-js'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'
import { transitionFrame } from './tests/motion.mjs'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
for (const name of ['AuthFlow', 'AuthCaptcha', 'AuthSecurity', 'LoginPage', 'RegisterPage', 'ForgotPasswordPage', 'OAuthPage', 'StatusPage', 'NewsViewPage']) {
    const filename = path.join(root, `src/views/clientarea/pages/${name}.vue`)
    const { descriptor, errors } = parse(fs.readFileSync(filename, 'utf8'))
    assert.deepEqual(errors, [])
    const script = compileScript(descriptor, { id: `auth-check-${name}` })
    const template = compileTemplate({ source: descriptor.template.content, filename, id: `auth-check-${name}`, compilerOptions: { bindingMetadata: script.bindings } })
    assert.deepEqual(template.errors, [])
}
const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style></head><body class="hezi-clientarea"><div id="app" class="clientarea-app"></div><script type="module">
import {createApp,h} from 'vue';import AuthFlow from '/src/views/clientarea/pages/AuthFlow.vue';import Status from '/src/views/clientarea/pages/StatusPage.vue';import News from '/src/views/clientarea/pages/NewsViewPage.vue';import i18n from '/src/i18n/index.js';import '/node_modules/@arco-design/web-vue/dist/arco.css';import '/src/theme/index.js';import '/src/views/clientarea/dark.less';
const mode=new URLSearchParams(location.search).get('mode')||'login';createApp({render:()=>h(mode==='status'?Status:mode==='news'?News:AuthFlow,{mode,view:'noPermissions'})}).use(i18n).mount('#app');
</script></body></html>`
const server = await createServer({ root, configFile: false, appType: 'custom', cacheDir: path.join(root, '.tmp/clientarea-auth-vite'), plugins: [vue()], resolve: { alias: { '@': path.join(root, 'src') } }, server: { host: '127.0.0.1', port: 0, watch: null, hmr: false } })
server.middlewares.use(async (req, res, next) => {
    if (req.url.startsWith('/__auth_verify')) { res.setHeader('Content-Type', 'text/html'); res.end(await server.transformIndexHtml(req.url, html)) }
    else if (req.url === '/oauth-provider') { res.setHeader('Content-Type', 'text/html'); res.end('<p>Mock authorization provider</p><script>setTimeout(()=>window.close(),600)</script>') }
    else next()
})
await server.listen()
const url = server.resolvedUrls.local[0]
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const page = await browser.newPage()
page.setDefaultTimeout(12000)
const output = path.join(root, '.tmp/clientarea-auth-check')
fs.mkdirSync(output, { recursive: true })
const errors = []
const checks = []
page.on('pageerror', error => { errors.push(error.message); console.error(error.message) })
let state
const widgetVerifyRoute = '/captcha/geetest_captcha/index/verify'
const widgetProof = { lot_number: 'fixture-lot', captcha_output: 'fixture-output', pass_token: 'fixture-pass', gen_time: '1700000000' }
const widgetResult = { captcha: 'fixture-widget-captcha', token: 'fixture-widget-token' }
const widgetSdkHost = 'static.geetest.com'
const widgetSdkPath = '/v4/gt4.js'
const divCloudPath = '/plugins/captcha/div_cloud/js/index.js'
const unsafeWidgetScript = 'http://captcha-untrusted.example.test/widget.js'
const widgetSdk = `
    window.initGeetest4 = function (options, callback) {
        callback({
            onReady(ready) { queueMicrotask(ready) },
            onClose(close) { document.getElementById('fixture-widget-cancel').addEventListener('click', close) },
            showCaptcha() {
                const ui = document.getElementById('fixture-widget-ui')
                if (!ui.hidden) throw new Error('A challenge opened twice')
                ui.hidden = false
            }
        })
    }`
const widgetJquery = `
    window.jQuery = window.$ = {
        ajax(options) {
            fetch(options.url, {
                method: options.method,
                body: new URLSearchParams(options.data)
            }).then(response => response.json()).then(options.success)
        }
    }`
const widgetHtml = (divCloud = false) => `
    <div id="fixture-widget-ui" hidden>
        <button id="fixture-widget-verify" type="button">Verify fixture widget</button>
        <button id="fixture-widget-fetch" type="button">Verify fixture widget with fetch</button>
        <button id="fixture-widget-cancel" type="button">Cancel fixture widget</button>
    </div>
    <script>
        const fixtureCaptchaId = 'fixture-captcha-id';
        (function () {
            function finishWidget(response) {
                if (Number(response.status) === 200) captchaCheckSuccsss(true, response.data.captcha, response.data.token)
            }
            document.getElementById('fixture-widget-verify').addEventListener('click', function () {
                $.ajax({
                    url: '${widgetVerifyRoute}',
                    method: 'POST',
                    data: ${JSON.stringify(widgetProof)},
                    success: finishWidget
                })
            })
            document.getElementById('fixture-widget-fetch').addEventListener('click', function () {
                fetch('${widgetVerifyRoute}', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(${JSON.stringify(widgetProof)})
                }).then(response => response.json()).then(finishWidget)
            })
            const script = document.createElement('script')
            script.src = ${divCloud ? JSON.stringify(divCloudPath) : `window.location.protocol + '//${widgetSdkHost}${widgetSdkPath}'`}
            script.onload = () => window.initGeetest4({ captchaId: fixtureCaptchaId, product: 'bind' }, captcha => {
                captcha.onReady(() => {
                    ${divCloud ? `document.querySelector('.el-button')?.addEventListener('click', () => captcha.showCaptcha())
                    if (localStorage.getItem('geetestAutoShown')) return
                    localStorage.setItem('geetestAutoShown', 'true')` : ''}
                    captcha.showCaptcha()
                })
            })
            document.head.append(script)
        })()
    </script>`
const common = { website_name: 'HeziPlus', lang_home_open: 1, lang_list: [{display_lang:'zh-cn',display_name:'简体中文'},{display_lang:'en-us',display_name:'English'},{display_lang:'zh-hk',display_name:'繁體中文'}], register_email: 1, register_phone: 1, login_email_password: 1, login_phone_password: 1, login_phone_verify: 1, first_login_method: 'password', first_password_login_method: 'email', code_client_email_register: 1, code_client_phone_register: 1, terms_service_url: '/terms', terms_privacy_url: '/privacy', plugin_configuration: {} }
const branding = {logo1:'/brand-fixture.svg',logo:'/footer-brand-fixture.svg',login_tit:'<strong>Fixture cloud services</strong>',login_tips:'<p>Fixture promotional description supplied by the site configuration.</p><script>window.brandingExecuted=true</script><img src="/qr-fixture.png" onload="window.brandingExecuted=true">',login_url:'/fixture-promotion',login_urlname:'Fixture promotion',icp:'Fixture ICP 123',police:'Fixture police 456',copyright:'<p>© Fixture cloud company</p>'}
function fixture(options = {}) { state = { common: { ...common }, calls: [], loginCount: 0, bindCount: 0, addons: options.fields ? [{name:'ClientCustomField'}] : [], ...options } }
await page.setRequestInterception(true)
page.on('request', async request => {
    const requestUrl = new URL(request.url())
    if (requestUrl.href === unsafeWidgetScript) {
        state.calls.push({ route: unsafeWidgetScript, method: request.method() })
        return request.abort()
    }
    if ((requestUrl.hostname === widgetSdkHost && requestUrl.pathname === widgetSdkPath) || requestUrl.pathname === divCloudPath) {
        state.calls.push({ route: requestUrl.pathname, protocol: requestUrl.protocol, method: request.method() })
        if (state.widget === 'network-error') return request.abort('failed')
        if (state.widget === 'silent') return request.respond({ contentType: 'application/javascript', body: 'window.initGeetest4 = () => {}' })
        if (state.widget === 'not-ready') return request.respond({ contentType: 'application/javascript', body: 'window.initGeetest4 = (_, setup) => setup({ onReady() {}, showCaptcha() {} })' })
        return request.respond({ contentType: 'application/javascript', body: widgetSdk })
    }
    if (requestUrl.pathname === '/clientarea/template/pc/default/js/common/jquery.mini.js') {
        return request.respond({ contentType: 'application/javascript', body: widgetJquery })
    }
    if (requestUrl.pathname === '/clientarea.html') return request.respond({ status: 200, contentType: 'text/html', body: '<h1>Authenticated fixture</h1>' })
    if (requestUrl.pathname === '/home.htm') {
        state.calls.push({route:'/home.htm',method:request.method()})
        return request.respond({status:200,contentType:'text/html',body:`<html><body><span id="addons_js" addons_js='${JSON.stringify(state.addons)}'></span><script>window.metadataExecuted=true</script></body></html>`})
    }
    if (requestUrl.pathname.startsWith('/console/v1/') || ['/captcha/tp_captcha/index/verify', widgetVerifyRoute].includes(requestUrl.pathname)) {
        const route = requestUrl.pathname.replace('/console/v1', '')
        const body = request.postData() ? JSON.parse(request.postData().startsWith('{') ? request.postData() : JSON.stringify(Object.fromEntries(new URLSearchParams(request.postData())))) : null
        state.calls.push({ route, method: request.method(), body })
        const reply = (data, status = 200, msg = 'Fixture response') => request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, data, msg }) })
        if (route === '/huixin/siteContent') return reply(state.site || {})
        if (route === '/huixin/getGroup') return state.brandingFailure ? request.respond({status:503,contentType:'application/json',body:'{"message":"Fixture branding failure"}'}) : request.respond({status:200,contentType:'application/json',body:JSON.stringify({code:200,data:state.branding||branding})})
        if (route === '/common') return state.commonFailure ? reply({},400,'Fixture common service unavailable') : reply(state.common)
        if (route === '/country') return reply({ list: state.countries || [{ id:1,iso:'CN',name:'China',name_zh:'中国',phone_code:86 },{ id:2,iso:'US',name:'United States',name_zh:'美国',phone_code:1 },{ id:3,iso:'CA',name:'Canada',name_zh:'加拿大',phone_code:1 }] })
        if (route === '/register/custom_field') return state.fieldFailure ? reply({},404,'Fixture custom field service unavailable') : reply(state.fieldResponse || { list: state.fields || [] })
        if (route === '/captcha') {
            await state.pauseCaptcha?.()
            if (state.widget === 'unsafe') return reply({ html: `<script src="${unsafeWidgetScript}"></script>` })
            return reply({ html: state.widget ? widgetHtml(state.divCloud) : '<img id="captcha-img" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="><script>var tokenTag="fixture-captcha-token";window.untrustedExecuted="/captcha/tp_captcha/index/verify"</script>' })
        }
        if (route === '/captcha/tp_captcha/index/verify') return reply({})
        if (route === widgetVerifyRoute) return reply(state.testPasswordRetry
            ? { ...widgetResult, token: 'proof-' + state.calls.filter(call => call.route === '/captcha').length }
            : widgetResult)
        if (route === '/email/code' || route === '/phone/code' || route === '/account/password_reset') return reply({})
        if (route === '/oauth/client/bind' || route === '/mp_weixin_notice/qrcode/bind_client') {
            if (++state.bindCount === 1 && state.challenge === 'captcha') return reply({captcha:1},400,'Complete image verification')
            if (state.bindingFields && !body.customfield) return reply({ registration_fields: state.bindingFields }, 400, 'Complete registration details')
            return reply({jwt:'fixture-jwt'})
        }
        if (route === '/register' || route === '/mp_weixin_notice/qrcode/select_client_login') return reply({ jwt: 'fixture-jwt' })
        if (route === '/login') {
            state.loginCount++
            if (state.testPasswordRetry && decrypt(body.password) === 'Wrong!92xy') return reply({}, 400, '账号或密码错误')
            if (state.loginCount === 1 && state.challenge === 'captcha') return reply({ captcha: 1 }, 400, 'Complete image verification')
            if (state.loginCount === 1 && state.challenge === 'security') return reply({ need_security_verify: true, available_methods: [{ value: 'operate_password', label: '操作密码' }] }, 400, 'Complete security verification')
            if (state.loginCount === 1 && state.challenge === 'certification') return reply({ need_security_verify: true, available_methods: [{ value: 'certification', label: '实名认证', account: 'fixture@example.test', security_verify_token: 'fixture-security-token' }] }, 400, 'Complete identity verification')
            return reply({ jwt: 'fixture-jwt' })
        }
        if (route === '/login/exception/certification/create') return reply({ certify_id: 'fixture-certification', certify_url: 'https://identity.example.test/verify' })
        if (route === '/login/exception/certification/status') return reply({ verify_status: 1 })
        if (route === '/oauth/Mock') return reply({ url: `${url}oauth-provider` })
        if (route === '/oauth/token') return reply({ jwt: 'fixture-jwt' })
        if (route === '/menu') return reply({ menu: [] })
        if (route === '/mp_weixin_notice/qrcode') return reply({ img_url: '/qr-fixture.png', ticket: 'fixture-ticket', token: 'fixture-wx-token' })
        if (route === '/mp_weixin_notice/qrcode/status') return reply({ status: 'SelectClient', client: [{ id: 1, username: 'Disabled account', status: 0 }, { id: 2, username: 'Enabled account', status: 1 }] })
        return reply({}, 404)
    }
    if (requestUrl.pathname === '/brand-fixture.svg') return request.respond({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="70" viewBox="0 0 200 70"><path d="M10 20h28v28H10z" fill="#0052d9"/><text x="47" y="44" font-family="Arial" font-size="25" fill="#0052d9">Fixture Cloud</text></svg>'})
    if (requestUrl.pathname === '/footer-brand-fixture.svg') return request.respond({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="70"><text x="10" y="44" font-size="25" fill="#fff">Fixture Cloud</text></svg>'})
    if (requestUrl.pathname === '/qr-fixture.png') return request.respond({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64') })
    if (requestUrl.origin !== new URL(url).origin && !request.url().startsWith('data:')) return request.abort()
    return request.continue()
})
async function open(mode = 'login', extra = '') {
    if (page.url().startsWith(url)) await page.evaluate(() => { localStorage.removeItem('jwt'); localStorage.setItem('arco-locale', 'zh-CN'); sessionStorage.removeItem('redirectUrl') })
    await page.goto(`${url}__auth_verify?mode=${mode}${extra}`, { waitUntil: 'networkidle0' })
    if (!['status', 'news'].includes(mode)) await page.waitForSelector('.client-auth__panel form')
}
async function fill(selector, value) { await page.waitForSelector(selector); await page.$eval(selector, (node, value) => { node.value = value; node.dispatchEvent(new Event('input', { bubbles: true })); node.dispatchEvent(new Event('change', { bubbles: true })) }, value) }
async function click(text, scope = '') {
    const found = await page.evaluate(({ text, scope }) => { const parents = scope ? [...document.querySelectorAll(scope)] : [document]; const node = parents.flatMap(parent => [...parent.querySelectorAll('button')]).find(button => button.textContent.trim() === text && !button.disabled && button.getClientRects().length); if (!node) return false; node.click(); return true }, { text, scope })
    assert.equal(found, true, `Enabled button ${text}`)
}
async function doubleClick(text) { await page.evaluate(text => { const button = [...document.querySelectorAll('button')].find(node => node.textContent.trim() === text); button.click(); button.click() }, text) }
async function accept() {
    await page.waitForFunction(() => ![...document.querySelectorAll('.arco-modal-mask')].some(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden'))
    await page.click('.client-auth__agreement .arco-checkbox-icon')
    await page.waitForFunction(() => document.querySelector('.client-auth__agreement input[type=checkbox]')?.checked)
}
async function fillLogin() { await fill('input[autocomplete=username]', 'fixture@example.test'); await fill('input[autocomplete=current-password]', 'Safe!92xy') }
async function signedIn() { await page.waitForFunction(() => location.pathname === '/clientarea.html'); assert.equal(await page.evaluate(() => localStorage.getItem('jwt')), 'fixture-jwt') }
const widgetSelector = '[data-captcha-plugin]'
async function withCaptchaPending(action, inspect = async () => {
    assert.equal(await page.$$eval('.arco-modal', nodes => nodes.some(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden')), false)
    assert.equal(await page.$(widgetSelector), null)
}) {
    let release, onRequest, timeout
    const gate = new Promise(resolve => { release = resolve })
    const requested = new Promise((resolve, reject) => {
        onRequest = resolve
        timeout = setTimeout(() => reject(new Error('Captcha fixture was not requested')), page.getDefaultTimeout())
    })
    state.pauseCaptcha = () => { onRequest(); return gate }
    try {
        await action()
        await requested
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        await inspect()
    } finally {
        clearTimeout(timeout)
        delete state.pauseCaptcha
        release()
    }
}
async function openWidget() {
    const button = await page.waitForSelector(`${widgetSelector} #fixture-widget-verify`, { visible: true })
    const location = await button.evaluate(node => ({
        topLevel: node.ownerDocument === document && window === window.top,
        insideModal: Boolean(node.closest('.arco-modal')),
        protocol: window.location.protocol,
    }))
    assert.deepEqual(location, { topLevel: true, insideModal: false, protocol: new URL(url).protocol })
    assert.equal(await page.$('.auth-captcha-widget'), null)
    assert.ok(state.calls.some(call => call.route === (state.divCloud ? divCloudPath : widgetSdkPath) && call.protocol === location.protocol))
}
function decrypt(value) { return CryptoJS.AES.decrypt(value, CryptoJS.enc.Utf8.parse('idcsmart.finance'), { iv: CryptoJS.enc.Utf8.parse('9311019310287172'), mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }).toString(CryptoJS.enc.Utf8) }
async function verifyPanelScrolling() {
    for (const [mode, section] of [['login','authLogin'], ['regist','authRegist'], ['forget','authForget']]) {
        fixture({
            common: { ...common, client_strong_password_rule:1 },
            site: { [section]: { intro:'Form help text. '.repeat(70) } },
            fields: mode === 'regist' ? Array.from({length:8}, (_,id)=>({id:id+1, name:'Field '+id, type:'text', required:1})) : undefined,
        })
        await open(mode)
        for (const [width,height] of [[1440,960],[1440,568],[1024,667],[769,480],[768,568],[390,640]]) {
            await page.setViewport({width,height})
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
            const layout = await page.evaluate(()=>{
                const panel = document.querySelector('.client-auth__panel')
                const footer = document.querySelector('.client-auth__footer')
                const logo = document.querySelector('.client-auth__logo')
                const button = panel.querySelector('button[type=submit]')
                const box = panel.getBoundingClientRect()
                panel.scrollTop = panel.scrollHeight
                const submit = button.getBoundingClientRect()
                const state = {
                    pageOverflow:document.documentElement.scrollHeight > innerHeight + 1,
                    horizontalOverflow:document.documentElement.scrollWidth > innerWidth + 1 || panel.scrollWidth > panel.clientWidth + 1,
                    panelScrolled:panel.scrollTop > 0,
                    scrollMode:getComputedStyle(panel).overflowY,
                    submitReachable:submit.top >= box.top && submit.bottom <= box.bottom + 1,
                    logoAndFooter:logo.getBoundingClientRect().bottom <= box.top && box.bottom <= footer.getBoundingClientRect().top && footer.getBoundingClientRect().bottom <= innerHeight + 1,
                }
                panel.scrollTop = 0
                return state
            })
            const desktop = width > 768
            const assertion = mode + ' ' + width + 'x' + height + ': ' + JSON.stringify(layout)
            assert.equal(layout.horizontalOverflow,false,assertion)
            assert.equal(layout.pageOverflow,!desktop,assertion)
            assert.equal(layout.scrollMode,desktop ? 'auto' : 'visible',assertion)
            if (desktop) {
                assert.ok(layout.logoAndFooter && layout.submitReachable,assertion)
                if (height < 900) assert.ok(layout.panelScrolled,assertion)
            } else assert.equal(layout.panelScrolled,false,assertion)
            if (desktop && mode !== 'login') {
                await page.focus('input[autocomplete=new-password]')
                await page.waitForFunction(()=>{
                    const box = document.querySelector('.client-auth__panel').getBoundingClientRect()
                    const tip = document.querySelector('.client-auth__password-rules')?.getBoundingClientRect()
                    return tip && tip.top >= box.top && tip.bottom <= box.bottom + 1 && scrollY === 0
                },{ timeout:2500 })
                await page.evaluate(()=>document.activeElement.blur())
            }
        }
    }
    fixture({branding:{...branding,login_tips:'Long configured copy. '.repeat(120)+'END OF COPY'}})
    await page.setViewport({width:1024,height:568})
    await open()
    await page.click('.client-auth__promotion > button')
    await page.waitForSelector('.client-auth__full-promotion .client-auth__promotion-text',{visible:true})
    assert.match(await page.$eval('.client-auth__full-promotion',node=>node.textContent), /END OF COPY/)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.client-auth__preview .client-auth__promotion-text')
    assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight), true)
    checks.push('desktop authentication forms scroll inside the panel, password tips and submit stay reachable, mobile keeps document scrolling, full promotion available')
}
try {
    await verifyPanelScrolling()
    if (process.argv.includes('--viewport-only')) {
        assert.deepEqual(errors, [])
        console.log('PASS', checks[0])
    } else {
    await page.setViewport({width:1440,height:960})
    fixture()
    await open()
    await page.waitForSelector('.client-auth__promotion-title')
    assert.equal(await page.title(),'登录 - HeziPlus')
    assert.deepEqual(await page.evaluate(() => [
        'input[autocomplete=username]', 'button[type=submit]', '.client-auth__agreement',
    ].map(selector => getComputedStyle(document.querySelector(selector)).fontSize)), ['14.5px', '14.5px', '12.5px'])
    assert.equal(await page.evaluate(()=>window.brandingExecuted),undefined)
    assert.equal(await page.$eval('.client-auth__logo img',node=>new URL(node.src).pathname),'/brand-fixture.svg')
    assert.match(await page.$eval('.client-auth__footer',node=>node.textContent),/Fixture ICP 123.*Fixture police 456.*Fixture cloud company/)
    assert.equal(await page.$eval('.client-auth__promotion-link',node=>new URL(node.href).pathname),'/fixture-promotion')
    assert.equal(await page.evaluate(()=>{const panel=document.querySelector('.client-auth__panel').getBoundingClientRect(),promo=document.querySelector('.client-auth__promotion').getBoundingClientRect();return panel.right<promo.left&&getComputedStyle(document.querySelector('.client-auth')).backgroundImage.includes('background.jpg')&&getComputedStyle(document.querySelector('.client-auth__panel')).borderRadius==='0px'}),true)
    fs.writeFileSync(path.join(output,'compact-metrics.json'),JSON.stringify(await page.evaluate(()=>{const panel=document.querySelector('.client-auth__panel'),styles=getComputedStyle(panel);return {panelWidth:panel.getBoundingClientRect().width,panelHeight:panel.getBoundingClientRect().height,panelPadding:styles.padding,outerPadding:getComputedStyle(document.querySelector('.client-auth')).padding,inputHeight:document.querySelector('.client-auth__account .arco-input-wrapper').getBoundingClientRect().height,buttonHeight:document.querySelector('button[type=submit]').getBoundingClientRect().height,logoHeight:document.querySelector('.client-auth__logo').getBoundingClientRect().height,footerHeight:document.querySelector('.client-auth__footer').getBoundingClientRect().height}}),null,2))
    await page.screenshot({path:path.join(output,'login-original-desktop.png'),fullPage:true})
    await page.setViewport({width:1440,height:568})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    const shortMetrics=await page.evaluate(()=>{const panel=document.querySelector('.client-auth__panel').getBoundingClientRect(),footer=document.querySelector('.client-auth__footer').getBoundingClientRect(),logo=document.querySelector('.client-auth__logo').getBoundingClientRect();return {panelWidth:panel.width,panelHeight:panel.height,logoHeight:logo.height,footerHeight:footer.height,scrollHeight:document.documentElement.scrollHeight,overlap:logo.bottom>panel.top||panel.bottom>footer.top}})
    assert.equal(shortMetrics.overlap,false)
    assert.ok(shortMetrics.scrollHeight<=568,`Standard short-screen sign-in: ${JSON.stringify(shortMetrics)}`)
    fs.writeFileSync(path.join(output,'compact-short-metrics.json'),JSON.stringify(shortMetrics,null,2))
    await page.screenshot({path:path.join(output,'login-1440x568-compact.png'),fullPage:true})
    await page.setViewport({width:1440,height:960})
    await page.click('.client-auth__language')
    await page.waitForSelector('.arco-dropdown-option')
    await page.$$eval('.arco-dropdown-option',nodes=>nodes.find(node=>node.textContent.trim()==='English').click())
    await page.waitForFunction(()=>document.documentElement.lang==='en-US')
    assert.match(await page.title(),/^Sign in/)
    checks.push('original full-screen background, left square form, configurable logo/promotion/footer, sanitized HTML and language control')
    for(const mode of ['regist','forget','oauth']){
        fixture()
        await open(mode)
        await page.screenshot({path:path.join(output,`${mode}-original-desktop.png`),fullPage:true})
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    }
    fixture({brandingFailure:true})
    await open()
    await page.waitForFunction(()=>document.body.textContent.includes('网站宣传配置加载失败'))
    assert.ok(await page.$('input[autocomplete=username]'))
    state.brandingFailure=false
    await click('重试','.client-auth__promotion')
    await page.waitForSelector('.client-auth__promotion-title')
    checks.push('all authentication modes preserve original frame; branding failure/retry leaves authentication available')

    fixture({common:{...common,plugin_configuration:{mp_weixin_notice:{scan_login:1}}}})
    await open()
    const motion=[]
    await page.hover('.client-auth__heading a');const navigationFrame=await transitionFrame(page,'.client-auth__heading a',500);assert.ok(navigationFrame.opacity>.7&&navigationFrame.opacity<1);motion.push({name:'navigation',...navigationFrame})
    await page.hover('.client-auth__forgot');motion.push({name:'forgot ribbon',...await transitionFrame(page,'.client-auth__forgot',500)})
    await page.hover('.client-auth__promotion-link');motion.push({name:'promotion',...await transitionFrame(page,'.client-auth__promotion-link',300)})
    await page.hover('.client-auth__language');motion.push({name:'language rotation',...await transitionFrame(page,'.client-auth__language svg',300)})
    await page.$eval('.client-auth__tabs [role=tab]:last-child',node=>node.click());motion.push({name:'tab slider',...await transitionFrame(page,'.client-auth__tabs .client-tabs__slider',180)})
    await click('验证码登录');await page.waitForSelector('input[autocomplete=one-time-code]');assert.equal(await page.$('input[autocomplete=current-password]'),null)
    await click('密码登录');await page.waitForSelector('input[autocomplete=current-password]')
    await page.click('.client-auth__qr-toggle');await page.waitForFunction(()=>document.querySelector('.client-auth__qr')?.textContent.includes('Enabled account'));await page.click('.client-auth__qr-toggle');await page.waitForSelector('input[autocomplete=current-password]')
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
    await page.hover('.client-auth__heading a');assert.equal(await page.$eval('.client-auth__heading a',node=>getComputedStyle(node).transitionDuration),'0s')
    await page.$eval('.client-auth__tabs [role=tab]:first-of-type',node=>node.click());assert.deepEqual(await page.$eval('.client-auth__tabs .client-tabs__slider',node=>[getComputedStyle(node).transitionDuration,node.getAnimations().length]),['0s',0])
    await page.hover('.client-auth__language');assert.deepEqual(await page.$eval('.client-auth__language svg',node=>[getComputedStyle(node).transitionDuration,getComputedStyle(node).transform]),['0s','none'])
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}])
    fs.writeFileSync(path.join(output,'motion.json'),JSON.stringify(motion,null,2))
    checks.push('original link/ribbon/hover/slider intermediate frames; working password/code/QR switches; reduced motion disables feedback without delaying controls')
    const checkoutHash = '#checkout=m1-0123456789abcdef0123456789abcdef'
    const checkoutReturn = '/settlement.html?cart=1'
    const returnQuery = '&returnUrl=' + encodeURIComponent(checkoutReturn) + checkoutHash
    await open('login', returnQuery)
    for (const selector of ['.client-auth__forgot', '.client-auth__heading a']) {
        const next = new URL(await page.$eval(selector, link => link.href))
        assert.equal(next.hash, checkoutHash)
        assert.equal(next.searchParams.get('returnUrl'), checkoutReturn)
        assert.equal(next.search.includes('0123456789abcdef'), false)
    }
    await open('regist', returnQuery)
    assert.equal(new URL(await page.$eval('.client-auth__heading a', link => link.href)).hash, checkoutHash)
    checks.push('registration and password recovery keep a pending checkout on the local URL fragment')
    fixture({ common: { ...common, login_phone_verify: 0, login_email_verify: 1, login_email_password: 0, login_phone_password: 0 } })
    await open()
    await fill('input[autocomplete=username]', 'billing+test@example.test')
    await click('获取验证码')
    await page.waitForFunction(() => document.body.textContent.includes('验证码已发送'))
    assert.deepEqual(state.calls.find(call => call.route === '/email/code').body, { action: 'login', email: 'billing+test@example.test' })
    await fill('input[autocomplete=one-time-code]', '654321')
    await accept(); await click('登录'); await signedIn()
    const emailLogin = state.calls.find(call => call.route === '/login').body
    assert.equal(emailLogin.type, 'code')
    assert.equal(emailLogin.code, '654321')
    assert.equal('phone_code' in emailLogin, false)
    checks.push('email-only verification login sends an email challenge and omits the phone prefix')
    fixture({ site: { authLogin: { display: 'custom', headline: '<b>Cloud</b>', helpUrl: '/document.html', helpLabel: '登录帮助', rememberMethod: true } } })
    await open()
    assert.equal(await page.$eval('.client-auth__promotion-title', node => node.textContent), '<b>Cloud</b>')
    assert.equal(await page.$eval('.client-auth__help a', node => node.textContent), '登录帮助')
    await page.click('.client-auth__remember .arco-checkbox-icon')
    await fillLogin(); await accept(); await click('登录'); await signedIn()
    assert.equal(await page.evaluate(() => localStorage.getItem('hezi.auth.method')), 'password:email')
    await page.evaluate(() => localStorage.removeItem('hezi.auth.method'))
    checks.push('custom content stays plain text and the opt-in stores only a successful method')

    fixture({ site: { authRegist: { display: 'hide', collapseExtras: true, fieldHelp: [{ title: 'Company', example: '企业全称' }] } },
        fields: ['Company', 'Team', 'Name'].map((name, index) => ({ name, id: index + 1, type: 'text', required: Number(index === 0) })) })
    await open('regist')
    assert.equal(await page.$('.client-auth__promotion'), null)
    assert.ok(await page.evaluate(() => document.body.innerText.includes('企业全称') && !document.body.innerText.includes('Team')))
    await page.click('.client-auth__optional')
    await page.waitForSelector('input[aria-label="Team"]', { visible: true })
    checks.push('registration hides the promo, keeps required fields visible and expands optional fields')

    fixture({ site: { authForget: { showSteps: true, emailHelp: 'Check spam' } } })
    await open('forget')
    await page.waitForSelector('.client-auth__steps')
    await page.waitForSelector('.client-auth__assistance')
    fixture({ testPasswordRetry: true })
    await open('forget')
    assert.equal(await page.$('.client-auth__steps, .client-auth__assistance'), null)
    await fill('input[autocomplete=username]', 'reset@example.test')
    await click('获取验证码')
    await page.waitForFunction(() => document.body.textContent.includes('r***@example.test'))
    await page.$eval('input[autocomplete=one-time-code]', input => {
        const data = new DataTransfer()
        data.setData('text', '123 456')
        input.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
    })
    assert.equal(await page.$eval('input[autocomplete=one-time-code]', input => input.value), '123456')
    await page.$$eval('input[autocomplete=new-password]', inputs => inputs.forEach(input => {
        input.value = 'Wrong!92xy'
        input.dispatchEvent(new Event('input', { bubbles: true }))
    }))
    await accept(); await click('重置密码并登录')
    await page.waitForFunction(() => document.body.textContent.includes('使用新密码登录') && document.body.textContent.includes('账号或密码错误'))
    await fill('input[autocomplete=current-password]', 'Safe!92xy')
    await click('使用新密码登录'); await signedIn()
    assert.equal(state.calls.filter(call => call.route === '/account/password_reset').length, 1)
    checks.push('masked destination, spaced OTP paste, and retry sign-in without repeating password reset')

    fixture({ challenge: 'captcha' })
    await open()
    await page.screenshot({ path: path.join(output, 'login-desktop.png'), fullPage: true })
    assert.deepEqual(await page.evaluate(async () => { const { safeAuthUrl, strongPassword } = await import('/src/views/clientarea/pages/auth-api.js'); return [safeAuthUrl('javascript:alert(1)'), safeAuthUrl('https://a:b@example.test'), safeAuthUrl('https://external.example.test', true), strongPassword('abcA!928'), strongPassword('Safe!92xy')] }), ['', '', '', false, true])
    await fillLogin()
    await click('登录')
    await page.waitForFunction(() => document.body.textContent.includes('请先阅读并同意'))
    assert.equal(state.calls.some(call => call.route === '/login'), false)
    await accept()
    await withCaptchaPending(() => click('登录'))
    await page.waitForSelector('.auth-captcha-image img')
    assert.equal(await page.$(widgetSelector), null)
    assert.equal(await page.evaluate(() => window.untrustedExecuted), undefined)
    await fill('input[aria-label="图形验证码"]', '1234')
    await click('确认', '.arco-modal')
    await signedIn()
    const login = state.calls.filter(call => call.route === '/login')
    assert.equal(login.length, 2)
    assert.equal(decrypt(login[0].body.password), 'Safe!92xy')
    assert.equal(login[1].body.captcha, '1234')
    assert.equal(login[1].body.token, 'fixture-captcha-token')
    checks.push('agreement gate, encrypted password, server-requested native captcha, and safe token storage')

    for (const [enabled, afterFailures] of [[1, 0], [1, 1], [0, 0]]) {
        fixture({ testPasswordRetry: true, divCloud: true, widget: true, common: { ...common, captcha_client_login: enabled,
            captcha_client_login_error: afterFailures, captcha_client_login_error_3_times: 0 } })
        await open(); await fillLogin(); await accept()
        await fill('input[autocomplete=current-password]', 'Wrong!92xy')
        await click('登录')
        if (enabled && !afterFailures) {
            await openWidget()
            await page.click('#fixture-widget-verify')
        }
        const waitForRejection = () => page.waitForFunction(() => document.querySelector('.client-auth__alert')?.textContent.includes('账号或密码错误'))
        await waitForRejection()
        if (afterFailures) {
            // A different account still follows its own initial captcha policy.
            await fill('input[autocomplete=username]', 'other@example.test')
            assert.equal(await page.$eval('input[autocomplete=current-password]', input => input.value), '')
            await fill('input[autocomplete=current-password]', 'Wrong!92xy')
            await click('登录'); await waitForRejection()
            assert.equal(state.loginCount, 2)
            await fill('input[autocomplete=username]', 'fixture@example.test')
        }
        const failedLogins = state.loginCount
        await fill('input[autocomplete=current-password]', 'Safe!92xy')
        await click('登录')
        if (enabled) {
            await openWidget()
            assert.equal(state.loginCount, failedLogins)
            await page.click('#fixture-widget-cancel')
            await page.waitForSelector(widgetSelector, { hidden: true })
            assert.equal(await page.$('.auth-captcha-recovery, .client-auth__alert'), null)
            await click('登录'); await openWidget()
            assert.equal(state.loginCount, failedLogins)
            await page.click('#fixture-widget-verify')
        }
        await signedIn()
        const attempts = state.calls.filter(call => call.route === '/login')
        assert.equal(attempts.length, failedLogins + 1)
        const challenges = state.calls.filter(call => call.route === '/captcha').length
        assert.equal(challenges, enabled ? (afterFailures ? 2 : 3) : 0)
        assert.equal(attempts.at(-1).body.token, enabled ? 'proof-' + challenges : undefined)
        if (enabled && !afterFailures) assert.equal(attempts[0].body.token, 'proof-1')
    }
    checks.push('password rejection prompts fresh verification on same-account retry, preserves cancellation and respects disabled captcha')

    fixture({ widget: 'network-error', common: { ...common, captcha_client_login: 1, captcha_client_login_error: 0 } })
    await open(); await fillLogin(); await accept(); await withCaptchaPending(() => doubleClick('登录'))
    await page.waitForFunction(() => document.querySelector('.client-auth__alert')?.textContent.includes('验证码未能加载'))
    assert.equal(state.calls.filter(call => call.route === '/captcha').length, 1)
    state.widget = 'silent'
    await click('登录')
    await page.waitForSelector(widgetSelector)
    const stale = await page.evaluateHandle(() => window.captchaCheckSuccsss)
    await page.waitForFunction(() => document.querySelector('.client-auth__alert')?.textContent.includes('验证码未能加载'), { timeout: 25000 })
    assert.equal(state.calls.some(call => call.route === '/login'), false)
    state.divCloud = true
    state.widget = 'not-ready'
    await click('登录')
    await page.waitForSelector(widgetSelector)
    await page.waitForFunction(() => document.querySelector('.client-auth__alert')?.textContent.includes('验证码未能加载'), { timeout: 25000 })
    state.divCloud = false
    state.widget = true
    await click('登录')
    await openWidget()
    await stale.evaluate(callback => callback(true, 'old-captcha', 'old-token'))
    await stale.dispose()
    assert.equal(await page.$('.auth-captcha-recovery'), null)
    assert.equal(state.calls.filter(call => call.route === '/captcha').length, 4)
    assert.equal(state.calls.some(call => call.route === '/login'), false)
    await page.$eval('#fixture-widget-verify', button => button.click())
    await signedIn()
    assert.deepEqual(state.calls.find(call => call.route === widgetVerifyRoute), { route: widgetVerifyRoute, method: 'POST', body: widgetProof })
    const widgetLogin = state.calls.filter(call => call.route === '/login')
    assert.equal(widgetLogin.length, 1)
    assert.equal(widgetLogin[0].body.captcha, widgetResult.captcha)
    assert.equal(widgetLogin[0].body.token, widgetResult.token)
    assert.equal(state.calls.some(call => call.route === '/captcha/tp_captcha/index/verify'), false)
    checks.push('double submit, failed dynamic SDK, silent startup and same-page retries submit exactly one verified login')

    fixture({ widget: 'unsafe', common: { ...common, captcha_client_login: 1, captcha_client_login_error: 0 } })
    await open(); await fillLogin(); await accept(); await click('登录')
    await page.waitForFunction(() => document.body.textContent.includes('验证码未能加载'))
    assert.equal(await page.$(widgetSelector), null)
    assert.equal(state.calls.some(call => [unsafeWidgetScript, '/login'].includes(call.route)), false)
    checks.push('an insecure external provider script is rejected before a request or login attempt')

    fixture({ challenge: 'security' })
    await open()
    await fillLogin(); await accept(); await click('登录')
    await page.waitForSelector('.auth-security-code input')
    await fill('.auth-security-code input', 'operation-secret')
    await click('确认', '.arco-modal')
    await signedIn()
    assert.equal(state.calls.filter(call => call.route === '/login')[1].body.security_verify_value, 'operation-secret')
    checks.push('exception-login security challenge retries only after user verification')

    fixture({ challenge: 'certification' })
    await open(); await fillLogin(); await accept(); await click('登录')
    await page.waitForSelector('.auth-security-qr img')
    await click('查询认证结果', '.arco-modal'); await signedIn()
    assert.equal(state.calls.filter(call => call.route === '/login')[1].body.certify_id, 'fixture-certification')
    checks.push('identity verification uses server status before resuming sign-in')

    fixture({ common: { ...common, first_login_method: 'code' } })
    await open()
    await fill('input[autocomplete=tel-national]', '13800000000')
    await doubleClick('获取验证码')
    await page.waitForFunction(() => document.body.textContent.includes('验证码已发送'))
    assert.equal(state.calls.filter(call => call.route === '/phone/code').length, 1)
    await fill('input[autocomplete=one-time-code]', '123456'); await accept(); await doubleClick('登录'); await signedIn()
    assert.equal(state.calls.filter(call => call.route === '/login').length, 1)
    assert.equal(state.calls.find(call => call.route === '/login').body.type, 'code')
    checks.push('phone code sign-in and duplicate code/submission protection')

    fixture({fieldFailure:true})
    await open('regist')
    assert.equal(state.calls.some(call=>call.route==='/register/custom_field'),false)
    assert.equal(state.calls.some(call=>call.route==='/account'),false)
    assert.equal(await page.evaluate(()=>window.metadataExecuted),undefined)
    assert.match(await page.$eval('.client-auth__agreement',node=>node.textContent),/完成注册后将自动登录.*《服务协议》和《隐私协议》/)
    checks.push('registration without ClientCustomField skips its absent endpoint and never refreshes private account context')

    fixture({addons:[{name:'ClientCustomField'}],fieldFailure:true})
    await page.goto(`${url}__auth_verify?mode=regist`,{waitUntil:'networkidle0'})
    await page.waitForFunction(()=>document.body.textContent.includes('注册自定义字段未能加载：Fixture custom field service unavailable'))
    assert.equal(await page.$('.client-auth__panel form'),null)
    state.fieldFailure=false;state.fields=[{id:8,type:'text',name:'Recovered field',required:1}]
    await click('重新加载')
    await page.waitForSelector('input[aria-label="Recovered field"]')
    assert.equal(state.calls.filter(call=>call.route==='/register/custom_field').length,2)
    checks.push('enabled registration plugin errors retain server details, block incomplete registration, and retry the authoritative endpoint')

    fixture({commonFailure:true})
    await page.goto(`${url}__auth_verify?mode=regist`,{waitUntil:'networkidle0'})
    await page.waitForFunction(()=>document.body.textContent.includes('基础配置未能加载：Fixture common service unavailable'))
    state.commonFailure=false;await click('重新加载');await page.waitForSelector('.client-auth__panel form')
    checks.push('core configuration failure identifies the actual service and retries without a generic request error')

    fixture({common:{...common,client_strong_password_rule:1}})
    await open('regist')
    assert.equal(await page.$('.client-auth__password-rules'),null)
    const beforeFocus = await page.$eval('.client-auth__panel', el => el.offsetHeight)
    await page.focus('input[autocomplete=new-password]')
    await page.waitForSelector('.client-auth__password-rules')
    assert.equal(await page.$eval('.client-auth__password-rules', el => getComputedStyle(el).position), 'absolute')
    assert.equal(await page.$eval('.client-auth__panel', el => el.offsetHeight), beforeFocus)
    await fill('input[autocomplete=new-password]', 'a')
    await page.focus('input[autocomplete=username]')
    assert.equal(await page.$('.client-auth__password-rules'), null)
    await page.focus('input[autocomplete=new-password]')
    await fill('input[autocomplete=new-password]','Safe!92xy')
    assert.equal(await page.$$eval('.client-auth__password-rules>span.is-passed',nodes=>nodes.length),3)
    await page.focus('input[autocomplete=username]')
    await page.waitForFunction(()=>!document.querySelector('.client-auth__password-rules'))
    checks.push('original focused strong-password checklist has live checks without permanently increasing the form height')

    fixture()
    await open('regist')
    await page.$eval('.client-auth__tabs [role=tab]:last-child',node=>node.click())
    await page.waitForSelector('input[autocomplete=tel-national]')
    await fill('input[autocomplete=tel-national]','4165550100')
    for(const width of [1440,1024,768,390,360]){
        await page.setViewport({width,height:768})
        await page.click('.client-auth__country')
        await page.waitForSelector('.client-auth-country-popup .arco-select-option',{visible:true})
        await page.waitForFunction(()=>{let node=document.querySelector('.client-auth-country-popup');while(node&&node!==document.body){if(getComputedStyle(node).opacity!=='1')return false;node=node.parentElement}return true})
        const dropdown=await page.evaluate(()=>{const trigger=document.querySelector('.client-auth__country').getBoundingClientRect(),node=document.querySelector('.client-auth-country-popup'),popup=node.getBoundingClientRect();return {left:popup.left,top:popup.top,right:popup.right,bottom:trigger.bottom,triggerLeft:trigger.left,text:node.textContent}})
        assert.ok(Math.abs(dropdown.left-dropdown.triggerLeft)<2&&dropdown.top>=dropdown.bottom-1&&dropdown.right<=width,JSON.stringify(dropdown))
        assert.match(dropdown.text,/\+86 中国/)
        if(width===1440||width===390)await page.screenshot({path:path.join(output,`regist-country-dropdown-${width}.png`),fullPage:true})
        await page.$$eval('.client-auth-country-popup .arco-select-option',nodes=>nodes.find(node=>node.textContent.includes('加拿大')).click())
        await page.waitForFunction(()=>document.querySelector('.client-auth__country').textContent.trim().startsWith('+1'))
        await page.waitForFunction(()=>![...document.querySelectorAll('.client-auth-country-popup')].some(node=>node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden'))
        const geometry=await page.evaluate(()=>{const phone=document.querySelector('.client-auth__account').getBoundingClientRect(),input=document.querySelector('.client-auth__verification>.arco-input-wrapper').getBoundingClientRect(),button=document.querySelector('.client-auth__send-code').getBoundingClientRect();return {phone:phone.height,input:input.height,button:button.height,seam:Math.abs(input.right-button.left),overflow:document.documentElement.scrollWidth>innerWidth+1}})
        assert.deepEqual(geometry,{phone:40,input:40,button:40,seam:0,overflow:false},`${width}: ${JSON.stringify(geometry)}`)
        const prefix=await page.$eval('.client-auth__account',node=>[...node.children].map(child=>({class:child.className,width:child.getBoundingClientRect().width,flex:getComputedStyle(child).flex,style:child.getAttribute('style'),children:[...child.children].map(item=>({class:item.className,width:item.getBoundingClientRect().width,flex:getComputedStyle(item).flex,style:item.getAttribute('style')}))})))
        assert.equal(prefix[0].width,width<=768?76:84,JSON.stringify(prefix))
        if(width===1440||width===390)await page.screenshot({path:path.join(output,`regist-phone-${width}.png`),fullPage:true})
    }
    await fill('input[autocomplete=tel-national]','4165550100');await click('获取验证码')
    await page.waitForFunction(()=>document.body.textContent.includes('验证码已发送'))
    assert.equal(state.calls.find(call=>call.route==='/phone/code').body.phone_code,'1')
    assert.equal(state.calls.find(call=>call.route==='/phone/code').body.phone,'4165550100')
    assert.equal(state.calls.find(call=>call.route==='/phone/code').body.action,'register')
    for(const selector of ['.client-auth__heading a','.client-auth__agreement a']){
        await page.hover(selector);assert.equal(await page.$eval(selector,node=>getComputedStyle(node).textDecorationLine),'none')
        await page.focus(selector);assert.equal(await page.$eval(selector,node=>getComputedStyle(node).textDecorationLine),'none')
    }
    await page.evaluate(async()=>{const {setTheme}=await import('/src/theme/index.js');setTheme('dark')})
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.client-auth__verification>.arco-input-wrapper')).backgroundColor==='rgb(34, 38, 49)')
    await page.waitForFunction(() => {
        const logo = document.querySelector('.client-auth__logo img')
        return logo?.naturalWidth > 0 && new URL(logo.currentSrc).pathname === '/footer-brand-fixture.svg'
    })
    await page.evaluate(()=>document.activeElement?.blur())
    assert.equal(await page.$eval('.client-auth__panel',node=>getComputedStyle(node).backgroundColor),'rgb(25, 28, 36)')
    fs.writeFileSync(path.join(output,'dark-controls.json'),JSON.stringify(await page.$$eval('.client-auth__panel .arco-input-wrapper,.client-auth__panel .arco-select-view-single',nodes=>nodes.map(node=>({class:node.className,background:getComputedStyle(node).backgroundColor,color:getComputedStyle(node).color,border:getComputedStyle(node).borderColor}))),null,2))
    await page.screenshot({path:path.join(output,'regist-phone-390-dark.png'),fullPage:true})
    await page.evaluate(async()=>{const {setTheme}=await import('/src/theme/index.js');setTheme('light')})
    await page.waitForFunction(() => document.querySelector('.client-auth__logo img')?.getAttribute('src')?.endsWith('/brand-fixture.svg'))
    await page.setViewport({width:1440,height:960})
    checks.push('five-width inline calling-code dropdown and seamless 40px code row; duplicate calling codes retain country identity, post the actual code, dark theme and no link underlines')

    fixture({ common: { ...common, captcha_client_register: 1 }, fields: [{ id: 7, type: 'text', name: 'Company', required: 1 }] })
    await open('regist')
    await fill('input[autocomplete=username]', 'register@example.test')
    await withCaptchaPending(() => click('获取验证码'))
    await page.waitForSelector('.auth-captcha-image img')
    const imageField = await page.$('.auth-captcha-field input')
    await withCaptchaPending(() => page.click('.auth-captcha-image'), async () => {
        assert.equal(await imageField.evaluate(node => node.isConnected && node.disabled), true)
        assert.equal(await page.$eval('.auth-captcha-actions button[type=submit]', node => node.disabled), true)
    })
    await page.waitForFunction(() => !document.querySelector('.auth-captcha-field input')?.disabled)
    assert.equal(await imageField.evaluate(node => node === document.querySelector('.auth-captcha-field input')), true)
    await imageField.dispose()
    await fill('input[aria-label="图形验证码"]', '4321'); await click('确认', '.arco-modal')
    await page.waitForFunction(() => document.body.textContent.includes('验证码已发送'))
    assert.equal(state.calls.find(call => call.route === '/email/code').body.action, 'register')
    await fill('input[autocomplete=one-time-code]', '123456')
    const passwordInputs = await page.$$('input[autocomplete=new-password]')
    await passwordInputs[0].type('Safe!92xy'); await passwordInputs[1].type('Safe!92xy')
    await fill('input[aria-label=Company]', 'Fixture Company'); await accept(); await doubleClick('注册并登录')
    await signedIn()
    const registration = state.calls.find(call => call.route === '/register').body
    assert.equal(registration.password, 'Safe!92xy')
    assert.equal(registration.customfield.addon_client_custom_field['7'], 'Fixture Company')
    assert.equal(registration.code, '123456')
    assert.equal(state.calls.filter(call => call.route === '/register').length, 1)
    checks.push('registration code/captcha and required plugin fields preserve API contracts')

    fixture()
    await open('forget')
    await fill('input[autocomplete=username]', 'reset@example.test'); await fill('input[autocomplete=one-time-code]', '654321')
    const resetInputs = await page.$$('input[autocomplete=new-password]')
    await resetInputs[0].type('New!92xy'); await resetInputs[1].type('New!92xy')
    await accept(); await click('重置密码并登录'); await signedIn()
    assert.equal(state.calls.find(call => call.route === '/account/password_reset').body.password, 'New!92xy')
    assert.equal(decrypt(state.calls.find(call => call.route === '/login').body.password), 'New!92xy')
    checks.push('password reset and automatic login use their distinct original password formats')

    fixture({ widget: true, common: { ...common, captcha_client_password_reset: 1 } })
    await open('forget')
    await fill('input[autocomplete=username]', 'reset@example.test')
    await page.evaluate(() => {
        window.fixturePreviousCaptchaSuccess = window.captchaCheckSuccsss = () => {}
        window.fixturePreviousCaptchaCancel = window.captchaCheckCancel = () => {}
    })
    await withCaptchaPending(() => click('获取验证码'))
    await openWidget()
    await page.evaluate(() => { window.fixtureStaleCaptchaSuccess = window.captchaCheckSuccsss })
    await page.$eval('#fixture-widget-cancel', button => button.click())
    await page.waitForSelector(widgetSelector, { hidden: true })
    assert.equal(await page.$('.auth-captcha-recovery, .client-auth__alert'), null)
    assert.equal(await page.evaluate(() => window.captchaCheckSuccsss === window.fixturePreviousCaptchaSuccess &&
        window.captchaCheckCancel === window.fixturePreviousCaptchaCancel), true)
    assert.equal(state.calls.some(call => [widgetVerifyRoute, '/email/code'].includes(call.route)), false)
    await click('获取验证码')
    await openWidget()
    await page.evaluate(() => window.fixtureStaleCaptchaSuccess(true, 'stale-captcha', 'stale-token'))
    await page.waitForNetworkIdle({ idleTime: 100 })
    assert.equal(state.calls.some(call => call.route === '/email/code'), false)
    assert.ok(await page.$(widgetSelector))
    await page.$eval('#fixture-widget-fetch', button => button.click())
    await page.waitForFunction(() => document.body.textContent.includes('验证码已发送'))
    await page.waitForSelector(widgetSelector, { hidden: true })
    assert.equal(await page.evaluate(() => window.captchaCheckSuccsss === window.fixturePreviousCaptchaSuccess &&
        window.captchaCheckCancel === window.fixturePreviousCaptchaCancel), true)
    assert.equal(state.calls.filter(call => call.route === '/captcha').length, 2)
    assert.deepEqual(state.calls.find(call => call.route === widgetVerifyRoute), { route: widgetVerifyRoute, method: 'POST', body: widgetProof })
    assert.deepEqual(state.calls.find(call => call.route === '/email/code').body, { action: 'password_reset', email: 'reset@example.test', ...widgetResult })
    checks.push('provider callbacks restore on cancel or success, and a cancelled callback cannot resolve the new challenge')

    fixture({challenge:'captcha'})
    await open('oauth', '&ticket=fixture-ticket&token=fixture-wx-token')
    await fill('input[autocomplete=username]', 'bind@example.test'); await fill('input[autocomplete=one-time-code]', '654321'); await accept(); await click('关联并登录')
    await page.waitForSelector('.auth-captcha-image img');await fill('input[aria-label="图形验证码"]','4321');await click('确认','.arco-modal');await signedIn()
    assert.equal(state.calls.find(call => call.route === '/mp_weixin_notice/qrcode/bind_client').body.ticket, 'fixture-ticket')
    const wxBindings=state.calls.filter(call=>call.route==='/mp_weixin_notice/qrcode/bind_client')
    assert.equal(wxBindings.length,2)
    assert.equal(wxBindings[1].body.token,'fixture-wx-token')
    assert.equal(wxBindings[1].body.captcha,'4321')
    checks.push('WeChat authorization binding preserves ticket and QR token through a server-requested captcha challenge')

    fixture({ bindingFields: [{ id: 17, name: 'Department', type: 'dropdown_text', required: 1, options: ['Team', 'Unit'] }] })
    await open('oauth', '&ticket=fixture-ticket&token=fixture-wx-token')
    await fill('input[autocomplete=username]', 'bind@example.test')
    await fill('input[autocomplete=one-time-code]', '654321')
    await accept(); await click('关联并登录')
    await fill('input[aria-label="Department"]', 'Marketing')
    await fill('input[autocomplete=username]', 'another@example.test')
    assert.equal(await page.$eval('input[autocomplete=one-time-code]', input => input.value), '')
    await fill('input[autocomplete=one-time-code]', '765432')
    await page.waitForSelector('input[aria-label="Department"]', { hidden: true })
    await click('关联并登录')
    await fill('input[aria-label="Department"]', 'Finance')
    await click('关联并登录'); await signedIn()
    const fieldBinds = state.calls.filter(call => call.route === '/mp_weixin_notice/qrcode/bind_client')
    assert.deepEqual(fieldBinds.map(call => call.body.customfield), [undefined, undefined, { addon_client_custom_field: { 17: 'Team|Finance' } }])
    assert.equal(fieldBinds[2].body.token, 'fixture-wx-token')
    checks.push('WeChat binding requests registration fields per account and submits the selected prefix and text')

    fixture({challenge:'captcha'})
    await open('oauth')
    await fill('input[autocomplete=username]','bind@example.test');await fill('input[autocomplete=one-time-code]','654321');await accept();await click('关联并登录')
    await page.waitForSelector('.auth-captcha-image img')
    await fill('input[aria-label="图形验证码"]','5643');await click('确认','.arco-modal');await signedIn()
    const bindings=state.calls.filter(call=>call.route==='/oauth/client/bind')
    assert.equal(bindings.length,2)
    assert.equal(bindings[1].body.captcha,'5643')
    assert.equal(bindings[1].body.token,'fixture-captcha-token')
    checks.push('OAuth binding retains the original server-requested image challenge and retries only with verified captcha/token')

    fixture({common:{...common,captcha_client_login:1}})
    await open('oauth')
    await fill('input[autocomplete=username]','bind@example.test');await fill('input[autocomplete=one-time-code]','654321');await accept();await click('关联并登录')
    await page.waitForSelector('.auth-captcha-image img')
    assert.equal(state.calls.some(call=>call.route==='/oauth/client/bind'),false)
    await fill('input[aria-label="图形验证码"]','8754');await click('确认','.arco-modal');await signedIn()
    assert.equal(state.calls.find(call=>call.route==='/oauth/client/bind').body.captcha,'8754')
    assert.equal(state.calls.find(call=>call.route==='/oauth/client/bind').body.token,'fixture-captcha-token')
    checks.push('configured OAuth login captcha blocks binding until verification, independently of the code-sending captcha switch')

    fixture({ common: { ...common, first_login_type: 'mp_weixin_notice', plugin_configuration: { mp_weixin_notice: { scan_login: 1 } } } })
    await page.evaluate(() => localStorage.removeItem('jwt'))
    await page.goto(`${url}__auth_verify?mode=login`, { waitUntil: 'networkidle0' })
    await page.waitForFunction(() => document.body.textContent.includes('Enabled account'))
    await click('继续登录'); await signedIn()
    assert.equal(state.calls.find(call => call.route === '/mp_weixin_notice/qrcode/select_client_login').body.client_id, 2)
    checks.push('WeChat scan login and enabled-account selection')

    fixture({ common: { ...common, oauth: [{ name: 'Mock', title: 'Mock provider' }] } })
    await open(); await click('Mock provider'); await signedIn()
    assert.equal(state.calls.filter(call => call.route === '/oauth/token').length, 1)
    checks.push('third-party authorization popup and callback token exchange')

    fixture()
    await page.setViewport({ width: 390, height: 844 })
    await open()
    await page.evaluate(() => localStorage.setItem('arco-locale', 'en-US'))
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.client-auth__panel form')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.ok(await page.evaluate(() => document.body.textContent.includes('Sign in')))
    await page.screenshot({ path: path.join(output, 'login-mobile-en.png'), fullPage: true })
    await page.evaluate(() => localStorage.setItem('arco-locale', 'zh-HK'))
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.client-auth__panel form')
    assert.ok(await page.evaluate(() => document.body.textContent.includes('郵箱')))
    checks.push('English and Traditional Chinese at a narrow viewport')

    fixture({fields:Array.from({length:5},(_,index)=>({id:index+10,name:`Fixture field ${index+1}`,type:'text',required:1}))})
    await open('regist')
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight&&getComputedStyle(document.querySelector('.client-auth__panel')).overflowY==='visible'),true)
    await page.$eval('button[type=submit]',node=>node.scrollIntoView({block:'center'}))
    await page.screenshot({path:path.join(output,'regist-original-mobile-long.png'),fullPage:true})
    checks.push('long registration fields remain reachable through natural mobile document scrolling')

    const widths=[1440,1024,768,390,360],visualMatrix=[]
    for(const mode of ['login','regist','forget','oauth']){
        fixture({common:{...common,oauth:[{name:'Mock',title:'Fixture authorization provider with a long descriptive name'}]},fields:[{id:50,name:'Fixture registration field with a long descriptive label '.repeat(3),type:'text',required:1}],branding:{...branding,login_tit:`<h1>${'LongPromotionTitle'.repeat(8)}</h1>`,login_tips:`<h2>${'Configured description with long content. '.repeat(10)}</h2>`,login_urlname:'Configured promotion link with a long descriptive label',copyright:`<p>${'ConfiguredCopyright'.repeat(12)}</p>`}})
        await open(mode)
        for(const language of ['zh-CN','en-US','zh-HK']){
            await page.evaluate(async language=>{const {default:i18n}=await import('/src/i18n/index.js');i18n.global.locale.value=language},language)
            for(const width of widths)for(const height of [900,768,667,568]){
                await page.setViewport({width,height})
                await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
                const layout=await page.evaluate(()=>{
                    const main=document.querySelector('.client-auth__heading h1'),promotion=document.querySelector('.client-auth__promotion-title h1'),description=document.querySelector('.client-auth__promotion-text h2')
                    const panels=[...document.querySelectorAll('.client-auth__panel,.client-auth__promotion,.client-auth__providers')].filter(node=>node.getClientRects().length)
                    const rect=selector=>{const node=document.querySelector(selector);return node?.getClientRects().length&&getComputedStyle(node).display!=='none'?node.getBoundingClientRect():null},overlap=(a,b)=>Boolean(a&&b&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
                    const panel=rect('.client-auth__panel'),logo=rect('.client-auth__logo'),promo=rect('.client-auth__promotion'),footer=rect('.client-auth__footer')
                    return {pageOverflow:document.documentElement.scrollHeight>innerHeight+1,overflow:document.documentElement.scrollWidth>innerWidth+1,panels:panels.filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.className),collision:overlap(panel,logo)||overlap(panel,footer)||overlap(promo,logo)||overlap(promo,footer),panelWidth:panel.width,panelHeight:panel.height,title:parseFloat(getComputedStyle(main).fontSize),promotion:parseFloat(getComputedStyle(promotion).fontSize),description:parseFloat(getComputedStyle(description).fontSize)}
                })
                assert.deepEqual([layout.overflow,layout.panels,layout.collision],[false,[],false],`${mode}/${language}/${width}x${height}: ${JSON.stringify(layout)}`)
                if(width>768 && mode!=='oauth') assert.equal(layout.pageOverflow,false,JSON.stringify({mode,language,width,height,layout}))
                assert.ok(layout.title<=28&&layout.promotion<=24&&layout.description<=14.5,`${mode}/${language}/${width}: title caps and promotion copy`)
                visualMatrix.push({mode,language,width,height,...layout})
                if(language==='en-US'&&([1024,360].includes(width)&&height===900||[1024,768,390].includes(width)&&height===568))await page.screenshot({path:path.join(output,`${mode}-${width}x${height}-long-en.png`),fullPage:true})
            }
        }
    }
    fs.writeFileSync(path.join(output,'visual-matrix.json'),JSON.stringify(visualMatrix,null,2))
    checks.push('240 authentication layouts: five widths, four screen heights, three languages, four modes and long configured HTML; no horizontal overflow, logo/footer overlap, or oversized titles')

    const noResizeObserver=await page.evaluateOnNewDocument(()=>{delete window.ResizeObserver})
    fixture();await page.setViewport({width:390,height:844});await open()
    assert.equal(await page.evaluate(()=>typeof window.ResizeObserver),'undefined')
    await page.$eval('.client-auth__tabs [role=tab]:last-child',node=>node.click())
    const sliderAligned=()=>{const button=document.querySelector('.client-auth__tabs [aria-selected=true]')?.getBoundingClientRect(),slider=document.querySelector('.client-auth__tabs .client-tabs__slider')?.getBoundingClientRect();return button&&slider&&Math.abs(button.left-slider.left)<1&&Math.abs(button.width-slider.width)<1}
    await page.waitForFunction(sliderAligned,{polling:'raf',timeout:2000})
    await page.$eval('.client-auth__tabs [aria-selected=true]',node=>{node.style.paddingRight='28px'})
    await page.setViewport({width:768,height:844});await page.waitForFunction(sliderAligned,{polling:'raf',timeout:2000})
    await page.removeScriptToEvaluateOnNewDocument(noResizeObserver.identifier)
    checks.push('without ResizeObserver, email/phone selection and resized tab width still align the slider without runtime errors')

    await page.evaluate(() => sessionStorage.setItem('viewNewObjData', JSON.stringify({ title: 'Preview title', content: '<p>Safe message</p><script>window.previewExecuted=true</script><img src=x onerror="window.previewExecuted=true">', attachment: [{ name: 'Receipt', url: 'javascript:alert(1)' }] })))
    await open('news')
    await page.waitForSelector('.client-news-preview__content')
    assert.equal(await page.evaluate(() => window.previewExecuted), undefined)
    assert.equal(await page.$('.client-news-preview__attachments'), null)
    await open('status')
    await page.waitForSelector('.arco-result')
    assert.deepEqual(errors, [])
    checks.push('safe news preview, attachment URLs, and native error states')
    console.log(JSON.stringify({ passed: checks.length, checks, runtimeErrors: errors, screenshots: output }, null, 2))
    }
} catch (cause) {
    await page.screenshot({path:path.join(output,'failure.png'),fullPage:true})
    console.error(JSON.stringify({ body: await page.evaluate(() => document.body.textContent), overflow:await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(node=>node.getClientRects().length&&node.getBoundingClientRect().right>innerWidth+1).map(node=>({class:node.className,right:node.getBoundingClientRect().right,width:node.getBoundingClientRect().width,visibility:getComputedStyle(node).visibility,position:getComputedStyle(node).position})).slice(0,30)), requests: state.calls.map(({ route, method }) => ({ route, method })) }, null, 2))
    throw cause
} finally { await browser.close(); await server.close() }
