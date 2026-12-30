import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

// The fixture owns every API response and mutation; it never contacts a real backend.
// security_ssh.php/security_group.php gate navigation by IdcsmartSshKey/IdcsmartCloud.
// group_rules.php itself permits direct entry and relies on API authorization.
const base=(process.argv[2]||'http://127.0.0.1:5175').replace(/\/$/,'')
const output=resolve(dirname(fileURLToPath(import.meta.url)),'../../../../../.tmp/clientarea-products')
await mkdir(output,{recursive:true})
const browser=await puppeteer.launch({headless:true,executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)})
const page=await browser.newPage(), errors=[],writes=[]
let apiRows=[{id:1,name:'Fixture API',status:0,ip:'',create_time:1700000000}],failList=false
let selectFields=['product_name','ip','billing_cycle']
let productCount=1, renewalCycle='monthly', renewalResult='order'
const addons=[{name:'IdcsmartSshKey'},{name:'IdcsmartCloud'},{name:'IdcsmartRenew'},{name:'PromoCode'},{name:'EContract',id:6}]
const hosts=[{id:1,product_name:'Fixture cloud',name:'cloud-1',ip:'192.0.2.1',status:'Active',create_time:1700000000,due_time:1800000000,client_notes:'Fixture note',renew_forbidden:0}]
page.on('pageerror',error=>errors.push(error.message))
await page.evaluateOnNewDocument(()=>{if(!localStorage.getItem('arco-locale'))localStorage.setItem('arco-locale','en-US')})
await page.setRequestInterception(true)
page.on('request',request=>{
    const url=new URL(request.url()),path=url.pathname,method=request.method()
    const json=body=>request.respond({status:200,contentType:'application/json',body:JSON.stringify(body)})
    if(path.startsWith('/plugins/server/mf_cloud/template/clientarea/pc/default/img/'))return request.respond({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#0052d9"/></svg>'})
    if(path==='/__product_fixture.html'||path==='/clientarea.html'){
        const view=url.searchParams.get('view')||'security'
        if(view==='orderDetail')return request.respond({status:200,contentType:'text/html',body:'<p>Mock order</p>'})
        const component=view==='group_rules'?'SecurityRules':view==='productdetail'?'ProductDetail':view==='product_list'?'ProductBaidu':['productList','product','crossModule'].includes(view)?'ProductList':'SecurityPage'
        return request.respond({status:200,contentType:'text/html',body:`<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/node_modules/@arco-design/web-vue/dist/arco.css"><style>body{margin:20px;font:14px Arial;background:#f5f7fa}*{box-sizing:border-box}</style></head><body><div id="app"></div><script type="module">import {createApp} from '/node_modules/.vite/deps/vue.js';import i18n from '/src/i18n/index.js';import App from '/src/views/clientarea/pages/${component}.vue';createApp(App,{permissions:'all',addons:${JSON.stringify(addons)},commonData:{currency_prefix:'$'},context:{addonsLoaded:true,permissionsLoaded:true}}).use(i18n).mount('#app')</script></body></html>`})
    }
    if(path.startsWith('/console/v1/')){
        const endpoint=path.replace('/console/v1',''),data=JSON.parse(request.postData()||'{}')
        if(method!=='GET')writes.push({endpoint,method,data})
        if(failList&&method==='GET'&&endpoint==='/api')return json({status:500,msg:'Fixture list failure'})
        if(endpoint==='/api'&&method==='GET')return json({status:200,data:{list:apiRows,count:apiRows.length,create_api:1}})
        if(endpoint==='/api'&&method==='POST'){apiRows.push({id:2,name:data.name,status:0});return json({status:200,data:{id:2,name:data.name,token:'fixture-token',private_key:'fixture-private',api_url:'https://example.invalid'}})}
        if(endpoint==='/api/1/white_list'&&method==='PUT'){Object.assign(apiRows[0],data);return json({status:200,data:{}})}
        if(endpoint==='/ssh_key'&&method==='GET')return json({status:200,data:{list:[{id:3,name:'Fixture SSH',public_key:'ssh-rsa fixture',finger_print:'fingerprint'}],count:1}})
        if(endpoint==='/log')return json({status:200,data:{list:[{id:1,description:'Fixture log',ip:'192.0.2.1',create_time:1700000000}],count:1}})
        if(endpoint==='/security_group'&&method==='GET')return json({status:200,data:{list:[{id:4,name:'Fixture group',rule_num:1,host_num:1}],count:1}})
        if(endpoint==='/security_group/4/rule'&&method==='GET')return json({status:200,data:{list:[{id:5,protocol:'tcp',port:'443',ip:'192.0.2.1',description:'Fixture rule'}],count:1}})
        if(endpoint==='/security_group/4/host'&&method==='GET')return json({status:200,data:{list:hosts,count:1}})
        if(['/host','/home/host','/client/host'].includes(endpoint))return json({status:200,data:{list:hosts,count:productCount,using_count:1,all_count:productCount,select_field:selectFields,renew_amount_label:'Renewal per cycle',data_center:[]}})
        if(endpoint==='/heziplus/productdetail')return request.respond({contentType:'text/html',body:'<main class="product_detail">Default product</main>'})
        if(endpoint==='/host/1/ip')return json({status:200,data:{dedicate_ip:'192.0.2.1',assign_ip:'192.0.2.2,192.0.2.3',ip_num:3}})
        if(endpoint==='/host/renew/batch'){
            const accepted=url.searchParams.get('customfield[promo_code]')==='SAVE'
            if (renewalResult === 'cycles' || renewalResult === 'changed') {
                if (method === 'POST') {
                    renewalResult = 'changed'
                    return json({status:409,msg:'Updated amount',data:{reason:'quote_changed'}})
                }
                const annual = url.searchParams.get('billing_cycles[1]') === 'yearly'
                const monthly = {billing_cycle:'monthly',price:'12.00'}
                const yearly = {billing_cycle:'yearly',price:renewalResult === 'changed' ? '85.00' : annual ? '80.00' : '90.00',
                    price_event_promotion_discount:'5.00',promo_code_discount:'3.00',client_level_discount:'2.00'}
                return json({status:200,data:{list:[{id:1,product_name:'Cloud',billing_cycles:annual?[yearly,monthly]:[monthly,yearly]}]}})
            }
            if(method==='POST'&&renewalResult==='failed')return json({status:409,msg:'Fixture cycle is no longer renewable'})
            return json({status:200,data:method==='GET'?{list:[{id:1,product_name:'Fixture cloud',billing_cycles:[{billing_cycle:renewalCycle,price:accepted?'9.50':'12.00',manual_promo_code_success:Number(accepted),promo_code_exclude_client_level:Number(accepted)}]}]}:renewalResult==='order'?{order_id:45}:{}})
        }
        return json({status:200,data:{}})
    }
    if(url.origin!==new URL(base).origin)return request.abort()
    return request.continue()
})
const open=async(view,extra='')=>{await page.goto(`${base}/__product_fixture.html?view=${view}${extra}`,{waitUntil:'networkidle0'});await page.waitForSelector(view==='productdetail'?'.original-product-detail':'.arco-table-tr,.baidu-page')}
const button=async(text,scope='body')=>page.$$eval(scope,(roots,label)=>{const button=roots.flatMap(root=>[...root.querySelectorAll('button')]).find(button=>button.getBoundingClientRect().width>0&&button.textContent.trim()===label);if(!button)throw new Error('Missing button '+label);button.click()},text)
try{
    await page.setViewport({width:1366,height:900})
    await open('security');await button('Create API key');await page.waitForSelector('.arco-modal input');await page.type('.arco-modal input','New API');await button('Save','.arco-modal')
    await page.waitForFunction(()=>document.body.textContent.includes('I have saved these credentials securely'))
    assert.equal(await page.$$eval('.security-secret input',nodes=>nodes.filter(node=>node.type==='password').length),2)
    await page.click('.arco-modal .arco-checkbox');await button('Done','.arco-modal');await page.waitForFunction(()=>!document.querySelector('.security-secret'))
    assert.equal(writes.find(write=>write.endpoint==='/api'&&write.method==='POST').data.name,'New API')
    await button('Settings');await page.waitForSelector('.arco-modal .arco-switch');await page.$$eval('.arco-modal .arco-switch',nodes=>nodes.find(node=>node.getBoundingClientRect().width>0).click());await page.waitForSelector('.arco-modal textarea');await page.type('.arco-modal textarea','192.0.2.1');await button('Save','.arco-modal');await page.waitForFunction(()=>document.body.textContent.includes('Enabled'));assert.equal(writes.find(write=>write.endpoint==='/api/1/white_list').data.status,1)
    failList=true;await button('Refresh');await page.waitForFunction(()=>document.body.textContent.includes('Fixture list failure'));assert.equal(await page.$eval('.security-toolbar button',node=>node.disabled),true);failList=false;await button('Refresh');await page.waitForFunction(()=>!document.body.textContent.includes('Fixture list failure'))
    await open('security_ssh');await button('Edit');await page.waitForSelector('.arco-modal textarea');await page.$eval('.arco-modal textarea',node=>{node.value='ssh-rsa updated';node.dispatchEvent(new Event('input',{bubbles:true}))});await button('Save','.arco-modal');await page.waitForFunction(()=>![...document.querySelectorAll('.arco-modal textarea')].some(node=>node.getBoundingClientRect().width>0));assert.equal(writes.find(write=>write.endpoint==='/ssh_key/3').data.public_key,'ssh-rsa updated')
    await open('security_log');assert.match(await page.$eval('body',node=>node.textContent),/Fixture log/)
    await open('security_group');await button('Create security group');await page.waitForSelector('.arco-modal input');await page.type('.arco-modal input','New group');await button('Save','.arco-modal');await page.waitForFunction(()=>![...document.querySelectorAll('.arco-modal input')].some(node=>node.getBoundingClientRect().width>0));assert.equal(writes.find(write=>write.endpoint==='/security_group'&&write.method==='POST').data.name,'New group')
    await open('group_rules','&id=4');await button('Add rule');await page.waitForSelector('.arco-modal input');const inputs=await page.$$('.arco-modal .arco-input-wrapper input');await inputs[0].type('443');await inputs[1].type('192.0.2.2/32');await button('Save','.arco-modal');await page.waitForFunction(()=>![...document.querySelectorAll('.arco-modal input')].some(node=>node.getBoundingClientRect().width>0));assert.equal(writes.find(write=>write.endpoint==='/security_group/4/rule'&&write.method==='POST').data.direction,'in')
    await page.screenshot({path:resolve(output,'security-rules-desktop.png'),fullPage:true})
    await button('Add common rules');await page.waitForSelector('.arco-modal .arco-checkbox-group');await page.$$eval('.arco-modal .arco-checkbox-group .arco-checkbox',nodes=>nodes.find(node=>node.getBoundingClientRect().width>0).click());await button('Save','.arco-modal');await page.waitForFunction(()=>![...document.querySelectorAll('.arco-modal input')].some(node=>node.getBoundingClientRect().width>0));assert.equal(writes.find(write=>write.endpoint==='/security_group/4/rule/batch').data.rule[0].protocol,'ssh')
    await button('Linked instances');await page.waitForFunction(()=>document.body.textContent.includes('cloud-1'));await button('Link instances');await page.waitForFunction(()=>[...document.querySelectorAll('.arco-modal .arco-checkbox')].some(node=>node.getBoundingClientRect().width>0&&!node.querySelector('input').disabled));await page.$$eval('.arco-modal .arco-checkbox',nodes=>nodes.find(node=>node.getBoundingClientRect().width>0).click());await button('Save','.arco-modal');await page.waitForFunction(()=>![...document.querySelectorAll('.arco-modal input')].some(node=>node.getBoundingClientRect().width>0));assert.deepEqual(writes.find(write=>write.endpoint==='/security_group/4/host'&&write.method==='POST').data.host_id,[1])
    renewalCycle=''
    await open('productList');await page.click('.arco-table-th .arco-checkbox');await button('Renew selected')
    await page.waitForSelector('.arco-modal .arco-alert-error')
    assert.equal(await page.$eval('.arco-modal-footer .arco-btn-primary',node=>node.disabled),true,'A quoted price without a cycle cannot be ordered')
    renewalCycle='monthly';await button('Retry','.arco-modal')
    await page.waitForFunction(()=>document.querySelector('.renew-footer')?.textContent.includes('12.00'))
    await page.type('.renew-promo input','INVALID');await button('Apply','.renew-promo')
    await page.waitForFunction(()=>document.body.textContent.includes('This promo code was not applied'))
    await button('Renew','.arco-modal');await page.waitForFunction(()=>location.search.includes('view=orderDetail'))
    const renewal=writes.find(write=>write.endpoint==='/host/renew/batch'&&write.method==='POST')
    assert.deepEqual(renewal.data,{ids:[1],expected_amount:'12.00',billing_cycles:{1:'monthly'},customfield:{promo_code:''}})
    await open('productList');await page.click('.arco-table-th .arco-checkbox');await button('Renew selected')
    await page.waitForFunction(()=>document.querySelector('.renew-footer')?.textContent.includes('12.00'))
    await page.type('.renew-promo input','SAVE');await button('Apply','.renew-promo')
    await page.waitForFunction(()=>document.querySelector('.renew-footer')?.textContent.includes('9.50')&&document.body.textContent.includes('replaces your customer level discount'))
    await button('Renew','.arco-modal');await page.waitForFunction(()=>location.search.includes('view=orderDetail'))
    assert.equal(writes.filter(write=>write.endpoint==='/host/renew/batch'&&write.method==='POST').at(-1).data.customfield.promo_code,'SAVE')
    for(const view of ['productList','crossModule']){
        await open(view);await page.click('.arco-table-th .arco-checkbox');await button('Renew selected')
        await page.waitForFunction(()=>document.querySelector('.renew-footer')?.textContent.includes('12.00'))
        renewalResult='failed';await button('Renew','.arco-modal')
        await page.waitForFunction(()=>document.querySelector('.arco-modal .arco-alert')?.textContent.includes('Fixture cycle'))
        assert.equal(await page.$eval('.products-page tbody input[type=checkbox]',node=>node.checked),true)
        renewalResult='immediate';await button('Retry','.arco-modal')
        await page.waitForFunction(()=>document.querySelector('.renew-footer')?.textContent.includes('12.00'))
        await button('Renew','.arco-modal')
        await page.waitForFunction(()=>document.querySelector('.products-page tbody input[type=checkbox]')?.checked===false&&!document.querySelector('.renew-footer')?.getClientRects().length)
    }
    renewalResult='cycles'
    await open('productList');await page.click('.arco-table-th .arco-checkbox');await button('Renew selected')
    await page.waitForSelector('.arco-modal .arco-select-view')
    await page.click('.arco-modal .arco-select-view')
    await page.waitForSelector('.arco-select-option')
    await page.$$eval('.arco-select-option', nodes=>nodes.find(node=>node.textContent.includes('yearly')).click())
    await page.waitForFunction(()=>document.querySelector('.renew-footer')?.textContent.includes('80.00'))
    assert.match(await page.$eval('.arco-modal',node=>node.textContent),/Level discount.*Promotion discount.*Promo code discount/s)
    await button('Renew','.arco-modal')
    await page.waitForFunction(()=>document.querySelector('.renew-footer')?.textContent.includes('85.00'))
    const latest = writes.filter(write=>write.endpoint==='/host/renew/batch').at(-1)
    assert.equal(latest.data.expected_amount,'80.00')
    assert.equal(latest.data.billing_cycles[1],'yearly')
    renewalResult='immediate'
    selectFields=[]
    const productHeaders=()=>page.$$eval('.products-page thead th',nodes=>nodes.map(node=>node.textContent.trim()))
    await open('crossModule')
    assert.deepEqual(await productHeaders(),['','ID','Product','Data center','IP','Configuration','Operating system','Billing cycle','Auto renewal','Activated','Due date','Status','Notes'],'A cross-module list without a menu shows the default columns')
    await open('crossModule','&m=7')
    assert.deepEqual(await productHeaders(),['','ID'],'An explicit empty menu selection keeps the selection and ID columns')
    const compactWidths=await page.$$eval('.products-page thead th',nodes=>nodes.map(node=>Math.round(node.getBoundingClientRect().width)))
    assert.deepEqual(compactWidths,[40,85],'An ID-only menu keeps the selection and ID columns at their declared widths')
    selectFields=['renew_amount']
    hosts[0].renew_amount_display='0.00'
    await open('crossModule','&m=7')
    assert.deepEqual(await productHeaders(),['','ID','Renewal per cycle'])
    assert.equal(await page.$eval('.products-page tbody td:last-child',node=>node.textContent.trim()),'$0.00')
    selectFields=['billing_cycle']
    for(const [locale,monthly,onDemand] of [['en-US','Monthly or annual','Charge on demand'],['zh-CN','包年包月','按需计费'],['zh-HK','包年包月','按需計費']]){
        await page.evaluate(value=>localStorage.setItem('arco-locale',value),locale)
        for(const [cycle,label] of [['recurring_prepayment',monthly],['on_demand',onDemand],['recurring_prepayment_on_demand',onDemand],['free',monthly],['onetime',monthly]]){
            hosts[0].billing_cycle=cycle
            await open('crossModule','&m=7')
            assert.equal(await page.$eval('.products-page tbody tr td:last-child',node=>node.textContent.trim()),label,`${locale}: ${cycle} follows the original billing labels`)
        }
    }
    await page.evaluate(()=>localStorage.setItem('arco-locale','en-US'))
    selectFields=['product_name','base_info','os']
    Object.assign(hosts[0],{base_info:'Configuration hidden by server',show_base_info:0,image_name:'Debian 12',image_icon:'debian'})
    await open('crossModule','&m=7')
    assert.equal(await page.$eval('.products-page tbody',node=>node.textContent.includes('Configuration hidden by server')),false,'Server-disabled base information remains hidden')
    assert.equal(await page.$eval('.product-os img',node=>node.alt),'Debian 12','OS metadata uses the existing server-selected field')
    assert.equal(await page.$eval('.products-page thead',node=>node.textContent.includes('Status')),false,'Server-excluded columns remain hidden')
    hosts[0].show_base_info=1
    await button('Refresh')
    await page.waitForFunction(()=>document.querySelector('.products-page tbody')?.textContent.includes('Configuration hidden by server'))
    selectFields=['product_name']
    await open('crossModule','&m=7')
    assert.deepEqual(await productHeaders(),['','ID','Product'],'A configured menu renders precisely the selected data columns')
    assert.equal(await page.$('.product-os'),null,'Changing the server field selection removes the OS column')
    Object.assign(hosts[0],{assign_ip:' 192.0.2.1,192.0.2.2, 192.0.2.2, ,',ip_num:9})
    productCount=21
    await open('productList')
    assert.equal(await page.$eval('.products-page thead',node=>node.textContent.includes('Status')),true,'Ordinary product list keeps its original fixed columns')
    assert.equal(await page.$eval('.product-secondary',node=>node.textContent.trim()),'192.0.2.2')
    await button('(2)','.products-page tbody')
    await page.waitForFunction(()=>document.querySelector('.arco-popover-content')?.innerText.includes('192.0.2.2'))
    assert.equal(await page.$$eval('.arco-popover-content button',nodes=>nodes.length),2,'The chooser has one copy button per unique address')
    const secondPage=page.waitForResponse(response=>{const url=new URL(response.url());return url.pathname==='/console/v1/client/host'&&url.searchParams.get('page')==='2'})
    await page.$$eval('.products-page .arco-pagination-item',nodes=>nodes.find(node=>node.textContent.trim()==='2').click())
    await secondPage
    const sortResponse=page.waitForResponse(response=>{const url=new URL(response.url());return url.pathname==='/console/v1/client/host'&&url.searchParams.get('orderby')==='create_time'})
    await page.$$eval('.products-page .arco-table-th',nodes=>nodes.find(node=>node.querySelector('.arco-table-sorter'))?.querySelector('.arco-table-sorter').click())
    const sorted=new URL((await sortResponse).url())
    assert.equal(sorted.searchParams.get('page'),'1','Server sorting restarts the ordinary list at page 1')
    await open('productdetail','&id=1')
    const detail=await (await page.waitForSelector('.original-product-detail',{visible:true})).contentFrame()
    await detail.waitForSelector('.hezi-plugin-frame .product_detail')
    assert.equal(new URL(detail.url()).searchParams.get('id'),'1')
    await page.setViewport({width:390,height:844});await page.screenshot({path:resolve(output,'product-detail-mobile.png'),fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,writes:writes.length,checks:'API create/secret masking and whitelist, failure lock/retry, SSH edit, log data, security group create, rule create/common batch/instance association select-all, server renewal and order navigation, server-selected columns/OS/base-info visibility/creation-time sorting, default product detail, mobile overflow',output}))
}catch(failure){console.log('Page errors:',errors);console.log(await page.$eval('body',node=>node.textContent).catch(()=>''));throw failure}finally{await browser.close()}
