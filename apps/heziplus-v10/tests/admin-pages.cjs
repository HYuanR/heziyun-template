const path=require('node:path'),assert=require('node:assert/strict')
const puppeteer=require('puppeteer')
const {standalone,original,bundles,titles}=require('../src/site-content/admin/pages.json')
const ownerOf=key=>Object.keys(bundles).find(owner=>bundles[owner].includes(key))||key
const {controllerPage,launcher,schema}=require('./helpers/admin-fixture.cjs')
const errors=[]
async function run(){
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 const page=await controllerPage(browser,errors)
 const click=async name=>{
   const ok=await page.evaluate(name=>{
     const button=[...document.querySelectorAll('button,.arco-tabs-tab')].find(x=>x.textContent.trim()===name && !x.disabled && x.offsetWidth)
     if(button)button.click()
     return !!button
   },name)
   assert.ok(ok,'missing or disabled '+name)
 }
 try {
   await page.goto(launcher+'index.htm')
   await page.waitForSelector('a.hy-module-card[href]')
   const links=await page.$$eval('a.hy-module-card[href]',nodes=>nodes.map(x=>x.getAttribute('href')))
   assert.ok(!links.some(href=>href.includes('site_content_new')))
   assert.equal(new Set(links).size,links.length)
   assert.ok(!links.some(h=>/news_new|catalog_new|_guide_new/.test(h)&&!h.includes('cloud_guide')))
   assert.ok(!schema.some(x=>['news','homeNews','catalog','sslCatalog','cartGuide','productGuide','checkoutGuide'].includes(x.key)))
   const headings=await page.$$eval('.hy-module-section',nodes=>nodes.map(el=>[
     el.querySelector('h2').textContent.trim(),el.querySelectorAll('a.hy-module-card').length
   ]))
   const categories=await page.$$eval('.hy-tabs .hy-tab',nodes=>nodes.map(el=>[
     el.querySelector('span:not([class])').textContent.trim(),Number(el.querySelector('.hy-tab-count').textContent)
   ]))
   assert.deepEqual(categories,[['全部模块',links.length],...headings])
   assert.equal(new Set(categories.map(([title])=>title)).size,categories.length)
   for(const [key,slug] of standalone){
     const visible=ownerOf(key)===key
     assert.equal(links.includes(slug+'_new.htm'),visible,'single dashboard entry for '+key)
   }
   for(const slug of [...Object.keys(original),'head','friend','introduction','company','group','my','level']){
     assert.ok(links.includes(slug+'_new.htm'),slug)
   }
   assert.ok(links.includes('group_new.htm?area=authCommon'))
   assert.ok(!links.includes('group_new.htm?area=footerContacts'))
   await page.waitForSelector('.hx-category-strip')
   await page.setViewport({width:990,height:900})
   await page.waitForFunction(()=>document.querySelector('.hy-tabs').scrollWidth>document.querySelector('.hy-tabs').clientWidth)
   await page.evaluate(()=>document.querySelector('.hy-tabs .hy-tab:last-of-type').click())
   await page.waitForFunction(()=>{
     const t=document.querySelector('.hy-tabs'),a=t.querySelector('[aria-selected=true]')
     return a===t.querySelector('.hy-tab:last-of-type') && t.scrollLeft>0 && a.getBoundingClientRect().right<=t.getBoundingClientRect().right+1
   })
   assert.equal(await page.$eval('.hy-tabs',t=>getComputedStyle(t).scrollbarWidth),'none')
   await page.evaluate(()=>document.querySelector('.hy-tabs .hy-tab').click())
   await page.setViewport({width:1440,height:940})
   await page.waitForSelector('a[href="site_contacts_new.htm"]')
   console.log('PASS index.htm renders',links.length,'distinct cards,',headings.length,'nonempty categories')
   await Promise.all([page.waitForNavigation(),page.click('a[href="site_contacts_new.htm"]')])
   await page.waitForSelector('.hx-field')
   await page.click('h1 .hx-ask')
   await page.waitForSelector('.hx-help-pop')
   await page.keyboard.press('Escape')
   assert.equal(await page.$('.hx-help-pop'),null)
   assert.match(await page.$eval('.hx-places',el=>el.innerText),/仅加入客服组/)
   await page.click('.hx-row-state .arco-switch')
   await page.waitForSelector('.arco-modal .hx-confirm-message')
   await click('取消')
   await page.waitForSelector('.hx-confirm-message',{hidden:true})
   assert.equal(await page.evaluate(()=>window.saved.length),0)
   for(const [entry,destination,area] of [['site_contacts','设置页脚','footerContacts'],['site_contacts','设置浮窗','siteSidebar'],['contact_groups','设置浮窗','siteSidebar']]){
     await page.goto(launcher+'site_contacts_new.htm'+(entry==='contact_groups'?'?area=contactGroups':''))
     await page.waitForSelector('.hx-places')
     await Promise.all([page.waitForNavigation(),click(destination)])
     assert.equal(new URL(page.url()).searchParams.get('area'),area)
     assert.equal(path.basename(new URL(page.url()).pathname),area==='footerContacts'?'footer_nav_new.htm':'lateral_new.htm')
     await page.waitForSelector('.hx-placement-guide button')
     await click(area==='footerContacts'?'加入页脚':'加入侧边浮窗')
     if(area==='footerContacts'){
       await page.waitForSelector('.arco-modal .hx-confirm-message')
       await click('加入草稿')
     }else{
       assert.equal(await page.$('.hx-confirm-message'),null,'adding a sidebar contact keeps native entries')
       assert.doesNotMatch(await page.$eval('.hx-popup',el=>el.innerText),/已有浮窗|启用本页设置|手机入口名称/)
     }
     await page.waitForSelector('.hx-panel .hx-cell')
     assert.equal(await page.evaluate(()=>window.saved.length),0)
     await click('保存设置')
     await page.waitForFunction(()=>window.saved.length===1)
     const sent=await page.evaluate(()=>window.saved[0])
     assert.equal(sent.section,area)
     assert.equal(sent.content.custom,true)
     if(area==='footerContacts')assert.equal(sent.content.placements[0].contact,'c1')
     else{
       assert.deepEqual(sent.content.items.find(row=>row.id==='old'),{id:'old',kind:'legacy',legacyId:'17',title:'已有浮窗',enabled:true})
       const additions=sent.content.items.filter(row=>row.id!=='old')
       assert.equal(additions.length,1)
       if(entry==='site_contacts')assert.deepEqual(additions[0].members,['c1'])
       else assert.equal(additions[0].group,'g1')
     }
   }
   console.log('PASS contacts: group-only hint, footer, individual and group sidebars, Arco confirmation, explicit save')
   // Each owner mounts a single editor. Switch its sections without leaving the page.
   const waitForForm=async key=>{
     await page.waitForFunction(key=>window.reads?.at(-1)===key && document.querySelector('.hx-panel .hx-field>label .hx-ask'),{},key)
     assert.equal(await page.$$eval('.hx-panel .hx-fields',nodes=>nodes.filter(el=>el.offsetWidth).length),1,key)
   }
   const pageTabs='.hx-section-tabs .arco-tabs-tab'
   const choose=async (owner,key)=>page.$$eval(pageTabs,(tabs,i)=>tabs[i].click(),bundles[owner].indexOf(key))
   const verifyImports=async key=>{
     const needsImport=!!schema.find(s=>s.key===key)?.importFrom
     assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.hx-panel button')].some(el=>el.textContent.trim()==='读取原有资料' && el.offsetWidth)),needsImport,key)
   }
   const checkBundle=async owner=>{
     const keys=bundles[owner]
     await page.waitForSelector(pageTabs,{visible:true})
     const titles=await page.$$eval(pageTabs,tabs=>tabs.map(el=>el.textContent.trim()))
     assert.equal(titles.length,keys.length,owner)
     assert.equal(new Set(titles).size,titles.length,owner)
     const loaded=await page.evaluate(()=>{window.sameEditor=true;return window.reads.at(-1)})
     assert.ok(keys.includes(loaded),owner+' received '+loaded)
     for(const key of [...keys.filter(k=>k!==loaded),loaded]){
       await choose(owner,key)
       await waitForForm(key)
       await verifyImports(key)
       if(key==='authRegist'){
         await click('注册字段提示')
         await page.waitForFunction(()=>document.querySelector('.hx-fieldset') && document.body.innerText.includes('请填写营业执照上的全称'))
       }
       assert.equal(new URL(page.url()).searchParams.get('area'),key)
       assert.ok(await page.evaluate(()=>window.sameEditor && !window.saved.length),owner+' switched without a full reload or write')
     }
   }
   const owners=standalone.filter(([key])=>ownerOf(key)===key)
   for(const [key,slug,title] of owners){
     await page.goto(launcher+slug+'_new.htm?section=company')
     await page.waitForSelector('.hx-field>label .hx-ask')
     const headline=await page.$eval('.hx-toolbar h1',h=>h.innerText)
     assert.ok(headline.includes(titles[key]?.[0]||title),key+' '+headline)
     assert.equal(await page.$('.hx-layout,aside'),null)
     if(bundles[key])await checkBundle(key)
     else {await waitForForm(key);await verifyImports(key)}
     await page.evaluate(async()=>{
        for(const tab of document.querySelectorAll('.hx-panel .arco-tabs-tab')){
          if(tab.closest('.hx-section-tabs'))continue
          tab.click()
          await new Promise(requestAnimationFrame)
          if(!document.querySelector('.hx-field label .hx-ask'))throw Error('missing control help '+tab.textContent)
        }
     })
   }
   console.log('PASS',owners.length,'standalone pages with inline help and grouped settings')
   await page.goto(launcher+'agent_new.htm?area=agent')
   await waitForForm('agent')
   await page.type('.hx-panel .hx-fields input.arco-input','保留草稿')
   await page.waitForSelector('.hx-pending')
   await choose('agent','cps')
   await page.waitForSelector('.arco-modal .hx-actions button',{visible:true})
   await click('继续编辑')
   assert.equal(await page.$eval('.hx-panel .hx-fields input.arco-input',el=>el.value),'保留草稿')
   assert.deepEqual(await page.evaluate(()=>window.saved),[])
   await choose('agent','cps')
   await click('保存并继续')
   await waitForForm('cps')
   assert.deepEqual(await page.evaluate(()=>window.saved.map(r=>r.section)),['agent'])
   console.log('PASS unsaved changes stay on the current page or save to the correct section')
   const nativeOnly={head:'.navigation-filter',friend:'.friend-page .arco-table',introduction:'.module-nav-item'}
   for(const [name,selector] of Object.entries(nativeOnly)){
     await page.goto(launcher+name+'_new.htm')
     await page.waitForSelector(selector)
     assert.equal(await page.$('.hx-local-button,.hx-panel,.hx-popup'),null,name+' must keep its original controls')
     assert.deepEqual(await page.evaluate(()=>window.reads),[],name+' loaded a second form')
     if(name==='head'){
       const buttons=await page.$$eval('.page-actions button',els=>els.map(el=>el.textContent.trim()))
       assert.deepEqual(buttons,['一级导航分类','二级导航分类','添加导航内容'])
     }
   }
   console.log('PASS navigation, friend links and product introductions retain only their original editors')
   for(const [name,[key,title]] of Object.entries(original)){
     await page.goto(launcher+name+'_new.htm')
     const rowOnly=['banner','block'].includes(name)
     if(rowOnly||name==='cloud_app'){
       await page.waitForSelector('.arco-table .arco-switch:not([disabled])')
       await page.click('.arco-table .arco-switch')
       await page.waitForFunction(()=>window.saved.length===1)
       const sent=await page.evaluate(()=>window.saved[0])
       assert.equal(sent.section,key)
       assert.deepEqual(Object.values(sent.content)[0][0],{id:'17',enabled:true,hidden:true})
       await click(name==='cloud_app'?'使用教程':'展示设置')
       await page.waitForSelector('.hx-record .hx-field .hx-ask')
       if(name==='banner'){
         const header=await page.$eval('.hx-record',el=>el.closest('.arco-modal').querySelector('.arco-modal-title').textContent.trim())
         assert.equal(header,'轮播图 #17 · 展示设置','Do not render banner HTML/CSS in the settings title')
       }
       await click('取消')
     }
     if(rowOnly){
       assert.equal(await page.$('.hx-local-button button'),null,name+' should have only per-row settings')
       continue
     }
     await page.waitForSelector('.hx-local-button button',{visible:true})
     await click(title)
     await page.waitForSelector('.hx-popup .hx-field>label .hx-ask')
     assert.equal(await page.$('.hx-layout aside'),null)
     if(bundles[key])await checkBundle(key)
     else await waitForForm(key)
     if(name==='shop'){
       const inputs=await page.$$eval('.hx-popup .hx-field>label',els=>els.map(el=>el.innerText.trim()))
       assert.equal(inputs.length,2,'native product list should only have title and subtitle settings')
       assert.equal(await page.$('.hx-popup .hx-list'),null)
     }
   }
   console.log('PASS native tables, per-row settings and simplified in-page dialogs')
   await page.goto(launcher+'company_new.htm')
   await page.waitForSelector('.arco-tabs-tab')
   await click('页面展示与咨询')
   await page.waitForSelector('.hx-panel .hx-field>label .hx-ask',{visible:true})
   await page.goto(launcher+'theme_new.htm')
   const member='#theme-name-memberCenter'
   await page.waitForSelector(member)
   assert.ok(await page.evaluate(()=>window.HXHelp && !window.HX_FIELD_HELP && !window.HX_IMPORTERS))
   const selectTheme=async i=>page.$eval(member,(e,i)=>e.closest('.theme-row').querySelectorAll('input[type=radio]')[i].click(),i)
   assert.deepEqual(await page.$eval(member,e=>Array.from(e.closest('.theme-row').querySelectorAll('label'),x=>x.textContent.trim())),['主题 1','主题 2'])
   await selectTheme(1)
   await page.waitForFunction(()=>window.themeWrites.length===1)
   assert.deepEqual(await page.evaluate(()=>window.themePair),{client_url:'1',cart_url:'1'})
   await page.evaluate(()=>{window.themePair.cart_url='0';window.failMember=true})
   await selectTheme(0)
   await page.waitForFunction(()=>window.themeWrites.length===2 && document.querySelector('#theme-name-memberCenter').closest('.theme-row').querySelectorAll('input[type=radio]')[1].checked)
   await page.evaluate(()=>window.failMember=false)
   await selectTheme(0)
   await page.waitForFunction(()=>window.themeWrites.length===3)
   assert.deepEqual(await page.evaluate(()=>window.themePair),{client_url:'0',cart_url:'0'})
   assert.deepEqual(await page.evaluate(()=>window.homeWrites),[])
   await page.goto(launcher+'group_new.htm')
   await page.waitForSelector('.option-card input[type=radio]:checked')
   assert.doesNotMatch(await page.$eval('body',e=>e.innerText),/是否使用盒子云会员中心/)
   await page.evaluate(()=>{
      window.themePair.client_url='1'
      const cart=[...document.querySelectorAll('.option-card')].find(el=>el.textContent.includes('是否使用盒子云购物车'))
      cart.querySelector('input[type=radio]').click()
   })
   await click('保存基本信息')
   await page.waitForFunction(()=>window.themeWrites.length===1)
   assert.deepEqual(await page.evaluate(()=>window.themePair),{client_url:'1',cart_url:'0'})
   assert.ok(await page.evaluate(()=>window.groupWrites.length===1 && !('client_url' in window.groupWrites[0]) && !('cart_url' in window.groupWrites[0])))
   console.log('PASS both theme choices, failed save rollback, preserved cart and member settings')
   for(const key of ['authCommon','homeCard','siteBrand']){
     await page.goto(launcher+'group_new.htm?area='+key)
     await page.waitForSelector('.hx-editor .hx-local-button button',{visible:true})
     await waitForForm(key)
     if(key==='authCommon')await checkBundle(key)
   }
   console.log('PASS company tab, original global settings and grouped account pages')
   const redirects=standalone.filter(([key])=>ownerOf(key)!==key).map(([key,slug])=>[slug+'_new.htm',key])
   redirects.push(['group_new.htm?area=footerContacts','footerContacts'],['site_content_new.htm?section=footerContacts','footerContacts'],['site_content_new.htm?section=authLogin','authLogin'])
   for(const [old,key] of redirects){
     const owner=ownerOf(key)
     const slug=owner==='authCommon'?'group':standalone.find(row=>row[0]===owner)[1]
     await page.goto(launcher+old)
     await waitForForm(key)
     const u=new URL(page.url())
     assert.equal(path.basename(u.pathname),slug+'_new.htm',old)
     assert.equal(u.searchParams.get('area'),key,old)
     assert.deepEqual(await page.evaluate(()=>window.saved),[])
   }
   for(const [section,name] of [['siteNavigation','head'],['productIntro','introduction']]){
     await page.goto(launcher+'site_content_new.htm?section='+section)
     await page.waitForSelector(nativeOnly[name])
     assert.equal(path.basename(new URL(page.url()).pathname),name+'_new.htm')
     assert.equal(await page.$('.hx-local-button'),null)
   }
   console.log('PASS',redirects.length+2,'old bookmarks open the same settings without writing')
   assert.deepEqual(errors,[])
 } catch(e){
   console.log('FAILED',page.url(),errors.slice(0,6),await page.evaluate(()=>document.body.innerText.slice(0,370)))
   throw e
 } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
