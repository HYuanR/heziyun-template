import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import puppeteer from 'puppeteer'

const directory = resolve('plugins/server/mf_dcim/template/clientarea/pc')
const legacy = 'D:/wwwroot/cloud.divcloud.cn/10.7.0/public/clientarea/template/pc/default'
const license = readFileSync(directory + '/Hezi/auth/License.php', 'utf8')
function section(marker) {
    const value = license.match(new RegExp(`<<<'${marker}'\\r?\\n([\\s\\S]*?)\\r?\\n${marker};`))?.[1]
    assert.ok(value, 'Business template exists: ' + marker)
    return value
}
const list = section('HEZI_LIST')
const detail = section('HEZI_TEMPLATE')
const renewal = section('HEZI_RENEWAL')
assert.ok(list.includes('/default/js/dcimList.js') && detail.includes('/default/js/dcimDetail.js'), 'Both pages inherit the latest upstream business scripts')
assert.ok(detail.includes('/default/api/dcim.js') && detail.includes('/default/lang/index.js'))
assert.ok(renewal.includes('v-if="hasAutoRenew"') && renewal.includes('@update="getRenewStatus"'))
assert.ok(detail.includes('v-if="rescueStatusData.password"'), 'Unsaved passwords have no visible password row')
assert.ok(!detail.replace(/<!--[\s\S]*?-->/g, '').includes('@click="showProductUpgrade"'), 'The upstream disabled product-upgrade entry stays disabled')
const connection = detail.match(/<section class="hezi-config-group hezi-connection-group">[\s\S]*?<\/section>/)?.[0]
assert.ok(connection)
const consoleButton = detail.match(/<button type="button" class="manage-item hezi-action-console"[\s\S]*?<\/button>/)?.[0]
const liveState = detail.match(/<span class="hezi-live-state"[\s\S]*?<\/span>/)?.[0]
const hostState = detail.match(/<div class="host-status"[\s\S]*?<\/div>/)?.[0]
assert.ok(consoleButton && liveState && hostState)
const blank = "{render:function(h){return h('span')}}"
const setup = `
localStorage.setItem('common_set_before',JSON.stringify({website_name:'DCIM fixture',currency_prefix:'¥'}));
localStorage.setItem('lang','zh-cn');
window.url='/fixture';window.lang=new Proxy({}, {get:(target,key)=>target[key]===undefined?String(key):target[key]});
window.checkLangFun=function(){};window.mixin={};
window.lang_obj=window.lang;
for(const name of ['asideMenu','topMenu','pagination','productFilter','autoRenew','trafficWarning','payDialog','safeConfirm','discountCode','cashBack','flowPacket','captchaDialog','hostStatus','ipDefase','renewDialog','unsubscribe'])window[name]=${blank};
window.getUrlParams=()=>({m:'1'});window.formateDate=()=>'';
window.fixture={holdList:false,listReads:0,renewMode:'paid',renewWrites:[],remote:{username:'fixture-user',password:'fixture-secret',port:22},flow:{total_num:100,total:'100 GB',leave:'75 GB'},flowReads:0,payments:[]};
window.cloudList=()=>{fixture.listReads++;return fixture.holdList?new Promise(()=>{}):Promise.resolve({data:{status:200,data:{list:[{id:20,name:'server-20',product_name:'DCIM fixture',status:'Active',dedicate_ip:'192.0.2.20',assign_ip:'',ip_num:1,due_time:1800000000}],count:1,self_defined_field:[],data_center:[]}}})};
window.remoteInfo=()=>Promise.resolve({data:{status:200,data:{...fixture.remote}}});
window.cloudDetail=()=>Promise.resolve({data:{status:200,data:{config:{manual_resource:1,manual_resource_control_mode:'not_support'},custom_show:[{name:'Fixture field',value:'Fixture value'}]}}});
window.hostDetail=()=>Promise.resolve({data:{status:200,data:{host:{id:20,status:'Failed',name:'fixture-host',product_id:30,due_time:1900000000},self_defined_field:[]}}});
window.cloudStatus=()=>Promise.resolve({status:200,data:{data:{status:'fault',desc:'Fixture opening failed <img src=x>'}}});
window.renewStatus=()=>Promise.resolve({data:{status:200,data:{status:fixture.autoRenewStatus||0}}});
window.rennewAuto=data=>{fixture.autoRenewStatus=data.status;return Promise.resolve({data:{status:200,msg:'Fixture updated'}})};
window.getHostSpecific=()=>Promise.resolve({data:{data:{id:20,name:'fixture-host',dedicate_ip:'192.0.2.20',assign_ip:'',due_time:1900000000}}});
window.getFlow=()=>{fixture.flowReads++;return Promise.resolve({data:{status:200,data:{...fixture.flow}}})};
window.aipBatchRenew=data=>{fixture.renewWrites.push(data);return fixture.renewMode==='fail'?Promise.reject({data:{status:400,msg:'Fixture rejected renewal'}}):Promise.resolve({data:{status:200,code:fixture.renewMode==='unpaid'?'Unpaid':'Paid',data:{id:91}}})};
`
const batch = readFileSync(legacy + '/components/batchRenewpage/batchRenewpage.js', 'utf8') + '\nbatchRenewpage.template="<span></span>";'
const common = readFileSync(legacy + '/js/common/common.js', 'utf8')
const mixin = common.slice(common.indexOf('const mixin ='))
assert.ok(mixin.startsWith('const mixin ='))
const detailCapture = `(function(){const Vue=function(options){window.detailOptions=options;this.$mount=()=>({})};${readFileSync(directory + '/default/js/dcimDetail.js', 'utf8')}\n})();`
const markup = list.replace(/<link\b[^>]*>/gi, '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="addons_js" addons_js='[]'></div>${markup}<div id="detail-fixture"></div><script src="/vue.js"></script><script src="/element.js"></script><script src="/setup.js"></script><script src="/lang.js"></script><script src="/mixin.js"></script><script src="/auto-renew.js"></script><script src="/batch.js"></script><script src="/list.js"></script><script src="/detail.js"></script></body></html>`
const resources = new Map([
    ['/vue.js', readFileSync(legacy + '/js/common/vue.js')], ['/element.js', readFileSync(legacy + '/js/common/element.js')],
    ['/setup.js', setup], ['/lang.js', readFileSync(directory + '/default/lang/index.js')], ['/batch.js', batch],
    ['/mixin.js',mixin], ['/auto-renew.js',readFileSync(legacy + '/components/autoRenew/autoRenew.js')],
    ['/list.js', readFileSync(directory + '/default/js/dcimList.js')], ['/detail.js', detailCapture],
])
const server = createServer((request, response) => {
    if (request.method !== 'GET') { response.writeHead(405).end(); return }
    const path = new URL(request.url, 'http://localhost').pathname
    if (path === '/') { response.setHeader('Content-Type', 'text/html; charset=utf-8'); response.end(html); return }
    if (resources.has(path)) { response.setHeader('Content-Type', 'application/javascript; charset=utf-8'); response.end(resources.get(path)); return }
    response.setHeader('Content-Type', 'image/svg+xml'); response.end('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`
let browser
const errors = []
try {
    browser = await puppeteer.launch({ headless: true, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync) })
    const page = await browser.newPage()
    page.on('pageerror', error => errors.push(error.message))
    await page.setRequestInterception(true)
    page.on('request', request => new URL(request.url()).origin === origin ? request.continue() : request.abort())
    await page.goto(origin, { waitUntil: 'networkidle0' })
    await page.waitForFunction(() => document.querySelector('#cloudList')?.__vue__?.cloudData.length === 1)
    const results = await page.evaluate(async connection => {
        const tick = () => new Promise(resolve => setTimeout(resolve, 30))
        const app = document.querySelector('#cloudList').__vue__, batch = app.$refs.batchRenewRef, table = app.$refs.heziHostTable
        fixture.paymentDialogs = []
        batch.$refs.RennwPayDialog = {showPayDialog(id){fixture.paymentDialogs.push(id)}}
        const select = async () => { table.toggleRowSelection(app.cloudData[0], true); await tick() }
        fixture.holdList = true
        await select()
        batch.isShow = true; batch.dataList = [{id:20,select_cycles:0,billing_cycles:[{billing_cycle:'month',amount:1,base_price:1}]}]; batch.renewSelectionKey = JSON.stringify(batch.idsArr)
        fixture.renewMode = 'fail'; batch.handelRenew(); await tick()
        const failedSelection = app.multipleSelection.length
        fixture.renewMode = 'paid'; batch.handelRenew(); await tick()
        const paidSelection = app.multipleSelection.length
        await select(); batch.isShow = true; batch.renewSelectionKey = JSON.stringify(batch.idsArr); fixture.renewMode = 'unpaid'; batch.handelRenew(); await tick()
        const unpaidSelection = app.multipleSelection.length
        batch.paySuccess(91); await tick()
        const afterPaymentSelection = app.multipleSelection.length
        await select(); batch.rzClose(); await tick()
        const cancelledSelection = app.multipleSelection.length
        batch.opType = 'powerOn'; batch.$emit('success'); await tick()
        const otherOperationSelection = app.multipleSelection.length
        batch.opType = 'renew'

        const options = window.detailOptions
        const remote = new Vue({components:{autoRenew},mixins:[mixin],data:options.data,computed:options.computed,methods:{...options.methods,getConfigData(){},getVncUrl(){fixture.consoleClicks=(fixture.consoleClicks||0)+1}},template:connection}).$mount('#detail-fixture')
        remote.id = 20
        remote.getRemoteInfo(); await tick()
        const savedPasswordVisible = remote.$el.textContent.includes('******')
        fixture.remote = {username:'fixture-user',port:22,rescue:0}; remote.getRemoteInfo(); await tick()
        const clearedPasswordHidden = !remote.$el.querySelector('.el-icon-lock') && !remote.$el.textContent.includes('fixture-secret') && !remote.$el.textContent.includes('******')
        remote.getHostDetail(); remote.getCloudStatus(); await new Promise(resolve=>setTimeout(resolve,350))
        remote.$el.querySelector('.hezi-action-console').click()
        const manualResource = remote.cloudConfig.manual_resource === 1 && remote.customManualField[0].value === 'Fixture value' && remote.$el.querySelector('.hezi-action-console').disabled && !fixture.consoleClicks
        const failedHost = remote.hostData.status === 'Failed' && remote.$el.querySelector('.host-status').textContent === remote.hostStatus.Failed.text && remote.$el.querySelector('.hezi-live-state').textContent === 'Fixture opening failed <img src=x>' && !remote.$el.querySelector('.hezi-live-state img')
        const missingFieldDefaults = remote.cloudData.data_center.iso === 'CN' && Array.isArray(remote.cloudData.model_config.optional_memory) && remote.cloudData.image && remote.cloudData.line && remote.initLoading === false
        const renewalHiddenWithoutAddon = !remote.$el.querySelector('.com-auto-renew')
        document.querySelector('#addons_js').setAttribute('addons_js',JSON.stringify([{name:'IdcsmartRenew'}]));mixin.mounted.call(remote);await tick()
        remote.getRenewStatus();await tick()
        const renewalControl = remote.$children.find(child=>typeof child.handleAutoRenew==='function')
        await renewalControl.autoRenewChange(1);await renewalControl.handleAutoRenew();await tick()
        const renewalUpdated = renewalHiddenWithoutAddon && remote.isShowPayMsg === 1 && renewalControl.isAutoRenew === 1 && renewalControl.submitLoading === false
        window.clientOperateVue = Vue.observable({$el:{dataset:{heziModule:'mf_dcim'}},$options:{},hostData:{status:'Active',billing_cycle:'month',due_time:1900000000},cloudConfig:{manual_resource:0},cloudData:{line:{bill_type:'flow'},flow:100},flowData:{},addonsArr:[],id:20,$watch(get,callback,config){if(config?.immediate)callback(get())},$forceUpdate(){},handlerPay(id){fixture.payments.push(['start',id])},paySuccess(id){fixture.payments.push(['success',id])}})
        return {failedSelection,paidSelection,unpaidSelection,afterPaymentSelection,cancelledSelection,otherOperationSelection,paymentDialogs:fixture.paymentDialogs,savedPasswordVisible,clearedPasswordHidden,manualResource,failedHost,missingFieldDefaults,renewalUpdated,renewWrites:fixture.renewWrites}
    }, `<div>${connection}${consoleButton}${liveState}${hostState}${renewal}</div>`)
    assert.equal(results.failedSelection, 1, 'A failed renewal keeps selected hosts')
    assert.equal(results.paidSelection, 0, 'A successful renewal clears selected hosts before list refresh returns')
    assert.equal(results.unpaidSelection, 1, 'An unpaid order keeps selections until payment succeeds')
    assert.equal(results.afterPaymentSelection, 0)
    assert.equal(results.cancelledSelection, 1, 'Cancelling a renewal keeps selections')
    assert.equal(results.otherOperationSelection, 1, 'Other batch actions preserve their selection behavior')
    assert.deepEqual(results.paymentDialogs,[91], 'An unpaid order opens the current payment dialog')
    assert.ok(results.savedPasswordVisible && results.clearedPasswordHidden, 'The current remote_info response controls password visibility without stale values')
    assert.ok(results.manualResource && results.missingFieldDefaults, 'Manual-resource responses are normalized and unsupported console actions stay disabled')
    assert.ok(results.failedHost, 'Current failed-host and instance descriptions render as escaped text')
    assert.ok(results.renewalUpdated, 'The renewal template retains actual plugin gating, current prop binding and refresh event')
    assert.ok(results.renewWrites.length===3 && results.renewWrites.every(write=>write.ids.length===1 && write.ids[0]===20 && write.billing_cycles[20]==='month'))
    await page.addScriptTag({ content: readFileSync(directory + '/Hezi/Hezi/js/detail-overview.js', 'utf8') })
    await page.waitForFunction(() => clientOperateVue.$options.heziOverview.flowStatus === 'ready')
    const flow = await page.evaluate(async () => {
        const page = clientOperateVue, view = page.$options.heziOverview, flags = []
        flags.push(view.showFlow && !view.canBuyFlow)
        page.addonsArr.push('FlowPacket'); flags.push(view.canBuyFlow)
        page.hostData.status='Suspended';page.hostData.suspend_type='overtraffic';page.hostData.due_time=1;flags.push(!view.canBuyFlow)
        page.hostData.due_time=1900000000;flags.push(view.canBuyFlow)
        fixture.flow={total_num:0,total:'not_limited'};await page.doGetFlow(true);flags.push(!view.showFlow&&!view.canBuyFlow)
        fixture.flow={total_num:100,total:'100 GB'};await page.doGetFlow(true);page.cloudData.line.bill_type='bw';flags.push(!view.canReadFlow)
        page.cloudData.line.bill_type='flow';page.cloudConfig.manual_resource=1;flags.push(!view.canReadFlow)
        page.cloudConfig.manual_resource=0;page.hostData.status='Active';const previous=fixture.flowReads;view.startFlowPayment(91);view.paymentSucceeded(91);await new Promise(resolve=>setTimeout(resolve,20));
        return {flags,paymentRefresh:fixture.flowReads>previous,payments:fixture.payments}
    })
    assert.ok(flow.flags.every(Boolean), 'Flow visibility and purchase restrictions match current backend and addon states')
    assert.ok(flow.paymentRefresh)
    assert.deepEqual(flow.payments, [['start',91],['success',91]])
    assert.deepEqual(errors, [])
    mkdirSync('.tmp/mf-dcim-upgrade', { recursive: true })
    writeFileSync('.tmp/mf-dcim-upgrade/results.json', JSON.stringify({ results, flow, errors }, null, 2))
    console.log('PASS DCIM Hezi: current shared scripts and disabled features; real Vue 2/Element selection reset on paid renewal, failed/unpaid/cancel preservation; password clearing; quota/manual-resource/addon/expiry gates and payment refresh. No real API writes.')
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)) }
