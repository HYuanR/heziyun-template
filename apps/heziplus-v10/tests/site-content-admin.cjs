const fs = require('node:fs')
const assert = require('node:assert/strict')
const puppeteer = require('puppeteer')
const admin = process.env.HUIXIN_ADMIN || 'D:/wwwroot/cloud.divcloud.cn/10.7.0/public/plugins/addon/idcsmart_huixinyun/template/admin'
const stage = 'outputs/page-control-20261219/网站内容更新/idcsmart_huixinyun'
const contents = file => fs.readFileSync(file, 'utf8')
const dir = stage + '/logic/site-content/'
const sections = fs.readdirSync(dir).flatMap(f => JSON.parse(contents(dir + f)))
for (const s of sections) if (s.extend) s.fields = sections.find(x => x.key === s.extend).fields
const html = '<!DOCTYPE html><html lang="zh"><head><meta charset="utf-8"></head><body>' +
    contents(stage + '/template/admin/site_contacts_new.html').split('<script')[0].replace(/<link[^>]+>/g,'') + '</body></html>'

async function run() {
    const browser = await puppeteer.launch({ headless: true, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
    const page = await browser.newPage()
    const problems = []
    page.on('dialog',d=>{problems.push('Native dialog: '+d.type());void d.dismiss()})
    page.on('pageerror', e => problems.push(e.stack))
    page.on('console', m => { if (m.type() === 'error') problems.push(m.text().slice(0, 300)) })
    page.setDefaultTimeout(4000)
    try {
        await page.setViewport({ width: 1400, height: 950 })
        await page.setRequestInterception(true)
        page.on('request', req => req.isNavigationRequest() ? req.respond({ status: 200, contentType: 'text/html;charset=utf-8', body: html }) : req.respond({ status: 200, body: '{}' }))
        await page.goto('http://localhost/test/plugin/idcsmart_huixinyun/site_contacts_new.htm')
        for (const path of [admin + '/assets/arco/admin.css', admin + '/css/admin_ui_new.css', stage + '/template/admin/css/site_content_new.css']) await page.addStyleTag({path})
        await page.addScriptTag({path:admin+'/assets/arco/admin.js'})
        await page.evaluate(sections => {
            const records = { contacts: { revision: 2, content: { items: [{id:'hotline',enabled:true,title:'售前咨询',kind:'phone',value:'4001234567'}] } } }
            window.posted = []
            window.Axios = {
                get: async () => ({data:{status:200,data:{sections,records,editable:true}}}),
                post: async (_,payload) => {
                    window.posted.push(JSON.parse(JSON.stringify(payload)))
                    if (window.conflict) return {data:{status:409,msg:'其他窗口更新'}}
                    return {data:{status:200,data:{revision:payload.revision+1,content:payload.content}}}
                },
            }
        }, sections)
        for(const f of ['hx_help','site_imports','site_content_new']) await page.addScriptTag({path:stage+'/template/admin/js/'+f+'.js'})
        const click = async (name, sel='button') => {
            await page.waitForFunction((a,sel) => [...document.querySelectorAll(sel)].some(x=>x.textContent.trim()===a && x.offsetWidth && !x.disabled),{},name,sel)
            await page.evaluate((a,sel) => [...document.querySelectorAll(sel)].find(x=>x.textContent.trim()===a && x.offsetWidth && !x.disabled).click(),name,sel)
        }
        await page.waitForSelector('.hx-cell')
        assert.equal(await page.$('aside'),null)
        await page.click('h1 .hx-ask')
        assert.ok(await page.$eval('.hx-help-pop',el=>el.textContent.length>4))
        await page.keyboard.press('Escape')
        for(const width of [1400,720,390]){
            await page.setViewport({width,height:850})
            await page.waitForFunction(()=>{
                const line=document.querySelector('.hx-row-state')
                if(!line)return false
                const control=line.querySelector('button').getBoundingClientRect(),label=line.querySelector('small').getBoundingClientRect()
                return label.left>=control.right && Math.abs((label.top+label.bottom)-(control.top+control.bottom))<5
            })
        }
        await page.setViewport({width:1400,height:950})
        await page.screenshot({path:'.tmp/web-controls-1219/contacts-current.png'})
        await click('删除')
        await page.waitForSelector('.arco-modal .hx-confirm-message')
        assert.match(await page.$eval('.hx-confirm-message',m=>m.closest('.arco-modal').textContent),/售前咨询/)
        await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))))
        await page.screenshot({path:'.tmp/web-controls-1219/confirm-current.png'})
        await click('取消')
        await page.waitForSelector('.hx-confirm-message',{hidden:true})
        assert.equal(await page.$$eval('.hx-cell',el=>el.length),1)
        await click('删除')
        await page.waitForSelector('.arco-modal .hx-confirm-message')
        await click('确认删除')
        await page.waitForSelector('.hx-cell',{hidden:true})
        assert.equal(await page.evaluate(()=>window.posted.length),0)
        await click('撤销修改')
        await page.waitForSelector('.hx-cell')
        await click('恢复默认')
        await page.waitForSelector('.arco-modal .hx-confirm-message')
        await page.keyboard.press('Escape')
        await page.waitForSelector('.hx-confirm-message',{hidden:true})
        await page.click('.hx-meta button')
        await page.waitForFunction(()=>window.posted.length===1)
        assert.equal(await page.evaluate(()=>window.posted[0].content.items[0].enabled),false)
        await click('复制')
        await page.waitForSelector('.hx-record input')
        const name = '.hx-record input[placeholder="请输入名称"]'
        // Wait for Arco's opening transition and focus trap before typing.
        await page.waitForSelector(name,{visible:true})
        await page.$eval(name,el=>Promise.all(el.closest('.arco-modal').getAnimations({subtree:true})
            .filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))))
        await page.click(name,{clickCount:3})
        await page.keyboard.type('technical support')
        assert.equal(await page.$eval(name,el=>el.value),'technical support')
        await click('确认')
        await click('保存设置')
        await page.waitForFunction(()=>window.posted.length===2)
        const saved = await page.evaluate(()=>window.posted[1])
        assert.equal(saved.revision,3)
        assert.equal(saved.content.items[1].title,'technical support')
        assert.equal(saved.content.items[1].enabled,false)
        assert.notEqual(saved.content.items[0].id,saved.content.items[1].id)
        await page.evaluate(()=>{window.conflict=true})
        await page.click('.hx-meta button')
        await page.waitForSelector('.hx-error')
        assert.equal(await page.$eval('.hx-meta small',x=>x.textContent),'关闭')
        assert.deepEqual(problems,[])
        console.log('PASS Arco editor: switch, duplicate, save, conflict, standalone help')
    } catch (err) {
        console.log(problems.slice(0,3),await page.evaluate(()=>document.body.innerText.slice(-420)))
        throw err
    } finally { await browser.close() }
}
run().catch(err=>{console.error(err);process.exitCode=1})
