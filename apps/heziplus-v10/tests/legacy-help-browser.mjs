import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import puppeteer from 'puppeteer'

const dir = 'src/site-content/admin'
const script = readFileSync(join(dir, 'legacy-help.js'), 'utf8')
const help = readFileSync(join(dir, 'help.js'), 'utf8')
const scope = {window:{}}
runInNewContext(script, scope)
const fields = scope.window.HX_LEGACY_HELP
assert.equal(Object.keys(fields).length,16)
assert.ok(!fields.news && !fields.news_editor)
assert.ok(!fields.my && !fields.level)
const root = process.argv[2]
const read = file => readFileSync(join(root, file),'utf8')
if (root) {
    for (const [name, dictionary] of Object.entries(fields)) {
        const source = read(name+'_new.html').replace(/<!--[\s\S]*?-->/g,'')
        for (const [,label] of source.matchAll(/class="(?:form-label|dialog-label|option-title|asset-title|theme-row-title|field-label|setting-label|diy-section-title|module-nav-title|module-title|form-section-title|sample-picker-title)[^"]*"[^>]*>\s*([^<>{}]+)\s*</g)) {
            const text=label.trim()
            if (text && !text.includes('会员中心')) assert.ok(dictionary[text], name + ' ' + text)
        }
        for (const [,label] of read('js/'+name+'_new.js').matchAll(/\bcolKey\s*:\s*'[^']+'\s*,\s*title\s*:\s*'([^']+)'/g)) {
            if (!['编号','操作','字段','识别结果','ID'].includes(label)) assert.ok(dictionary[label],name+' '+label)
        }
    }
}
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await puppeteer.launch({headless:true,executablePath})
try {
    const errors=[]
    async function open(name, html, real=false) {
        const page=await browser.newPage()
        page.on('pageerror',e=>errors.push(e.message))
        await page.setRequestInterception(true)
        page.on('request',req=>req.respond({contentType:'text/html;charset=utf-8',body:'<!doctype html><body></body>'}))
        await page.goto('http://localhost/preview/'+name+'_new.htm')
        await page.setContent(html)
        await page.addStyleTag({path:join(dir,'help.css')})
        if (real) {
            await page.evaluate(()=>{
                window.Axios={get(){return Promise.resolve({data:{code:200,status:200,data:{list:[],count:0}}})}}
                window.lang={}
            })
            for (const src of ['assets/arco/admin.js','api/api_new.js','js/'+name+'_new.js']) await page.addScriptTag({content:read(src)})
        }
        await page.addScriptTag({content:help})
        await page.addScriptTag({content:script})
        return page
    }

    const page=await open('company','<div data-huixin-admin><label class="form-label">数据说明 1</label><table><thead><tr><th><div class="arco-table-cell">荣誉标题</div></th></tr></thead></table></div>')
    await page.addScriptTag({content:script})
    assert.equal(await page.$$eval('.hx-ask',buttons=>buttons.length),2)
    await page.evaluate(()=>{
        document.body.insertAdjacentHTML('beforeend','<section class="huixin-admin-dialog"><label class="dialog-label" for="test-input">荣誉描述</label><input id="test-input" type="checkbox"></section>')
    })
    await page.waitForSelector('.dialog-label .hx-ask',{timeout:2500})
    await page.click('.dialog-label .hx-ask')
    assert.match(await page.$eval('[role=tooltip]',el=>el.textContent),/授予单位/)
    assert.equal(await page.$eval('#test-input',el=>el.checked),false)
    await page.keyboard.press('Escape')
    assert.equal(await page.$('[role=tooltip]'),null)
    await page.evaluate(()=>{document.querySelector('.dialog-label').firstChild.nodeValue='资质图片'})
    await page.waitForSelector('[aria-label="资质图片的帮助"]',{timeout:2500})
    assert.equal(await page.$$eval('.dialog-label .hx-ask',buttons=>buttons.length),1)
    await page.close()
    const excluded=await open('my','<div data-huixin-admin><label class="form-label">数据说明 1</label></div>')
    assert.equal(await excluded.$('.hx-ask'),null)
    await excluded.close()

    if (root) {
        for (const name of ['group','company','lateral','shop','friend','seo']) {
            const html=read(name+'_new.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>|<link[^>]+>/ig,'')
            const instance=await open(name,html,true)
            await instance.waitForSelector('.huixin-arco-app .hx-ask',{timeout:3000})
            const count=await instance.$$eval('.huixin-arco-app .hx-ask',buttons=>buttons.length)
            assert.ok(count>=2,name+' only '+count+' labels')
            if (name==='group') assert.ok(await instance.$('[aria-label="网站名称的帮助"]'))
            if (name==='company') assert.ok(await instance.$('[aria-label="数据标题 1的帮助"]'))
            if (name==='friend') {
                await instance.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='添加友情链接').click())
                await instance.waitForSelector('.huixin-admin-dialog .form-label .hx-ask',{timeout:3000})
            }
            await instance.close()
        }
    }
    assert.deepEqual(errors,[])
    console.log(Object.values(fields).reduce((n,d)=>n+Object.keys(d).length,0)+' help entries in '+Object.keys(fields).length+' original admin pages verified')
} finally {
    await browser.close()
}
