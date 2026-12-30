import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import puppeteer from 'puppeteer'

const require = createRequire(import.meta.url)
const { parse } = createRequire(require.resolve('javascript-obfuscator'))('acorn')
const legacy = 'D:/wwwroot/cloud.divcloud.cn/10.7.0/public'
const directory = path.resolve('plugins/server/mf_cloud/template/clientarea/pc/Hezi')
const original = legacy + '/plugins/server/mf_cloud/template/clientarea/pc/Hezi'
const source = fs.readFileSync(path.join(directory, 'auth/License.php'), 'utf8')
const templates = Object.fromEntries(['DETAIL', 'LIST'].map(name => [name.toLowerCase(), source.match(new RegExp("<<<'HEZI_CLOUD_" + name + "'\\r?\\n([\\s\\S]*?)\\r?\\nHEZI_CLOUD_" + name + ';'))[1]]))
// The business renderer now checks for the optional cron asset after the detail template.
const wrapper = value => value.replace(/(private static function productDetail\(\): string\s*\{)[\s\S]*?(\}\s*private static function productList\(\): string)/, '$1[DETAIL RENDERER]$2')
    .replace(/(<<<'HEZI_CLOUD_LIST'\r?\n)[\s\S]*?(\r?\nHEZI_CLOUD_LIST;)/, '$1[PUBLIC TEMPLATE]$2')
