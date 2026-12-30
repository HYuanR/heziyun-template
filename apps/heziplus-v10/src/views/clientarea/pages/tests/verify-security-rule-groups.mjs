import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'
import { parse, compileScript, compileTemplate, compileStyle } from 'vue/compiler-sfc'

// Original group_rules.js batchArr has remote (4), web (2), and database (5) groups.
// Every write below is intercepted; this check never sends a real security rule.
const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const output = path.join(root, '.tmp/clientarea-security-rule-groups')
fs.mkdirSync(output, { recursive: true })
const filename = path.join(root, 'src/views/clientarea/pages/SecurityRules.vue')
const { descriptor, errors } = parse(fs.readFileSync(filename, 'utf8'))
const script = compileScript(descriptor, { id: 'rule-group-check' })
assert.deepEqual([...errors, ...compileTemplate({ source: descriptor.template.content, filename, id: 'rule-group-check', compilerOptions: { bindingMetadata: script.bindings } }).errors, ...descriptor.styles.flatMap(style => compileStyle({ source: style.content, filename, id: 'rule-group-check', scoped: style.scoped }).errors)], [])
const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style></head><body class="hezi-clientarea"><div id="app" class="clientarea-app"></div><script type="module">
import {createApp} from 'vue';import App from '/src/views/clientarea/pages/SecurityRules.vue';import i18n from '/src/i18n/index.js';import {setTheme} from '/src/theme/index.js';import '/node_modules/@arco-design/web-vue/dist/arco.css';import '/src/views/clientarea/styles.less';import '/src/views/clientarea/dark.less';
const query=new URLSearchParams(location.search);i18n.global.locale.value=query.get('locale')||'en-US';setTheme(query.get('theme')||'light');createApp(App,{permissions:'all',context:{permissionsLoaded:true}}).use(i18n).mount('#app');
</script></body></html>`
const server = await createServer({ root, configFile: false, appType: 'custom', cacheDir: path.join(root, '.tmp/clientarea-rule-groups-vite'), plugins: [vue()], resolve: { alias: { '@': path.join(root, 'src') } }, server: { host: '127.0.0.1', port: 0, watch: null, hmr: false } })
server.middlewares.use(async (request, response, next) => {
    if (request.url.startsWith('/__rule_groups')) { response.setHeader('Content-Type', 'text/html'); response.end(await server.transformIndexHtml(request.url, html)) }
    else next()
})
await server.listen()
let browser
const writes = [], runtimeErrors = [], layouts = []
const expected = ['ssh','rdp','telnet','icmp','http','https','mysql','mssql','postgresql','oracle','redis']
try {
    browser = await puppeteer.launch({ headless: true, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync) })
    const page = await browser.newPage()
    page.setDefaultTimeout(10000)
    page.on('pageerror', error => runtimeErrors.push(error.message))
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.pathname.startsWith('/console/v1/')) {
            const endpoint = url.pathname.replace('/console/v1', '')
            if (request.method() !== 'GET') writes.push({ endpoint, method: request.method(), data: JSON.parse(request.postData() || '{}') })
            return request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 200, data: { list: [], count: 0 } }) })
        }
        if (url.origin !== new URL(server.resolvedUrls.local[0]).origin && !url.href.startsWith('data:')) return request.abort()
        request.continue()
    })
    const group = key => `[data-preset-group=${key}]`
    const parent = key => `${group(key)}>.arco-checkbox input`
    async function checked(key) { return page.$eval(group(key), node => ({ checked: node.firstElementChild.querySelector('input').checked, mixed: node.firstElementChild.classList.contains('arco-checkbox-indeterminate'), children: [...node.querySelectorAll('.arco-checkbox-group input')].filter(input => input.checked).map(input => input.value) })) }
    async function toggle(key) { await page.click(`${group(key)}>.arco-checkbox .arco-checkbox-icon`) }
    async function button(label) { await page.$$eval('button', (nodes,label) => nodes.find(node => node.textContent.trim() === label && node.getClientRects().length && !node.disabled).click(), label) }
    async function open(locale='en-US', theme='light') {
        await page.goto(`${server.resolvedUrls.local[0]}__rule_groups?id=4&locale=${locale}&theme=${theme}`, { waitUntil: 'networkidle0' })
        await page.waitForFunction(() => document.querySelectorAll('.rules-toolbar button')[1]?.disabled === false)
        await page.$$eval('.rules-toolbar button', nodes => nodes[1].click())
        await page.waitForSelector('.rules-preset-groups', { visible: true })
        await page.waitForFunction(() => !document.querySelector('.rules-preset-groups').closest('.arco-modal-wrapper')?.getAnimations({subtree:true}).some(animation => animation.playState === 'running'))
    }
    await page.setViewport({ width: 1440, height: 900 }); await open()
    assert.deepEqual(await page.$$eval('.rules-preset-group .arco-checkbox-group input', nodes => nodes.map(node => node.value)), expected)
    await toggle('remoteLogin'); assert.deepEqual(await checked('remoteLogin'), {checked:true,mixed:false,children:expected.slice(0,4)})
    assert.deepEqual(await checked('webServer'), {checked:false,mixed:false,children:[]})
    await toggle('webServer')
    await page.click(`${group('remoteLogin')} .arco-checkbox-group .arco-checkbox:first-child .arco-checkbox-icon`)
    assert.deepEqual(await checked('remoteLogin'), {checked:false,mixed:true,children:expected.slice(1,4)})
    assert.deepEqual(await checked('webServer'), {checked:true,mixed:false,children:expected.slice(4,6)})
    await toggle('remoteLogin'); await toggle('remoteLogin')
    assert.deepEqual(await checked('remoteLogin'), {checked:false,mixed:false,children:[]})
    assert.deepEqual(await checked('webServer'), {checked:true,mixed:false,children:expected.slice(4,6)})
    await page.focus(parent('database')); await page.keyboard.press('Space')
    assert.deepEqual(await checked('database'), {checked:true,mixed:false,children:expected.slice(6)})
    await page.$eval('.arco-modal .arco-input-wrapper input', node => { node.value='invalid';node.dispatchEvent(new Event('input',{bubbles:true})) })
    await button('Save'); await page.waitForFunction(() => document.querySelector('.arco-modal .arco-alert')?.textContent.includes('valid IPv4'))
    assert.equal(writes.length,0)
    await page.$eval('.arco-modal .arco-input-wrapper input', node => { node.value='0.0.0.0/0';node.dispatchEvent(new Event('input',{bubbles:true})) })
    await button('Save'); await page.waitForFunction(() => !document.querySelector('.rules-preset-groups'))
    assert.equal(writes.length,1)
    assert.deepEqual(writes[0], {endpoint:'/security_group/4/rule/batch',method:'POST',data:{id:'4',rule:expected.slice(4).map((protocol,index) => ({protocol,port:[80,443,3306,1433,5432,1521,6379][index],direction:'in',ip:'0.0.0.0/0',description:''}))}})
    for (const locale of ['zh-CN','en-US','zh-HK']) for (const theme of ['light','dark']) for (const width of [1440,360]) {
        await page.setViewport({width,height:900});await open(locale,theme)
        await toggle('remoteLogin')
        await page.click(`${group('remoteLogin')} .arco-checkbox-group .arco-checkbox:first-child .arco-checkbox-icon`)
        const layout = await page.evaluate(() => { const modal=document.querySelector('.arco-modal'), groups=document.querySelector('.rules-preset-groups');return {overflow:document.documentElement.scrollWidth>innerWidth+1,modalOverflow:modal.scrollWidth>modal.clientWidth+1,groupsOverflow:groups.scrollWidth>groups.clientWidth+1,parentCount:groups.querySelectorAll('.rules-preset-group>.arco-checkbox').length,childCount:groups.querySelectorAll('.arco-checkbox-group input').length,mixed:groups.querySelector('.arco-checkbox').classList.contains('arco-checkbox-indeterminate'),labels:[...groups.querySelectorAll('.rules-preset-group>.arco-checkbox')].map(node=>node.textContent.trim()),radius:getComputedStyle(modal).borderRadius} })
        assert.deepEqual([layout.overflow,layout.modalOverflow,layout.groupsOverflow,layout.parentCount,layout.childCount,layout.mixed,layout.radius],[false,false,false,3,11,true,'0px'])
        if(locale==='zh-CN')assert.deepEqual(layout.labels,['远程登录','Web 服务','数据库'])
        if(locale==='en-US')assert.deepEqual(layout.labels,['Remote login','Web server','Database'])
        if(locale==='zh-HK')assert.deepEqual(layout.labels,['遠程登錄','Web 服務','數據庫'])
        layouts.push({locale,theme,width,...layout})
        if(locale==='zh-CN')await page.screenshot({path:path.join(output,`rules-${width}-${theme}.png`),fullPage:true})
    }
    fs.writeFileSync(path.join(output,'layouts.json'),JSON.stringify(layouts,null,2))
    assert.deepEqual(runtimeErrors,[])
    console.log(JSON.stringify({passed:true,checks:'11 presets and original order; group select/deselect, partial selection, isolated groups, Space key, unchanged validation and batch payload; 12 three-language/light-dark/desktop-360 layouts',runtimeErrors,mockedWrites:writes.length,screenshots:output},null,2))
} finally { await browser?.close(); await server.close() }
