import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {mkdir,writeFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import puppeteer from 'puppeteer'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
import {transitionFrame} from './motion.mjs'
const workspace=resolve(dirname(fileURLToPath(import.meta.url)),'../../../../../')
const server=process.argv[2]?null:await createServer({root:workspace,configFile:false,appType:'custom',cacheDir:resolve(workspace,'.tmp/clientarea-account-vite'),plugins:[vue()],resolve:{alias:{'@':resolve(workspace,'src')}},server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
if(server)await server.listen()
const base=(process.argv[2]||server.resolvedUrls.local[0]).replace(/\/$/,'')
const output=resolve(dirname(fileURLToPath(import.meta.url)),'../../../../../.tmp/clientarea-account')
await mkdir(output,{recursive:true})
const browser=await puppeteer.launch({headless:true,executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)})
const page=await browser.newPage(),errors=[],writes=[]
const common={currency_prefix:'$',lang_home:'en-us',lang_home_open:1,lang_list:[{display_lang:'en-us',display_name:'English'},{display_lang:'zh-cn',display_name:'Chinese'}],prohibit_user_information_changes:['email'],client_strong_password_rule:1,captcha_client_verify:0,captcha_client_update:0,captcha_client_security_verify:0}
const addons=[{name:'ClientCustomField'},{name:'ClientCare',id:3},{name:'IdcsmartCertification',id:4},{name:'MpWeixinNotice'}]
common.client_change_phone_certification_plugin='fixture-verifier'
let identityVerified=true
let account={id:1,username:'Fixture Alice',company:'Fixture Company',email:'alice@example.invalid',phone:'13800138000',phone_code:86,country_id:1,address:'Fixture address',language:'en-us',notice_open:1,notice_method:'all',set_operate_password:1,oauth:[{name:'demo',title:'Demo OAuth',link:true}]},passwordAttempts=0,failAccount=false
page.on('pageerror',error=>errors.push(error.message))
await page.evaluateOnNewDocument(()=>localStorage.setItem('arco-locale',new URLSearchParams(location.search).get('locale')||'en-US'))
await page.setRequestInterception(true)
page.on('request',async request=>{
    const url=new URL(request.url()),path=url.pathname,method=request.method(),json=body=>request.respond({status:200,contentType:'application/json',body:JSON.stringify(body)})
    if(path==='/__account_fixture.html'||path==='/clientarea.html'){
        if(url.searchParams.get('view')==='login')return request.respond({status:200,contentType:'text/html',body:'<p>Fixture login</p>'})
        const html=`<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/node_modules/@arco-design/web-vue/dist/arco.css"><style>body{margin:20px;font:14px Arial;background:#f5f7fa}*{box-sizing:border-box}</style></head><body><div id="app"></div><script type="module">import {createApp} from '${server?'vue':'/node_modules/.vite/deps/vue.js'}';import i18n from '/src/i18n/index.js';import App from '/src/views/clientarea/pages/AccountPage.vue';createApp(App,{permissions:'all',addons:${JSON.stringify(addons)},commonData:${JSON.stringify(common)},context:{addonsLoaded:true,permissionsLoaded:true}}).use(i18n).mount('#app')</script></body></html>`
        return request.respond({status:200,contentType:'text/html',body:server?await server.transformIndexHtml(url.pathname,html):html})
    }
    if(path.startsWith('/console/v1/')){
        const endpoint=path.replace('/console/v1',''),data=JSON.parse(request.postData()||'{}')
        if(method!=='GET')writes.push({endpoint,method,data,query:url.search})
        if(endpoint==='/account'&&method==='GET')return json(failAccount?{status:500,msg:'Fixture account failure'}:{status:200,data:{account}})
        if(endpoint==='/account'&&method==='PUT'){account={...account,...data};return json({status:200,data:{}})}
        if(endpoint==='/country')return json({status:200,data:{list:[{id:1,name:'China',name_zh:'China',phone_code:86}]}})
        if(endpoint==='/client_custom_field_value')return json({status:200,data:{list:[{id:11,name:'Tax ID',type:'text',required:1,value:account.customfield?.addon_client_custom_field?.[11]||'AB12',regexpr:'/^[A-Z]{2}\\d{2}$/'},{id:12,name:'Salutation',type:'dropdown_text',options:['Mr','Ms'],value:'Ms|Alice'}]}})
        if(endpoint==='/certification/info')return json({status:200,data:{certification_open:1,is_certification:Number(identityVerified),person:{status:Number(identityVerified),card_name:'Verified Alice',card_number:'Fixture-ID'},company:{status:0},certification_company_open:1}})
        if(endpoint==='/mp_weixin_notice/client')return json({status:200,data:{is_subscribe:1,accept_push:1}})
        if(endpoint==='/log')return json({status:200,data:{list:[{id:1,description:'Fixture system log',ip:'192.0.2.1',create_time:1700000000}],count:1}})
        if(endpoint==='/client_care/mail/list')return json({status:200,data:{list:[{id:5,title:'Fixture message',read:0,type:'official',create_time:1700000000}],count:1,type:[{name:'official',name_lang:'Official'}]}})
        if(endpoint==='/account/phone'&&method==='PUT'){account.phone=data.phone;return json({status:200,data:{}})}
        if(endpoint==='/account/password'&&method==='PUT'){
            passwordAttempts++
            if(!data.security_verify_value)return json({status:400,msg:'Verify account',data:{need_security_verify:true,available_methods:[{value:'email_code',account:account.email,security_verify_token:'fixture-guard'}]}})
            return json({status:200,data:{}})
        }
        return json({status:200,data:{}})
    }
    if(url.origin!==new URL(base).origin)return request.abort()
    return request.continue()
})
const open=async extra=>{await page.goto(`${base}/__account_fixture.html?view=account${extra||''}`,{waitUntil:'networkidle0'});await page.waitForFunction(()=>document.querySelector('.account-summary'))}
const click=async(text,scope='body')=>{await page.waitForFunction(({text,scope})=>[...document.querySelectorAll(scope)].flatMap(root=>[...root.querySelectorAll('button')]).some(node=>!node.disabled&&node.getBoundingClientRect().width>0&&node.textContent.trim()===text),{},{text,scope});await page.$$eval(scope,(roots,label)=>{roots.flatMap(root=>[...root.querySelectorAll('button')]).find(node=>!node.disabled&&node.getBoundingClientRect().width>0&&node.textContent.trim()===label).click()},text)}
const set=async(selector,value)=>page.$eval(selector,(input,next)=>{input.value=next;input.dispatchEvent(new Event('input',{bubbles:true}))},value)
try{
    await page.setViewport({width:1366,height:1000});await open()
    assert.match(await page.$eval('.account-summary',node=>node.textContent),/Fixture Alice/)
    assert.equal(await page.$('.account-heading button'),null,'The account hero has no refresh action')
    assert.equal(await page.$eval('.account-person .arco-avatar',node=>getComputedStyle(node).borderRadius),'0px')
    assert.equal(await page.$eval('.account-hero-art',node=>getComputedStyle(node).backgroundImage.includes('account-hero.webp')),true)
    assert.deepEqual(await page.$eval('.account-tabs .client-tabs__slider',node=>[getComputedStyle(node).height,getComputedStyle(node).backgroundColor,getComputedStyle(node).transitionDuration]),['28px','rgb(255, 255, 255)','0.18s, 0.18s'])
    await page.screenshot({path:resolve(output,'account-original-desktop.png'),fullPage:true})
    const motion=[]
    assert.equal(await page.$eval('.account-cert',node=>node.tagName),'A')
    const certificationLink=new URL(await page.$eval('.account-cert',node=>node.href))
    assert.equal(certificationLink.pathname,'/clientarea.html')
    assert.equal(certificationLink.searchParams.get('view'),'plugin')
    assert.equal(certificationLink.searchParams.get('page'),'/plugin/4/authentication_status.htm?type=3')
    await page.hover('.account-form .arco-input-wrapper');motion.push({name:'input',...await transitionFrame(page,'.account-form .arco-input-wrapper',220)})
    await page.hover('.account-security-item:not(.is-locked)');motion.push({name:'editable field',...await transitionFrame(page,'.account-security-item:not(.is-locked)>div',220)})
    await page.hover('.account-cert');motion.push({name:'certification hover',...await transitionFrame(page,'.account-cert',180)})
    await page.mouse.down();const pressed=await transitionFrame(page,'.account-cert',180,'transform'),pressedY=Number.parseFloat(pressed.transform.split(',').at(-1));assert.ok(pressedY>0&&pressedY<1);motion.push({name:'certification press',...pressed});await page.mouse.move(0,0);await page.mouse.up()
    await click('Activity log');motion.push({name:'tab slider',...await transitionFrame(page,'.account-tabs .client-tabs__slider',180)});await click('Profile')
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await page.hover('.account-cert');assert.equal(await page.$eval('.account-cert',node=>getComputedStyle(node).transitionDuration),'0s');await click('Activity log');assert.deepEqual(await page.$eval('.account-tabs .client-tabs__slider',node=>[getComputedStyle(node).transitionDuration,node.getAnimations().length]),['0s',0]);await click('Profile');await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);await writeFile(resolve(output,'motion.json'),JSON.stringify(motion,null,2))
    assert.equal(await page.$$eval('.account-security-item button',nodes=>nodes[1].disabled),true)
    await set('.account-fields input','bad');await click('Save');await page.waitForFunction(()=>document.body.textContent.includes('Check the format of Tax ID'));assert.equal(writes.filter(write=>write.endpoint==='/account').length,0)
    await set('.account-fields input','AB34');await set('input[autocomplete="name"]','Updated Alice');await click('Save');await page.waitForFunction(()=>document.querySelector('.account-summary')?.textContent.includes('Updated Alice'));assert.equal(writes.find(write=>write.endpoint==='/account').data.customfield.addon_client_custom_field[11],'AB34')
    await page.$$eval('.account-security-item button',nodes=>nodes[0].click());await page.waitForSelector('.arco-modal input[autocomplete="one-time-code"]');await set('.arco-modal input[autocomplete="one-time-code"]','123456');await click('Next','.arco-modal');await page.waitForFunction(()=>[...document.querySelectorAll('.arco-modal input[autocomplete="tel"]')].some(node=>!node.readOnly&&node.value===''))
    assert.deepEqual(await page.$$eval('.arco-modal input:disabled',inputs=>inputs.map(input=>input.value)),['Verified Alice','Fixture-ID'])
    await set('.arco-modal input[autocomplete="tel"]','13900139000');await click('Send code','.arco-modal');await page.waitForFunction(()=>document.body.textContent.includes('Resend in'));assert.equal(writes.find(write=>write.endpoint==='/phone/code').data.action,'update');await set('.arco-modal input[autocomplete="one-time-code"]','234567');await click('Save','.arco-modal');await page.waitForFunction(()=>document.querySelector('.account-summary')?.textContent.includes('13900139000'));assert.equal(writes.find(write=>write.endpoint==='/account/phone').data.phone_code,86)
    await page.screenshot({path:resolve(output,'account-desktop.png'),fullPage:true})
    await page.$$eval('.account-security-item button',nodes=>nodes[3].click())
    await page.waitForSelector('.arco-modal input[autocomplete="current-password"]')
    await set('.arco-modal input[autocomplete="current-password"]','Old!Q8mZ')
    for(const input of await page.$$('.arco-modal input[autocomplete="new-password"]'))await input.type('Z9!mQ7#x')
    await click('Save','.arco-modal')
    await page.waitForFunction(()=>!document.querySelector('.arco-modal input[autocomplete="current-password"]')?.getBoundingClientRect().width)
    assert.equal(writes.find(write=>write.endpoint==='/account/operate_password').data.origin_operate_password,'Old!Q8mZ')
    identityVerified=false;await open()
    await page.$$eval('.account-security-item button',nodes=>nodes[0].click())
    await page.waitForFunction(()=>document.body.textContent.includes('Complete identity verification before changing your phone number.'))
    assert.equal(await page.$$eval('.arco-modal input[autocomplete="one-time-code"]',nodes=>nodes.some(node=>node.getClientRects().length)),false)
    identityVerified=true;await open()
    await click('Activity log');await page.waitForFunction(()=>document.body.textContent.includes('Fixture system log'));await click('Messages');await page.waitForFunction(()=>document.body.textContent.includes('Fixture message'));await page.waitForFunction(()=>!document.querySelector('.arco-table .arco-spin-loading'))
    await page.$eval('.arco-table-th .arco-checkbox',node=>node.scrollIntoView({block:'center'}))
    const selectionBefore=await page.$eval('.arco-table-th .arco-checkbox',node=>{const box=node.getBoundingClientRect(),top=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);return {top:top?.outerHTML.slice(0,300),covered:!node.contains(top),checked:node.querySelector('input')?.checked,readDisabled:document.querySelector('.account-list-toolbar button')?.disabled}})
    if(process.env.DEBUG_ACCOUNT)console.log('account selection before',JSON.stringify(selectionBefore))
    await page.waitForFunction(()=>{const node=document.querySelector('.arco-table-th .arco-checkbox'),box=node?.getBoundingClientRect();return box&&node.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))})
    await page.evaluate(()=>{window.messageUpdates=0;window.addEventListener('clientarea:messages-updated',()=>window.messageUpdates++)});await page.click('.arco-table-th .arco-checkbox');await Promise.all([page.waitForResponse(response=>new URL(response.url()).pathname==='/console/v1/client_care/mail/read'),click('Mark selected read')]);await page.waitForFunction(()=>document.querySelectorAll('.account-list-toolbar button')[1]?.disabled===false);assert.deepEqual(writes.find(write=>write.endpoint==='/client_care/mail/read').data.id,[5]);assert.equal(await page.evaluate(()=>window.messageUpdates),1)
    await click('Profile');await page.$$eval('.account-security-item button',nodes=>nodes[2].click());await page.waitForSelector('.arco-modal input[autocomplete="current-password"]');await set('.arco-modal input[autocomplete="current-password"]','Old!Q8mZ');const newInputs=await page.$$('.arco-modal input[autocomplete="new-password"]');for(const input of newInputs){await input.type('Z9!mQ7#x')};await click('Save','.arco-modal');await page.waitForSelector('.auth-security-code input');await click('Send code','.auth-security-code');await set('.auth-security-code input','345678');await click('Confirm','.arco-modal');await page.waitForFunction(()=>location.search.includes('view=login'));assert.equal(passwordAttempts,2);const passwordWrite=writes.filter(write=>write.endpoint==='/account/password').at(-1);assert.equal(passwordWrite.data.security_verify_method,'email_code');assert.equal(passwordWrite.data.security_verify_token,'fixture-guard');assert.equal(writes.filter(write=>write.endpoint==='/email/code').at(-1).data.action,'update_password')
    await page.setViewport({width:390,height:844});await open();await page.screenshot({path:resolve(output,'account-mobile.png'),fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    failAccount=true;await click('Reset');await page.waitForFunction(()=>document.body.textContent.includes('Fixture account failure'));failAccount=false;await click('Retry');await page.waitForFunction(()=>document.querySelector('.account-summary'))
    await open('&locale=zh-HK');assert.equal(await page.evaluate(()=>document.documentElement.lang),'zh-HK');assert.notEqual(await page.$eval('.account-heading h2',node=>node.textContent),'账户中心');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:resolve(output,'account-mobile-zh-HK.png'),fullPage:true})
    account={...account,username:'Fixture account name with a long description '.repeat(3),company:'Fixture company with a long descriptive name '.repeat(4),email:`${'longaccount'.repeat(8)}@example.invalid`,oauth:[{name:'demo',title:'FixtureThirdPartyProvider'.repeat(6),link:true}]}
    const visualMatrix=[]
    for(const locale of ['zh-CN','en-US','zh-HK']){
        await open(`&locale=${locale}`)
        for(const width of [1440,1024,768,390,360])for(const height of [900,768,667,568]){
            await page.setViewport({width,height})
            await page.$eval('#app',(node,width)=>{node.style.width=width>1000?'calc(100% - 280px)':'100%'},width)
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
            const layout=await page.evaluate(()=>{
                const panels=[...document.querySelectorAll('.account-page,.account-summary,.account-grid,.account-security-grid,.account-oauth')]
                const cards=[...document.querySelectorAll('.account-summary>div,.account-summary>a')].map(node=>node.getBoundingClientRect())
                const overlap=cards.some((a,index)=>cards.slice(index+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1))
                return {overflow:document.documentElement.scrollWidth>innerWidth+1,panels:panels.filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.className),overlap,title:parseFloat(getComputedStyle(document.querySelector('.account-heading h2')).fontSize),available:document.querySelector('.account-page').clientWidth}
            })
            assert.deepEqual([layout.overflow,layout.panels,layout.overlap],[false,[],false],`${locale}/${width}: ${JSON.stringify(layout)}`)
            assert.ok(layout.title<=24,`${locale}/${width}: account title cap`)
            visualMatrix.push({locale,width,height,...layout})
            if(locale==='en-US'&&([1440,1024,360].includes(width)&&height===900||[1024,768,390].includes(width)&&height===568))await page.screenshot({path:resolve(output,`account-${width}x${height}-long-en.png`),fullPage:true})
        }
        await page.evaluate(()=>{for(const sheet of document.styleSheets){try{for(let i=sheet.cssRules.length-1;i>=0;i--)if(sheet.cssRules[i].constructor.name==='CSSContainerRule')sheet.deleteRule(i)}catch{}}})
        await page.setViewport({width:1440,height:900})
        await page.$eval('#app',node=>{node.style.width='900px'})
        const fallback=await page.$eval('.account-summary',node=>({overflow:document.documentElement.scrollWidth>innerWidth+1||node.scrollWidth>node.clientWidth+1,title:parseFloat(getComputedStyle(document.querySelector('.account-heading h2')).fontSize)}))
        assert.deepEqual(fallback,{overflow:false,title:24},`${locale}: narrow desktop without container queries`)
        visualMatrix.push({locale,width:1440,available:900,fallback:true,...fallback})
    }
    await writeFile(resolve(output,'visual-matrix.json'),JSON.stringify(visualMatrix,null,2))
    assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,writes:writes.length,checks:'profile and dynamic field validation, prohibition gate, two-step phone verification and code action, message read API, password security challenge/token/retry, no real mutations, desktop/mobile and failure recovery',output}))
}catch(failure){console.log('Runtime errors:',errors);console.log(await page.$eval('body',node=>node.textContent).catch(()=>''));throw failure}finally{await browser.close();await server?.close()}
