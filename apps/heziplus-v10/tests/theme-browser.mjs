import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
import puppeteer from 'puppeteer'

const fixtureHtml = `<div id="app"></div><script type="module">
import {createApp,ref} from '/node_modules/.vite/deps/vue.js'
import ModuleConfiguration from '/src/views/commerce/components/ModuleConfiguration.vue'
import i18n from '/src/i18n/index.js'
import '/src/theme/index.js'
createApp({components:{ModuleConfiguration},setup(){const module=ref(null);window.moduleReference=module;return{module}},template:'<ModuleConfiguration ref="module" product-id="5" />'}).use(i18n).mount('#app')
</script>`
const server = await createServer({ server:{host:'127.0.0.1',port:0,hmr:false,watch:null}, plugins:[{name:'theme-module-fixture',configureServer(server){server.middlewares.use((request,response,next)=>{if(request.url !== '/__theme-module')return next();response.setHeader('Content-Type','text/html');response.end(fixtureHtml)})}}] })
await server.listen()
const base = server.resolvedUrls.local[0].replace(/\/$/,'')
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await puppeteer.launch({headless:true,executablePath})
const errors=[], writes=[]
const output='.tmp/theme-check'
await mkdir(output,{recursive:true})
const account={id:42,username:'Theme fixture',email:'theme@example.test',credit:'120.00',host_num:1,host_active_num:1,customfield:{is_sub_account:0}}
const product={id:5,name:'Theme server',product_name:'Theme product',status:'Active',due_time:1900000000}
async function prepare(page) {
    page.on('pageerror',error=>errors.push(error.message))
    await page.setViewport({width:1440,height:900})
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
    await page.setRequestInterception(true)
    page.on('request',request=>{
        const url=new URL(request.url())
        if(url.origin!==base)return request.abort()
        if(url.pathname.startsWith('/src/utils/jwtVerifier'))return request.respond({status:200,contentType:'application/javascript',body:'export default {install(){}}'})
        if(['/src/views/header/index.js','/src/views/footer/index.js'].includes(url.pathname))return request.respond({status:200,contentType:'application/javascript',body:''})
        if(url.pathname==='/home.htm')return request.respond({status:200,contentType:'text/html',body:`<html id="addons_js" addons_js='[]'></html>`})
        if(url.pathname==='/cart/goods_iframe.htm')return request.respond({status:200,contentType:'text/html',body:`<!doctype html><html><head><style>.goods,.template{background:#fff;color:#333}.el-input__inner{background:#fff;color:#333;border:1px solid #ddd}</style></head><body><div class="goods"><div class="template"><label>Module field <input class="el-input__inner" value="Fixture configuration"></label></div></div><script>document.querySelector('.template').__vue__={};addEventListener('message',function(event){if(event.origin===location.origin&&event.data.type==='iframeBuy')parent.postMessage({type:'iframeBuy',params:{product_id:5,config_options:{fixture:'unchanged'},qty:1}},location.origin)})</script></body></html>`})
        if(!url.pathname.startsWith('/console/v1/'))return request.continue()
        if(request.method()!=='GET')writes.push(url.pathname)
        const path=url.pathname.replace('/console/v1','')
        let data={list:[],count:0}
        if(path==='/account'||path==='/index')data={account}
        if(path==='/common')data={website_name:'Theme fixture',currency_prefix:'¥',recharge_open:1,login_email_password:1,login_phone_password:1}
        if(path==='/menu')data={menu:[{id:1,name:'Overview',url:'home.htm'},{id:2,name:'Services',child:[{id:3,name:'Products',url:'productList.htm'},{id:4,name:'Finance',url:'finance.htm'}]}]}
        if(path==='/client/host')data={list:[product],count:1}
        if(path==='/huixin/getMy')data={introduce:'Theme fixture support',commitment:'Fixture promise'}
        return request.respond({status:200,contentType:'application/json',body:JSON.stringify({status:200,data})})
    })
}
async function mode(page,value) { await page.evaluate(async value=>(await import('/src/theme/index.js')).setTheme(value),value);await page.waitForFunction(value=>document.documentElement.dataset.theme===value&&document.body.getAttribute('arco-theme')===value,{},value) }
async function settings(page) { await page.click('.client-settings-trigger');await page.waitForSelector('.appearance-settings') }
try {
    const page=await browser.newPage();await prepare(page)
    await page.evaluateOnNewDocument(()=>{
        localStorage.setItem('jwt','theme-fixture-jwt')
        if(!localStorage.getItem('__theme_fixture_seed')){
            localStorage.setItem('__theme_fixture_seed','1')
            localStorage.setItem('hui_theme_settings',JSON.stringify({headerColor:'#00f',asideColor:'#202020',menuMode:'dropdown',density:'standard'}))
        }
    })
    await page.goto(`${base}/clientarea.html?view=home`,{waitUntil:'networkidle0'})
    await page.waitForSelector('.hp-profile')
    assert.equal(await page.$eval('.client-header',node=>getComputedStyle(node).backgroundColor),'rgb(0, 0, 255)','Legacy three-digit HEX is preserved')
    const submenu='.clientarea-app > .client-sidebar .arco-menu-inline-header'
    const subitems='.clientarea-app > .client-sidebar .arco-menu-inline-content'
    assert.equal(await page.$eval(subitems,node=>node.getBoundingClientRect().height),0,'Dropdown starts collapsed')
    await page.click(submenu)
    assert.ok(await page.$eval(subitems,node=>node.getBoundingClientRect().height)>0,'Dropdown opens on click')
    await page.click(submenu)
    assert.equal(await page.$eval(subitems,node=>node.getBoundingClientRect().height),0,'Dropdown closes on click')
    await page.evaluate(async()=>{(await import('/src/views/clientarea/appearance.js')).appearance.menuMode='expanded'})
    await page.waitForFunction(()=>document.querySelector('.clientarea-app > .client-sidebar .arco-menu-inline-content').getBoundingClientRect().height>0)
    await page.click(submenu)
    assert.ok(await page.$eval(subitems,node=>node.getBoundingClientRect().height)>0,'Expanded mode keeps children visible')
    const standard=await page.$eval('.hp-products .arco-table-td',node=>node.getBoundingClientRect().height)
    await page.evaluate(async()=>{(await import('/src/views/clientarea/appearance.js')).appearance.density='compact'})
    await page.waitForFunction(()=>document.documentElement.dataset.huiDensity==='compact')
    assert.ok(await page.$eval('.hp-products .arco-table-td',node=>node.getBoundingClientRect().height)<standard,'Compact density actually reduces row height')
    await settings(page);await page.click('[data-theme-mode="dark"]')
    await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark')
    assert.equal(await page.$eval('.client-header',node=>getComputedStyle(node).backgroundColor),'rgb(25, 28, 36)')
    assert.equal(await page.$eval('.hp-profile',node=>getComputedStyle(node).backgroundColor),'rgb(25, 28, 36)')
    await page.evaluate(async()=>{const{appearance}=await import('/src/views/clientarea/appearance.js');appearance.headerColor='#263442';appearance.asideColor='#121721'})
    await mode(page,'light')
    assert.equal(await page.$eval('.client-header',node=>getComputedStyle(node).backgroundColor),'rgb(0, 0, 255)','Light palette restored')
    await mode(page,'dark')
    assert.equal(await page.$eval('.client-header',node=>getComputedStyle(node).backgroundColor),'rgb(38, 52, 66)','Dark palette restored')
    await page.screenshot({path:`${output}/settings-dark.png`,fullPage:true})
    await page.reload({waitUntil:'networkidle0'});await page.waitForSelector('.hp-profile')
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark')
    assert.equal(await page.$eval('.client-header',node=>getComputedStyle(node).backgroundColor),'rgb(38, 52, 66)')
    const other=await browser.newPage();await prepare(other)
    await other.goto(`${base}/clientarea.html?view=home`,{waitUntil:'networkidle0'});await other.waitForSelector('.hp-profile')
    await page.evaluate(async()=>{(await import('/src/views/clientarea/appearance.js')).appearance.headerColor='#3a4655'})
    await other.waitForFunction(()=>getComputedStyle(document.querySelector('.client-header')).backgroundColor==='rgb(58, 70, 85)')
    await other.goto(`${base}/bt.html`,{waitUntil:'networkidle0'});await other.waitForSelector('.bt-page')
    assert.equal(await other.evaluate(()=>document.body.getAttribute('arco-theme')),'dark','Theme follows navigation outside the member console')
    await mode(page,'light')
    await other.waitForFunction(()=>document.documentElement.dataset.theme==='light')
    await mode(other,'dark')
    await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark')
    await other.goto(`${base}/__theme-module`,{waitUntil:'networkidle0'})
    await other.waitForFunction(()=>document.querySelector('.module-configuration')?.getAttribute('aria-busy')==='false')
    const frame=other.frames().find(frame=>frame.url().includes('/cart/goods_iframe.htm'))
    assert.equal(await frame.evaluate(()=>document.documentElement.dataset.theme),'dark')
    assert.notEqual(await frame.$eval('.el-input__inner',node=>getComputedStyle(node).backgroundColor),'rgb(255, 255, 255)','Controlled module iframe is dark')
    assert.deepEqual(await other.evaluate(()=>window.moduleReference.value.requestConfiguration()),{product_id:5,config_options:{fixture:'unchanged'},qty:1},'Module bridge remains unchanged')
    await mode(other,'light');await frame.waitForFunction(()=>document.documentElement.dataset.theme==='light')
    assert.equal(await frame.$eval('body',node=>getComputedStyle(node).backgroundColor),'rgb(255, 255, 255)')
    await other.close()
    await mode(page,'dark')
    await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('Fixture storage failure','QuotaExceededError')}})
    await mode(page,'light')
    await settings(page)
    assert.match(await page.$eval('.appearance-settings__footer',node=>node.innerText),/无法保存/)
    await page.click('.appearance-settings__footer button')
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'light')
    assert.equal(await page.$eval('.client-header',node=>getComputedStyle(node).backgroundColor),'rgb(255, 255, 255)','Reset remains usable when storage is blocked')
    assert.deepEqual(writes,[])
    assert.deepEqual(errors,[])
    console.log('PASS global appearance: legacy settings/3-digit HEX, real submenu modes and compact density, independent palettes, reload, marketing navigation, cross-tab synchronization, storage failure/reset, controlled module iframe theme and unchanged bridge; no real API writes.')
} finally { await browser.close();await server.close() }
