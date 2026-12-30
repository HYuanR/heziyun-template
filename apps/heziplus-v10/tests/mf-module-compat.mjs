import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import puppeteer from 'puppeteer'

// Pass the directory containing default-mf_cloud and default-mf_dcim.
const defaults = resolve(process.argv[2] || '../v10-默认模板')
const legacy = process.env.HEZI_CLIENT_DEFAULT || 'D:/wwwroot/cloud.divcloud.cn/10.7.0/public/clientarea/template/pc/default'
const read = path => readFileSync(path,'utf8').replace(/\r\n/g,'\n')
const browser = await puppeteer.launch({headless:true, executablePath:[
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)})
try {
    for (const module of ['mf_dcim','mf_cloud']) for (const current of [false,true]) {
        const cloud = module === 'mf_cloud'
        const path = 'plugins/server/'+module+'/template/clientarea/pc'
        const source = current ? defaults+'/default-'+module : path+'/default'
        const html = read(path+'/Hezi/auth/License.php')
        const marker = cloud ? 'HEZI_CLOUD_DETAIL' : 'HEZI_TEMPLATE'
        const detail = html.split("<<<'"+marker+"'\n")[1].split('\n'+marker+';')[0]
        const code = read(source+'/js/'+(cloud?'cloudDetail':'dcimDetail')+'.js')
        const page = await browser.newPage()
        const errors = []
        page.on('pageerror',e=>errors.push(e.message))
        await page.setRequestInterception(true)
        page.on('request',request=>request.url()==='http://localhost/' ? request.respond({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><div id="test"></div>'}) : request.abort())
        await page.goto('http://localhost/')
        for (const file of ['vue','element']) await page.addScriptTag({content:read(legacy+'/js/common/'+file+'.js')})
        if (!cloud && current) for(const name of ['reinstall-connection','partition-fields']) {
            await page.addScriptTag({content:read(source+'/js/'+name+'.js')})
        }
        const result = await page.evaluate(async({cloud,current,detail,code})=>{
            const fail = message => {throw Error(message)}
            const tick = () => new Promise(r=>setTimeout(r,20))
            const runtimeErrors = []
            Vue.config.errorHandler = e=>runtimeErrors.push(e.message)
            const root = document.createElement('template')
            root.innerHTML = detail
            const template = root.content.querySelector('#product_detail_cloud')
            const render = Vue.compile(template.outerHTML).render.toString()
            if(render.length < 1000) fail('Full template failed compilation')
            window.lang = new Proxy({},{get:(obj,k)=>obj[k]??String(k)})
            window.module_lang = {}
            window.mixin = {}
            localStorage.setItem('lang','zh-cn')
            for (const name of 'asideMenu topMenu payDialog pagination discountCode cashBack flowPacket safeConfirm captchaDialog hostStatus autoRenew ipDefase renewDialog unsubscribe'.split(' ')) window[name]={render:h=>h('div')}
            // Capture real methods without running the upstream startup API calls.
            function Capture(options){this.$mount=()=>options}
            if(cloud) {
                for(const script of root.content.querySelectorAll('script:not([src])')) {
                    if(script.textContent.includes('mfCloudCronSnapMixin')) Function(script.textContent)()
                }
            }
            Function('Vue',code)(Capture)
            const opts = window.clientOperateVue
            const connection = template.querySelector('.hezi-connection-group').outerHTML
            let extra = ''
            if(cloud) {
                extra += template.querySelector('.mf-cloud-cron-snap').outerHTML
                extra += detail.match(/<div class="flow-item" v-if="flowData\.flow_reset_time[^]*?<\/div>\s*<\/div>\s*<\/div>/)[0]
                extra += [...template.querySelectorAll('.repass-dialog')].find(n=>n.innerHTML.includes('isShowRePass')).outerHTML
                if(current && !opts.mixins[0])fail('missing optional mixin fallback')
            } else {
                extra = template.querySelector('dcim-partition-fields').outerHTML
                extra += template.querySelector('dcim-partition-fields').nextElementSibling.outerHTML
            }
            const writes = []
            let refreshes=0
            const ok = data=>({data:{status:200,data}})
            const fields = {flowData:{},id:34,ipDetails:{},allIp:[],hostData:{status:'Active'},initLoading:false,cloudData:{ssh_key:{id:0},image:{}},rescueStatusData:{username:'user',password:'fixture'},isShowPass:false,isShowPanelPass:false,
                status:'on',powerStatus:'on',loading5:false,cloudConfig:{},isRescue:false,passHidenCode:'******',isShowRePass:false,rePassData:{},errText:'',sendFlag:false,isSendCodeing:false,client_operate_password:'',
                isShowReinstallDialog:true,isWindows:true,reinstallData:{osId:7,type:'pass',part_type:1,port:22,password:'fixture',...(current?{partition:{}}:{})},
                ...(current&&cloud?{resetPasswordLoading:false}:{}),lang:window.lang}
            const methods = {...opts.methods,getCloudStatus(){refreshes++}}
            const computed = cloud ? { detailTabsAvailable:()=>true } : {}
            window.Axios = {get:async (url,req)=>{
                if(url!=='/mf_dcim/34/partition_options')fail(url)
                if(req.params.image_id===9)throw Error('fixture failure')
                return ok({modes:req.params.image_id===8?0:3,custom_supported:req.params.image_id===7,templates:[{id:3,name:'linux',disk_count:2}],disks:[{name:'sda',index:0,size:30},{name:'sdb',index:1,size:60}]})
            }}
            window.reinstall = async params=>{writes.push(params);return ok({})}
            window.remoteInfo = async ()=>ok({username:'latest',image_name:'New OS',password:''})
            window.resetPassword = async params=>{writes.push(params);return ok({})}
            if(cloud){
                if(current)Object.assign(computed,{canResetInstance:opts.computed.canResetInstance,instanceResetDisabledReason:opts.computed.instanceResetDisabledReason})
            }
            const vm = new Vue({data:()=>fields,methods,computed,components:opts.components,template:'<div>'+connection+extra+'</div>'}).$mount('#test')
            await tick()
            if(!vm.$el || !vm.$el.querySelector?.('.hezi-connection-group'))fail('No connection card '+runtimeErrors)
            if(vm.$el.textContent.includes('fixture'))fail('Hidden password in text')
            if(cloud){
                if(vm.$el.querySelector('.flow-item'))fail('empty reset time shown')
                vm.flowData={reset_flow_date:'2026-12-30'};await tick()
                if(!vm.$el.textContent.includes('2026-12-30'))fail('legacy date')
                vm.flowData={flow_reset_time:'2026-12-30 12:45:59',reset_flow_date:'2026-12-30'};await tick()
                if(!vm.$el.textContent.includes('12:45:59'))fail('reset time with seconds')
            }
            if(!current){
                if(vm.$refs.reinstallPartitionFields || vm.$el.querySelector('.mf-cloud-cron-snap'))fail('new control on old runtime')
                return runtimeErrors
            }
            if(cloud){
                if(vm.$el.querySelector('.mf-cloud-cron-snap'))fail('cron without module')
                const reset=vm.$el.querySelector('.hezi-reset-password')
                if(!reset)fail('missing reset')
                vm.status='operating';await tick()
                if(!reset.disabled)fail('busy server reset')
                vm.status='on'; await tick();reset.click();await tick()
                vm.rePassData.password='replacement'
                vm.rePassSub()
                if(writes.length || !vm.errText)fail('shutdown confirmation missing')
                vm.status='off';vm.isShowPass=true
                window.remoteInfo=async()=>{throw Error('offline')}
                const pending=vm.rePassSub()
                vm.rePassSub()
                await pending;await tick()
                if(writes.length!==1||vm.isShowPass||vm.rescueStatusData.password||vm.isShowRePass||vm.resetPasswordLoading||!refreshes)fail('password reset/refresh')
                vm.cloudData.ssh_key={id:2,name:'ssh'};await tick()
                if(vm.$el.querySelector('.hezi-reset-password'))fail('SSH reset should be hidden')
                // Only the public template contract is available without the optional common script.
                const schedule = new Vue({
                    template:'<div>'+template.querySelector('.mf-cloud-cron-snap').outerHTML+'</div>',
                    data:()=>({
                        lang:window.lang,cronEnabled:false,cronFormVisible:false,cronCreateDisabled:false,cronText:{title:'Plans',create:'Add',save:'Save'},
                        cronTimePeriods:[],cronPlans:[],cronError:'',cronLoading:false,cronDeleting:false,cronSaving:false,
                        cronDisks:[{id:7,name:'sda'}],cronDiskLoading:false,cronDiskError:'',cronTypeOptions:[],cronCycleOptions:[],
                        cronForm:{type:'snap',disk:[7],point:'10:00',cycle:'day',frequency:1},
                    }),
                    methods:{
                        openCronForm(){this.cronFormVisible=true},
                        saveCronPlan(){this.cronPlans.push({...this.cronForm});this.cronFormVisible=false},
                        removeCronPlan(plan){this.cronPlans=this.cronPlans.filter(item=>item!==plan)},
                        cronDiskNames(){return 'sda'},
                    }
                }).$mount()
                document.body.appendChild(schedule.$el)
                if(schedule.$el.querySelector('.mf-cloud-cron-snap'))fail('disabled cron visible')
                schedule.cronEnabled=true;await tick()
                schedule.$el.querySelector('.top-btn').click();await tick()
                document.querySelector('.mf-cloud-cron-snap-dialog .btn-ok').click();await tick()
                if(!schedule.$el.textContent.includes('10:00'))fail('cron form binding')
                schedule.$el.querySelector('tbody button').click();await tick()
                if(schedule.cronPlans.length)fail('cron remove binding')
                schedule.$destroy()
            } else {
                const price = opts.computed.configUpgradePayable
                const amounts = {upParams:{totalPrice:'90.00'},upgradeQuotes:{config:{discount:10,payable:'80.00'}}}
                if(price.call(amounts)!=='80.00')fail('activity payable')
                amounts.upgradeQuotes.config.discount=0
                if(price.call(amounts)!=='90.00')fail('legacy price')
                const part=vm.$refs.reinstallPartitionFields
                if(!part||part.modes.length!==3)fail('partition options '+runtimeErrors)
                part.setMode('template');part.setTemplate(3);part.setMapping(0,'sda');part.setMapping(1,'sda')
                vm.doReinstall()
                if(writes.length || !vm.errText)fail('duplicate mapping')
                part.setMapping(1,'sdb');vm.doReinstall();await tick()
                if(writes[0]?.partition.partition_template_id!==3||writes[0].part_type!==0||vm.rescueStatusData.image_name!=='New OS')fail('template submit/refresh')
                vm.isShowReinstallDialog=true;await tick()
                const p=vm.$refs.reinstallPartitionFields
                p.setMode('custom');p.updateRow(p.value.partitions[0],'file_system','ext4')
                if(vm.reinstallData.partition.partitions[0].file_system!=='ext4')fail('custom fields')
                vm.reinstallData.osId=9;await tick()
                if(!p.submissionError(9))fail('option load failure')
                p.setMode('default');vm.reinstallData.osId=8;await tick()
                if(p.submissionError(8)||p.options.modes||vm.reinstallData.partition.partition_mode)fail('legacy mode '+JSON.stringify([p.submissionError(8),p.options,p.requestedImage,vm.reinstallData.partition,runtimeErrors]))
                vm.doReinstall();await tick()
                if(writes[1]?.part_type!==1)fail('Windows legacy partition')
            }
            return runtimeErrors
        },{cloud,current,detail,code})
        assert.deepEqual(errors,[])
        assert.deepEqual(result,[])
        await page.close()
        console.log('PASS',module,current?'latest':'legacy')
    }
}finally{await browser.close()}
