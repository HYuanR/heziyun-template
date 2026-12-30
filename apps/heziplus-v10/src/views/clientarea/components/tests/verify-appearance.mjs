import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'
import { parse, compileScript, compileTemplate, compileStyle } from 'vue/compiler-sfc'

const workspace=fileURLToPath(new URL('../../../../../',import.meta.url)),output=path.join(workspace,'.tmp/clientarea-appearance')
fs.mkdirSync(output,{recursive:true})
const filename=path.join(workspace,'src/views/clientarea/components/AppearanceSettings.vue'),{descriptor,errors}=parse(fs.readFileSync(filename,'utf8')),script=compileScript(descriptor,{id:'appearance-check'})
assert.deepEqual([...errors,...compileTemplate({source:descriptor.template.content,filename,id:'appearance-check',compilerOptions:{bindingMetadata:script.bindings}}).errors,...descriptor.styles.flatMap(style=>compileStyle({source:style.content,filename,id:'appearance-check',scoped:style.scoped}).errors)],[])
const html=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}#open{margin:24px}</style></head><body class="hezi-clientarea"><div id="app"></div><script type="module">
import{createApp,h,ref}from'vue';import App from'/src/views/clientarea/components/AppearanceSettings.vue';import i18n from'/src/i18n/index.js';import{appearance,appearanceStatus}from'/src/views/clientarea/appearance.js';import{theme,setTheme}from'/src/theme/index.js';import'/node_modules/@arco-design/web-vue/dist/arco.css';import'/src/views/clientarea/styles.less';import'/src/views/clientarea/dark.less';
const visible=ref(false);window.fixture={appearance,appearanceStatus,theme,setTheme,i18n};createApp({render:()=>h('main',{class:'clientarea-app'},[h('button',{id:'open',onClick:()=>visible.value=true},'Open appearance'),h(App,{visible:visible.value,'onUpdate:visible':value=>visible.value=value})])}).use(i18n).mount('#app');</script></body></html>`
const server=await createServer({root:workspace,configFile:false,appType:'custom',cacheDir:path.join(workspace,'.tmp/clientarea-appearance-vite'),plugins:[vue()],resolve:{alias:{'@':path.join(workspace,'src')}},server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
server.middlewares.use(async(req,res,next)=>{if(req.url.startsWith('/__appearance')){res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml(req.url,html))}else next()})
await server.listen()
const base=server.resolvedUrls.local[0],browser=await puppeteer.launch({headless:true,executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)}),page=await browser.newPage(),runtimeErrors=[],apiRequests=[]
page.setDefaultTimeout(10000);page.on('pageerror',error=>runtimeErrors.push(error.message))
await page.evaluateOnNewDocument(()=>{const query=new URLSearchParams(location.search);if(query.has('clear'))localStorage.clear();localStorage.setItem('arco-locale',query.get('locale')||'en-US');if(query.has('fail'))Storage.prototype.setItem=function(){throw new Error('Fixture storage unavailable')}})
await page.setRequestInterception(true);page.on('request',request=>{if(new URL(request.url()).pathname.startsWith('/console/v1/')){apiRequests.push(request.url());request.abort()}else request.continue()})
const state=()=>page.evaluate(()=>({mode:fixture.theme.mode,header:fixture.appearance.headerColor,aside:fixture.appearance.asideColor,menu:fixture.appearance.menuMode,density:fixture.appearance.density,failed:fixture.appearanceStatus.failed||fixture.theme.failed}))
async function open(extra=''){await page.goto(`${base}__appearance?${extra}`,{waitUntil:'networkidle0'});await page.click('#open');await page.waitForFunction(()=>document.activeElement?.classList.contains('appearance-settings__close'))}
async function pointerReady(selector,x=.5,y=.5){await page.waitForFunction((selector,x,y)=>{const node=document.querySelector(selector);if(!node)return false;const box=node.getBoundingClientRect(),top=document.elementFromPoint(box.x+box.width*x,box.y+box.height*y);if(!node.contains(top))return false;for(let parent=node;parent;parent=parent.parentElement)if(parent.getAnimations().some(animation=>animation.playState==='running'&&animation.effect.getKeyframes().some(frame=>'transform'in frame)))return false;return true},{polling:'raf',timeout:2500},selector,x,y)}
async function settled(){await page.waitForFunction(()=>!document.querySelector('.appearance-settings')?.getAnimations({subtree:true}).some(animation=>animation.playState==='running'&&Number.isFinite(animation.effect.getComputedTiming().endTime)),{polling:'raf',timeout:2500})}
async function choose(selector){await page.$eval(selector,node=>node.scrollIntoView({block:'center'}));await pointerReady(selector);await page.click(selector)}
async function tap(selector){await page.$eval(selector,node=>node.scrollIntoView({block:'center'}));await pointerReady(selector);const box=await(await page.$(selector)).boundingBox();await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)}
async function color(key,value){await choose(`[data-color-key=${key}]`);await page.waitForSelector(`.appearance-color-popup--${key} .appearance-color-content`,{visible:true});await choose(`.appearance-color-popup--${key} .appearance-color-presets button[aria-label="Use color ${value}"]`);await page.keyboard.press('Escape');await page.waitForFunction(key=>document.activeElement?.dataset.colorKey===key,{},key)}
try{
    await page.setViewport({width:1440,height:900});await open('clear=1')
    assert.deepEqual(await state(),{mode:'light',header:'#ffffff',aside:'#ffffff',menu:'expanded',density:'standard',failed:false})
    await page.evaluate(()=>history.replaceState({},'',location.pathname))
    assert.equal(await page.$$eval('[data-color-preset]',nodes=>nodes.length),3);assert.equal(await page.$$eval('[data-theme-mode]',nodes=>nodes.length),2);assert.equal(await page.$('.appearance-settings button button'),null)
    await page.focus('[data-color-preset=blue-header] input');await page.keyboard.press('Space');await page.waitForFunction(()=>fixture.appearance.headerColor==='#0052d9')
    await page.keyboard.press('ArrowLeft');await page.waitForFunction(()=>fixture.appearance.asideColor==='#202020')
    await choose('[data-color-key=headerColor]');await page.waitForSelector('.appearance-color-popup .arco-color-picker-palette',{visible:true});assert.equal(await page.$('.appearance-color-popup button button'),null)
    await pointerReady('.appearance-color-popup .arco-color-picker-palette',.35,.4);const palette=await page.$('.appearance-color-popup .arco-color-picker-palette'),paletteBox=await palette.boundingBox();await page.mouse.click(paletteBox.x+paletteBox.width*.35,paletteBox.y+paletteBox.height*.4);await page.waitForFunction(()=>fixture.appearance.headerColor!=='#ffffff')
    await page.focus('.appearance-color-popup .arco-color-picker-input-hex input');await page.keyboard.down('Control');await page.keyboard.press('A');await page.keyboard.up('Control');await page.keyboard.type('112233');await page.keyboard.press('Enter');await page.waitForFunction(()=>fixture.appearance.headerColor==='#112233')
    await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement?.dataset.colorKey==='headerColor')
    await color('headerColor','#ff4500');await color('asideColor','#90ee90')
    await choose('[data-menu-mode=dropdown]');await page.focus('[data-density=compact] input');await page.keyboard.press('Space');await page.waitForFunction(()=>fixture.appearance.density==='compact'&&document.documentElement.dataset.huiDensity==='compact')
    await page.focus('[data-theme-mode=dark] input');await page.keyboard.press('Space');await page.waitForFunction(()=>fixture.theme.mode==='dark'&&document.body.getAttribute('arco-theme')==='dark');assert.equal((await state()).header,'#191c24')
    await color('headerColor','#0052d9');await page.focus('[data-theme-mode=light] input');await page.keyboard.press('Space');await page.waitForFunction(()=>fixture.appearance.headerColor==='#ff4500'&&fixture.appearance.asideColor==='#90ee90')
    await page.focus('[data-theme-mode=dark] input');await page.keyboard.press('Space');await page.reload({waitUntil:'networkidle0'});await page.click('#open');await page.waitForSelector('.appearance-settings',{visible:true});assert.equal((await state()).mode,'dark');assert.equal((await state()).header,'#0052d9')
    await choose('.appearance-settings__footer button');await page.waitForFunction(()=>fixture.theme.mode==='light'&&fixture.appearance.headerColor==='#ffffff'&&fixture.appearance.asideColor==='#ffffff'&&fixture.appearance.menuMode==='expanded'&&fixture.appearance.density==='standard');await page.waitForFunction(()=>document.body.textContent.includes('Default appearance settings restored'))
    await page.focus('.appearance-settings__footer button');await page.keyboard.press('Tab');assert.equal(await page.$eval('.appearance-settings__close',node=>node===document.activeElement),true)
    await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement?.id==='open')

    const layouts=[]
    await open()
    for(const locale of ['zh-CN','en-US','zh-HK'])for(const mode of ['light','dark'])for(const [width,height] of [[1440,900],[1024,768],[768,667],[390,667],[360,568]]){
        await page.evaluate(({locale,mode})=>{fixture.i18n.global.locale.value=locale;fixture.setTheme(mode)},{locale,mode});await page.setViewport({width,height});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        const layout=await page.evaluate(()=>{const drawer=document.querySelector('.appearance-settings'),body=drawer.querySelector('.appearance-settings__body'),header=drawer.querySelector('header').getBoundingClientRect(),footer=drawer.querySelector('footer').getBoundingClientRect(),box=drawer.getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth+1||drawer.scrollWidth>drawer.clientWidth+1,overlap:footer.top<header.bottom||footer.bottom>innerHeight+1,bodyScrollable:body.scrollHeight>body.clientHeight,background:getComputedStyle(drawer).backgroundColor,drawerWidth:box.width,drawerHeight:box.height,headerFont:getComputedStyle(drawer.querySelector('h2')).fontSize,resetHeight:drawer.querySelector('footer button').getBoundingClientRect().height,radius:getComputedStyle(drawer).borderRadius}})
        assert.equal(layout.overflow,false,JSON.stringify({locale,mode,width,height,layout}));assert.equal(layout.overlap,false);assert.equal(layout.bodyScrollable,true);assert.equal(layout.radius,'0px');assert.equal(layout.headerFont,'16px');assert.equal(layout.resetHeight,30);if(mode==='dark')assert.notEqual(layout.background,'rgb(255, 255, 255)')
        const density = await page.$eval('.appearance-density', group => ({
            width:group.getBoundingClientRect().width,
            targets:[...group.querySelectorAll('.arco-radio-button')].map(button => button.getBoundingClientRect().height),
        }))
        assert.ok(density.width >= 128 && density.width < 190)
        assert.equal(density.targets.length, 2)
        assert.ok(density.targets.every(height => height >= 24 && height <= 28))
        layouts.push({locale,mode,width,height,...layout});if(locale==='en-US'&&[1440,360].includes(width)){await settled();await page.screenshot({path:path.join(output,`appearance-${mode}-${width}.png`),fullPage:true})}
    }
    fs.writeFileSync(path.join(output,'layouts.json'),JSON.stringify(layouts,null,2))
    await page.setViewport({width:360,height:568,isMobile:true,hasTouch:true});await open();await tap('[data-menu-mode=dropdown]');await page.waitForFunction(()=>fixture.appearance.menuMode==='dropdown');await tap('[data-theme-mode=light]');await page.waitForFunction(()=>fixture.theme.mode==='light');await tap('[data-color-key=headerColor]');await page.waitForSelector('.appearance-color-popup--headerColor',{visible:true});await tap('.appearance-color-popup--headerColor button[aria-label="Use color #ff4500"]');await page.waitForFunction(()=>fixture.appearance.headerColor==='#ff4500');await tap('.appearance-color-popup--headerColor .appearance-color-done');await tap('.appearance-settings__footer button');await page.waitForFunction(()=>fixture.appearance.headerColor==='#ffffff');await page.waitForFunction(()=>!document.querySelector('.arco-message-success'));await page.setViewport({width:360,height:568,isMobile:false,hasTouch:false})
    await open('fail=1');await choose('[data-menu-mode=dropdown]');const failMode=(await state()).mode==='light'?'dark':'light';await page.focus(`[data-theme-mode=${failMode}] input`);await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector('.appearance-settings__footer .is-warning')?.textContent.includes('session only'));assert.equal((await state()).failed,true);assert.equal(await page.evaluate(()=>fixture.theme.failed),true);await choose('.appearance-settings__footer button');assert.equal(await page.$('.arco-message-success'),null)
    assert.deepEqual(apiRequests,[]);assert.deepEqual(runtimeErrors,[]);console.log(JSON.stringify({passed:true,layouts:layouts.length,checks:'source preset/menu cards, palette and HEX input, keyboard presets and focus, independent light/dark colors, reload/reset, density, fixed footer and scroll body, three languages, short mobile viewports, storage failure, no API calls',output},null,2))
}catch(error){console.error(JSON.stringify({runtimeErrors,state:await state().catch(()=>null),body:await page.$eval('body',node=>node.textContent).catch(()=>null)},null,2));throw error}finally{await browser.close();await server.close()}
