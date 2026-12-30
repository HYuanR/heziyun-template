// Rebuild plugin templates from the unchanged original Arco pages and dedicated page definitions.
const fs=require('node:fs'),p=require('node:path'),assert=require('node:assert/strict')
const {standalone,original,bundles,titles}=require('./pages.json')
const path=process.argv[2]||'outputs/page-control-20261219/网站内容更新/idcsmart_huixinyun/template/admin'
const root=process.argv[3]||'.tmp/web-controls-1219/baseline/plugin/template/admin'
const prior='.tmp/web-controls-1219/before-layout/template/admin'
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'')
const write=(name,source)=>{const f=p.join(path,name);fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,source)}
const src=f=>read(p.join(__dirname,f))
const base=f=>read(p.join(root,f))
const staged=f=>read(p.join(prior,f))
const revision='controls-1219-10',url='/plugins/addon/idcsmart_huixinyun/template/admin/'
const script=(f,version=revision)=>'<script src="'+url+f+'?v='+version+'"></script>'
const css=f=>'<link rel="stylesheet" href="'+url+f+'?v='+revision+'">'
// Only these three standalone editors expose the original-data import action.
const formScripts=key=>[script('js/hx_help.js'),
 ...(['contacts','siteFooter','homeAdvantages'].includes(key)?[script('js/site_imports.js')]:[]),
 script('js/site_content_new.js',key==='banner'?'controls-1219-11':revision)].join('\n')
const formStyle=css('css/site_content_new.css')
const landing={}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;')
const config=(key,title,mode,page,only='',ref='')=>'<hx-config section="'+key+'" label="'+esc(title)+'" mode="'+mode+'" page="'+page+'"'+(only?' only="'+only+'"':'')+(ref?' ref="'+ref+'"':'')+'></hx-config>'
const cards=[]
const owner={},labels=Object.fromEntries(standalone.map(([key,,label])=>[key,label]))
Object.assign(labels,{contacts:'联系方式',contactGroups:'客服分组',footerContacts:'联系与二维码',footerServices:'服务优势',
 homeSolutions:'首页推荐',authCommon:'通用帮助',authLogin:'登录',authRegist:'注册',authForget:'找回密码',authOauth:'账号关联',
 domainIntro:'域名介绍',domainCatalog:'域名选购'})
const areas={}
for(const [primary,keys] of Object.entries(bundles)){
 areas[primary]=keys.map(key=>{
   assert.ok(!owner[key]&&labels[key],key)
   owner[key]=primary
   return {key,label:labels[key]}
 })
}
const targets=Object.fromEntries(standalone.map(([key,file])=>[key,file+'_new.htm']))
Object.assign(targets,{authCommon:'group_new.htm'})
for(const [key,primary] of Object.entries(owner))landing[key]=targets[primary]+'?area='+key
function redirect(destination){
 return '<div id="content"><a href="'+destination+'">进入设置</a></div>\n<script>(function(){var next=new URL('+JSON.stringify(destination)+',location.href);var q=new URLSearchParams(location.search);["language","source","entry"].forEach(function(k){if(q.has(k))next.searchParams.set(k,q.get(k))});location.replace(next.href)})();</script>\n'
}
for(const [key,file,title,category,icon,description,only] of standalone){
 const slug=file+'_new'
 if(owner[key]&&owner[key]!==key){
   write(slug+'.html',redirect(landing[key]))
   continue
 }
 const [name,summary]=titles[key]||[title,description]
 if(!landing[key])landing[key]=slug+'.htm'
 cards.push([file,name,summary,slug+'.htm',category==='industry'?'content':category,icon])
 write(slug+'.html',[
   css('assets/arco/admin.css'),css('css/admin_ui_new.css'),formStyle,
   '<div id="content" data-huixin-admin data-hx-standalone="'+slug+'" v-cloak>',
   '  <ha-content>'+config(key,name,'standalone',file,only)+'</ha-content>',
   '</div>',script('assets/arco/admin.js'),script('api/api_new.js'),formScripts(key),''
 ].join('\n'))
}
const cssSource=staged('css/site_content_new.css').replace(/\.hx-layout\{[^}]+\}\.hx-layout aside[\s\S]*?(?=\.hx-panel\{)/,'')
    .replace(',.hx-layout aside{','{').replace('.hx-fieldset .hx-meta{display:flex;gap:8px;align-items:center;flex-wrap:wrap}','').replace(/@media\(max-width:1000px\)[\s\S]+$/,'')