assert.equal(wrapper(source), wrapper(fs.readFileSync(original + '/auth/License.php', 'utf8')), 'Authorization implementation stays unchanged')
for (const name of fs.readdirSync(path.join(directory, 'css'))) assert.deepEqual(fs.readFileSync(path.join(directory, 'css', name)), fs.readFileSync(original + '/css/' + name), 'Existing CSS stays unchanged: ' + name)
assert.ok(templates.detail.indexOf('common/js/flow_upgrade_policy.js') < templates.detail.indexOf('default/js/cloudDetail.js'))
assert.ok(templates.detail.includes('common/js/flow_upgrade_policy.js'))
const form = templates.detail.match(/<el-form ref="orderForm"[\s\S]*?<\/el-form>/)[0]
const disk = templates.detail.match(/<el-table-column prop="op"[\s\S]*?<\/el-table-column>/)[0]
const batch = templates.list.match(/<batch-renewpage[\s\S]*?<\/batch-renewpage>/)[0]
const code = fs.readFileSync('plugins/server/mf_cloud/template/clientarea/pc/default/js/cloudDetail.js', 'utf8')
let options
function visit(node) { if (!node || typeof node !== 'object') return; if (node.type === 'NewExpression' && node.callee.name === 'Vue') options = node.arguments[0]; for (const value of Object.values(node)) { if (Array.isArray(value)) value.forEach(visit); else if (value && typeof value === 'object') visit(value) } }
visit(parse(code, { ecmaVersion: 'latest' }))
const methods = options.properties.find(item => item.key.name === 'methods').value
const method = name => { const item = methods.properties.find(item => item.key.name === name); assert.ok(item, name); return code.slice(item.start, item.end) }
const spec = (id, cpu, memory, extra = {}) => ({ id, name: 'Specification ' + id, other_config: { cpu, memory, memory_unit: 'GB', tag: id === 2 ? 'Fast' : '' }, ...extra })
const fixture = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/element.css">${templates.detail.match(/<link[^>]*>/g).join('')}<style>body{margin:0;font:14px Arial}#product_detail_cloud{box-sizing:border-box;max-width:760px;padding:16px;margin:auto}.disk-fixture{margin-top:20px}</style></head><body>
<div class="template mf-cloud-detail-page" id="product_detail_cloud" data-hezi-module="mf_cloud"><div class="upgrade-dialog"><div class="dialog-main">${form}</div></div><div class="disk-fixture"><el-table :data="diskList"><el-table-column prop="name"></el-table-column>${disk}</el-table></div>${batch}<el-table ref="heziHostTable" :data="rows" @selection-change="multipleSelection=$event"><el-table-column type="selection"></el-table-column><el-table-column prop="id"></el-table-column></el-table></div>
<script src="/vue.js"></script><script src="/element.js"></script><script>window.lang=new Proxy({mf_instance_spec:'Instance specification',line_spec_required:'Choose a specification',mf_cores:' cores',cloud_memery:'Memory',mf_flow:'Traffic',mf_cloud_flow_locked_tip:'Traffic upgrades disabled',mf_tip28:'Unlimited',common_cloud_title16:'Mount',common_cloud_title17:'Unmount',referral_btn4:'Delete'},{get:(obj,key)=>obj[key]||'Label'});window.prices=[];window.actions=[];window.upgradePackagePrice=(type,params)=>{prices.push({type,params:{...params}});return Promise.resolve({data:{status:200,data:{price:12,discount:2}}})};</script>
<script src="/limit_rule.js"></script><script src="/flow_upgrade_policy.js"></script><script>
Vue.component('batch-renewpage',{props:['ids','tab'],data:()=>({opType:'renew'}),template:'<span></span>'});
window.vm=new Vue({el:'#product_detail_cloud',mixins:[mfCloudFlowUpgradeMixin,mfCloudLineSpecMixin],data:()=>({lang,id:9,product_id:10,isPackage:false,isShowPromo:false,isDemandFee:false,isExclude:0,upgradePriceLoading:false,hostData:{billing_cycle_time:30},commonData:{currency_prefix:'$'},configLimitOriginList:[],configLimitList:[],memoryList:[],memoryType:true,memory_unit:'GB',flowName:'100G',bwName:'10M',defenseName:'',calcDefenceList:[],lineList:[],params:{line_id:1,line_spec_id:1,cpu:2,memory:4,flow:100,bw:10,peak_defence:0},cloudData:{cpu:2,memory:4,flow:100,line_spec_id:1,line_spec:${JSON.stringify(spec(1, 2, 4))},config:{allow_flow_upgrade:0},line:{id:1,bill_type:'flow',sync_firewall_rule:0}},lineDetail:{line_id:1,spec_enable:1,bill_type:'flow',line_spec:${JSON.stringify([spec(1, 2, 4), spec(2, 4, 8), spec(3, 8, 16, { hidden: 1 })])},flow:[{value:100},{value:200}],flow_on_demand:[],bw:[]},upParams:{original_price:0,totalPrice:0,clDiscount:0,code_discount:0,customfield:{promo_code:''}},rows:[{id:1},{id:2}],multipleSelection:[],diskList:[{id:0,local_key:'pending-disk',name:'Pending disk',type2:'data',status:0,is_free:0},{id:5,name:'Attached disk',type2:'data',status:1,is_free:0},{id:7,name:'System disk',type2:'system',status:1,is_free:0}]}),computed:{calcCpuList:()=>[{value:2},{value:4}],calaMemoryList:()=>[{value:4},{value:8}],calcFlowList(){return this.flowUpgradeLocked?this.fixedUpgradeFlowOptions(this.lineDetail.flow):this.lineDetail.flow},showFlowBw:()=>[{out_bw:10}],bwMarks:()=>({})},methods:{${method('getCycleList')},${method('changeFlow')},refreshConfigLimitList(){},inputChange(){window.actions.push({action:'refresh',selection:this.multipleSelection.length});return new Promise(()=>{})},handelDelete(id){window.actions.push({action:'delete',id})},handelMount(id){window.actions.push({action:'mount',id})},handelUnload(id){window.actions.push({action:'unmount',id})},changeCpu(){},changeMemory(){},changeBw(){},changeMem(){},chooseDefence(){}}});
</script></body></html>`
const mapping = {
    '/vue.js': legacy + '/clientarea/template/pc/default/js/common/vue.js', '/element.js': legacy + '/clientarea/template/pc/default/js/common/element.js', '/element.css': legacy + '/clientarea/template/pc/default/css/common/element.css',
    '/limit_rule.js': legacy + '/plugins/server/mf_cloud/template/clientarea/common/js/limit_rule.js', '/flow_upgrade_policy.js': legacy + '/plugins/server/mf_cloud/template/clientarea/common/js/flow_upgrade_policy.js',
}
const server = createServer((request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname
    if (pathname === '/favicon.ico') { response.writeHead(204).end(); return }
    if (pathname === '/') { response.setHeader('Content-Type', 'text/html; charset=utf-8'); response.end(fixture); return }
    const prefix = '/plugins/server/mf_cloud/template/clientarea/pc/Hezi/'
    const file = mapping[pathname] || (pathname.startsWith(prefix) ? path.resolve(directory, pathname.slice(prefix.length)) : '')
    if (!file || (!mapping[pathname] && !file.startsWith(directory + path.sep)) || !fs.existsSync(file)) { response.writeHead(404).end(); return }
    response.setHeader('Content-Type', file.endsWith('.js') ? 'application/javascript; charset=utf-8' : file.endsWith('.css') ? 'text/css; charset=utf-8' : 'application/octet-stream')
    response.end(fs.readFileSync(file))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port
let browser
try {
    browser = await puppeteer.launch({ headless: true, executablePath: ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync) })
    const page = await browser.newPage(), errors = []
    page.on('pageerror', error => { errors.push(error.message); console.error('Browser error:', error.message) })
    page.on('console', message => { if (message.type() === 'error') console.error('Browser console:', message.text()) })
    await page.setRequestInterception(true)
    page.on('request', request => new URL(request.url()).origin === origin ? request.continue() : request.abort())
    await page.setViewport({ width: 1280, height: 900 })
    await page.goto(origin, { waitUntil: 'networkidle0' })
    assert.deepEqual(errors, [], 'Fixture initializes successfully')
    await page.waitForSelector('.el-select')
    assert.equal(await page.$eval('.el-select input', node => node.value.includes('Specification 1')), true)
    await page.click('.el-select')
    await page.waitForSelector('.el-select-dropdown__item')
    assert.equal(await page.$$eval('.el-select-dropdown__item', nodes => nodes.length), 2, 'Hidden specifications stay unavailable')
    await page.$$eval('.el-select-dropdown__item', nodes => nodes.find(node => node.textContent.includes('Specification 2')).click())
    await page.waitForFunction(() => prices.some(item => item.params.line_spec_id === 2))
    const quote = await page.evaluate(() => prices.at(-1))
    assert.equal(quote.type, 'custom')
    assert.deepEqual([quote.params.line_spec_id, quote.params.cpu, quote.params.memory], [2, 4, 8])
    assert.equal(await page.$$eval('.el-form-item p', nodes => nodes.some(node => node.textContent.includes('Traffic upgrades disabled'))), true)
    await page.evaluate(() => vm.changeFlow('200G'))
    assert.equal(await page.evaluate(() => vm.params.flow), 100, 'Locked traffic cannot be changed')
    const rows = await page.$$eval('.disk-fixture .el-table__body tr', nodes => nodes.map(node => node.textContent))
    assert.ok(rows[0].includes('Delete') && !rows[0].includes('Mount'), 'A pending disk can be removed but not mounted')
    assert.ok(rows[1].includes('Unmount') && rows[1].includes('Delete'))
    assert.ok(!rows[2].includes('Delete'), 'The system disk cannot be deleted')
    await page.$$eval('.disk-fixture .text-btn', nodes => nodes.find(node => node.textContent.trim() === 'Delete').click())
    assert.equal(await page.evaluate(() => actions.find(item => item.action === 'delete').id), 'pending-disk')
    await page.evaluate(() => { vm.$refs.heziHostTable.toggleRowSelection(vm.rows[0], true); vm.$refs.batchRenewRef.$emit('success') })
    assert.equal(await page.evaluate(() => vm.multipleSelection.length), 0, 'Successful renewal clears selection before refresh completes')
    await page.evaluate(() => { vm.$refs.heziHostTable.toggleRowSelection(vm.rows[0], true); vm.$refs.batchRenewRef.opType = 'on'; vm.$refs.batchRenewRef.$emit('success') })
    assert.equal(await page.evaluate(() => vm.multipleSelection.length), 1, 'Other operations retain selection')
    fs.mkdirSync('.tmp/mf-cloud-upgrade', { recursive: true })
    for (const width of [1280, 390, 360]) {
        await page.setViewport({ width, height: 900 })
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Upgrade controls fit viewport ' + width)
        await page.screenshot({ path: '.tmp/mf-cloud-upgrade/spec-' + width + '.png', fullPage: true })
    }
    assert.deepEqual(errors, [])
    console.log('PASS mf_cloud upgrade: unchanged authorization/CSS, flow helper order, actual line-spec pricing parameters, hidden options, traffic lock, pending disk deletion key, renewal-only selection clear and responsive controls; no real API writes')
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)) }
