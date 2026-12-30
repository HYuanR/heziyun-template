import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'

const root=path.resolve('.'),output=path.join(root,'.tmp/migrated-scrollbars')
fs.mkdirSync(output,{recursive:true})
const html=`<!doctype html><html class="hezi-clientarea"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}.workbench{margin:24px 0 0 220px;display:grid;grid-template-columns:repeat(3,160px);gap:20px;align-content:start;min-height:1500px}.scrollbox{width:160px;height:120px;overflow:auto;background:var(--hz-surface)}.scrollbox>div{width:800px;height:800px}</style></head><body class="hezi-clientarea"><div id="app"></div><script type="module">
import {createApp,h,nextTick} from 'vue';import {Scrollbar} from '@arco-design/web-vue';import i18n from '/src/i18n/index.js';import Sidebar from '/src/views/clientarea/components/ClientSidebar.vue';import {useClientareaContext} from '/src/views/clientarea/context.js';import {appearance} from '/src/views/clientarea/appearance.js';import {setTheme} from '/src/theme/index.js';import '/node_modules/@arco-design/web-vue/dist/arco.css';import '/src/views/clientarea/styles.less';import '/src/views/clientarea/dark.less';
const params=new URLSearchParams(location.search),count=params.get('short')==='1'?2:40,rows=offset=>Array.from({length:count},(_,i)=>({id:offset+i,name:'Menu '+(offset+i),url:'productList.htm?n='+(offset+i)})),context=useClientareaContext();Object.assign(context,{menu:[...rows(1),{name:'\\u5206\\u9694\\u7b26'},...rows(100)],addons:[],addonsLoaded:true,permissions:'all',permissionsLoaded:true,authenticated:true,account:{id:1},commonData:{website_name:'Fixture'}});Object.assign(appearance,{collapsed:params.get('collapsed')==='1',menuMode:'expanded'});setTheme(params.get('theme')||'light');i18n.global.locale.value='en-US';
createApp({render:()=>h('div',{class:['clientarea-app',appearance.collapsed?'is-collapsed':'']},[h(Sidebar,{mobile:false}),h('main',{class:'workbench'},[h('div',{id:'native',class:'scrollbox'},h('div','Native content')),h('div',{id:'popup',class:'scrollbox arco-modal-body'},h('div','Portal-like content')),h('div',{id:'element-native',class:'scrollbox el-scrollbar__wrap--hidden-default'},h('div','Element hidden native bar')),h(Scrollbar,{outerClass:'fixture-arco',outerStyle:{width:'160px',height:'120px'},style:{height:'100%',overflow:'auto'}},{default:()=>h('div',{style:{width:'800px',height:'800px'}},'Arco content')})])])}).use(i18n).mount('#app');await nextTick();window.fixtureReady=true;
</script></body></html>`
const server=await createServer({root,configFile:false,appType:'custom',cacheDir:path.join(output,'vite'),plugins:[vue()],resolve:{alias:{'@':path.join(root,'src')}},server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
server.middlewares.use(async(req,res,next)=>{if(!req.url.startsWith('/__scrollbars'))return next();res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml(req.url,html))})
await server.listen()
const base=server.resolvedUrls.local[0],errors=[],requests=[],results=[]
let browser
try{
    browser=await puppeteer.launch({headless:true,ignoreDefaultArgs:['--hide-scrollbars'],executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
    const page=await browser.newPage()
    page.on('pageerror',error=>errors.push(error.message))
    await page.setRequestInterception(true)
    page.on('request',request=>{const url=new URL(request.url());if(url.origin!==new URL(base).origin||url.pathname.startsWith('/console/')){requests.push(request.url());return request.abort()}return request.continue()})
    async function open(theme,collapsed=false,short=false){await page.setViewport({width:1440,height:568});await page.goto(`${base}__scrollbars?theme=${theme}&collapsed=${collapsed?1:0}&short=${short?1:0}`,{waitUntil:'networkidle0'});await page.waitForFunction(()=>window.fixtureReady);await page.waitForSelector('.fixture-arco .arco-scrollbar-thumb-bar')}
    for(const theme of ['light','dark'])for(const collapsed of [false,true]){
        await open(theme,collapsed)
        const sidebar=await page.$eval('.client-sidebar',node=>{
            const content=node.querySelector('.client-sidebar-content'),inners=[...node.querySelectorAll('.arco-menu-inner')],toggle=node.querySelector('.client-sidebar-toggle'),rect=content.getBoundingClientRect()
            content.scrollTop=content.scrollHeight
            const last=[...node.querySelectorAll('.arco-menu-item,.arco-menu-pop-header')].at(-1)?.getBoundingClientRect()
            if(!last||!toggle)throw new Error(JSON.stringify({last:!!last,toggle:!!toggle,html:node.innerHTML.slice(-1600)}))
            const visibleBar = node.querySelector('.arco-scrollbar-thumb-direction-vertical .arco-scrollbar-thumb-bar')
            return{owners:[...node.querySelectorAll('*')].filter(el=>/auto|scroll/.test(getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight+1).length,innerOverflow:inners.map(el=>getComputedStyle(el).overflowY),gutter:content.offsetWidth-content.clientWidth,bar:visibleBar?.getBoundingClientRect().width,menuWidth:inners[0].getBoundingClientRect().width,contentWidth:rect.width,scrollTop:content.scrollTop,lastReachable:last.bottom<=rect.bottom+1,toggleVisible:toggle.getBoundingClientRect().bottom<=innerHeight+1,groups:inners.length}
        })
        assert.equal(sidebar.owners,1);assert.deepEqual(sidebar.innerOverflow,['visible','visible']);assert.equal(sidebar.groups,2);assert.equal(sidebar.gutter,0);assert.equal(sidebar.bar,6);assert.equal(sidebar.menuWidth,sidebar.contentWidth);assert.ok(sidebar.scrollTop>0&&sidebar.lastReachable&&sidebar.toggleVisible)
        const native=await page.$eval('#native',node=>({width:node.offsetWidth-node.clientWidth,height:node.offsetHeight-node.clientHeight,color:getComputedStyle(node,'::-webkit-scrollbar-thumb').backgroundColor,track:getComputedStyle(node,'::-webkit-scrollbar-track').backgroundColor,radius:getComputedStyle(node,'::-webkit-scrollbar-thumb').borderRadius,standard:getComputedStyle(node).scrollbarWidth}))
        assert.equal(native.width,6);assert.equal(native.height,6);assert.equal(native.color,'rgba(144, 147, 153, 0.3)');assert.equal(native.track,'rgba(0, 0, 0, 0)');assert.equal(native.radius,'0px');assert.equal(native.standard,'auto')
        assert.equal(await page.$eval('#popup',node=>node.offsetWidth-node.clientWidth),6)
        assert.equal(await page.evaluate(()=>innerWidth-document.documentElement.clientWidth),6,'Page scrollbar also uses 6px')
        const custom=await page.$eval('.fixture-arco',node=>{
            const vertical=node.querySelector('.arco-scrollbar-thumb-direction-vertical .arco-scrollbar-thumb-bar'),horizontal=node.querySelector('.arco-scrollbar-thumb-direction-horizontal .arco-scrollbar-thumb-bar'),container=node.querySelector('.arco-scrollbar-container')
            return{width:vertical.getBoundingClientRect().width,height:horizontal.getBoundingClientRect().height,radius:getComputedStyle(vertical).borderRadius,color:getComputedStyle(vertical).backgroundColor,opacity:getComputedStyle(vertical.parentElement).opacity,track:node.querySelector('.arco-scrollbar-track-direction-vertical').getBoundingClientRect().width,native:container.offsetWidth-container.clientWidth}
        })
        const elementNative=await page.$eval('#element-native',node=>{node.scrollTop=100;return {gutter:node.offsetWidth-node.clientWidth,standard:getComputedStyle(node).scrollbarWidth,display:getComputedStyle(node,'::-webkit-scrollbar').display,scrollTop:node.scrollTop}})
        assert.deepEqual(elementNative,{gutter:0,standard:'none',display:'none',scrollTop:100},'Element keeps its native bar hidden while content still scrolls')
        assert.equal(custom.width,6);assert.equal(custom.height,6);assert.equal(custom.radius,'0px');assert.equal(custom.color,'rgba(144, 147, 153, 0.3)');assert.equal(custom.opacity,'1');assert.equal(custom.track,15);assert.equal(custom.native,0,'Custom scrollbar keeps its native bar hidden')
        const thumb=await page.$('.fixture-arco .arco-scrollbar-thumb-direction-vertical'),rect=await thumb.boundingBox()
        await page.mouse.move(rect.x+7,rect.y+5)
        assert.equal(await page.$eval('.fixture-arco .arco-scrollbar-thumb-direction-vertical .arco-scrollbar-thumb-bar',node=>getComputedStyle(node).backgroundColor),'rgba(144, 147, 153, 0.5)')
        await page.mouse.down();await page.mouse.move(rect.x+7,rect.y+35,{steps:5})
        await page.waitForFunction(()=>document.querySelector('.fixture-arco .arco-scrollbar-container').scrollTop>0)
        assert.equal(await page.$eval('.fixture-arco .arco-scrollbar-thumb-direction-vertical .arco-scrollbar-thumb-bar',node=>getComputedStyle(node).backgroundColor),'rgba(144, 147, 153, 0.6)')
        await page.mouse.up();await page.mouse.move(0,0)
        results.push({theme,collapsed,sidebar,native,custom})
        await page.screenshot({path:path.join(output,`scrollbars-${theme}-${collapsed?'collapsed':'expanded'}.png`),fullPage:false})
    }
    await open('light',false,true)
    assert.equal(await page.$eval('.client-sidebar-content',node=>node.offsetWidth-node.clientWidth),0,'No overflow does not reserve a sidebar scrollbar')
    assert.equal(await page.$('.client-sidebar-scroll .arco-scrollbar-thumb'),null,'Short menus have no scrollbar')
    await page.evaluate(()=>{document.body.classList.remove('hezi-clientarea');document.documentElement.classList.remove('hezi-clientarea');document.querySelector('.clientarea-app').className='unrelated-page'})
    assert.ok(await page.evaluate(()=>document.documentElement.classList.contains('hezi-scrollbars')),'The shared theme enables the skin on every project entry')
    assert.equal(await page.$eval('#native',node=>node.offsetWidth-node.clientWidth),6,'Other project pages share the same native scrollbar')
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({passed:results.length+2,results,errors,requests},null,2))
    console.log(`PASS ${results.length+2} scrollbar scenarios: one sidebar owner/reachable last item/fixed toggle, physical 6px page/containers/portals, original alpha/square corners, Arco 6px visual with 15px drag track and working hover/drag, no overflow=no bar; light/dark/collapsed and other project entries. No API calls.`)
}finally{await browser?.close();await server.close()}
