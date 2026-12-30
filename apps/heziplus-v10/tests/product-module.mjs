import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {createServer as createHttpServer} from 'node:http'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'
import { renderClientareaTemplate } from './helpers/render-clientarea.mjs'

// The native shell and the installed modules run unchanged. All backend requests are local fixtures.
const built=process.argv.includes('--build')
const stylesOnly=process.argv.includes('--styles-only')
const root=fileURLToPath(new URL('../',import.meta.url)),legacy='D:/wwwroot/cloud.divcloud.cn/10.7.0/public',output=path.join(root,(built?'.tmp/product-module-build':'.tmp/product-module')+(stylesOnly?'-styles':''))
const heziTemplates=path.resolve(process.env.HEZI_MODULE_TEMPLATE_ROOT||legacy)
const entryDirectory=built?path.resolve(root,process.env.HEZI_MODULE_BUILD_DIR||'HeziPlus'):root
const defaultRuntime='/clientarea/template/pc/default/'
const unavailableRuntime='/clientarea/template/pc/Hezi/'
const unavailableRuntimeRequests=[]
fs.mkdirSync(output,{recursive:true})
const entrySource=fs.readFileSync(path.join(entryDirectory,'clientarea.html'),'utf8')
const entry=built?renderClientareaTemplate(entrySource):entrySource,documentEntry=fs.readFileSync(path.join(entryDirectory,'product-module.html'),'utf8')
function heziList(marker,module){
    const licenseSource=fs.readFileSync(path.join(heziTemplates,`plugins/server/${module}/template/clientarea/pc/Hezi/auth/License.php`),'utf8')
    const markup=licenseSource.match(new RegExp(`<<<'${marker}'\\r?\\n([\\s\\S]*?)\\r?\\n${marker};`))?.[1]
    assert.ok(markup?.includes(`id="cloudList" data-hezi-module="${module}"`),`Load the ${module} licensed list markup as a local fixture`)
    return markup
}
const templates={mf_cloud:heziList('HEZI_CLOUD_LIST','mf_cloud'),mf_dcim:fs.readFileSync(path.join(legacy,'plugins/server/mf_dcim/template/clientarea/pc/default/product_list.html'),'utf8')}
const heziDcimList=heziList('HEZI_LIST','mf_dcim')
templates.idcsmart_common=fs.readFileSync(path.join(legacy,'plugins/server/idcsmart_common/template/clientarea/pc/default/product_list.html'),'utf8')
templates.reidcsmart_common=fs.readFileSync(path.join(legacy,'plugins/reserver/idcsmart_common/template/clientarea/pc/default/product_list.html'),'utf8')
for(const module of ['mf_cloud','mf_dcim'])templates['re'+module]=fs.readFileSync(path.join(legacy,`plugins/reserver/${module}/template/clientarea/pc/default/product_list.html`),'utf8')
templates.scdn=templates.reidcsmart_common
templates.custom_cloud=templates.remf_cloud
templates.custom_wrapper='<div id="mainLoading" hidden style="display:none"></div><div class="column-id">{{label}}</div><script>setTimeout(function(){new Vue({el:".template",data:{label:"custom wrapper ready",loading:{list:false}}})},300)</script>'
templates.custom_status='<p class="module-static-status">Provisioning status</p>'
templates.custom_conditional='<div class="template" id="conditional-root" v-if="!loading"><span class="column-id">conditional root ready</span></div><script>const app=new Vue({el:"#conditional-root",data:{loading:true}});setTimeout(function(){app.loading=false},300)</script>'
templates.custom_assets='<link rel="stylesheet" href="/optional-fixture.css"><div v-cloak>{{label}}</div><script src="/optional-fixture.js"></script><script>setTimeout(function(){new Vue({el:".template",render:function(h){return h("div",[h("span",{class:"column-id"},"optional assets ready"),h("img",{attrs:{src:"/slow-module-fixture.png",alt:""}})])}})},300)</script>'
templates.original_shell='<div class="template" id="original-shell-fixture">Legacy console</div><script>new Vue({el:"#original-shell-fixture",mounted:function(){throw new Error("Fixture requires the original member shell")}})</script>'
const commonDetail=fs.readFileSync(path.join(legacy,'plugins/server/idcsmart_common/template/clientarea/pc/default/product_detail.html'),'utf8')
const resoldCommonDetail=fs.readFileSync(path.join(legacy,'plugins/reserver/idcsmart_common/template/clientarea/pc/default/product_detail.html'),'utf8')
const flowUsagePath='/plugins/addon/flow_packet/template/clientarea/flowPacketUsage.js'
const provisionStatusPaths=['/idcsmart_common/host/10/provision/status','/reidcsmart_common/host/10/provision/status']
let flowUsageEnabled=false,flowUsageRequests=0
let renewalStatus=0,holdRenewReload=false,heldRenewReload
// Simulate the normal no-addons response for a filesystem-only test. The optional
// live-template pass obtains the same two fragments from the original public PHP renderer.
const renderedDetail=process.argv.includes('--rendered-detail')
async function originalDetail(theme) {
    const response=await fetch('http://127.0.0.1/module/mf_dcim/product_detail.htm?theme='+theme,{signal:AbortSignal.timeout(15000)})
    assert.equal(response.status,200)
    const html=await response.text()
    const start=html.search(/<link[^>]+href="\/plugins\/server\/mf_dcim\/template\/clientarea\/pc\//)
    const end=html.indexOf('</script>',html.indexOf('/js/dcimDetail.js',start))
    assert.ok(start>=0 && end>start,'The original PHP renderer returned a detail fragment')
    const fragment=html.slice(start,end+'</script>'.length)
    assert.ok(fragment.includes('id="product_detail_cloud"')&&!fragment.includes('{foreach'))
    if(theme==='Hezi')assert.ok(fragment.includes('hezi-instance-info'))
    fs.writeFileSync(path.join(output,'rendered-dcim-'+theme+'.html'),fragment)
    return fragment
}
const defaultDetail=renderedDetail?await originalDetail('default'):fs.readFileSync(path.join(legacy,'plugins/server/mf_dcim/template/clientarea/pc/default/product_detail.html'),'utf8').replace(/\{foreach \$addons as \$addon\}[\s\S]*?\{\/foreach\}/g,'')
const dcimDetail=renderedDetail?await originalDetail('Hezi'):defaultDetail
const defaultDetailPath='/console/v1/heziplus/productdetail'
let defaultDetailMode='ready'
let networkSecurityStatus=200
const menu=[{id:1,name:'Overview',url:'home.htm'},{id:2,name:'Products',child:[{id:5,name:'Cloud servers',url:'product.htm?m=5',module:'mf_cloud',show_quick_order:1,quick_order_url:'/goods.htm?id=123'},{id:2636,name:'Dedicated servers',url:'product.htm?m=2636',module:'mf_dcim'}]},{id:7,name:'Account',url:'account.htm'}]
menu[1].child.push({id:4502,name:'Dedicated servers (Hezi)',url:'product.htm?m=4502',module:'mf_dcim'})
const account={id:7,username:'Fixture customer',email:'fixture@example.test',credit:'128.50',customfield:{is_sub_account:0}},common={website_name:'Module fixture',currency_prefix:'¥',currency_suffix:'元',currency_code:'CNY',lang_home_open:0}
const host={id:20,product_name:'Fixture module server',name:'fixture-host-20',status:'Active',order_id:99,active_time:1700000000,due_time:1900000000,client_notes:'Fixture notes',addition:{username:'fixture-root'}}
const hostDetail={host:{...host,product_name:'DCIM自定义-示例',product_id:30,billing_cycle_name:'月',first_payment_amount:'644.00',renew_amount:'644.00'},self_defined_field:[]}
const commonHost={...host,id:10,product_id:3,product_name:'Common detail fixture',billing_cycle_name:'Monthly',first_payment_amount:'15.50',renew_amount:'16.00',module_type:'financecloud',flow_packet_supported:true,flow_packet_resource_supported:true,dedicatedip:'192.0.2.10',assignedips:'192.0.2.10,2001:db8::10',username:'fixture-user',port:5222}
const row={...host,country:'Test country',country_code:'US',city:'Fixture city',area:'Fixture area',dedicate_ip:'192.0.2.20',assign_ip:'',ip_num:1,power_status:'on',image_name:'Debian',image_icon:'Debian',billing_cycle:'recurring_prepayment',show_base_info:1,base_info:'2 cores / 4 GB',self_defined_field:{},is_auto_renew:0}
let mode='valid',metadata='valid',listMode='valid',assetFailure=false,externalRequests=[],requests=[],runtimeErrors=[],results=[],browser,page,diagnostics=[],heldContent=[]
let heldImage,heldDefaultImage
const originalRoutes=[],defaultDetailRequests=[]
menu[1].child.push({id:2453,name:'DCIM details',url:'product.htm?m=2453',module:'mf_dcim'});
let mockedLicenseChecks=0,holdCommonList=false
menu[1].child.push({id:2634,name:'Common products',url:'product.htm?m=2634',module:'idcsmart_common'})
menu[1].child.push({id:4492,name:'Resold common products',url:'product.htm?m=4492',module:'reidcsmart_common'})
for(const [id,module] of [[4493,'remf_cloud'],[4494,'remf_dcim']])menu[1].child.push({id,name:module,url:`product.htm?m=${id}`,module})
for(const [id,module] of [[4495,'scdn'],[4496,'custom_cloud'],[4497,'custom_wrapper'],[4498,'custom_status'],[4499,'custom_conditional']])menu[1].child.push({id,name:module,url:`product.htm?m=${id}`,module})
for(const [id,module] of [[4500,'custom_assets'],[4501,'original_shell']])menu[1].child.push({id,name:module,url:`product.htm?m=${id}`,module})
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'}
let server
async function serve(req,res,next=()=>{res.statusCode=404;res.end()}){
    const pathname=new URL(req.url,'http://fixture.test').pathname
    if(pathname==='/__detail-runtime-test.html'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{display:block;border:0;width:100%;height:100vh}</style>');return}
    if(pathname==='/__legacy-dcim-icon-cache'){
        const stylesheet=dcimDetail.match(/href="([^"]+\/css\/module\.css\?[^"]+)"/)?.[1]
        res.setHeader('Content-Type','text/html; charset=windows-1252')
        res.end(`<!doctype html><link rel="stylesheet" href="${stylesheet}"><div id="product_detail_cloud" data-hezi-module="mf_dcim"><i class="el-icon-cpu"></i></div>`)
        return
    }
    if(['/clientarea.html','/product-module.html','/web/HeziPlus/product-module.html'].includes(pathname)){res.setHeader('Content-Type','text/html');const html=pathname==='/clientarea.html'?entry:documentEntry;res.end(built?html:await server.transformIndexHtml(req.url,html));return}
    if(built&&pathname.startsWith('/web/HeziPlus/')){
        const directory=entryDirectory,target=path.resolve(directory,pathname.slice('/web/HeziPlus/'.length))
        if(!target.startsWith(directory+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.statusCode=404;res.end();return}
        res.setHeader('Content-Type',types[path.extname(target)]||'application/octet-stream');res.end(fs.readFileSync(target));return
    }
    if(pathname==='/goods.html'){res.setHeader('Content-Type','text/html');res.end('<title>Native goods destination fixture</title>');return}
    if(pathname===flowUsagePath){
        flowUsageRequests++
        res.setHeader('Content-Type',flowUsageEnabled?'application/javascript':'text/html')
        res.end(flowUsageEnabled?`Vue.component('flow-packet-usage',{template:'<div data-flow-usage-fixture></div>'})`:'<!doctype html><title>Missing optional resource</title>')
        return
    }
    if(pathname.startsWith(unavailableRuntime)){res.statusCode=404;res.end();return}
    if(!pathname.startsWith('/upload/common/country/')&&!pathname.startsWith(defaultRuntime)&&!pathname.startsWith('/plugins/server/')&&!pathname.startsWith('/plugins/reserver/'))return next()
    const directory=/^\/plugins\/server\/mf_(?:cloud|dcim)\/template\/clientarea\/pc\/Hezi\//.test(pathname)?heziTemplates:legacy
    const target=path.resolve(directory,'.'+pathname),prefix=path.resolve(directory)+path.sep
    if(!target.startsWith(prefix)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.statusCode=404;res.end();return}
    if(renderedDetail&&pathname.includes('/mf_dcim/')&&pathname.endsWith('.css'))res.setHeader('Cache-Control','public, max-age=600')
    res.setHeader('Content-Type',types[path.extname(target)]||'application/octet-stream');res.end(fs.readFileSync(target))
}
if(built){server=createHttpServer((req,res)=>serve(req,res).catch(()=>{res.statusCode=500;res.end()}));await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))}
else{server=await createServer({root,configFile:false,appType:'custom',cacheDir:path.join(root,'.tmp/product-module-vite'),plugins:[vue()],resolve:{alias:{'@':path.join(root,'src')}},server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});server.middlewares.use(serve);await server.listen()}
const base=built?`http://127.0.0.1:${server.address().port}`:server.resolvedUrls.local[0].replace(/\/$/,'')
async function respond(request,data,status=200){if(request.isInterceptResolutionHandled())return;try{await request.respond({status:200,contentType:'application/json',body:JSON.stringify({status,msg:status===200?'':'Fixture module failure',data})})}catch(error){if(!/Invalid Interception|Target closed|Session closed/i.test(error.message))throw error}}
async function open(id=5,width=1440){await page.setViewport({width,height:900});await page.goto(`${base}/clientarea.html?view=product&m=${id}`,{waitUntil:'domcontentloaded'});await page.waitForSelector('.client-header')}
async function child(){const element=await page.waitForSelector('.product-module-page iframe');return element.contentFrame()}
async function ready(){await page.waitForFunction(()=>{const frame=document.querySelector('.product-module-page iframe');return frame&&getComputedStyle(frame).visibility==='visible'&&!document.querySelector('.product-module-page .module-loading')});const frame=await child();await frame.waitForSelector('.column-id');return frame}
// Keep exercising the standalone module runtime independently of the member detail route.
async function moduleDetailFixture(id,module,content){
    await page.goto(base+'/__detail-runtime-test.html')
    await page.evaluate(async config=>{
        const frame=document.createElement('iframe')
        frame.src='/product-module.html?id='+config.hostId
        await new Promise(resolve=>{frame.onload=resolve;document.body.append(frame)})
        frame.contentWindow.postMessage(config,location.origin)
    },{type:'hezi-module-init',hostId:String(id),menuId:'',session:'fixture',module,content,commonData:common,menu,
        theme:id===20?'dark':'light',language:renderedDetail&&id===20?'zh-cn':'en-us',addons:flowUsageEnabled?[{name:'FlowPacket'}]:[]})
    const frame=await (await page.$('iframe')).contentFrame()
    await frame.waitForSelector('[data-hezi-module-content]')
    return frame
}
async function openDefaultFrame(){
    const frame=await (await page.waitForSelector('.original-product-detail',{visible:true})).contentFrame()
    await frame.waitForSelector('#default-back',{visible:true})
    return frame
}
async function checkFrameResize(frame){
    const height=await page.$eval('.product-module-page iframe',node=>node.getBoundingClientRect().height)
    await frame.$eval('[data-hezi-module-content]',content=>{
        const probe=document.createElement('div')
        probe.dataset.moduleMeasureProbe=''
        probe.style.height='180px'
        content.append(probe)
    })
    await page.waitForFunction(previous=>document.querySelector('.product-module-page iframe').getBoundingClientRect().height>=previous+170,{},height)
    await frame.$eval('[data-module-measure-probe]',node=>node.remove())
    await page.waitForFunction(previous=>Math.abs(document.querySelector('.product-module-page iframe').getBoundingClientRect().height-previous)<=2,{},height)
}
async function noUnderline(frame){
    await frame.hover('.column-id')
    assert.equal(await frame.$eval('.column-id',node=>getComputedStyle(node).borderBottomWidth),'0px','Actual module product ID has no hover underline')
    await frame.evaluate(()=>{const node=document.createElement('div');node.id='underline-fixture';node.innerHTML='<abbr title="Fixture">Abbr</abbr><u>Rich text</u><ins>Inserted text</ins><a class="el-link is-underline" href="#fixture">Element link</a>';document.body.append(node)})
    assert.ok(await frame.$$eval('#underline-fixture *',nodes=>nodes.every(node=>!getComputedStyle(node).textDecorationLine.includes('underline'))))
    await frame.hover('#underline-fixture .el-link')
    assert.equal(await frame.$eval('#underline-fixture .el-link',node=>getComputedStyle(node,'::after').display),'none')
    await frame.$eval('#underline-fixture',node=>node.remove())
    const scrollbar=await frame.$eval('.el-table__body-wrapper',node=>({size:getComputedStyle(node,'::-webkit-scrollbar').height,color:getComputedStyle(node,'::-webkit-scrollbar-thumb').backgroundColor,radius:getComputedStyle(node,'::-webkit-scrollbar-thumb').borderRadius,standard:getComputedStyle(node).scrollbarWidth}))
    assert.deepEqual(scrollbar,{size:'6px',color:'rgba(144, 147, 153, 0.3)',radius:'0px',standard:'auto'},'Server-owned module tables share the square scrollbar skin')
}
async function moduleListAppearance(frame,module){
    const family=module==='mf_cloud'?'HeziCloudListTitle':'HeziDcimListTitle'
    const skin=await frame.evaluate(async owner=>{
        const root=document.querySelector(`#cloudList[data-hezi-module="${owner}"]`)
        const card=getComputedStyle(root.querySelector(':scope > .main-card'))
        const title=getComputedStyle(root.querySelector('.main-card-title .title-text'))
        const filter=getComputedStyle(root.querySelector('.right-search .el-input__inner'))
        const search=getComputedStyle(root.querySelector('.right-search .search-btn'))
        const table=getComputedStyle(root.querySelector('.table'))
        const cell=getComputedStyle(root.querySelector('.el-table td'))
        const toolbar=root.querySelector('.main-card-search')
        const height=selector=>Array.from(toolbar.querySelectorAll(selector),node=>node.getBoundingClientRect().height)
        const toolbarHeights={
            batch:height(':scope > .batch-op-btn > .el-dropdown > .el-button-group > .el-button'),
            warning:height(':scope > .traffic-warning > .search-btn'),
            search:height(':scope > .right-search > .search-btn'),
            filters:height(':scope > .right-search .el-input__inner'),
            quickOrder:height(':scope > .batch-op-btn > .search-btn')
        }
        await document.fonts.ready
        return{owned:document.documentElement.hasAttribute('data-hezi-list-owned'),legacySheets:[...document.querySelectorAll('link[rel="stylesheet"]')].filter(link=>link.href.includes('/clientarea/template/pc/default/')).length,cardPadding:card.padding,cardBackground:card.backgroundColor,size:title.fontSize,font:title.fontFamily,title:title.color,filter:filter.backgroundColor,search:search.backgroundColor,table:table.borderTopColor,cell:cell.color,cellBackground:cell.backgroundColor,toolbarHeights,fonts:[...document.fonts].filter(font=>font.status==='loaded').map(font=>font.family)}
    },module)
    assert.ok(skin.owned,`${module} is rendered as a server-owned Hezi list`)
    assert.equal(skin.legacySheets,0,`${module} loads no default member stylesheets`)
    assert.equal(skin.cardPadding,'20px')
    assert.equal(skin.cardBackground,'rgb(255, 255, 255)')
    assert.equal(skin.size,'34px',`${module} keeps its list title size`)
    assert.ok(skin.font.includes(family)&&skin.fonts.includes(family),`${module} uses its own installed list font`)
    assert.equal(skin.filter,'rgb(241, 242, 245)')
    assert.equal(skin.search,'rgb(0, 82, 217)')
    assert.equal(skin.table,'rgb(235, 238, 245)')
    assert.deepEqual(skin.toolbarHeights,{batch:[40,40],warning:[40],search:[40],filters:[40,40],quickOrder:module==='mf_cloud'?[40]:[]},
        module+' list toolbar controls align at 40px')
    return skin
}

async function changeShellTheme(theme){
    await page.evaluate(value=>{
        localStorage.setItem('hezi.theme.mode',value)
        window.dispatchEvent(new StorageEvent('storage',{key:'hezi.theme.mode',newValue:value}))
    },theme)
    await page.waitForFunction(value=>document.documentElement.dataset.theme===value,{},theme)
}

async function checkListDropdowns(frame){
    const split='.main-card-search > .batch-op-btn .el-dropdown__caret-button'
    const status='.main-card-search > .right-search > .el-select .el-input__inner'
    const title='.main-card-title .title-text'
    const originalHeight=await frame.evaluate(()=>innerHeight)
    const probes=[]
    for(const [name,trigger,menu] of [['Batch renewal',split,'.el-dropdown-menu'],['Status filter',status,'.el-select-dropdown']]){
        if(trigger===split)await frame.hover(trigger)
        else await frame.click(trigger)
        await frame.waitForFunction(selector=>Array.from(document.querySelectorAll(selector)).some(node=>node.getBoundingClientRect().height>0&&node.hasAttribute('x-placement')&&!node.className.includes('enter-active')),{polling:50},menu)
        const geometry=await frame.evaluate((triggerSelector,menuSelector)=>{
            const trigger=document.querySelector(triggerSelector).getBoundingClientRect()
            const popup=Array.from(document.querySelectorAll(menuSelector)).find(node=>node.getBoundingClientRect().height>0&&node.hasAttribute('x-placement')&&!node.className.includes('enter-active'))
            const menu=popup.getBoundingClientRect()
            return{triggerBottom:trigger.bottom,menuTop:menu.top,menuBottom:menu.bottom,menuLeft:menu.left,menuRight:menu.right,width:innerWidth,height:innerHeight,placement:popup.getAttribute('x-placement')}
        },trigger,menu)
        probes.push({name,...geometry})
        await frame.hover(title)
        if(trigger===status)await frame.click(title)
        await frame.waitForFunction(selector=>Array.from(document.querySelectorAll(selector)).every(node=>!node.getClientRects().length),{polling:50},menu)
        await frame.waitForFunction(initial=>Math.abs(innerHeight-initial)<=2,{polling:50},originalHeight)
    }
    for(const probe of probes){
        const details=JSON.stringify(probes)
        assert.ok(probe.menuTop>=probe.triggerBottom+1,details)
        assert.ok(probe.menuLeft>=-1&&probe.menuRight<=probe.width+1&&probe.menuBottom<=probe.height+1,details)
    }
}

async function checkTrafficPopup(frame){
    await frame.click('.traffic-warning .search-btn')
    await page.waitForSelector('.module-window[open].is-modal')
    const popup='.traffic-warning .withdraw-dialog'
    await frame.waitForFunction(selector=>document.querySelector(selector)?.getBoundingClientRect().width>0,{polling:100},popup)
    await frame.click(popup+' .btn-no')
    await page.waitForFunction(()=>!document.querySelector('.module-window[open]'))
}

async function failure(){await page.waitForFunction(()=>document.querySelector('.product-module-page .arco-alert-error')&&!document.querySelector('.product-module-page .module-loading'));assert.equal(await page.$('.product-module-page iframe'),null)}
async function retry(){await page.$eval('.product-module-page .arco-alert button',node=>node.click())}
async function finish(name,screenshot){results.push({name,requests:requests.length});console.log('PASS '+name);if(screenshot)await page.screenshot({path:path.join(output,screenshot),fullPage:true})}
try{
    browser=await puppeteer.launch({headless:true,ignoreDefaultArgs:stylesOnly?['--hide-scrollbars']:undefined,executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});page=await browser.newPage();page.setDefaultTimeout(16000)
    page.on('pageerror',error=>runtimeErrors.push(error.message));page.on('response',response=>{if(response.status()>=400)diagnostics.push({url:response.url(),status:response.status()})});page.on('console',message=>{if(message.type()==='error'||message.text().includes('Error compiling template'))diagnostics.push({console:message.text()})});await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
    await page.evaluateOnNewDocument(()=>{if(new URLSearchParams(location.search).get('view')!=='login')localStorage.setItem('jwt','fixture-only-jwt');if(!localStorage.getItem('arco-locale'))localStorage.setItem('arco-locale','en-US');if(!localStorage.getItem('lang'))localStorage.setItem('lang','en-us')})
    await page.setRequestInterception(true);page.on('request',async request=>{
        const url=new URL(request.url());if(url.protocol==='data:')return request.continue()
        // Keep the pre-existing licensing request offline, matching the other build fixture.
        if(built&&url.origin==='https://user.divcloud.cn'&&url.pathname==='/api/check'){mockedLicenseChecks++;return request.abort()}
        if(url.origin!==base){externalRequests.push(request.url());return request.abort()}
        if(assetFailure&&url.pathname.endsWith('/js/cloudList.js'))return request.respond({status:503,body:''})
        if(['/upload/common/country/.png','/clientarea/common/css/reset_auth_buy.css'].includes(url.pathname))return request.respond({status:404,body:''})
        if(url.pathname.startsWith(unavailableRuntime))unavailableRuntimeRequests.push(url.pathname)
        if(url.pathname.startsWith('/src/utils/jwtVerifier'))return request.respond({status:200,contentType:'application/javascript',body:'export default {install(){}}'})
        if(url.pathname==='/home.htm'){
            const addons=[]
            if(renderedDetail)addons.push({name:'IdcsmartRenew'})
            if(flowUsageEnabled)addons.push({name:'FlowPacket'})
            return request.respond({status:metadata==='valid'?200:503,contentType:'text/html',body:`<html id="addons_js" addons_js='${JSON.stringify(addons)}'></html>`})
        }
        if(url.pathname==='/slow-module-fixture.png'){heldImage=request;return}
        if(url.pathname==='/slow-default-detail.png'){heldDefaultImage=request;return}
        if(url.pathname===defaultDetailPath){
            assert.equal(request.method(),'GET')
            defaultDetailRequests.push(url.pathname+url.search)
            if(defaultDetailMode==='error')return request.respond({status:503,contentType:'text/html',body:'<p>Default template unavailable</p>'})
            if(defaultDetailMode==='redirect')return request.respond({status:302,headers:{Location:'/clientarea.html?view=productdetail&'+url.searchParams}})
            const optionalImage=defaultDetailMode==='slow-image'?'<img id="slow-default-image" src="/slow-default-detail.png">':''
            return request.respond({status:200,contentType:'text/html',body:`<!doctype html><html id="addons_js" addons_js="[]"><head><link rel="stylesheet" href="/clientarea/common/css/reset_auth_buy.css"><script>document.addEventListener('DOMContentLoaded',()=>parent.postMessage({type:'hezi-default-detail-document'},location.origin))</script></head><body><main class="product_detail template"><div class="el-container"><aside class="el-aside">Original menu</aside><div class="config-box"><div class="content"><button id="default-back" onclick="history.back()">Back to products</button><img src="/upload/common/country/.png">${optionalImage}</div></div></div></main></body></html>`})
        }
        if(['/product.htm','/productdetail.htm','/login.htm'].includes(url.pathname)){
            originalRoutes.push(url.pathname+url.search)
            if(url.pathname==='/product.htm'&&url.searchParams.get('m')==='4501')return request.respond({status:302,headers:{Location:'/clientarea.html?view=product&m=4501'}})
            if(url.pathname==='/productdetail.htm')return request.respond({status:302,headers:{Location:'/clientarea.html?view=productdetail&'+url.searchParams}})
            return request.respond({status:200,contentType:'text/html',body:'<div id="legacy-shell-must-not-remain">Legacy destination fixture</div>'})
        }
        if(!url.pathname.startsWith('/console/v1/'))return request.continue()
        const endpoint=url.pathname.replace('/console/v1','');requests.push({endpoint,method:request.method(),query:Object.fromEntries(url.searchParams)})
        if(renewalStatus&&endpoint==='/host/renew/batch'){
            if(request.method()==='GET')return respond(request,{list:[{id:20,product_name:'Fixture server',billing_cycles:[{billing_cycle:'monthly',price:'16.00',current_base_price:16}]}]})
            const body=JSON.parse(request.postData()||'{}')
            assert.deepEqual(body.ids,[20]);assert.equal(body.billing_cycles['20'],'monthly')
            return respond(request,{},renewalStatus)
        }
        if(holdRenewReload&&['/mf_cloud','/mf_dcim'].includes(endpoint)){heldRenewReload=request;return}
        if(provisionStatusPaths.includes(endpoint)&&request.method()==='POST')return respond(request,{status:'on'})
        if(endpoint==='/idcsmart_common/host/10/custom/provision'&&request.method()==='POST'&&JSON.parse(request.postData()).func==='remoteInfo')return respond(request,{rescue:0})
        if(request.method()!=='GET'){runtimeErrors.push(`Unexpected mutation ${request.method()} ${endpoint}`);return request.abort()}
        if(endpoint==='/common')return respond(request,common)
        if(endpoint==='/account'||endpoint==='/index')return respond(request,{account})
        if(endpoint==='/menu')return respond(request,{menu})
        if(/^\/menu\/\d+\/host$/.test(endpoint)){if(mode==='held'){heldContent.push(request);return}const module=menu[1].child.find(item=>endpoint===`/menu/${item.id}/host`)?.module||'mf_cloud';return respond(request,{module:module==='custom_assets'?undefined:module,content:mode==='invalid'?'':endpoint==='/menu/4502/host'?heziDcimList:templates[module]},mode==='failure'?500:mode==='denied'?403:200)}
        if(endpoint==='/client/host')return respond(request,{list:[row],count:1,all_count:1,using_count:1})
        if(['/idcsmart_common/host','/reidcsmart_common/host'].includes(endpoint)){
            if(holdCommonList)return
            return respond(request,{list:[row],count:1,using_count:1,all_count:1,self_defined_field:[]})
        }
        if(endpoint==='/host/10')return respond(request,{host:commonHost,self_defined_field:[]})
        if(endpoint==='/host/10/renew')return respond(request,{host:[]})
        if(endpoint==='/host/10/traffic_package')return respond(request,{list:[{id:101,size:100,used:25,status:1,expire_time:0}],count:1})
        if(['/idcsmart_common/host/10/configoption','/reidcsmart_common/host/10/configoption'].includes(endpoint))return respond(request,{host:commonHost,configoptions:[],chart:[],client_area:[{name:'Usage',key:'usage'}],client_button:{control:[],console:[]}})
        if(endpoint.endsWith('/host/10/configoption/area'))return respond(request,{html:''})
        if(['/mf_cloud','/mf_dcim','/remf_cloud','/remf_dcim'].includes(endpoint)){if(listMode==='timeout')return;return respond(request,{list:[row],count:1,using_count:1,all_count:1,self_defined_field:[],data_center:[]},listMode==='failure'?500:listMode==='unauthorized'?401:200)}
        if(endpoint==='/account/traffic_warning')return respond(request,{module:'mf_cloud',warning_switch:0,leave_percent:0})
        if(endpoint==='/host/20')return respond(request,hostDetail)
        if(endpoint==='/host/690/view')return respond(request,{module:'custom_detail',content:templates.original_shell})
        if(endpoint==='/mf_dcim/20')return respond(request,{data_center:{country_name:'Fixture region',iso:'US'},model_config:{cpu:'8888TEST',memory:'256G',disk:'200GB SSD',gpu:'NVIDIA GeForce GTX'},bw:1000,peak_defence:8,image:{name:'CentOS'},line:{bill_type:'bw',sync_firewall_rule:0},config:{manual_resource:0}})
        if(endpoint==='/mf_dcim/20/remote_info')return respond(request,{username:'test-user',password:'fixture-only',port:22,ip_num:2})
        if(endpoint==='/mf_dcim/20/status')return respond(request,{status:'on',desc:'On'})
        if(endpoint==='/mf_dcim/20/ip')return respond(request,{list:[{ip:`192.0.2.${networkSecurityStatus===200?40:41}`,gateway:'192.0.2.1',subnet_mask:'255.255.255.0'}],count:1})
        if(endpoint==='/mf_dcim/20/flow')return respond(request,{total:'100 GB',leave:'75 GB',reset_flow_date:'2026-12-01'})
        if(endpoint==='/security_group'&&networkSecurityStatus===404)return request.respond({status:404,contentType:'application/json',body:JSON.stringify({status:404,msg:'Security group unavailable'})})
        if(endpoint==='/host/20/renew')return respond(request,{host:[]})
        if(endpoint==='/host/20/ip')return respond(request,{dedicate_ip:'192.0.2.20',assign_ip:'',ip_num:1})
        if(endpoint==='/cart')return respond(request,{list:[]})
        if(endpoint==='/huixin/getGroup')return respond(request,{logo1:''})
        return respond(request,{list:[],count:0})
    })
    if(renderedDetail&&!stylesOnly){
        // Prime the imported CSS cache from a document with a different encoding.
        await page.goto(base+'/__legacy-dcim-icon-cache')
        const cached=await page.$eval('.el-icon-cpu',node=>[...getComputedStyle(node,'::before').content.slice(1,-1)].map(char=>char.codePointAt(0)))
        assert.deepEqual(cached,[0xe738],'The CPU icon stays correct under the legacy document encoding')
    }
    await open();let frame=await ready()
    assert.equal(await frame.evaluate(()=>window.url),defaultRuntime,'Installed modules use the default member runtime')
    await moduleListAppearance(frame,'mf_cloud')
    const state=await frame.evaluate(()=>({version:Vue.version,module:window.__HEZI_MODULE__.module,m:document.querySelector('#cloudList').__vue__.params.m,menu:JSON.parse(localStorage.frontMenus),shell:!!document.querySelector('.aside-menu,.top-menu'),jquery:typeof window.$,primary:getComputedStyle(document.querySelector('#cloudList')).getPropertyValue('--color-primary').trim(),tableDisplay:getComputedStyle(document.querySelector('.el-table')).display,radius:getComputedStyle(document.querySelector('.right-search .el-input__inner')).borderRadius}))
    assert.match(state.version,/^2\./);assert.equal(state.module,'mf_cloud');assert.equal(state.m,'5');assert.equal(state.shell,false);assert.equal(state.jquery,'function');assert.equal(state.primary,'#1556f0');assert.equal(state.tableDisplay,'block');assert.equal(state.radius,'0px');assert.deepEqual(state.menu,menu)
    assert.equal(await page.evaluate(()=>typeof window.Vue),'undefined');assert.ok(requests.some(item=>item.endpoint==='/mf_cloud'&&item.query.m==='5'))
    assert.equal(await frame.$eval('#mainLoading',node=>getComputedStyle(node).display),'none','The compatibility hook must not cover modules that do not use it')
    assert.ok(await frame.$('.traffic-warning .search-btn'));assert.ok(await frame.$('.batch-op-btn'))
    await finish('Real mf_cloud Vue 2 module runs only inside the isolated child with original actions and navigation ID','cloud-light.png')
    for(const id of [5,4502]){
        await open(id);const listFrame=await ready()
        const selector='.branch-rennew-dialog .dialog-footer button.el-button--primary'
        renewalStatus=422
        await listFrame.$eval('.table tbody .el-checkbox input',node=>node.click())
        await listFrame.waitForFunction(()=>document.querySelector('#cloudList').__vue__.multipleSelection.length===1)
        await listFrame.click('.batch-op-btn .el-dropdown .el-button')
        await listFrame.waitForSelector(selector+':not([disabled])',{visible:true})
        await listFrame.click(selector)
        await listFrame.waitForFunction(()=>document.querySelector('.el-message--error')?.textContent.includes('Fixture module failure'))
        assert.equal(await listFrame.$eval('.table tbody .el-checkbox input',node=>node.checked),true)
        assert.equal(await listFrame.$eval('#cloudList',node=>node.__vue__.multipleSelection.length),1)
        renewalStatus=200;holdRenewReload=true
        await listFrame.click(selector)
        await listFrame.waitForFunction(()=>document.querySelector('.table tbody .el-checkbox input')?.checked===false && !document.querySelector('#cloudList').__vue__.multipleSelection.length)
        assert.ok(heldRenewReload);holdRenewReload=false
        await respond(heldRenewReload,{list:[row],count:1,all_count:1,using_count:1,self_defined_field:[],data_center:[]})
        renewalStatus=0;heldRenewReload=undefined
        await finish(`Embedded list ${id} keeps failed renewals selected and clears a successful renewal before refresh completes`)
    }
    await page.evaluate(()=>{localStorage.setItem('arco-locale','zh-CN');localStorage.setItem('lang','zh-cn')})
    for(const width of [1280,390])for(const [menuId,module] of [[5,'mf_cloud'],[4502,'mf_dcim']]){
        await open(menuId,width)
        const moduleFrame=await ready()
        await changeShellTheme('light')
        const light=await moduleListAppearance(moduleFrame,module)
        await changeShellTheme('dark')
        assert.deepEqual(await moduleListAppearance(moduleFrame,module),light,`${module} list appearance remains independent of member shell theme`)
        await checkListDropdowns(moduleFrame)
        await checkTrafficPopup(moduleFrame)
        await changeShellTheme('light')
        await finish(`${module} Hezi list keeps its styles at ${width}px while the traffic warning uses the modal bridge`)
    }
    await page.evaluate(()=>{localStorage.setItem('arco-locale','en-US');localStorage.setItem('lang','en-us')})
    await open();frame=await ready()
    for(const [menuId,module,apiModule] of [[2634,'idcsmart_common','idcsmart_common'],[4492,'reidcsmart_common','reidcsmart_common'],[4495,'scdn','reidcsmart_common']]){
        const diagnosticStart=diagnostics.length
        holdCommonList=true
        const pendingList=page.waitForRequest(request=>new URL(request.url()).pathname===`/console/v1/${apiModule}/host`)
        await open(menuId)
        const request=await pendingList
        const commonFrame=await child()
        await commonFrame.waitForFunction(()=>document.readyState==='complete')
        assert.ok(await page.$('.module-loading'))
        const query=new URL(request.url()).searchParams
        assert.equal(query.get('m'),String(menuId))
        assert.equal(query.get('tab'),'using')
        holdCommonList=false
        await respond(request,{list:[row],count:1,using_count:1,all_count:1,self_defined_field:[]})
        await ready()
        assert.equal(await commonFrame.$eval('.common_product_lists',node=>node.__vue__.params.m),String(menuId))
        assert.equal(await commonFrame.evaluate(()=>window.__HEZI_MODULE__.module),module)
        assert.equal(await commonFrame.$$eval('.template',nodes=>nodes.length),1)
        assert.ok(await commonFrame.$('#mainLoading'))
        assert.equal(await commonFrame.$('.common_product_lists script'),null)
        assert.equal(await commonFrame.$eval('.column-id',node=>node.textContent.trim()),String(row.id))
        assert.ok(!diagnostics.slice(diagnosticStart).some(item=>/Error compiling template|Product module:/.test(item.console||'')))
        await finish(`${module} m=${menuId} mounts its own Vue root and displays the delayed host list`,`${module}-light.png`)
        await open();frame=await ready()
    }
    for(const [menuId,module,apiModule] of [[4493,'remf_cloud','remf_cloud'],[4494,'remf_dcim','remf_dcim'],[4496,'custom_cloud','remf_cloud']]){
        listMode='timeout'
        const pendingList=page.waitForRequest(request=>new URL(request.url()).pathname===`/console/v1/${apiModule}`)
        await open(menuId)
        const request=await pendingList
        const resoldFrame=await child()
        await resoldFrame.waitForFunction(()=>document.readyState==='complete')
        assert.ok(await page.$('.module-loading'))
        listMode='valid'
        await respond(request,{list:[row],count:1,using_count:1,all_count:1,self_defined_field:[],data_center:[]})
        await ready()
        assert.equal(await resoldFrame.evaluate(()=>window.__HEZI_MODULE__.module),module)
        assert.equal(new URL(request.url()).searchParams.get('m'),String(menuId))
        await finish(`${module} waits for its original host request before showing the product list`)
    }
    for(const [menuId,module,text] of [[4497,'custom_wrapper','custom wrapper ready'],[4498,'custom_status','Provisioning status'],[4499,'custom_conditional','conditional root ready']]){
        const diagnosticStart=diagnostics.length
        await open(menuId)
        await page.waitForFunction(()=>document.querySelector('.product-module-page iframe')?.style.visibility==='visible')
        const customFrame=await child()
        assert.equal(await customFrame.evaluate(()=>window.__HEZI_MODULE__.module),module)
        assert.ok((await customFrame.$eval('[data-hezi-module-content]',node=>node.textContent)).includes(text))
        if(module!=='custom_status')assert.equal(await customFrame.$eval('.column-id',node=>node.textContent.trim()),text)
        assert.equal(await customFrame.$$eval('#mainLoading',nodes=>nodes.length),1)
        assert.equal(await customFrame.$eval('#mainLoading',node=>getComputedStyle(node).display),'none')
        assert.equal(await customFrame.$('.template script'),null)
        assert.ok(!diagnostics.slice(diagnosticStart).some(item=>/Error compiling template|Product module:/.test(item.console||'')))
        await finish(`${module} loads without a module-name adapter, duplicate shell hooks or script compilation`)
    }
    {
        for(const module of ['idcsmart_common','reidcsmart_common']){
        for(const enabled of [false,true]){
            flowUsageEnabled=enabled
            const before=flowUsageRequests,diagnosticStart=diagnostics.length
            const detailFrame=await moduleDetailFixture(10,module,module==='reidcsmart_common'?resoldCommonDetail:commonDetail)
            await detailFrame.waitForFunction(()=>document.querySelector('.common_product_detail')?.__vue__?.initLoading===false)
            assert.equal(await detailFrame.$eval('.common_product_detail',node=>node.__vue__.id),10)
            assert.equal(await detailFrame.evaluate(()=>window.__HEZI_MODULE__.module),module)
            assert.equal(await detailFrame.evaluate(()=>Boolean(Vue.options.components['host-flow-packet-usage'])),true)
            const legacyUsage = (module==='reidcsmart_common'?resoldCommonDetail:commonDetail).includes(flowUsagePath)
            assert.equal(flowUsageRequests-before,Number(enabled && legacyUsage))
            await detailFrame.click('#tab-3')
            if(enabled){
                await detailFrame.waitForFunction(()=>document.querySelector('.flow-packet-resource-usage')?.innerText.includes('75GB'))
            }else{
                assert.equal(await detailFrame.$('.flow-packet-resource-usage'),null)
            }
            assert.ok(!diagnostics.slice(diagnosticStart).some(item=>/Error compiling template|Product module:|Unexpected token/.test(item.console||'')))
            await finish(`${module}: ${enabled?'enabled FlowPacket loads its usage component':'detail opens without requesting the disabled optional FlowPacket script'}`)
        }
        }
        flowUsageEnabled=false
        await page.setViewport({width:390,height:844,hasTouch:true,isMobile:true})
        for(const moduleType of ['financecloud','financedcim']){
            commonHost.module_type=moduleType
            const phone=await moduleDetailFixture(10,'idcsmart_common',commonDetail)
            await phone.waitForFunction(()=>document.querySelector('.finance-info')?.innerText.includes('5222'))
            assert.match(await phone.$eval('.finance-info',node=>node.innerText),/fixture-user/)
            if(moduleType==='financecloud'){
                assert.equal(await phone.$eval('.main-card-title .title',node=>node.innerText.trim()),commonHost.product_name)
                assert.equal(await phone.$eval('.common-instance-name',node=>node.innerText.trim()),commonHost.name)
                await phone.tap('.common-ip-count')
                await phone.waitForFunction(()=>[...document.querySelectorAll('.idcsmart-common-ip-popover .common-ip-list-item')].some(node=>node.getBoundingClientRect().width&&node.innerText.includes('2001:db8::10')))
                assert.equal(await phone.$$eval('.common-ip-list-item',nodes=>nodes.filter(node=>node.getBoundingClientRect().width).length),2)
            }else{
                assert.match(await phone.$eval('.finance-info',node=>node.innerText),/192\.0\.2\.10/)
            }
            assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
            await finish(`Mobile machine information keeps ${moduleType} login details and addresses usable at 390px`)
        }
        commonHost.module_type='financecloud'
        await page.setViewport({width:1440,height:900,hasTouch:false,isMobile:false})
        await open();frame=await ready()
    }
    if(!stylesOnly){
        const layoutReads=await frame.$eval('[data-hezi-module-content]',async content=>{
            const target=content.querySelector('.column-id')
            const measure=content.getBoundingClientRect.bind(content)
            const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
            await nextFrame()
            await nextFrame()
            let reads=0
            content.getBoundingClientRect=()=>{reads++;return measure()}
            for(let change=0;change<12;change++){
                target.dataset.measurementProbe=String(change)
                await nextFrame()
            }
            await nextFrame()
            const total=reads
            delete content.getBoundingClientRect
            delete target.dataset.measurementProbe
            return total
        })
        assert.equal(layoutReads,0,'Metadata-only child mutations do not measure the frame')
        await checkFrameResize(frame)
        await finish('12 attribute-only changes cause zero frame measurements, while real content growth and shrinkage resize the iframe')
    }
    const light=await moduleListAppearance(frame,'mf_cloud')
    await changeShellTheme('dark')
    assert.deepEqual(await moduleListAppearance(frame,'mf_cloud'),light)
    await finish('Theme sync updates the module document while preserving its own cloud list appearance','cloud-dark.png')
    if(!stylesOnly)await page.evaluateOnNewDocument(()=>{
        if(location.pathname.endsWith('/product-module.html')&&new URLSearchParams(location.search).get('m')==='2636')window.ResizeObserver=undefined
    })
    await open(2636,390);frame=await ready();assert.ok(requests.some(item=>item.endpoint==='/mf_dcim'&&item.query.m==='2636'))
    if(!stylesOnly){
        assert.equal(await frame.evaluate(()=>typeof ResizeObserver),'undefined')
        await checkFrameResize(frame)
        await finish('The iframe tracks content height without ResizeObserver on older browsers')
    }
    await noUnderline(frame)
    assert.ok(await frame.$eval('.el-table__header-wrapper',node=>node.getBoundingClientRect().height<90),'Mobile table heading remains compact')
    assert.ok(await frame.$eval('.right-search',node=>node.getBoundingClientRect().width>250),'Mobile search controls get their own row')
    const mobileStyle=await frame.evaluate(()=>{
        const bar=document.querySelector('.el-tabs__active-bar'),nav=document.querySelector('.el-tabs__nav-wrap'),title=document.querySelector('.title-text')
        const pager=[...document.querySelectorAll('.el-pagination button,.el-pagination .el-pager li,.el-pagination .el-input__inner')]
            .filter(node=>node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden')
            .map(node=>({name:node.className,height:node.getBoundingClientRect().height,font:parseFloat(getComputedStyle(node).fontSize)}))
        return{bar:bar.getBoundingClientRect().height,underline:getComputedStyle(nav,'::after').display,title:getComputedStyle(title).color,pager}
    })
    assert.ok(mobileStyle.bar>=24,'Tabs use a full-height moving block instead of an underline');assert.equal(mobileStyle.underline,'none');assert.equal(mobileStyle.title,'rgb(229, 232, 239)');assert.ok(mobileStyle.pager.length>=4&&mobileStyle.pager.every(item=>item.height>=28&&item.font>=12),`Visible pagination controls remain legible and usable: ${JSON.stringify(mobileStyle.pager)}`)
    assert.equal(await frame.$eval('.el-pagination .btn-prev',node=>getComputedStyle(node).backgroundColor),'rgb(37, 42, 54)','Disabled pager controls use the dark surface')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.ok(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await finish('The mf_dcim module at m=2636 loads with the default runtime and fits 390px without document overflow','dcim-mobile.png')
    if(!stylesOnly){
    await open();frame=await ready()
    const popupPromise=browser.waitForTarget(target=>target.url().startsWith(base+'/goods.html'),{timeout:16000});await frame.click('.batch-op-btn a[target="_blank"]');const popup=await (await popupPromise).page();await popup.waitForFunction(()=>location.pathname==='/goods.html');assert.equal(new URL(popup.url()).searchParams.get('id'),'123');await popup.close();await finish('The actual menu quick-order link retains new-tab behavior and uses the native commerce route')
    if(renderedDetail)await page.evaluate(()=>{localStorage.setItem('arco-locale','zh-CN');localStorage.setItem('lang','zh-cn')})
    await open(2453);frame=await ready()
    const beforeDetail=requests.length
    await frame.click('.column-id')
    await page.waitForFunction(()=>new URL(location.href).searchParams.get('view')==='productdetail')
    assert.equal(new URL(page.url()).searchParams.get('m'),'2453')
    frame=await openDefaultFrame()
    assert.equal(new URL(frame.url()).searchParams.get('id'),'20')
    assert.equal(new URL(frame.url()).searchParams.get('m'),'2453')
    assert.ok(!requests.slice(beforeDetail).some(item=>item.endpoint.startsWith('/host/')))
    await frame.click('#default-back')
    await page.waitForFunction(()=>new URL(location.href).searchParams.get('view')==='product')
    await ready()
    assert.equal(new URL(page.url()).searchParams.get('m'),'2453')
    await finish('A DCIM row opens the default detail directly and returns to its original menu')
    frame=await moduleDetailFixture(20,'mf_dcim',dcimDetail)
    await frame.waitForSelector('#tab-2',{visible:true})
    await frame.click('#tab-2')
    assert.ok(await frame.$eval('#pane-2',node=>node.getBoundingClientRect().height>0))
    assert.equal(await frame.$eval('#product_detail_cloud',node=>node.__vue__.id),20)
    assert.ok(requests.some(request=>request.endpoint==='/mf_dcim/20/status'))
    assert.ok(await frame.$('#product_detail_cloud .reinstall-dialog'))
    await finish('Standalone DCIM runtime includes management, reinstall and the original status API','dcim-detail.png')
    for(const status of [200,404]){
        networkSecurityStatus=status
        const security=page.waitForResponse(response=>new URL(response.url()).pathname==='/console/v1/security_group'&&response.status()===status)
        const ip=page.waitForResponse(response=>new URL(response.url()).pathname==='/console/v1/mf_dcim/20/ip'&&response.status()===200)
        await frame.click('#tab-4')
        await (await security).text()
        const ipResponse=await ip
        assert.equal(new URL(ipResponse.url()).searchParams.get('page'),'1')
        const {data}=await ipResponse.json()
        assert.equal(data.count,1)
        await frame.waitForFunction(expected=>document.querySelector('#pane-4')?.innerText.includes(expected),{},data.list[0].ip)
        await frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        assert.equal(await page.$eval('iframe',node=>getComputedStyle(node).visibility),'visible')
        await frame.click('#tab-2')
    }
    networkSecurityStatus=200
    await finish('The installed DCIM Network tab displays IP data when the optional security group is available or returns HTTP 404')
    if(renderedDetail){
        const glyphs=await frame.evaluate(async()=>{
            await document.fonts.ready
            const codes=['cpu','lock','document-copy','receiving','arrow-down','arrow-right'].map(name=>{
                const icon=document.querySelector('#product_detail_cloud .el-icon-'+name)
                return [...getComputedStyle(icon,'::before').content.slice(1,-1)].map(char=>char.codePointAt(0))
            })
            return {codes,font:[...document.fonts].some(font=>font.family==='hezi-dcim-element-icons'&&font.status==='loaded')}
        })
        assert.deepEqual(glyphs,{codes:[[0xe738],[0xe6e5],[0xe787],[0xe75d],[0xe6df],[0xe6e0]],font:true},'The DCIM icon glyphs and font survive legacy CSS cache reuse')
        assert.equal(await frame.$$eval('.hezi-spec-card .value',nodes=>nodes.map(node=>node.textContent.trim()).join('/')),'8888TEST/256G')
        assert.equal(await frame.$$('.hezi-billing-card').then(nodes=>nodes.length),3)
        assert.equal(await frame.$$('.manage-content .manage-item').then(nodes=>nodes.length),6)
        assert.match(await frame.$eval('.hezi-resource-group',node=>node.textContent),/200GB SSD/)
        assert.match(await frame.$eval('.hezi-connection-group',node=>node.textContent),/test-user/)
        assert.ok(!await frame.$eval('.hezi-billing',node=>node.innerText.includes('undefined')))
        for(const theme of ['light','dark']){
            await page.evaluate(mode=>document.querySelector('iframe').contentWindow.postMessage({type:'hezi-module-theme',session:'fixture',theme:mode},location.origin),theme)
            await frame.waitForFunction(mode=>document.documentElement.dataset.theme===mode,{},theme)
            const expected=theme==='dark'?'rgb(229, 232, 239)':null
            if(expected)assert.equal(await frame.$eval('.hezi-instance-info dd',node=>getComputedStyle(node).color),expected)
            await finish('Original licensed Hezi detail renders instance, resources, billing and six management actions in '+theme,'hezi-detail-'+theme+'.png')
        }
        await frame.click('.hezi-card-dropdown');await frame.waitForSelector('.hezi-power-actions-menu',{visible:true})
        await frame.click('.hezi-card-dropdown')
        await frame.click('.hezi-action-power-on');await frame.waitForFunction(()=>document.querySelector('#product_detail_cloud').__vue__.isShowPowerChange)
        await frame.click('.power-dialog .el-dialog__wrapper:not([style*="display: none"]) .btn-no')
    }
    const allProducts = '/clientarea.html?view=productList&tab=all&status=Active&keywords=fixture'
    const detailLink = '.products-page tbody a[href*="view=productdetail"]'
    {
        await page.goto(base + allProducts, { waitUntil: 'domcontentloaded' })
        await page.waitForSelector(detailLink, { visible: true })
        const detailUrl = new URL(await page.$eval(detailLink, link => link.href))
        assert.equal(detailUrl.searchParams.get('returnUrl'), allProducts)
        await page.click(detailLink)
        await page.waitForFunction(() => new URL(location.href).searchParams.get('view') === 'productdetail')
        const returnedList = page.waitForRequest(request => new URL(request.url()).pathname === '/console/v1/client/host')
        frame = await openDefaultFrame()
        await frame.click('#default-back')
        const filters = new URL((await returnedList).url()).searchParams
        assert.equal(filters.get('tab'), '')
        assert.equal(filters.get('status'), 'Active')
        assert.equal(filters.get('keywords'), 'fixture')
        assert.equal(page.url(), base + allProducts)
        await page.waitForSelector(detailLink, { visible: true })
        assert.equal(await page.$$eval('.products-page [role="tab"]', tabs => tabs.at(-1).getAttribute('aria-selected')), 'true')
        await finish('The default detail restores the All list and its filters')
    }
    if(renderedDetail){
        frame=await moduleDetailFixture(20,'mf_dcim',defaultDetail)
        await frame.waitForSelector('#tab-2',{visible:true})
        await frame.click('#tab-2')
        assert.equal(await frame.$eval('.top-product-name',node=>getComputedStyle(node).color),'rgb(229, 232, 239)')
        assert.equal(await frame.$eval('.r-t-l-text',node=>getComputedStyle(node).color),'rgb(229, 232, 239)')
        assert.ok(!await frame.$eval('body',node=>node.innerText.includes('{foreach')))
        await finish('Server-rendered default detail also keeps dark text readable','default-detail-dark.png')
    }
    mode='failure';await open();await failure();mode='valid';await retry();await ready();await finish('Module content API failure is explicit and retry recovers')
    mode='invalid';await open();await page.waitForSelector('.product-module-page .arco-alert-info');assert.equal(await page.$('.product-module-page iframe'),null)
    assert.ok(await page.$('.product-module-page a[href*="view=productList"]'))
    mode='valid';await retry();await ready();await finish('Empty module content offers the native list and recovers on retry')
    mode='denied';const beforeDenied=originalRoutes.length;await open();await failure();assert.equal(originalRoutes.length,beforeDenied);await finish('A denied content request cannot open the original page')
    mode='valid';await page.goto(base+'/clientarea.html?view=product');await page.waitForSelector('.products-page .arco-table');await finish('A product list address without a category opens all products')
    const beforeMissing=requests.length;await page.goto(base+'/clientarea.html?view=productdetail');await page.waitForSelector('.product-detail .arco-alert-error')
    assert.ok(await page.$('.detail-heading a[href="/clientarea.html?view=productList&tab=all"]'));assert.equal(requests.slice(beforeMissing).some(request=>request.endpoint.startsWith('/host/')),false)
    await finish('A detail address without a product ID offers the products list without sending a host request')
    await page.goto(base+'/clientarea.html?view=product&m=4500&moduleTab=overview&queryParam=ignored',{waitUntil:'domcontentloaded'});frame=await ready();assert.equal(await frame.$eval('.column-id',node=>node.textContent),'optional assets ready');assert.equal(await frame.$eval('img',image=>image.complete),false);await heldImage.abort()
    assert.equal(new URL(frame.url()).searchParams.get('moduleTab'),'overview');assert.equal(new URL(frame.url()).searchParams.has('queryParam'),false)
    await finish('An unnamed module can use its query parameters, replace its Vue mount root and render with missing optional assets and a pending image')
    await page.setCacheEnabled(false)
    assetFailure=true;await open();await page.waitForSelector('#legacy-shell-must-not-remain',{timeout:36000});assert.equal(new URL(page.url()).pathname+new URL(page.url()).search,'/product.htm?m=5');assetFailure=false;await open();await ready();await finish('A module that cannot start switches to the original category and can embed again when its script returns')
    await page.setCacheEnabled(true)
    const directDetail=base+'/clientarea.html?view=productdetail&id=690'
    const routesBeforeFallback=originalRoutes.length
    defaultDetailMode='slow-image'
    await page.goto(directDetail,{waitUntil:'domcontentloaded'})
    const originalDetailFrame=await page.waitForSelector('.original-product-detail',{visible:true})
    const originalFrame=await originalDetailFrame.contentFrame()
    await originalFrame.waitForSelector('#default-back',{visible:true})
    assert.ok(heldDefaultImage)
    assert.equal(await originalFrame.$eval('#slow-default-image',node=>node.complete),false,'The default detail is visible while an optional image holds the frame load event')
    assert.notEqual(await originalFrame.evaluate(()=>document.readyState),'complete')
    assert.equal(page.url(),directDetail)
    assert.equal(originalFrame.url(),base+defaultDetailPath+'?id=690')
    assert.deepEqual(defaultDetailRequests.filter(path=>path.includes('id=690')),[defaultDetailPath+'?id=690'])
    await heldDefaultImage.abort()
    await originalFrame.waitForFunction(()=>document.readyState==='complete' && getComputedStyle(document.querySelector('.el-aside')).display==='none')
    assert.ok(await page.$('.client-header'))
    for(const asset of ['/upload/common/country/.png','/clientarea/common/css/reset_auth_buy.css']){
        assert.ok(diagnostics.some(item=>item.url===base+asset&&item.status===404),asset+' returns 404 while the original detail stays usable')
    }
    await originalFrame.click('#default-back')
    await page.waitForFunction(()=>new URLSearchParams(location.search).get('view')==='productList')
    await finish('An authorized detail opens the default template inside the member page before optional assets finish and its back button restores the product list')

    const detailWithMenu=base+'/clientarea.html?view=productdetail&id=20&m=2453'
    const defaultWithMenu=defaultDetailPath+'?id=20&m=2453'
    for(const failureMode of ['error','redirect']){
        defaultDetailMode=failureMode
        const before=defaultDetailRequests.length
        await page.goto(detailWithMenu,{waitUntil:'domcontentloaded'})
        await page.waitForSelector('.product-module-page .arco-alert-error button',{visible:true})
        assert.equal(page.url(),detailWithMenu)
        assert.equal(await page.$('.product-module-page a[href*="/productdetail.htm"]'),null)
        assert.deepEqual(defaultDetailRequests.slice(before),[defaultWithMenu])
        defaultDetailMode='ready'
        await retry()
        const recovered=await page.waitForSelector('.original-product-detail',{visible:true})
        const recoveredFrame=await recovered.contentFrame()
        await recoveredFrame.waitForSelector('#default-back',{visible:true})
        assert.equal(recoveredFrame.url(),base+defaultWithMenu)
        assert.deepEqual(defaultDetailRequests.slice(before),[defaultWithMenu,defaultWithMenu])
        assert.equal(page.url(),detailWithMenu)
        await finish(`A default detail ${failureMode} keeps the member URL and retries inside its frame with the menu ID`)
    }
    assert.deepEqual(originalRoutes.slice(routesBeforeFallback),[],'Default detail fallback never navigates to a legacy route')
    const rewrittenPage=base+'/clientarea.html?view=product&m=4501'
    const returnedFromOriginal=page.waitForResponse(response=>response.url()===rewrittenPage&&response.request().redirectChain().some(request=>request.url()===base+'/product.htm?m=4501'))
    await page.goto(rewrittenPage,{waitUntil:'domcontentloaded'});await returnedFromOriginal
    await page.waitForSelector('.product-module-page .arco-alert-warning a[href="/product.htm?m=4501"]');assert.equal(originalRoutes.filter(route=>route==='/product.htm?m=4501').length,1);await finish('A redirect back from the original menu shows a manual link and prevents an automatic navigation loop')
    listMode='failure';await open();await failure();listMode='valid';await retry();await ready();await finish('Initial module list API failure is explicit and retry recovers')
    listMode='timeout';const timeoutStart=Date.now();await open();await page.waitForFunction(()=>document.querySelector('.product-module-page .arco-alert-error'),{timeout:26000});await failure();const timeoutElapsed=Date.now()-timeoutStart;assert.ok(timeoutElapsed>=19000&&timeoutElapsed<26000);listMode='valid';await retry();await ready();await finish('A stalled original module list settles after the 20s request timeout and can retry')
    mode='held'
    await open()
    await page.waitForFunction(()=>document.querySelector('.product-module-page .module-loading'))
    while(!heldContent.length)await new Promise(resolve=>setTimeout(resolve,10))
    await page.waitForFunction(()=>{
        const frame=document.querySelector('.product-module-page iframe')
        return frame?.contentDocument?.URL.includes('/product-module.html')&&frame.contentDocument.readyState==='complete'
    })
    const prepared=await child()
    assert.equal(await prepared.evaluate(()=>window.__HEZI_MODULE__),undefined,'The static iframe can finish loading while authorization is pending, without receiving a payload')
    const stale=heldContent.shift()
    mode='valid'
    if(built)await page.reload({waitUntil:'domcontentloaded'})
    else await page.$eval('.product-module-page',node=>void node.__vueParentComponent.setupState.load())
    await ready()
    await respond(stale,{module:'mf_dcim',content:templates.mf_dcim})
    assert.equal(await (await child()).evaluate(()=>window.__HEZI_MODULE__.module),'mf_cloud')
    await finish('The static iframe warms up alongside authorization and stale module content cannot replace the newest child')
    metadata='failure';await open();await page.waitForFunction(()=>document.querySelector('.product-module-page .arco-alert-warning'));const before=requests.length;assert.equal(await page.$('.product-module-page iframe'),null);assert.equal(await page.$('.product-module-page .module-loading'),null);assert.equal(requests.slice(before).some(item=>item.endpoint.startsWith('/menu/')),false);metadata='valid';await retry();await ready();await finish('Unknown plugin metadata prevents module loading; authoritative retry restores it')
    for(const language of ['zh-CN','en-US','zh-HK'])for(const theme of ['light','dark']){
        await page.setViewport({width:360,height:780});if(built){await page.evaluate(({language,theme})=>{localStorage.setItem('arco-locale',language);localStorage.setItem('hezi.theme.mode',theme)},{language,theme});await open(5,360)}else await page.evaluate(async({language,theme})=>{const {default:i18n}=await import('/src/i18n/index.js'),{setTheme}=await import('/src/theme/index.js');i18n.global.locale.value=language;setTheme(theme)},{language,theme})
        const expected={'zh-CN':'zh-cn','en-US':'en-us','zh-HK':'zh-hk'}[language];await page.waitForFunction(expected=>{const frame=document.querySelector('.product-module-page iframe');return frame&&getComputedStyle(frame).visibility==='visible'&&frame.contentWindow.__HEZI_MODULE__?.language===expected}, {},expected);frame=await child()
        await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,{},theme);await moduleListAppearance(frame,'mf_cloud');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.ok(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await finish(`${language} ${theme} original module remains readable at 360px`, `cloud-360-${language}-${theme}.png`)
    }
    listMode='unauthorized';await open();await page.waitForFunction(()=>new URL(location.href).searchParams.get('view')==='login');assert.equal(new URL(page.url()).searchParams.get('returnUrl'),'/clientarea.html?view=product&m=5');assert.equal(await page.evaluate(()=>sessionStorage.getItem('redirectUrl')),'/clientarea.html?view=product&m=5');await finish('A real module 401 returns to native login with the parent product page as the return URL')
    }
    assert.deepEqual(unavailableRuntimeRequests,[],'The module must not request the unavailable Hezi member runtime')
    assert.deepEqual(runtimeErrors,[]);assert.deepEqual(externalRequests,[]);assert.ok(requests.every(item=>item.method==='GET'||[...provisionStatusPaths,'/idcsmart_common/host/10/custom/provision','/host/renew/batch'].includes(item.endpoint)&&item.method==='POST'))
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({passed:results.length,results,runtimeErrors,externalRequests,mockedLicenseChecks,requests},null,2));console.log(JSON.stringify({passed:results.length,results,runtimeErrors,externalRequests,mockedLicenseChecks,requests:requests.length,output},null,2))
}catch(error){const evidence={error:error.stack,results,runtimeErrors,requests,externalRequests,unavailableRuntimeRequests,diagnostics,body:await page?.$eval('body',node=>node.innerText).catch(()=>''),frames:await Promise.all(page?.frames().map(async frame=>({url:frame.url(),text:await frame.$eval('body',node=>node.innerText).catch(()=>''),errors:await frame.evaluate(()=>window.__HEZI_MODULE__||null).catch(()=>null)}))||[])};fs.writeFileSync(path.join(output,'failure-results.json'),JSON.stringify(evidence,null,2));await page?.screenshot({path:path.join(output,'failure.png'),fullPage:true}).catch(()=>{});console.error(JSON.stringify(evidence,null,2));throw error}
finally{await browser?.close();if(built)await new Promise(resolve=>server.close(resolve));else await server.close()}
