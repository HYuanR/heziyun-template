const fs=require('node:fs'),assert=require('node:assert/strict')
const puppeteer=require('puppeteer')
const {controllerPage,launcher,installed,admin}=require('./helpers/admin-fixture.cjs')
const widths=[1440,1024,768,390]
const failures=[],pages=[],warnings=[]

async function snapshot(page,width){
  await page.setViewport({width,height:830})
  return page.evaluate(async()=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const root=document.querySelector('#content')
    if(root.classList.contains('statistics-page')){
      const search=root.querySelector('.visit-filter .arco-input-wrapper').getBoundingClientRect()
      const table=root.querySelector('.table-shell .arco-table').getBoundingClientRect()
      if(Math.abs(search.left-table.left)>1)throw Error('Visit filter and table are misaligned at '+innerWidth+'px')
    }
    const outside=[...document.querySelectorAll('h1,h2,input,button,select,textarea,.arco-btn,.hx-list,.arco-table,.hx-panel,.arco-input-wrapper,.arco-select,.arco-tabs,.theme-row,.arco-modal,.hx-fieldset,.page-actions')]
      .filter(el=>{
        const b=el.getBoundingClientRect()
        if(!b.width||!b.height||b.right<=innerWidth+1&&b.left>=-1)return false
        for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){
          if(['auto','scroll','hidden','clip'].includes(getComputedStyle(p).overflowX))return false
        }
        return true
      }).slice(0,5).map(el=>[el.tagName,el.className,Math.round(el.getBoundingClientRect().right),el.textContent.slice(0,18)])
    return {width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,outside,
      dialogs:[...document.querySelectorAll('.arco-modal,.hx-popup,.hx-record')].filter(el=>el.offsetWidth && el.scrollWidth-el.clientWidth>1).map(el=>[el.className,el.scrollWidth-el.clientWidth]),
      controls:root.querySelectorAll('button,input,select,textarea').length,
      height:root.offsetHeight,text:root.innerText.length}
  })
}
async function run(){
  const browser=await puppeteer.launch({headless:true,executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
  try{
    const entries=[...new Set([installed,admin].flatMap(dir=>fs.readdirSync(dir)).filter(n=>n.endsWith('.html')))]
    const queue=entries.map(n=>n.slice(0,-1))
    const page=await controllerPage(browser,failures)
    await page.goto(launcher+'index.htm')
    await page.waitForSelector('a.hy-module-card[href]')
    await page.evaluate(async()=>{
      const image = new Image()
      image.src='/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/dashboard-skyline.webp'
      await image.decode()
    })
    const cards=await page.$$eval('a.hy-module-card[href]',nodes=>nodes.map(n=>n.getAttribute('href')))
    for(const link of cards)if(!queue.includes(link))queue.push(link)
    await page.close()
    const work=async()=>{
      const page=await controllerPage(browser,failures)
      let name
      page.on('console',m=>{
        if(m.type()==='error'){
          const location=m.location().url||''
          // The retired editor loads the host's TinyMCE 5. Chromium blocks its deprecated unload listener.
          const legacy=location.endsWith('/tinymce/tinymce.min.js') && m.text()==='Permissions policy violation: unload is not allowed in this document.'
          ;(legacy?warnings:failures).push([name,location,m.text().slice(0,170)])
        }
        if(m.type()==='warn')warnings.push([name,m.text().slice(0,150)])
      })
      page.on('response',r=>{if(r.status()>=400)failures.push([name,r.status(),r.url()])})
      page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')failures.push([name,r.url(),r.failure()?.errorText])})
      while((name=queue.shift())){
        try{
          await page.setViewport({width:1440,height:830})
          await page.goto(launcher+name)
          await page.waitForFunction(()=>{
            const root=document.querySelector('#content:not([v-cloak])')
            return root && root.offsetHeight>0 && root.innerText.trim().length>4 &&
              !root.innerText.includes('新版管理界面加载失败') && !root.querySelector('[v-cloak]')
          })
          await new Promise(r=>setTimeout(r,140))
          const info=await page.evaluate(()=>({destination:location.pathname.split('/').pop()+location.search,
            calls:window.calls,reads:window.reads,title:document.body.innerText.trim().slice(0,26),errors:[...document.querySelectorAll('.hx-error,.arco-message-error,.arco-alert-error')].map(n=>n.innerText)}))
          if(name==='news_editor_new.htm'){
            await page.waitForFunction(()=>window.tinymce?.get('editor')?.initialized)
            assert.ok(await page.evaluate(()=>{
              const e=tinymce.get('editor')
              e.setContent('<p>Local editor test</p>')
              return e.getContent().includes('Local editor test')
            }))
          }
          const viewports=[]
          for (const width of widths) viewports.push(await snapshot(page,width))
          pages.push({name,...info,viewports})
          if(info.errors.length)failures.push([name,info.errors])
          if(info.calls.some(u=>u.startsWith('POST ')))failures.push([name,'unexpected write on load'])
          for(const v of viewports)if(v.overflow>1||v.dialogs.length||v.outside.length||v.text<5||v.height<15)failures.push([name,v])
        }catch(e){failures.push([name,e.message.slice(0,150),await page.evaluate(()=>document.body.innerText.slice(0,140)).catch(()=>null)])}
      }
      await page.close()
    }
    await Promise.all([work(),work(),work()])
    if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({pages,failures,warnings},null,2))
    console.log({templates:entries.length,cards:cards.length,pages:pages.length,cases:pages.length*widths.length,warnings:warnings.length,failures:failures.length})
    if(failures.length)console.log(JSON.stringify(failures.slice(0,8)))
    assert.equal(failures.length,0)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
