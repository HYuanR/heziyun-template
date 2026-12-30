import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ArcoResolver } from 'unplugin-vue-components/resolvers'
import puppeteer from 'puppeteer'
import { arcoOnDemandPlugin } from '../build/arcoOnDemandPlugin.js'

let copied = {}
const floating = [{id:8,title:'客服',small_img:'/qr2.svg',html:JSON.stringify([{columns:[{img_icon:'/qr2.svg',contact_number:'12345'}]}])}]
const custom = {
    siteNotice:{enabled:true,title:'网络升级',maintenanceStart:'2026-12-20T09:00',maintenanceEnd:'2026-12-20T10:00',
        zone:'Asia/Tokyo',description:'无需操作',impact:'日本东京可用区',url:'/document.html',statusUrl:'https://example.test/status'},
    homeAdvantages:{custom:true,title:'全新优势',items:[{id:'adv1',title:'专属对接',description:'提供咨询',tags:[{id:'tag',title:'先行评估'}]}]},
    homePartners:{custom:true,filters:true,showNames:true,items:[
        {id:'partner1',title:'伙伴甲',category:'软件',image:'/qr1.svg'},
        {id:'partner2',title:'伙伴乙',category:'硬件',image:'/qr2.svg',url:'/company.html'}]},
    siteNavigation: {
        custom:true,
        groups:[{id:'g',title:'旧导航',kind:'menu'},{id:'homepage',title:'旧主页',kind:'direct',url:'/index.html'},
            {id:'hidden',title:'空分组',kind:'menu'}],
        categories:[{id:'c',parent:'g',title:'云主机'}],
        links:[{id:'link-5',parent:'c',title:'旧价格',url:'/stale.html',newTab:true}]
    },
    contacts:{items:[
        {id:'code1',title:'公众号',kind:'qr',image:'/qr1.svg'},
        {id:'code2',title:'售后群',kind:'wechat',image:'/qr2.svg'},
        {id:'tel',title:'热线',kind:'phone',value:'400-234-5678',extension:'102'}
    ]},
    contactGroups:{items:[{id:'sales',title:'售前组',members:['tel']}]},
    footerContacts:{custom:true, heading:'扫一扫', placements:[{contact:'code1'},{contact:'code2',title:'客户群'}]},
    siteFooter:{ custom:true, groups:[{id:'group1',title:'服务与支持',device:'all'},{id:'group2',title:'隐藏组'}],
        links:[{id:'ref',group:'group1',title:'产品价格',head:'link-5'},
            {id:'unsafe',group:'group2',title:'不安全',url:'javascript:alert(1)'}] },
    footerServices:{custom:true,items:[{id:'i',title:'全天服务',description:'专属服务'}],
        customFriends:true,friends:[{id:'f',title:'旧友链',url:'https://example.test/stale'}]},
    siteSidebar:{custom:true,items:[{id:'hello',title:'咨询热线',kind:'group',group:'sales'},
        {id:'m',title:'手机专属',device:'mobile',kind:'contacts',members:['code1']},
        {id:'oldcatalog',title:'旧商品',kind:'catalog'},
        {id:'oldticket',title:'旧工单',kind:'ticket'},
        {id:'oldlink',title:'旧链接',kind:'link',url:'/company.html'},
        {id:'oldpanel',title:'旧浮窗',kind:'legacy',legacyId:'8'},
        {id:'top',title:'返回顶部',kind:'top'},
        {id:'empty',title:'无效联系',kind:'contacts',members:['gone']}]}
}
const entry = `
import { createApp, h } from 'vue'
import Header from '/src/views/header/index.vue'
import QuickJump from '/src/components/main/HzQuickjump.vue'
import Footer from '/src/views/footer/index.vue'
import i18n from '/src/i18n/index.js'
import One from '/src/components/index/choice.vue'
import Two from '/src/components/index/choiceTwo.vue'
import PartnersOne from '/src/components/index/cooperativePartner.vue'
import PartnersTwo from '/src/components/index/cooperativePartnerTwo.vue'
import { useScreen, useDirectory } from '/src/site-content/contacts/useContacts.js'
import { useSiteSection } from '/src/site-content/useSiteSection.js'
if (location.search.includes('lifecycle')) {
    document.getElementById('huixin-site-content').remove()
    window.probe = () => {
        const root = document.body.appendChild(document.createElement('div'))
        const app = createApp({ setup() {
            const mobile = useScreen(), resolve = useDirectory(), page = useSiteSection('company')
            return () => h('p', [page.value.title, mobile.value, resolve(['1'])[0]?.title].join('/'))
        }})
        app.use(i18n).mount(root)
        return () => { app.unmount(); root.remove() }
    }
    window.lang = i18n.global
} else {
const first = new URLSearchParams(location.search).get('mode') === '1'
const app = createApp({render(){return [h(Header),h('div',{style:'height:200px'}),
    h(QuickJump,{quickjump:[{id:'a',name:'跳转',target:'anchor-test'}]}),
    h('div',{style:'height:450px'}),h('section',{class:'anchor-test',style:'height:950px'}),h(first?One:Two),h(first?PartnersOne:PartnersTwo,{partner:[]}),h(Footer)]}})
app.use(i18n).directive('intersect',{ mounted(el){el.style.opacity=1} }).mount('#app')
}
`
const fixture = {
    name:'contact-fixture',
    resolveId(id) { if(id === '/__contact_entry.js') return id },
    load(id) { if(id === '/__contact_entry.js') return entry },
    configureServer(s) {
        s.middlewares.use((req,res,next)=>{
            const url = new URL(req.url,'http://localhost/')
            if (url.pathname !== '/__contacts') return next()
            const mode = url.searchParams.get('mode')
            custom.siteNotice.title='网络升级 ' + mode
            const original = { theme:{head:mode,footer:mode,side:'1'}, global:{webname:'测试站',phone:'12345',wx:'/qr1.svg'},friend:[
                    {id:80,title:'原友链甲',url:'https://example.test/first'},
                    {id:1,titile:'原友链乙',url:'https://example.test/second'}],
                headTypeNew:[{id:7,title:'云产品',recommend:0,isJump:1},{id:1,title:'原导航',recommend:0,isJump:'0',url:mode==='2'?'/__contacts':'/company.html'}],
                headType:[{id:3,types:7,title:'云主机',recommend:0,style:1}],
                head:[{id:5,typeid:3,title:'查看价格',url:'/goodsList.html',recommend:1},
                    {id:2,typeid:3,title:'比较规格',url:'/cloudGuide.html',recommend:1}] }
            res.setHeader('Content-Type','text/html;charset=utf-8')
            res.end(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
                <body><script id="Heziyun-data" type="application/json">${JSON.stringify(original)}</script>
                <script id="huixin-site-content" type="application/json">${JSON.stringify(url.searchParams.has('old') ? {} : url.searchParams.has('copy') ? copied : custom)}</script>
                <div id="app"></div><script type="module" src="/__contact_entry.js"></script></body></html>`)
        })
    }
}
const server = await createServer({
    configFile:false, cacheDir:'.tmp/site-contacts/vite', logLevel:'error',
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},resolve:{alias:{'@':resolve('src')}},
    optimizeDeps:{entries:['src/views/header/index.vue','src/views/footer/index.vue','src/site-content/contacts/*.vue']},
    plugins:[fixture,vue(),AutoImport({imports:['vue'],dts:false}),
        Components({dts:false,resolvers:[ArcoResolver({sideEffect:true,resolveIcons:true})]}),arcoOnDemandPlugin()]
})
let browser
try {
    await server.listen()
    const base = server.resolvedUrls.local[0]
    const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
    browser = await puppeteer.launch({headless:true,executablePath})
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror',e=>{errors.push(e.message); console.error(e.message)})
    page.on('console',msg=>{if (msg.type() === 'error') console.error(msg.text())})
    async function visibleClick(selector) {
        await page.waitForFunction(selector=>{
            const element=document.querySelector(selector)
            if (!element) return false
            const rect=element.getBoundingClientRect()
            return rect.width > 0 && element.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2))
        },{timeout:5000},selector).catch(async e=>{
            console.log(await page.evaluate(sel=>{
                const el=document.querySelector(sel)
                if(!el)return sel + ' not present'
                const r=el.getBoundingClientRect()
                return [sel,r.toJSON(),document.activeElement.outerHTML.slice(0,130),document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.outerHTML.slice(0,200)]
            },selector))
            throw e
        })
        await page.click(selector)
    }
    await page.setRequestInterception(true)
    page.on('request',req=>{
        const url = new URL(req.url())
        if (!req.url().startsWith(base) || url.pathname.startsWith('/console/')) {
            return req.respond({headers:{'Access-Control-Allow-Origin':new URL(base).origin,'Access-Control-Allow-Methods':'GET,OPTIONS','Access-Control-Allow-Headers':'*','Access-Control-Allow-Credentials':'true'},contentType:'application/json',body:JSON.stringify({status:200,data:{list:url.pathname.endsWith('/getLateral') ? floating : []}})})
        }
        if (url.pathname.startsWith('/qr')) return req.respond({contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="teal"/></svg>'})
        return req.continue()
    })
    const geometry = () => page.evaluate(async ()=>{
        await document.fonts.ready
        await Promise.allSettled(document.getAnimations().filter(animation =>
            animation.effect?.target?.closest?.('.Heziyun-contact,.Heziyun-footer,.Heziyun-whiteFooter') &&
            animation.effect.getComputedTiming().endTime <= 1000
        ).map(animation=>animation.finished))
        return [...document.querySelectorAll(
        '.Heziyun-contact, .Heziyun-contact-item, .Heziyun-contact-text, .Heziyun-itemLink, .Heziyun-itemLink a, .Heziyun-bottomLogo, .Heziyun-hotline, .Heziyun-bottomMiddle, .Heziyun-contactMy, .Heziyun-explanationBlock, .Heziyun-explanationBlock img, .Heziyun-title .Heziyun-logo'
        )].filter(el=>el.getClientRects().length).map(el=>{
            const r=el.getBoundingClientRect(), css=getComputedStyle(el)
            return [el.classList[0],r.width,r.height,css.fontSize,css.transitionDuration,css.animationDuration]
        })
    })
    async function checkNoticePosition() {
        await page.waitForSelector('.hx-site-notice',{visible:true,timeout:3000})
        const check = async scrolled => {
            await page.waitForFunction(scrolled => {
                const header = document.querySelector('.Heziyun-header-superclass').getBoundingClientRect()
                const notice = document.querySelector('.hx-site-notice').getBoundingClientRect()
                const panel = document.querySelector('.hx-notice-panel').getBoundingClientRect()
                const [left, right] = [...document.querySelectorAll('.hx-notice-curve')].map(el => el.getBoundingClientRect())
                const curve = document.querySelector('.hx-curve-left path')
                const shapeReady = scrolled
                    ? left.left >= notice.left - 1 && right.right <= notice.right + 1 &&
                        left.width >= 30 && Math.abs(left.right - panel.left) < 1 && Math.abs(right.left - panel.right) < 1 &&
                        curve.getPointAtLength(0).y < 1 && curve.isPointInFill(new DOMPoint(32, 5)) &&
                        !curve.isPointInFill(new DOMPoint(32, 40)) &&
                        !document.elementFromPoint(notice.left + 4, notice.top + 4)?.closest('.hx-site-notice')
                    : Math.abs(panel.width - notice.width) < 1
                const space = document.querySelector('.hx-notice-space')?.getBoundingClientRect()
                const quick = document.querySelector('.Heziyun-quickJump').getBoundingClientRect()
                return shapeReady && Math.abs(notice.top - header.bottom) < .5 && Math.abs(space?.height-notice.height) < .5 &&
                    notice.left>=0 && notice.right<=innerWidth && header.top>=0 &&
                    (!scrolled || scrollY > 200 && Math.abs(quick.top-notice.bottom)<1)
            },{timeout:3500},scrolled).catch(async error=>{
                console.log(await page.evaluate(()=>[innerWidth,scrollY,...['.Heziyun-header-superclass','.hx-site-notice','.hx-notice-space','.Heziyun-quickJump'].map(css=>{
                    const el=document.querySelector(css), r=el?.getBoundingClientRect()
                    return [css,r?.x,r?.top,r?.bottom,r?.width,r?.height,el?.getAttribute('style'),el && getComputedStyle(el).top]
                })]))
                throw error
            })
        }
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
        await check(false)
        await page.evaluate(()=>window.scrollTo({top:400,behavior:'instant'}))
        await check(true)
        await page.click('.Heziyun-quickJump button')
        await page.waitForFunction(()=>{
            const quick = document.querySelector('.Heziyun-quickJump').getBoundingClientRect()
            const target = document.querySelector('.anchor-test').getBoundingClientRect()
            return Math.abs(target.top-quick.bottom-20)<2
        },{timeout:3000})
        await check(true)
        // Let the anchor's smooth scroll finish before testing the return to the top.
        await page.waitForFunction(async()=>{
            const start = scrollY
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
            return scrollY === start
        })
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
        await check(false)
    }
    for (const mode of ['1','2']) {
        const nav = mode === '1' ? '.Heziyun-navjumpTo' : '.hy-navigation__item'
        await page.setViewport({width:1400,height:880})
        await page.goto(base + '__contacts?mode=' + mode, {waitUntil:'networkidle0'})
        await page.waitForSelector('.hx-foot-contact',{timeout:9000})
        assert.match(await page.$eval('.hx-notice-body',el=>el.innerText),/网络升级.+[\s\S]*Asia\/Tokyo/)
        await checkNoticePosition()
        await visibleClick('.hx-notice-body')
        await page.waitForSelector('.hx-notice-details')
        assert.match(await page.$eval('.hx-notice-details',el=>el.innerText),/日本东京可用区/)
        assert.equal(await page.$$eval('.hx-notice-details a',els=>els.length),2)
        await page.keyboard.press('Escape')
        await page.waitForSelector('.arco-modal-mask',{hidden:true,timeout:3000})
        assert.equal(await page.$$eval(nav,els=>els.length),2)
        assert.deepEqual(await page.$$eval(nav, els => els.map(el => el.textContent.trim())), ['云产品', '原导航'])
        assert.doesNotMatch(await page.$eval('#app', el=>el.textContent), /旧导航|旧主页|旧价格|旧友链/)
        assert.deepEqual(await page.$$eval('a[href^="https://example.test/"]', els =>
            els.filter(el => el.textContent.includes('原友链')).map(el => [el.textContent.trim(), el.getAttribute('href')])), [
            ['《原友链甲》','https://example.test/first'], ['《原友链乙》','https://example.test/second']])
        assert.equal(await page.$$eval('.hx-foot-contact img',els=>els.length),2)
        assert.equal(await page.$$eval('.hx-foot-groups a',els=>els.length),1)
        assert.equal(await page.$eval('.hx-foot-groups a',el=>el.getAttribute('href')),'/goodsList.html')
        assert.match(await page.$eval('.hx-foot-contact',el=>el.textContent),/客户群/)
        assert.doesNotMatch(await page.$eval('#app',el=>el.innerText),/空分组|隐藏组|无效联系|手机专属|12345/)
        if (mode==='2') {
            const selected='.hy-navigation__item.is-active'
            const menu='.hy-mega-menu'
            await page.mouse.move(1000,620)
            await page.waitForSelector(nav+'[aria-current="page"]')
            assert.equal(await page.$(selected),null,'the current route must not simulate a hover')
            await page.hover(nav)
            await page.waitForSelector(menu,{visible:true})
            await page.hover('.hy-brand')
            await page.waitForSelector(menu,{hidden:true,timeout:2000})
            assert.equal(await page.$(selected),null,'logo and empty header space close the dropdown')
            await page.hover(nav+':last-child')
            const gap=await page.$eval(nav+':last-child',el=>{
                const r=el.getBoundingClientRect()
                return [r.left-5,r.top+r.height/2]
            })
            await page.mouse.move(...gap)
            await page.waitForSelector(selected,{hidden:true,timeout:1500})
            await page.focus(nav)
            await page.keyboard.press('Enter')
            await page.waitForSelector('.hy-mega-menu__category:focus')
            await page.keyboard.press('Escape')
            await page.waitForSelector(menu,{hidden:true,timeout:2000})
            assert.equal(await page.$(selected),null,'keyboard activation is temporary')
        }
        await visibleClick(nav)
        await page.waitForFunction(()=>document.body.innerText.includes('查看价格'),{timeout:3000})
        const products = mode === '1' ? '.Heziyun-rightMenu a' : '.hy-mega-menu__product'
        assert.deepEqual(await page.$$eval(products, els => els.map(el => el.getAttribute('href'))), ['/goodsList.html', '/cloudGuide.html'])
        await page.focus(nav)
        await page.keyboard.press('Escape')
        await page.mouse.move(980,690)
        const trigger = '.hx-sidebar .Heziyun-contact-item[aria-label="咨询热线"]'
        const popup = trigger + ' .Heziyun-contact-content'
        await page.waitForSelector('.hx-sidebar .contact-link',{timeout:3000})
        assert.deepEqual(await page.$$eval('.hx-sidebar .Heziyun-contact-item',items=>items.map(item=>
            item.parentElement.classList.contains('Heziyun-rightcontent3') ? 'catalog' :
            item.parentElement.classList.contains('Heziyun-rightcontent2') ? 'top' :
            item.querySelector('.contact-link')?.textContent.trim() || item.getAttribute('aria-label')
        )),['catalog','12345','咨询热线','top'])
        await page.hover(trigger)
        await page.waitForSelector(popup + ' a[href="tel:4002345678;ext=102"]',{visible:true,timeout:3000})
        assert.match(await page.$eval('.hx-sidebar',el=>getComputedStyle(el).animationName),/slideInRight/)
        assert.match(await page.$eval(popup,el=>getComputedStyle(el).animationName),/slideInLeft/)
        assert.equal(await page.$eval(popup,el=>getComputedStyle(el).animationDuration),'0.3s')
        assert.equal(await page.$eval('.hx-sidebar .Heziyun-rightcontent2',el=>getComputedStyle(el).transitionDuration),'0.2s')
        await page.focus(trigger)
        await page.keyboard.press('Escape')
        await page.waitForSelector(popup,{hidden:true,timeout:3000})
        await page.mouse.move(980,690)
        await page.keyboard.press('Enter')
        await page.waitForSelector(popup,{visible:true,timeout:3000})
        await page.keyboard.press('Escape')
        await page.hover('.hx-foot-contact img')
        await page.waitForSelector('.Heziyun-logo2',{visible:true,timeout:3000})
        await page.mouse.move(980,690)
        await page.$eval('.hx-foot-groups a',el=>el.scrollIntoView({block:'center',behavior:'instant'}))
        await page.hover('.hx-foot-groups a')
        await page.waitForFunction(()=>document.querySelector('.hx-foot-groups a').matches(':hover'),{timeout:3000})
        if (mode==='1') {
            assert.equal(await page.$eval('.hx-foot-groups a',el=>getComputedStyle(el).transitionDuration),'0.3s')
            await page.waitForFunction(()=>getComputedStyle(document.querySelector('.hx-foot-groups a')).paddingLeft==='16px',{timeout:3000})
        } else {
            await page.waitForFunction(()=>getComputedStyle(document.querySelector('.hx-foot-groups a')).color==='rgb(0, 102, 204)',{timeout:3000})
            assert.equal(await page.$eval('.Heziyun-explanationBlock img',el=>getComputedStyle(el).width),'48px')
        }
        assert.match(await page.$eval('.Heziyun-choice', el=>el.innerText),/先行评估/)
        assert.equal(await page.$$eval('.hx-brand-grid.partners>*',els=>els.length),2)
        await page.$eval('.hx-brand-filters label:last-child',el=>el.scrollIntoView({block:'center',behavior:'instant'}))
        await page.click('.hx-brand-filters label:last-child')
        await page.waitForFunction(()=>document.querySelectorAll('.hx-brand-grid.partners>*').length===1,{timeout:3000})
        assert.match(await page.$eval('.hx-brand-grid.partners',el=>el.innerText),/伙伴乙/)
        await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true})
        await page.waitForSelector('.hx-sidebar [aria-label="手机专属"]',{timeout:5000})
        await checkNoticePosition()
        await page.waitForSelector('.hx-foot-groups .arco-collapse-item-header',{timeout:5000})
        await page.waitForFunction(()=>document.body.innerText.includes('产品价格'),{timeout:3000})
        await page.click('.hx-foot-groups .arco-collapse-item-header')
        await page.waitForSelector('.hx-foot-groups .arco-collapse-item-content-box a',{hidden:true,timeout:3000})
        await page.click('.hx-foot-groups .arco-collapse-item-header')
        await page.waitForSelector('.hx-foot-groups .arco-collapse-item-content-box a',{visible:true,timeout:3000})
        const rects = await page.$$eval('.hx-foot-contact img',imgs=>imgs.map(img=>img.getBoundingClientRect().toJSON()))
        assert.equal(rects.length,2)
        for (const rect of rects) assert.ok(rect.width>=75 && rect.left>=0 && rect.right<=390,JSON.stringify(rect))
        await page.focus('.hx-foot-contact img')
        await page.keyboard.press('Enter')
        await page.waitForSelector('.arco-image-preview-wrapper',{visible:true,timeout:3000})
        await page.keyboard.press('Escape')
        await page.waitForFunction(()=>[...document.querySelectorAll('.arco-image-preview')].every(el=>!el.getClientRects().length),{timeout:3000})
        await page.$eval('.hx-sidebar',el=>Promise.allSettled(el.getAnimations().map(animation=>animation.finished)))
        await page.waitForFunction(selector=>{
            const el = document.querySelector(selector)
            const r = el.getBoundingClientRect()
            return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
        },{timeout:3000},trigger)
        await page.tap(trigger)
        await page.waitForSelector(popup,{visible:true,timeout:3000})
        await page.touchscreen.tap(20,200)
        await page.waitForSelector(popup,{hidden:true,timeout:3000})
        await page.evaluate(()=>window.scrollTo(0,0))
        await visibleClick('.hx-notice-close')
        assert.equal(await page.$('.hx-site-notice,.hx-notice-space'),null)
        assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--hx-notice-height')),'')
        if(mode==='1') await page.click('.Heziyun-threeBars')
        else {
            await page.click('.hy-mobile-menu-button')
            await visibleClick('.hy-mobile-nav__main')
            await visibleClick('.hy-mobile-nav__second')
        }
        await page.waitForFunction(()=>document.body.innerText.includes('查看价格'),{timeout:3000})
        console.log('Public controls verified for theme ' + mode)
        await page.setViewport({width:1400,height:880})
        await page.goto(base + '__contacts?mode=' + mode, {waitUntil:'networkidle0'})
        assert.equal(await page.$('.hx-site-notice'),null)
        await page.goto(base + '__contacts?mode=' + mode + '&old', {waitUntil:'networkidle0'})
        assert.match(await page.$eval('#app',el=>el.innerText),/原导航/)
        assert.match(await page.$eval('#app',el=>el.innerText),/12345/)
        assert.equal(await page.$('.hx-foot-contact,.hx-sidebar,.hx-foot-groups'),null)
        await page.waitForSelector('.Heziyun-contact-item',{timeout:3000})
        const original = await geometry()
        copied = await page.evaluate(()=>{
            const groups=[],links=[]
            for (const [i,col] of [...document.querySelectorAll('.Heziyun-itemLink')].entries()) {
                groups.push({id:'col'+i,title:col.querySelector('span').textContent})
                for (const link of col.querySelectorAll('a')) links.push({
                    id:'link'+links.length,group:'col'+i,title:link.textContent,url:link.getAttribute('href')
                })
            }
            const items = [...document.querySelectorAll('.Heziyun-explanationBlock .Heziyun-item')].map((item,i)=>({
                id:'service-'+i,title:item.querySelector('span').textContent,description:item.querySelector('p').textContent
            }))
            const white = !!document.querySelector('.Heziyun-whiteFooter')
            const title = document.querySelector('.Heziyun-small span, .Heziyun-contactMy p').textContent.split('：')[0]
            return {
                siteFooter:{custom:true, groups,links},
                footerServices:{custom:true,...(white ? {items} : {})},
                contacts:{items:[{id:'phone',title,kind:'phone',value:'12345'},{id:'wx',title:'微信',kind:'wechat',image:'/qr1.svg'}]},
                footerContacts:{custom:true, placements:white ? [{contact:'phone'},{contact:'wx'}] : [{contact:'phone'}]},
                siteSidebar:{custom:true,items:[{kind:'catalog',id:'catalog',title:'商品'},{kind:'legacy',id:'support',legacyId:'8',title:'客服电话'},{kind:'top',id:'top',title:'回到顶部'}]}
            }
        })
        await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true})
        await page.waitForSelector('.Heziyun-contact-content',{timeout:3000})
        const mobileLayout = await geometry()
        assert.ok(mobileLayout.length >= 7,'Original mobile theme rendered')
        await page.setViewport({width:1400,height:880})
        await page.goto(base+'__contacts?mode='+mode+'&copy',{waitUntil:'networkidle0'})
        await page.waitForSelector('.hx-sidebar .Heziyun-contact-content',{timeout:3000})
        assert.deepEqual(await geometry(),original,'Original dimensions and transition timings, theme '+mode)
        const copyButton = '.hx-foot-contact button'
        await page.focus(copyButton)
        await page.waitForFunction(sel => document.activeElement === document.querySelector(sel) &&
            getComputedStyle(document.activeElement).opacity === '1',{timeout:3000},copyButton)
        await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true})
        await page.waitForSelector('.hx-sidebar .Heziyun-contact-content',{timeout:3000})
        await page.waitForFunction(()=>!document.querySelector('.hx-foot-groups .Heziyun-itemLink'),{timeout:3000})
        assert.deepEqual(await geometry(),mobileLayout,'Original mobile layout and transition timings, theme '+mode)
        assert.deepEqual(await page.$eval(copyButton,el=>[getComputedStyle(el).position,getComputedStyle(el).opacity]),['absolute','1'])
        assert.equal(await page.$$eval('.hx-foot-groups .arco-collapse-item-header',items=>items.length),mode==='1' ? 0 : 5)
        console.log('Matching original desktop and mobile layout with controls enabled for theme '+mode)
    }
    await page.setViewport({width:1440,height:900})
    await page.goto(base+'__contacts?mode=1&lifecycle',{waitUntil:'networkidle0'})
    await page.evaluate(()=>{
        const query=window.matchMedia('(max-width: 768px)')
        const match=window.matchMedia.bind(window)
        window.requests=[]
        window.mediaCount=0
        window.timers=new Set()
        const start=window.setInterval, stop=window.clearInterval
        window.setInterval=(fn,ms,...args)=>{
            const id=start(fn,ms,...args)
            if(ms===30000)timers.add(id)
            return id
        }
        window.clearInterval=id=>{timers.delete(id); stop(id)}
        window.matchMedia=css=>css!=='(max-width: 768px)'?match(css):{
            get matches(){return query.matches},
            addListener(fn){mediaCount++;query.addListener(fn)},
            removeListener(fn){mediaCount--;query.removeListener(fn)}
        }
        window.fetch=async url=>{
            const code=new URL(url,location.href).searchParams.get('lang')
            requests.push(code)
            const hours=code==='zh-hk'?[{days:'daily',from:'09:00',to:'18:00'}]:[]
            return Response.json({status:200,data:{company:{title:code},contacts:{items:[{id:'1',title:'Phone',kind:'phone',value:'123456',hours}]}}})
        }
        window.one=probe()
        window.two=probe()
    })
    const expectResources=async (requests,media,timers)=>{
        assert.deepEqual(await page.evaluate(()=>[window.requests,window.mediaCount,window.timers.size]),[requests,media,timers])
    }
    await page.waitForFunction(()=>document.body.innerText.includes('zh-cn/false/Phone'))
    await expectResources(['zh-cn'],1,0)
    await page.evaluate(()=>{window.one(); window.lang.locale.value='zh-HK'})
    await page.setViewport({width:390,height:844})
    await page.waitForFunction(()=>document.body.innerText.includes('zh-hk/true/Phone'))
    await expectResources(['zh-cn','zh-hk'],1,1)
    assert.notEqual(await page.evaluate(()=>lang.t('common.register')), 'common.register')
    await page.evaluate(()=>{window.lang.locale.value='en-US'})
    await page.waitForFunction(()=>document.body.innerText.includes('en-us/true/Phone'))
    await expectResources(['zh-cn','zh-hk','en-us'],1,0)
    await page.evaluate(()=>window.two())
    await expectResources(['zh-cn','zh-hk','en-us'],0,0)
    console.log('PASS shared header/footer loading, three languages, listener and service clock cleanup')
    assert.deepEqual(errors,[])
} finally {
    await browser?.close()
    await server.close()
}
