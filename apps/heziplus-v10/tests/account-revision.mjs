import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'

const root=fileURLToPath(new URL('../',import.meta.url)),output=path.join(root,'.tmp/clientarea-account-revision')
fs.mkdirSync(output,{recursive:true})
const addon={name:'IdcsmartCertification',id:4},uncertified={certification_open:1,certification_company_open:1,is_certification:0,person:{},company:{}}
const account={id:7,username:'Fixture customer',email:'fixture@example.test',phone:'13800000000',company:'Fixture company',country_id:1,language:'en-us',notice_open:1,notice_method:'all',set_operate_password:true,oauth:[]}
let settings,caseName=''
const requests=[],runtimeErrors=[],externalRequests=[],results=[],switches=[]
const deferred=()=>{let resolve;const promise=new Promise(done=>resolve=done);return{promise,resolve}}
const server=await createServer({root,configFile:false,appType:'custom',cacheDir:path.join(root,'.tmp/account-revision-vite'),plugins:[vue()],resolve:{alias:{'@':path.join(root,'src')}},server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
server.middlewares.use(async(request,response,next)=>{
    if(!request.url.startsWith('/clientarea.html'))return next()
    const props={permissions:settings.permissions,addons:settings.addons,commonData:{lang_home_open:1,lang_home:'en-us',lang_list:[{display_lang:'en-us',display_name:'English'}]},context:{addonsLoaded:settings.metadataReady,permissionsLoaded:settings.permissionsReady}}
    const html=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}#app{padding:20px}</style></head><body class="hezi-clientarea"><div id="app" class="clientarea-app"></div><script type="module">import {createApp,h,reactive} from 'vue';import Account from '/src/views/clientarea/pages/AccountPage.vue';import i18n from '/src/i18n/index.js';import {setTheme} from '/src/theme/index.js';import '/node_modules/@arco-design/web-vue/dist/arco.css';import '/src/views/clientarea/styles.less';import '/src/views/clientarea/dark.less';i18n.global.locale.value='en-US';setTheme('${settings.theme}');const props=reactive(${JSON.stringify(props)});window.accountFixture=props;createApp({render:()=>h(Account,props)}).use(i18n).mount('#app');</script></body></html>`
    response.setHeader('Content-Type','text/html');response.end(await server.transformIndexHtml(request.url,html))
})
await server.listen()
const base=server.resolvedUrls.local[0].replace(/\/$/,''),browser=await puppeteer.launch({headless:true,executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)})
const page=await browser.newPage();page.setDefaultTimeout(10000);page.on('pageerror',error=>runtimeErrors.push(error.message))
await page.setViewport({width:1440,height:1000});await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await page.setRequestInterception(true)
page.on('request',async request=>{
    if(request.url().startsWith('data:'))return request.continue()
    const url=new URL(request.url())
    if(url.origin!==base){externalRequests.push(request.url());return request.abort()}
    if(!url.pathname.startsWith('/console/v1/'))return request.continue()
    const endpoint=url.pathname.replace('/console/v1','');requests.push({case:caseName,endpoint,method:request.method(),params:Object.fromEntries(url.searchParams)})
    if(request.method()!=='GET'){runtimeErrors.push('Unexpected write: '+endpoint);return request.abort()}
    let data={list:[],count:0},status=200,msg=''
    if(endpoint==='/account')data={account}
    if(endpoint==='/country')data={list:[{id:1,name:'China',name_zh:'China'}]}
    if(endpoint==='/certification/info'){data=structuredClone(settings.certification);if(settings.certFailure){status=500;msg='Fixture certification failure'};await settings.certHold?.promise}
    if(endpoint==='/client_care/mail/list')data={list:[{id:5,title:'Fixture message',read:0,type:'official',create_time:1700000000}],count:100,type:[{name:'official',name_lang:'Official'}]}
    try{await request.respond({status:200,contentType:'application/json',body:JSON.stringify({status,data,msg})})}catch(error){if(!/Interception|interception|Target closed|Session closed/.test(error.message))throw error}
})
function reset(options={}){settings={addons:[addon],permissions:'all',metadataReady:true,permissionsReady:true,certification:structuredClone(uncertified),theme:'light',...options}}
async function open(name,options={}){caseName=name;reset(options);await page.goto(`${base}/clientarea.html?view=account&case=${encodeURIComponent(name)}`,{waitUntil:'networkidle0'});await page.waitForSelector('.account-page')}
async function certificate(){await page.waitForSelector('.account-cert[href]');assert.equal(await page.$('.account-heading button'),null);return page.$eval('.account-cert',node=>({text:node.innerText,href:node.getAttribute('href')}))}
async function settle(){await page.waitForFunction(()=>!document.getAnimations().some(animation=>animation.playState==='running'))}
async function screenshot(name){await settle();await page.screenshot({path:path.join(output,name),fullPage:true})}
async function finish(name){results.push(name)}
try{
    await open('unverified');const first=await certificate();assert.match(first.text,/Not verified/);assert.match(first.text,/Verify your identity/);assert.deepEqual(Object.fromEntries(new URL(first.href,base).searchParams),{view:'plugin',page:'/plugin/4/authentication_select.htm'});await screenshot('unverified-desktop.png');await finish('Unverified identity uses the actual enabled plugin and selection route')
    assert.equal(await page.$eval('.account-notice-label .arco-switch',node=>node.classList.contains('arco-switch-type-round')&&node.classList.contains('arco-switch-small')),true)
    for(const theme of ['light','dark'])for(const width of [1440,390]){
        await page.setViewport({width,height:width===390?844:1000});await page.evaluate(async theme=>(await import('/src/theme/index.js')).setTheme(theme),theme)
        const art=await page.$eval('.account-hero-art',node=>{const style=getComputedStyle(node);return {blend:style.mixBlendMode,mask:style.maskImage,size:style.backgroundSize,overlay:getComputedStyle(node,'::after').content}})
        assert.equal(art.blend,theme==='dark'?'screen':'multiply');assert.match(art.mask,/radial-gradient/);assert.equal(art.size,'contain');assert.equal(art.overlay,'none')
        for(const checked of [true,false]){
            const toggle=await page.$('.account-notice-label .arco-switch');if(await toggle.evaluate(node=>node.classList.contains('arco-switch-checked'))!==checked)await toggle.click();await settle()
            const geometry=await toggle.evaluate(node=>{const track=node.getBoundingClientRect(),handle=node.querySelector('.arco-switch-handle').getBoundingClientRect();return{checked:node.classList.contains('arco-switch-checked'),width:handle.width,height:handle.height,left:handle.left-track.left,right:track.right-handle.right,top:handle.top-track.top,bottom:track.bottom-handle.bottom}})
            assert.equal(geometry.checked,checked);assert.equal(geometry.width,12);assert.equal(geometry.height,12);assert.equal(checked?geometry.right:geometry.left,2);assert.equal(geometry.top,2);assert.equal(geometry.bottom,2)
            switches.push({theme,viewport:width,...geometry});await toggle.screenshot({path:path.join(output,`notice-${width}-${theme}-${checked?'on':'off'}.png`)})
        }
    }
    await page.evaluate(async()=>(await import('/src/theme/index.js')).setTheme('light'));await page.click('.account-notice-label .arco-switch')
    await page.setViewport({width:390,height:844});await screenshot('unverified-mobile.png');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    await page.setViewport({width:1440,height:1000});await open('dark',{theme:'dark'});await certificate();await screenshot('unverified-dark.png');await finish('Compact native switch, mobile and dark layout remain usable')
    await open('disabled',{certification:{...uncertified,certification_open:0}});assert.equal(await page.$('.account-cert'),null);assert.equal(await page.$('.account-hero-copy'),null);await finish('Server-disabled certification is hidden')
    await open('string-flags',{certification:{...uncertified,certification_open:'1',is_certification:'0'}});assert.match((await certificate()).text,/Not verified/);await finish('String zero certification flags are not treated as already verified')
    await open('unknown-plugin-id',{addons:[{name:'IdcsmartCertification',id:'unknown'}]});assert.equal(await page.$('.account-cert'),null);await finish('An unknown plugin ID never exposes a guessed certification destination')
    await open('missing-addon',{addons:[]});assert.equal(await page.$('.account-cert'),null);assert.equal(requests.some(item=>item.case===caseName&&item.endpoint==='/certification/info'),false)
    await page.evaluate(addon=>{window.accountFixture.addons=[addon]},addon);await certificate();assert.equal(requests.filter(item=>item.case===caseName&&item.endpoint==='/certification/info').length,1)
    await page.evaluate(()=>{window.accountFixture.addons=[]});await page.waitForSelector('.account-cert',{hidden:true});await finish('Late plugin metadata is observed and removed plugins immediately remove the entry')
    await open('metadata-unknown',{metadataReady:false});assert.equal(await page.$('.account-cert'),null);assert.equal(requests.some(item=>item.case===caseName&&item.endpoint==='/certification/info'),false)
    await page.evaluate(()=>{window.accountFixture.context.addonsLoaded=true});await certificate();await finish('Unknown metadata never exposes certification and trusted recovery loads it')
    for(const permission of ['unknown','denied']){
        await open('permissions-'+permission,{permissions:permission==='denied'?[]:'all',permissionsReady:permission!=='unknown'});assert.equal(await page.$('.account-cert'),null)
        assert.equal(requests.some(item=>item.case===caseName&&['/account','/certification/info'].includes(item.endpoint)),false)
        await page.evaluate(()=>{window.accountFixture.permissions='all';window.accountFixture.context.permissionsLoaded=true});await certificate();await finish(permission+' permissions block all profile/certification reads until access is known')
    }
    for(const [status,label]of [[3,'Under review'],[4,'Under review'],[2,'Verification rejected']]){
        await open('status-'+status,{certification:{...uncertified,company:{status}}});const view=await certificate();assert.match(view.text,new RegExp(label));assert.deepEqual(Object.fromEntries(new URL(view.href,base).searchParams),{view:'plugin',page:'/plugin/4/authentication_status.htm?type=2'});await finish('Actual certification status '+status+' has correct text and original destination')
    }
    await open('certification-failure',{certFailure:true});assert.equal(await page.$('.account-cert'),null);assert.match(await page.$eval('.account-page',node=>node.innerText),/Fixture certification failure/)
    settings.certFailure=false;await page.$$eval('.account-alert button',nodes=>nodes.find(node=>node.innerText==='Retry').click());await certificate();await finish('Failed verification info stays hidden and supports retry')
    await open('invalid-certification',{certification:{}});assert.equal(await page.$('.account-cert'),null);assert.match(await page.$eval('.account-page',node=>node.innerText),/Verification information could not load/);await finish('Missing certification flags never default to an enabled entry')
    await open('late-response',{addons:[]});settings.certHold=deferred();await page.evaluate(addon=>{window.accountFixture.addons=[addon]},addon)
    const deadline=Date.now()+3000;while(!requests.some(item=>item.case===caseName&&item.endpoint==='/certification/info')&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,10))
    assert.ok(requests.some(item=>item.case===caseName&&item.endpoint==='/certification/info'))
    await page.evaluate(()=>{window.accountFixture.addons=[]});settings.certHold.resolve();await settle();assert.equal(await page.$('.account-cert'),null);await finish('An old certification response cannot restore a removed plugin entry')
    await page.evaluate(()=>{sessionStorage.setItem('msgParams',JSON.stringify({page:3,limit:10,keywords:'Fixture',type:'official',read:0}))})
    await open('message-history',{addons:[{name:'ClientCare',id:3}]});await page.waitForFunction(()=>document.querySelector('.account-tabs button[aria-selected=true]')?.innerText==='Messages')
    const request=requests.find(item=>item.case===caseName&&item.endpoint==='/client_care/mail/list');assert.deepEqual(request.params,{page:'3',limit:'10',keywords:'Fixture',orderby:'id',sort:'desc',type:'official',read:'0'})
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('msgParams')),null)
    await page.$eval('.arco-table a[href*="msgDetail"]',node=>{node.addEventListener('click',event=>event.preventDefault(),{once:true});node.click()})
    assert.deepEqual(await page.evaluate(()=>{const saved=JSON.parse(sessionStorage.getItem('msgParams'));return{page:saved.page,limit:saved.limit,keywords:saved.keywords,type:saved.type,read:saved.read}}),{page:3,limit:10,keywords:'Fixture',type:'official',read:0});await finish('Source message detail navigation saves and restores filters and pagination')
    assert.deepEqual(runtimeErrors,[]);assert.deepEqual(externalRequests,[]);assert.ok(requests.every(item=>item.method==='GET'))
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({passed:results.length,results,switches,runtimeErrors,requests,mutations:[],externalRequests},null,2));console.log(JSON.stringify({passed:results.length,results,switches,runtimeErrors,requests:requests.length,mutations:[],output},null,2))
}catch(failure){await screenshot('failure.png').catch(()=>{});console.error(JSON.stringify({runtimeErrors,requests,body:await page.$eval('body',node=>node.innerText)},null,2));throw failure}finally{await browser.close();await server.close()}