write('css/site_content_new.css',cssSource+'\n'+src('help.css')+src('page-form.css'))
write('js/hx_help.js',src('help.js'))
write('js/site_content_new.js','window.HX_AREAS='+JSON.stringify(areas)+';\n'+src('field-help.js')+'\n'+src('contact-places.js')+'\n'+src('page-form.js'))
write('js/legacy_help.js',src('legacy-help.js'))
write('js/site_imports.js',src('../legacy-contacts.js'))
const additional={
 '2':'<a class="hx-context-link" href="site_contacts_new.htm">管理联系资料与客服组 ↗</a>',
 '4':config('authCommon','各页面文案与帮助','modal','group'),
 '6':config('homeCard','手机素材与活动','modal','group','skipCampaign,mobile,product'),
 '8':config('siteBrand','深色标识','modal','group','headerDark,footerDark')+'<a class="hx-context-link" href="footer_nav_new.htm?area=footerContacts">页脚联系与二维码 ↗</a>'
}
Object.assign(landing,{siteNavigation:'head_new.htm',productIntro:'introduction_new.htm',homeCard:'group_new.htm?area=homeCard',siteBrand:'group_new.htm?area=siteBrand',company:'company_new.htm'})
cards.push(['login_defaults',...titles.authCommon,landing.authCommon,'website','template'])
const needsEditor=[...Object.keys(original),'group','company']
const extra=['head','friend','introduction','theme','seo','statistics','global_code']
for(const name of [...needsEditor,...extra]){
 const file=name+'_new.html',js='js/'+name+'_new.js'
 const saved=['statistics','global_code'].includes(name)
 const get=f=>fs.existsSync(p.join(__dirname,'original',f))?src('original/'+f):saved&&fs.existsSync(p.join(prior,f))?staged(f):base(f)
 let html=get(file),code=get(js)
 if(name==='group'||name==='theme')({html,code}=require('./member-theme.cjs')(name,html,code))
 const editor=needsEditor.includes(name)
 if(editor){
    if(code.includes('components: {'))code=code.replace('components: {','components: { HxConfig: window.HXConfig,')
    else code=code.replace(/(window\.HuixinAdmin\.mount\(\w+, \{)/,'$1\n            components: { HxConfig: window.HXConfig },')
    assert.ok(code.includes('HxConfig: window.HXConfig'),name+' has no component registration')
    if(name==='group'){
      html=html.replace(/(<ha-tab-panel key="(\d+)"[^>]*>\s*<div class="tab-content">)/g,(all,_,tab)=>all+(additional[tab]?'\n              <div class="hx-native-options">'+additional[tab]+'</div>':''))
      const tabs=Object.fromEntries(bundles.authCommon.map(key=>[key,'4']))
      Object.assign(tabs,{homeCard:'6',siteBrand:'8'})
      code=code.replace("activeTab: '1',","activeTab: ("+JSON.stringify(tabs)+")[new URLSearchParams(location.search).get('area')] || '1',")
      html='<script>if(new URLSearchParams(location.search).get("area")==="footerContacts")location.replace("footer_nav_new.htm"+location.search)</script>\n'+html
    }else if(name==='company'){
      html=html.replace('</ha-tabs>','  <ha-tab-panel :key="4" title="页面展示与咨询">'+config('company','页面内容','inline','company','titleMode,title,intro,banner,mobileBanner,customCulture,cultureTitle,cultureIntro,culture,hideFeedback,feedbackTitle,feedbackIntro,feedbackLabel,contacts,offices,customFaq,faq')+'</ha-tab-panel>\n      </ha-tabs>')
    }else{
      const [key,title,only]=original[name]
      if(!landing[key])landing[key]=name+'_new.htm'
      const button=config(key,title,'modal',name,only,'hxPage')
      if(html.includes('<div class="page-actions">'))html=html.replace('<div class="page-actions">','<div class="page-actions">\n          '+button)
      else html=html.replace('</ha-home-back>','</ha-home-back>'+button)
      assert.ok(html.includes('ref="hxPage"'),name)
    }
 }
 if(editor||['head','friend','introduction','theme','seo'].includes(name))write(js,code)
 const anchor='<script src="'+url+js
 const start=html.indexOf(anchor)
 assert.ok(start>=0,name+' missing page JS')
 const end=html.indexOf('</script>',start)+9
 html=formStyle+'\n'+html.slice(0,start)+(editor?formScripts(name):script('js/hx_help.js'))+'\n'+script(js,name==='seo'?'controls-1220-1':revision)+'\n<script src="'+url+'js/legacy_help.js?v='+revision+'" data-page="'+name+'"></script>'+html.slice(end)
 write(file,html)
}

// Retired page links must not expose obsolete editors. The system manages articles.
for(const file of ['home_news','catalog','ssl_catalog','product_guide','cart_guide','checkout_guide'])
 write(file+'_new.html',redirect('index.htm'))
for(const file of ['news_new.html','news_editor_new.html','js/news_new.js'])write(file,base(file))
for(const file of fs.readdirSync(p.join(__dirname,'../schema')).filter(f=>f.endsWith('.json')))
 write('../../logic/site-content/'+file,src('../schema/'+file))
assert.equal(Object.keys(landing).length,38)
const categories=[['all','全部模块'],['website','网站管理'],['home','首页运营'],['content','内容管理'],['marketing','营销推广'],['member','会员中心'],['system','系统工具']]
const index=base('js/index_new.js').replace(/var CATEGORIES = \[[\s\S]*?\];/,'var CATEGORIES = '+JSON.stringify(categories.map(([id,name])=>({id,name})),null,4)+';')
    .replace('var MODULES = [','var MODULES = [\n'+cards.map(x=>'    moduleItem('+x.map(value=>JSON.stringify(value)).join(', ')+'),').join('\n'))
    .replace(/(moduleItem\("(?:banner|block|shop|cloud-app|cooperate|map)"[^\n]*?)"website"/g,'$1"home"')
    .replace(/(moduleItem\("(?:friend|theme|lateral)"[^\n]*?)"content"/g,'$1"website"')
    .replace(/(moduleItem\("(?:introduction|company)"[^\n]*?)"marketing"/g,'$1"content"')
    .replace('管理网站模板风格与主题配置，快速切换展示方案。','切换会员中心主题，调整首页、导航和页脚样式。')
    .replace('管理网站全局配置信息，包括 Logo、公司信息和基础参数。','设置站点信息、备案、品牌素材和底部推广卡。')
    .replace('管理网站头部导航的所有配置，支持添加、编辑、排序与删除导航项。','维护菜单、下拉分组及链接，拖动调整顺序。')
    .replace('"轮播图banner"','"轮播图管理"').replace('管理首页云市场模块数据与展示配置。','维护应用、教程、演示和可购买分类。')
write('js/index_new.js',index+'\n'+src('dashboard.js'))
write('css/hx_dashboard.css',src('dashboard.css'))
write('index_new.html',css('css/hx_dashboard.css')+'\n'+base('index_new.html')
    .replace('<article v-for="(item, index) in group.items"', '<a :href="item.href" :aria-label="item.name" v-for="(item, index) in group.items"')
    .replace('</article>', '</a>')
    .replace('<a class="hy-card-action" :href="item.href">管理</a>', '')
    .replace('<a class="hy-card-action" :href="item.href">立即前往', '<span class="hy-card-action" style="grid-column:1/-1">进入管理')
    .replace('href="#hy-icon-chevron-right"></use></svg></a>', 'href="#hy-icon-chevron-right"></use></svg></span>')
    .replace('class="hy-module-card" :style="{', 'class="hy-module-card" :style="{ textDecoration: \'none\', cursor: \'pointer\',')
    .replace(/js\/index_new\.js\?v=[^"]+/, 'js/index_new.js?v='+revision))
write('site_content_new.html','<div id="content"><a href="index.htm">返回控制器首页</a></div>\n<script>(function(){var destinations='+JSON.stringify(landing)+';var key=new URLSearchParams(location.search).get("section");location.replace(Object.prototype.hasOwnProperty.call(destinations,key)?destinations[key]:"index.htm")})();</script>\n')
console.log('Built '+cards.length+' dashboard entries plus original cards. '+Object.keys(landing).length+' routes mapped.')
