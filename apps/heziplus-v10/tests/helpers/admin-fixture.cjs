const fs=require('node:fs'),path=require('node:path')
const stage='outputs/page-control-20261219/网站内容更新/idcsmart_huixinyun'
const installed='D:/wwwroot/cloud.divcloud.cn/10.7.0/public/plugins/addon/idcsmart_huixinyun/template/admin'
const admin=stage+'/template/admin',dir=stage+'/logic/site-content'
const read=file=>fs.readFileSync(fs.existsSync(admin+'/'+file)?admin+'/'+file:installed+'/'+file)
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.gif':'image/gif'}
const schema=fs.readdirSync(dir).flatMap(file=>JSON.parse(fs.readFileSync(dir+'/'+file)))
for(const s of schema)if(s.extend)s.fields=schema.find(x=>x.key===s.extend).fields
const launcher='http://localhost/manage/plugin/idcsmart_huixinyun/'
const assets='/plugins/addon/idcsmart_huixinyun/template/admin/'
async function controllerPage(browser,errors){
 const page=await browser.newPage()
 page.setDefaultTimeout(4200)
 await page.setViewport({width:1440,height:940})
 await page.setRequestInterception(true)
 page.on('dialog',d=>{errors.push('unexpected native dialog '+d.type());void d.dismiss()})
 page.on('pageerror',e=>errors.push(page.url()+' '+e.message.slice(0,150)))
 page.on('request',req=>{
   const u=new URL(req.url()),file=u.pathname.slice(assets.length)
   if(u.pathname.startsWith(assets)&&!file.includes('..')&&(fs.existsSync(admin+'/'+file)||fs.existsSync(installed+'/'+file))){
     const type=mime[path.extname(file)]||'application/octet-stream'
     return req.respond({contentType:type.startsWith('text/')?type+';charset=utf-8':type,body:read(file)})
   }
   if(u.pathname.startsWith(assets))return req.respond({status:404})
   if (u.pathname.startsWith('/tinymce/') && !u.pathname.includes('..')){
     const local=path.resolve(installed,'../../../../..','.'+u.pathname)
     if(fs.existsSync(local))return req.respond({contentType:local.endsWith('.css')?'text/css':local.endsWith('.js')?'text/javascript':'application/octet-stream',body:fs.readFileSync(local)})
   }
   if(req.isNavigationRequest() && req.frame()===page.mainFrame()){
      const name=path.basename(u.pathname).replace(/\.htm$/,'.html')
      if(!/^[a-z_]+\.html$/.test(name)||!(fs.existsSync(admin+'/'+name)||fs.existsSync(installed+'/'+name)))return req.respond({status:404})
      const body=read(name).toString('utf8')
      return req.respond({contentType:'text/html;charset=utf-8',body:'<!DOCTYPE html><html lang="zh"><head><meta charset="utf-8"></head><body>'+body+'</body></html>'})
   }
   if(['script','stylesheet','font'].includes(req.resourceType()))return req.respond({status:404})
   return req.respond({status:200,contentType:'application/json',body:'{"status":200,"data":{"list":[]}}'})
 })
 await page.evaluateOnNewDocument(schema=>{
   window.lang={}
   window.calls=[]
   window.saved=[]
   window.reads=[]
   window.themePair={client_url:'0',cart_url:'1'}
   window.themeWrites=[]
   window.homeWrites=[]
   window.groupWrites=[]
   window.Axios={
     get:async (url,options)=>{
       window.calls.push(url)
       if(url==='/huixin/indexSetTheme')return {data:{status:200,data:{...window.themePair}}}
       if(url==='/huixin/saveSetTheme'){
         window.themeWrites.push({...options.params})
         if(window.failMember)return {data:{status:400,msg:'failed'}}
         Object.assign(window.themePair,options.params)
         return {data:{status:200}}
       }
       if(url==='/huixin/updateTheme')window.homeWrites.push(options.params)
       if(url==='/huixin/getGroup')return {data:{status:200,code:200,data:{webname:'示例站点',client_url:0,cart_url:1}}}
       if(url==='/huixin/siteContent'){
         window.reads.push(options.params.section)
         const records={
            contacts:{revision:1,content:{items:[{id:'c1',enabled:true,title:'售前电话',kind:'phone',value:'1234567'}]}},
            siteSidebar:{revision:1,content:{custom:false,items:[{id:'old',kind:'legacy',legacyId:'17',title:'已有浮窗',enabled:true}]}},
            contactGroups:{revision:1,content:{items:[{id:'g1',enabled:true,title:'售前咨询组',members:['c1']}]}}
         }
         const usages=options?.params?.section==='contacts'?{c1:['客服组 / 关联渠道']}:{}
         return {data:{status:200,data:{sections:schema,records,editable:true,usages}}}
       }
       const item={id:17,title:'测试原记录',name:'测试应用',img:'/demo.png',url:'/',position:1,status:1,sort:1}
       if(url==='/huixin/banner')item.title='<strong class="enterprise-title">企业服务</strong><style>'+'.enterprise-title{font-weight:800}'.repeat(35)+'</style>'
       const list=['/huixin/banner','/huixin/block','/huixin/getCloudAppList','/huixin/getCooperateList','/huixin/cooperate'].includes(url)?[item]:[]
       return {data:{code:200,status:200,data:{list,count:list.length}}}
     },
     post:async (url,payload)=>{
       window.calls.push('POST '+url)
       if(url==='/huixin/updateGroup')window.groupWrites.push(payload.params)
       if(url==='/huixin/siteContent'){window.saved.push(JSON.parse(JSON.stringify(payload)));return {data:{status:200,data:{content:payload.content,revision:payload.revision+1}}}}
       return {data:{code:200,status:200,data:{list:[],count:0}}}
     }
   }
 },schema)
 return page
}
module.exports={controllerPage, launcher,admin,installed,schema}
