import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import less from 'less'
import puppeteer from 'puppeteer'

const filename=path.resolve('src/views/migrated-interactions.less')
const css=(await less.render(fs.readFileSync(filename,'utf8'),{filename})).css
const legacy='D:/wwwroot/cloud.divcloud.cn/10.7.0/public'
const oldCss=[
    'clientarea/template/pc/Hezi/theme/default/element-ui.css',
    'plugins/server/mf_cloud/template/clientarea/pc/default/css/cloudList.css',
    'plugins/server/mf_dcim/template/clientarea/pc/default/css/dcimList.css',
].map(file=>fs.readFileSync(path.join(legacy,file),'utf8')).join('\n')
const arco=fs.readFileSync('node_modules/@arco-design/web-vue/dist/arco.css','utf8')
const browser=await puppeteer.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
try{
    const page=await browser.newPage()
    await page.setRequestInterception(true)
    page.on('request',request=>request.abort())
    const content=`<a class="target" href="#fixture"><span>Link text</span></a>
        <button class="target arco-btn arco-btn-text"><span>Button text</span></button>
        <span class="target column-id" tabindex="0">Product ID</span>
        <span class="target orderid_a" tabindex="0">Order ID</span>
        <div class="f-order"><span class="target link" tabindex="0">Order link</span></div>
        <abbr class="target" title="Abbreviation" tabindex="0">Abbr</abbr>
        <u class="target" tabindex="0">Rich underline</u><ins class="target" tabindex="0">Inserted text</ins>
        <a class="target el-link is-underline" href="#fixture">Element link</a>
        <div class="main-card-menu"><span class="active">Menu selection</span></div>
        <a class="hy-navigation__item is-active" href="#fixture">Header item</a>
        <div class="Heziyun-underline"></div><del>Original price</del><s>Old price</s>
        <table><tbody><tr><td>Table border</td></tr></tbody></table><input aria-label="Input border">
        <div class="client-tabs__slider">Selected tab block</div>`
    await page.setContent(`<style>${arco}${oldCss}
        .target{display:inline-block;margin:8px}.target:hover,.target:hover span,.target:focus-visible{text-decoration:underline}
        .hy-navigation__item::after{content:'';display:block;height:2px;background:blue}
        .Heziyun-underline{height:2px;background:blue}td,input{border:1px solid #ccc}
        .client-tabs__slider{height:32px;background:white}
        </style><main id="fixture">${content}</main><aside id="portal"><span class="target column-id">Portal ID</span></aside><section id="unrelated"><u>Marketing content</u></section>`)
    await page.hover('#fixture .column-id')
    assert.ok(await page.$eval('#fixture .column-id',node=>parseFloat(getComputedStyle(node).borderBottomWidth)>0),'Original module CSS reproduces the span hover underline')
    await page.addStyleTag({content:css})
    let checks=0
    for(const root of ['clientarea-app','commerce-page','Heziyun-goodsList','hz-catalog','hz-catalog-popup','commerce-payment-dialog']){
        await page.$eval('#fixture',(node,name)=>node.className=name,root)
        for(const target of await page.$$('#fixture .target')){
            await target.hover()
            assert.equal(await target.evaluate(node=>getComputedStyle(node).textDecorationLine.includes('underline')),false,root)
            await target.focus()
            assert.equal(await target.evaluate(node=>getComputedStyle(node).textDecorationLine.includes('underline')),false,root)
            checks+=2
        }
        await page.hover('#fixture .column-id')
        assert.equal(await page.$eval('#fixture .column-id',node=>getComputedStyle(node).borderBottomWidth),'0px')
        assert.equal(await page.$eval('#fixture .el-link',node=>getComputedStyle(node,'::after').display),'none')
        assert.equal(await page.$eval('#fixture .hy-navigation__item',node=>getComputedStyle(node,'::after').display),'none')
        assert.equal(await page.$eval('#fixture .Heziyun-underline',node=>getComputedStyle(node).display),'none')
        assert.equal(await page.$eval('#fixture del',node=>getComputedStyle(node).textDecorationLine),'line-through')
        assert.equal(await page.$eval('#fixture td',node=>getComputedStyle(node).borderBottomWidth),'1px')
        assert.equal(await page.$eval('#fixture input',node=>getComputedStyle(node).borderBottomWidth),'1px')
        assert.equal(await page.$eval('#fixture .client-tabs__slider',node=>getComputedStyle(node).height),'32px')
        assert.equal(await page.$eval('#unrelated u',node=>getComputedStyle(node).textDecorationLine),'underline')
    }
    await page.evaluate(()=>{document.querySelector('#fixture').className='';document.body.classList.add('hezi-migrated')})
    await page.hover('#portal .column-id')
    assert.equal(await page.$eval('#portal .column-id',node=>getComputedStyle(node).borderBottomWidth),'0px')
    assert.equal(await page.$eval('#unrelated u',node=>getComputedStyle(node).textDecorationLine),'none','The opted-in migrated page includes header/footer and portals')
    for(const file of ['src/views/commerce/bootstrap.js','src/views/goodsList/index.js'])assert.match(fs.readFileSync(file,'utf8'),/import ['"]\.\.\/migrated-interactions\.js['"]/)
    const module=fs.readFileSync('src/views/clientarea/module-document.js','utf8')
    assert.match(module,/pagerTheme\+migratedInteractions/)
    assert.match(module,/<body class="goods hezi-migrated"/)
    console.log(`PASS ${checks} hover/focus cases: all migrated elements, module ID borders, Element/header pseudo-lines, body portals, preserved prices/table/input borders and full-height tab block; unrelated pages isolated. No backend requests.`)
}finally{await browser.close()}
