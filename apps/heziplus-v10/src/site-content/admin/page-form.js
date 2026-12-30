(function () {
  'use strict';
  var api = '/huixin/siteContent';
  var pages = {
    '官网首页':'/', '公司介绍':'/company.html', '荣誉资质':'/company.html#certificates',
    '服务保障':'/guarantee.html', '代理合作':'/agent.html', '推广合作':'/cpsExtension.html',
    '选型指南':'/cloudGuide.html', '商品目录':'/goodsList.html', '域名注册':'/domain.html',
    '网站建设':'/website.html', '游戏云':'/gamePlan.html', '移动云':'/mobile.html',
    '电商云':'/ecommerce.html', '金融云':'/finance.html', '宝塔面板':'/bt.html',
    '新闻与公告':'/new_Smell.html', '帮助文档':'/document.html', '登录':'/clientarea.html?view=login',
    '注册':'/clientarea.html?view=regist', '找回密码':'/clientarea.html?view=forget'
  };
  var preview = {company:'company',productIntro:'',agent:'agent',cps:'cpsExtension',
    bt:'bt',cloudGuide:'cloudGuide',document:'document',guarantee:'guarantee',domain:'domain',
    solutionWebsite:'website',solutionGamePlan:'gamePlan',solutionFinance:'finance',solutionMobile:'mobile',solutionEcommerce:'ecommerce'};
  var copy = function(v) { return JSON.parse(JSON.stringify(v)); };
  var uid = function() { return 'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,10); };
  var rowName = function(row) { return row.title || row.name || row.heading || row.label || row.value || row.url || row.file || row.text || row.suffix || row.date || row.from || row.question || row.industry || row.product || row.path || row.contact || row.id; };
  var choices = Object.keys(pages).map(k => ({label:k,value:pages[k]}));
  function canShow(f,obj) { return !f.hidden && (!f.when || Object.keys(f.when).every(k => f.when[k].includes(obj[k]))); }
  function validUrl(v,image) {
    if (!v) return true;
    return !/[\x00-\x1f\x7f<>\\]/.test(v) && (/^(?:https?:\/\/[^/\s]+|\/(?!\/)|[\w.-]+\.html?(?:[?#]|$))/i.test(v) || !image && /^(?:mailto:|tel:|[?#])/i.test(v));
  }
  function validate(fields, obj) {
    for (const f of fields) {
      const value=obj[f.key];
      if (!canShow(f,obj)) continue;
      if (f.required && (value == null || String(value).trim()==='')) throw Error('请填写'+f.label);
      if (f.type==='list') (value||[]).forEach((item,i)=>{
        try { validate(f.fields,item); } catch(e) { throw Error(f.label+'第 '+(i+1)+' 条 · '+e.message); }
      });
      if (['url','image','article'].includes(f.type) && !validUrl(value,f.type==='image')) throw Error(f.label+'请填写有效的站内路径或网页地址');
    }
    if (obj.maintenanceStart && obj.maintenanceEnd && obj.maintenanceStart >= obj.maintenanceEnd) throw Error('预计恢复时间应晚于维护开始时间');
    if (obj.startAt && obj.endAt && obj.startAt >= obj.endAt) throw Error('结束时间需晚于开始时间');
  }
  function prepare(fields,obj,renew) {
    for (const f of fields) {
      if (f.type!=='list' || !Array.isArray(obj[f.key])) continue;
      obj[f.key].forEach(item => {
        if (!item.id || renew) item.id=uid();
        else item.id=String(item.id);
        if (item.enabled == null) item.enabled=true;
        prepare(f.fields,item,renew);
      });
    }
    return obj;
  }
  const publicRows = async path => {
    const res=await fetch('/console/v1/'+path,{credentials:'same-origin'});
    if(!res.ok) throw Error('公开资料暂不可用');
    const p=await res.json();
    if(p.status && Number(p.status)!==200) throw Error('无法读取公开资料');
    const rows=p.data?.list || p.data;
    if(!Array.isArray(rows)) throw Error('未找到可用资料');
    return rows;
  };
  const asOption=(v,l)=>({value:String(v),label:String(l || v).replace(/<[^>]+>/g,'')});
  async function queryRows(type,term) {
    if(type==='mapNode'){
      const r=await Axios.get('/huixin/getMap',{params:{sort:'desc'}});
      return (r.data?.data?.list||[]).map(x=>asOption(x.id,x.title));
    }
    if(type==='introduction') {
      const r=await Axios.get('/huixin/getIntroduction',{params:{limit:500,page:1}});
      return (r.data?.data?.list||[]).map(x=>asOption(x.file,x.title+' · '+x.file));
    }
    if(type==='suffix') return (await publicRows('idcsmart_domain/domain_suffix')).map(x=>asOption(x.suffix,x.suffix));
    if(type==='article') {
      const sets=await Promise.all(['news','announcement','help'].map(async (source,i)=>{
        const rows=await publicRows(source+'?limit=50&page=1&keywords='+encodeURIComponent(term)).catch(()=>[]);
        const articles=source==='help'?rows.flatMap(x=>Array.isArray(x.helps)?x.helps:[x]):rows;
        return articles.filter(x=>x.id).map(x=>asOption('/'+source+'/'+x.id+'.html',['新闻','公告','帮助'][i]+' · '+(x.title||x.name)));
      }));
      return sets.flat();
    }
    if(type==='product') return (await publicRows('product?limit=100&page=1&keywords='+encodeURIComponent(term))).map(x=>asOption(x.id,x.name+' · '+x.id));
    if(type==='category') {
      const groups=await publicRows('product/group/first');
      const entries=[];
      for(const first of groups) {
        const second=await publicRows('product/group/second?id='+encodeURIComponent(first.id));
        for(const x of second)entries.push({...asOption(x.id,first.name+' / '+x.name),parent:String(first.id)});
      }
      return entries;
    }
    return [];
  }

  const ContentFields = {
    name:'ContentFields',
    props:['fields','model','editor','level','path'],
    directives:{hxHelp:window.HXHelp.directive},
    data(){return {filter:{},modal:false,editing:null,draft:null,working:null,problem:'',sources:{},loadState:{},lookup:{},choices,
      columns:[{colKey:'drag',title:'排序',width:55},{colKey:'name',title:'内容',minWidth:155},{colKey:'enabled',title:'状态',width:128},{colKey:'actions',title:'操作',width:219}],
      uploadUrl:'/'+location.pathname.split('/').filter(Boolean)[0]+'/v1/huixin/upload',
      headers:{ Authorization:'Bearer '+(localStorage.getItem('backJwt')||'') }}},
    computed:{
      tableColumns(){
        if(this.level||!this.editor.directory)return this.columns;
        const result=this.columns.slice();
        result.splice(2,0,{colKey:'place',title:'显示位置',minWidth:212});
        return result;
      }
    },
    methods:{
      canShow, rowName, validUrl,
      info(f){
        const help=window.HX_FIELD_HELP||{};
        const key=this.path+'.'+f.key;
        const type={switch:'开启后在对应位置生效。关闭可临时撤下，已填资料保留。',list:'添加后可以编辑、排序或临时停用。修改完成后保存。',image:'上传图片或填写可访问的图片地址，保存后在对应位置显示。',url:'选站内页面或填写完整链接，建议先检查跳转。',product:'查询商品名称并选择在售商品，售价以商品系统为准。',category:'从目录选择二级分类，系统会同时记录所属一级分类。',ref:'从已保存的资料中选用一条，原资料修改后会同步。',refs:'可以选择多条现有资料，停用的记录不会显示。',datetime:'以北京时间为准。留空表示不限制该时间。'};
        return {label:f.label,text:help[key]||f.hint||help[f.key]||type[f.type]||('在当前页面显示'+f.label+'，编辑后请保存。')};
      },
      rows(f){const q=(this.filter[f.key]||'').trim().toLowerCase();return (this.model[f.key]||[]).filter(x=>!q || JSON.stringify(x).toLowerCase().includes(q));},
      async loadOptions(f,reload) {
        if(this.loadState[f.key]==='读取中…'||!reload&&this.sources[f.key])return;
        this.loadState[f.key]='读取中…';
        try {
          const list=await queryRows(f.type,this.lookup[f.key]||'');
          this.sources[f.key]=list;
          this.loadState[f.key]=list.length?'':'未匹配到资料，可在原管理入口核对后填写。';
        }catch(e){this.loadState[f.key]='未能读取列表，请重试或填写已核实的值。';}
      },
      pick(f,value) {
        this.model[f.key]=value;
        if(f.type==='category'){
          const chosen=this.options(f).find(row=>row.value===String(value));
          this.model[f.key+'Parent']=chosen?.parent||'';
        }
      },
      options(f) {
        if(f.type==='select')return f.options;
        if(!f.source)return this.sources[f.key]||[];
        const [section,list]=f.source.split('.');
        const rows=section===this.editor.selected?this.editor.model[list]:this.editor.records[section]?.content?.[list];
        return (rows||[]).filter(x=>x.id!==this.model.id).map(x=>asOption(x.id,rowName(x)+(x.issue?'（'+x.issue+'）':x.enabled===false?'（已停用）':'')));
      },
      async toggle(f,row,value) {
        if(!this.editor.canEdit)return;
        const was=row.enabled;
        const auto=!this.level && !this.editor.dirty;
        const used=this.editor.usages(row.id);
        if(!value && used.length && !await this.editor.ask('停用“'+rowName(row)+'”？','以下位置将不再使用这条资料。'+used.join('、'),'确认停用'))return;
        row.enabled=!!value;
        if(auto && !(await this.editor.save()))row.enabled=was;
      },
      edit(f,row,duplicate) {
        this.working=f;
        this.editing=duplicate?null:row;
        this.draft=row?copy(row):{id:uid(),enabled:true};
        if(duplicate){this.draft.id=uid();this.draft.enabled=false;prepare(f.fields,this.draft,true);}
        this.problem='';this.modal=true;
      },
      commit(){
        const f=this.working;
        try{validate(f.fields,this.draft);}catch(e){this.problem=e.message;return;}
        if(this.path==='siteSidebar' && f.key==='items'){
          if(this.draft.kind==='group'&&!this.draft.group){this.problem='请选择客服组。';return;}
          if(this.draft.kind==='contacts'&&!this.draft.members?.length){this.problem='请选择联系方式。';return;}
          if(this.draft.kind==='group')delete this.draft.members;
          else delete this.draft.group;
        }
        if(this.path==='contacts' && f.key==='items'){
          for(const field of f.fields)if(field.when&&!canShow(field,this.draft))delete this.draft[field.key];
          if(this.draft.enabled!==false&&!this.draft.value&&!this.draft.image&&!this.draft.url){
            this.problem='请填写可用号码、账号、二维码或联系地址。';return;
          }
        }
        const list=this.model[f.key]||(this.model[f.key]=[]);
        if(this.editing)list.splice(list.indexOf(this.editing),1,this.draft);
        else list.push(this.draft);
        this.modal=false;
      },
      async remove(f,row){
        const used=this.editor.usages(row.id);
        if(used.length){this.$message.warning('请先在以下位置替换引用：'+used.join('、'));return;}
        if(!await this.editor.ask('删除“'+rowName(row)+'”？','保存设置后生效。若只想暂时撤下，可关闭该条目的开关。','确认删除',true))return;
        this.model[f.key]=this.model[f.key].filter(x=>x.id!==row.id);
      },
      move(f,row,offset){
        const arr=this.model[f.key],i=arr.indexOf(row),to=i+offset;
        if(i>=0&&to>=0&&to<arr.length)arr.splice(to,0,arr.splice(i,1)[0]);
      },
      uploaded(f,e){
        const response=e?.file?.response||e?.response;
        const url=response?.data?.url||response?.url;
        if(url&&validUrl(url,true))this.model[f.key]=url;
        else this.$message.error('上传没有返回可用的图片地址');
      }
    },
    template: `<div class="hx-fieldset">
  <template v-for="f in fields" :key="f.key">
    <div v-if="canShow(f,model)" class="hx-field" :class="{'hx-full':['list','textarea','image','url','article','product'].includes(f.type)}">
      <label v-hx-help="info(f)" :for="'hx-'+level+'-'+f.key">{{f.label}} <b v-if="f.required">*</b></label>
      <template v-if="f.type==='list'">
        <p v-if="path==='authRegist' && f.key==='fieldHelp'" class="hx-note">例如，给已有的“公司名称”加一句“请填写营业执照上的全称”。提示显示在输入框下方，不会新增字段或改变必填规则。</p>
        <div class="hx-line hx-tools">
          <ha-input v-model="filter[f.key]" placeholder="搜索列表" clearable style="width:180px"></ha-input>
          <span class="hx-note">{{ (model[f.key] || []).filter(x=>x.enabled!==false).length }} 条启用，共 {{(model[f.key]||[]).length}} 条</span>
          <span class="hx-grow"></span>
          <ha-button theme="primary" variant="outline" @click="edit(f,null,false)">添加{{f.label}}</ha-button>
        </div>
        <div class="hx-list">
          <ha-table :columns="tableColumns" :data="rows(f)" :drag-sort="filter[f.key] ? '' : 'row-handler'" @drag-sort="model[f.key]=$event.newData">
            <template #name="{row}"><div class="hx-cell">
              <img class="hx-mini" v-if="row.image && validUrl(row.image,true)" :src="row.image" alt="">
              <div><strong>{{f.key==='placements'&&!row.title ? (editor.records.contacts?.content?.items?.find(x=>x.id===row.contact)?.title||'请选择联系方式') : rowName(row)}}</strong><small class="hx-note">{{row.department||row.description||row.notes||row.url||row.summary||row.value||row.endAt}}</small>
                <small v-if="editor.usages(row.id).length" class="hx-note">使用位置 · {{editor.usages(row.id).join('、')}}</small>
              </div>
            </div></template>
            <template #place="{row}">
              <div class="hx-places">
                <span>{{editor.placeStatus(row)}}</span>
                <div>
                  <ha-button v-if="editor.selected==='contacts'" theme="primary" variant="text" size="small" @click="editor.visitPlace('footerContacts',row)">设置页脚</ha-button>
                  <ha-button theme="primary" variant="text" size="small" @click="editor.visitPlace('siteSidebar',row)">设置浮窗</ha-button>
                </div>
              </div>
            </template>
            <template #enabled="{row}"><div class="hx-meta hx-row-state">
              <ha-switch :aria-label="rowName(row)+'显示状态'" :value="row.enabled!==false" @change="toggle(f,row,$event)"></ha-switch><small>{{row.enabled!==false?'启用':'关闭'}}</small>
            </div></template>
            <template #actions="{row}">
              <ha-button theme="primary" variant="text" @click="edit(f,row,false)">编辑</ha-button>
              <ha-button theme="primary" variant="text" @click="edit(f,row,true)">复制</ha-button>
              <ha-button theme="default" variant="text" @click="move(f,row,-1)" :disabled="model[f.key][0]===row" aria-label="上移">↑</ha-button>
              <ha-button theme="default" variant="text" @click="move(f,row,1)" :disabled="model[f.key][model[f.key].length-1]===row" aria-label="下移">↓</ha-button>
              <ha-button theme="danger" variant="text" @click="remove(f,row)">删除</ha-button>
            </template>
          </ha-table>
        </div>
      </template>
      <div v-else-if="f.type==='switch'" class="hx-meta">
        <ha-switch :value="!!model[f.key]" @change="model[f.key]=$event"></ha-switch>{{model[f.key]?'已开启':'已关闭'}}
      </div>
      <ha-select v-else-if="['select','ref','refs'].includes(f.type)" :model-value="model[f.key]" :multiple="f.type==='refs'" :allow-clear="true" filterable placeholder="请选择" @change="model[f.key]=$event">
        <ha-option v-for="opt in options(f)" :key="opt.value" :value="opt.value" :label="opt.label">{{opt.label}}</ha-option>
      </ha-select>
      <ha-textarea v-else-if="f.type==='textarea'" v-model="model[f.key]" :autosize="{minRows:3,maxRows:10}"></ha-textarea>
      <input v-else-if="['date','time','datetime','number'].includes(f.type)" class="hx-time" :id="'hx-'+level+'-'+f.key" :type="f.type==='datetime'?'datetime-local':f.type" v-model="model[f.key]" :min="f.min" :max="f.max">
      <div v-else-if="f.type==='image'" class="hx-inline">
        <a v-if="model[f.key]&&validUrl(model[f.key],true)" :href="model[f.key]" target="_blank" rel="noopener"><img :src="model[f.key]" :alt="f.label"></a>
        <ha-input v-model="model[f.key]" placeholder="上传或填写图片地址" clearable></ha-input>
        <ha-upload name="file" theme="custom" :action="uploadUrl" :headers="headers" :accept="f.key==='img' && ['hero','campaigns','homeCard'].includes(editor.selected)?'image/*,video/*':'image/*'" @success="uploaded(f,$event)" @fail="$message.error('上传失败，请重试')">
          <ha-button variant="outline" theme="primary">上传图片</ha-button>
        </ha-upload>
      </div>
      <div v-else-if="f.type==='url'" class="hx-inline">
        <ha-select filterable :model-value="choices.some(x=>x.value===model[f.key])?model[f.key]:undefined" placeholder="选择站内页面" @change="model[f.key]=$event">
          <ha-option v-for="opt in choices" :key="opt.value" :value="opt.value" :label="opt.label">{{opt.label}}</ha-option>
        </ha-select>
        <ha-input v-model="model[f.key]" placeholder="或填写指定地址" clearable></ha-input>
        <a v-if="model[f.key]&&validUrl(model[f.key])" :href="model[f.key]" rel="noopener" target="_blank">检查链接 ↗</a>
      </div>
      <template v-else-if="['product','category','article','introduction','suffix','mapNode'].includes(f.type)">
        <div class="hx-inline">
          <ha-input v-if="['product','article'].includes(f.type)" v-model="lookup[f.key]" placeholder="输入名称后查询" @keyup.enter="loadOptions(f,true)"></ha-input>
          <ha-button theme="default" @click="loadOptions(f,true)">查询</ha-button>
          <ha-select filterable allow-clear allow-create :model-value="model[f.key]" placeholder="从现有资料选择" @popup-visible-change="$event&&loadOptions(f,false)" @change="pick(f,$event)">
            <ha-option v-for="opt in options(f)" :key="opt.value" :value="opt.value" :label="opt.label">{{opt.label}}</ha-option>
          </ha-select>
        </div>
        <small v-if="loadState[f.key]" class="hx-note">{{loadState[f.key]}}</small>
      </template>
      <ha-input v-else :id="'hx-'+level+'-'+f.key" v-model="model[f.key]" clearable :placeholder="f.placeholder||'请输入'+f.label"></ha-input>
      <small v-if="f.source&&!options(f).length" class="hx-note">请先保存{{editor.definition(f.source.split('.')[0])?.label}}资料</small>
    </div>
  </template>
  <ha-dialog v-if="modal" v-model:visible="modal" :header="(editing?'编辑':'添加')+working.label" width="min(850px,94vw)" :footer="false" :close-on-overlay-click="false">
    <div class="hx-record">
      <content-fields :fields="working.fields" :model="draft" :editor="editor" :level="level+1" :path="path+'.'+working.key"></content-fields>
    </div>
    <div v-if="problem" class="hx-error" role="alert">{{problem}}</div>
    <div class="hx-actions"><ha-button theme="default" @click="modal=false">取消</ha-button><ha-button theme="primary" @click="commit">确认</ha-button></div>
  </ha-dialog>
</div>`
  };

  window.HXConfig={
      name:'HxConfig', mixins:[window.HXDisplay], components:{ContentFields},directives:{hxHelp:window.HXHelp.directive},
      props:{section:{type:String,required:true},page:String,label:String,only:String,mode:{type:String,default:'standalone'}},
      template:`<div class="hx-editor">
  <div v-if="mode==='standalone'" class="hx-toolbar">
    <ha-home-back></ha-home-back>
    <div class="hx-grow"><h1><span v-hx-help="pageInfo">{{caption}}</span></h1></div>
    <a v-if="siteUrl" :href="siteUrl" target="_blank" rel="noopener">查看前台 ↗</a>
  </div>
  <div v-if="mode==='modal' && !rowOnly" class="hx-local-button">
    <ha-button theme="default" variant="outline" @click="openForm">{{caption}}</ha-button><span v-hx-help="pageInfo"></span>
  </div>
  <component :is="mode==='modal'?'ha-dialog':'div'" v-if="mode!=='modal'||opened"
    v-bind="mode==='modal'?{visible:true,header:caption,width:'min(1000px,95vw)',footer:false,closeOnOverlayClick:false}:{}" @close="closeForm">
    <div class="hx-editor" :class="{'hx-popup':mode==='modal'}">
      <ha-tabs v-if="areas.length" class="hx-section-tabs" :value="selected" @change="chooseArea">
        <ha-tab-panel v-for="item in areas" :key="item.key" :title="item.label"></ha-tab-panel>
      </ha-tabs>
      <div v-if="error" class="hx-error" role="alert">{{error}} <ha-button theme="default" @click="reload">重新加载</ha-button></div>
      <ha-loading :loading="loading" text="读取当前页面…">
        <section v-if="active" :key="selected+'-'+lang" class="hx-panel">
          <div class="hx-line">
            <h2 v-if="mode==='inline'" class="hx-grow"><span v-hx-help="pageInfo">{{caption}}</span></h2>
            <ha-select :model-value="lang" @change="chooseLanguage" :disabled="loading || saving" style="width:124px">
              <ha-option value="zh-cn" label="简体中文"></ha-option><ha-option value="en-us" label="English"></ha-option><ha-option value="zh-tw" label="繁體中文"></ha-option>
            </ha-select>
            <span v-if="areas.length && mode==='modal'" v-hx-help="pageInfo"></span>
            <span class="hx-grow hx-note" :class="{'hx-pending':dirty}">{{dirty?'有未保存的修改':stamp}}</span>
            <ha-button v-if="lang!=='zh-cn'" :disabled="!canEdit" @click="useChinese">复制简体版到草稿</ha-button>
            <ha-button v-if="canImport" :disabled="!canEdit" theme="default" variant="outline" :loading="importing" @click="importOld">读取原有资料</ha-button>
            <a v-if="siteUrl && mode!=='standalone'" :href="siteUrl" target="_blank" rel="noopener">查看前台 ↗</a>
          </div>
          <div v-if="directory" class="hx-placement-guide">
            <div class="hx-grow"><strong>官网显示位置</strong>
              <p>{{selected==='contacts'?'启用后，在列表中选择页脚或侧边浮窗。只填写可公开的资料。':'客服组需绑定到侧边浮窗。先选择成员，再点组内的“设置浮窗”。'}}</p>
            </div>
            <ha-button v-if="selected==='contacts'" theme="primary" variant="outline" @click="visitPlace('footerContacts')">页脚与二维码</ha-button>
            <ha-button theme="primary" variant="outline" @click="visitPlace('siteSidebar')">侧边浮窗</ha-button>
          </div>
          <div v-if="selection" class="hx-placement-guide">
            <div class="hx-grow"><strong>{{selection.title}} · {{showHere}}</strong>
              <p v-if="selection.issue">{{selection.issue}}，请先返回资料列表调整后再使用。</p>
              <p v-else-if="existingPlace && existingPlace.enabled!==false && model.custom">{{dirty?'已加入草稿，保存设置后生效。':'已关联，可在下方编辑展示终端和顺序。'}}</p>
              <p v-else>检查下方已有内容，确认后保存设置。</p>
            </div>
            <ha-button v-if="!selection.issue && (!existingPlace || existingPlace.enabled===false || !model.custom)" theme="primary" :disabled="!canEdit" @click="addPlacement">
              {{existingPlace?'启用此位置':'加入'+showHere}}
            </ha-button>
          </div>
          <p v-if="!editable" class="hx-help">当前账号仅可查看</p>
          <p v-if="lang!=='zh-cn'&&!record.revision" class="hx-help">尚未翻译，使用该语言的模板默认内容。</p>
          <p v-for="summary in campaignSummary" :key="summary" class="hx-help">{{summary}}</p>
          <ha-tabs v-if="tabs.length>1" :value="tab" @change="tab=$event">
            <ha-tab-panel v-for="t in tabs" :key="t.id" :title="t.title"></ha-tab-panel>
          </ha-tabs>
          <fieldset class="hx-fields" :disabled="!canEdit" :inert="!canEdit || null">
            <content-fields :key="tab+'-'+renderId" :fields="currentFields" :model="model" :editor="editor()" :level="0" :path="selected"></content-fields>
          </fieldset>
          <div class="hx-actions">
            <ha-button theme="default" variant="text" @click="restoreDefaults" :disabled="!canEdit">恢复默认</ha-button>
            <div class="hx-grow"></div>
            <ha-button v-if="mode==='modal'" theme="default" @click="closeForm">关闭</ha-button>
            <ha-button theme="default" :disabled="!dirty || !canEdit" @click="revert">撤销修改</ha-button>
            <ha-button theme="primary" :disabled="!dirty || !canEdit" :loading="saving" @click="save()">保存设置</ha-button>
          </div>
        </section>
      </ha-loading>
    </div>
  </component>
  <ha-dialog v-if="ruleDraft" :visible="true" :header="ruleName" width="min(780px,94vw)" :footer="false" :close-on-overlay-click="false" @close="ruleDraft=null">
    <div class="hx-editor hx-record">
      <content-fields :fields="rules.fields" :model="ruleDraft" :editor="editor()" :level="1" :path="selected+'.'+ruleNameKey"></content-fields>
      <div v-if="error" class="hx-error" role="alert">{{error}}</div>
    </div>
    <div class="hx-actions">
      <ha-button theme="default" @click="ruleDraft=null">取消</ha-button>
      <ha-button theme="primary" :loading="saving" @click="saveRule(ruleDraft)">保存展示设置</ha-button>
    </div>
  </ha-dialog>
  <ha-dialog v-if="question" :visible="true" :header="question.title" width="min(430px,92vw)"
    theme="warning" :confirm-btn="question.action" cancel-btn="取消" :close-on-overlay-click="false"
    :ok-button-props="{status:question.danger?'danger':'normal'}" @confirm="answer(true)" @close="answer(false)">
    <div class="hx-confirm-message">{{question.message}}</div>
  </ha-dialog>
  <ha-dialog :visible="!!pending" header="有未保存的修改" :footer="false" @close="pending=null">
    <div class="hx-actions"><ha-button theme="default" @click="pending=null">继续编辑</ha-button>
      <ha-button theme="default" @click="revert();completeChange()">放弃修改</ha-button>
      <ha-button theme="primary" :loading="saving" @click="save(true)">保存并继续</ha-button></div>
  </ha-dialog>
</div>`,
      data(){return {
        sections:[],records:{},otherUsages:{},selected:this.section,opened:false,ruleDraft:null,ruleName:'',
        tab:'base',model:{},lang:'zh-cn',pending:null,question:null,loading:false,saving:false,editable:false,
        error:'',importing:false,renderId:0
      }},
      computed:{
        areas(){return window.HX_AREAS?.[this.section]||[];},
        rowOnly(){return this.page==='banner'||this.page==='block';},
        active(){return this.definition(this.selected);},
        caption(){return this.label||this.active?.label||'页面设置';},
        pageInfo(){
          const local={
            banner:'在原列表开关单张轮播。点行内「展示设置」可加手机图、按钮和展示时间。',
            block:'控制整块快捷入口的显示。每行可以单独启停，第二种风格最多显示前五项。',
            cloud_app:'修改栏目标题和副标题。每个应用的教程和演示在原列表维护。',
            cooperate:'在原列表切换合作状态。每行可设置合作类型、深色标识和展示期限。'
          };
          return {label:this.areas.find(item=>item.key===this.selected)?.label||this.caption,text:local[this.page]||window.HX_PAGE_HELP?.[this.selected]||this.active?.hint||'保存后在前台查看本页效果。'};
        },
        fields(){
          const limited={footerServices:'custom,items',authCommon:'helpLabel,helpUrl,contacts,phoneHelp,emailHelp'};
          const keys=(limited[this.selected]||this.only||'').split(',').filter(Boolean);
          const visible=(this.active?.fields||[]).filter(f=>!f.hidden && (!keys.length||keys.includes(f.key)));
          if(this.selected!=='siteSidebar')return visible;
          return visible.map(list=>list.key!=='items'?list:{...list,fields:list.fields
            .filter(f=>['title','image','kind','members','group','device'].includes(f.key))
            .map(f=>f.key==='kind'?{...f,label:'客服来源',options:f.options.filter(o=>['contacts','group'].includes(o.value))}:f)});

        },
        ruleNameKey(){return ({banner:'bannerRules',block:'quickRules',cloud_app:'appRules',cooperate:'partnerRules'})[this.page];},
        rules(){return this.active?.fields.find(f=>f.key===this.ruleNameKey);},
        canEdit(){return this.editable&&!this.loading&&!this.saving&&!this.importing;},
        canImport(){return !this.ruleNameKey && !!window.HX_IMPORTERS?.[this.active?.importFrom];},
        record(){
          const saved=this.records[this.selected]||{content:{},revision:0};
          return {...saved,content:this.sidebarDraft(saved.content)};
        },
        dirty(){return !!this.active && JSON.stringify(this.model)!==JSON.stringify(this.record.content);},
        stamp(){return this.record.updated?'上次保存 '+new Date(this.record.updated*1000).toLocaleString():'使用模板默认';},
        compactFields(){return ['siteFooter','footerContacts','footerServices'].includes(this.selected);},
        tabs(){
          const fields=this.fields;
          const result=fields.filter(f=>f.type==='list').map(f=>({id:f.key,title:f.label}));
          if(!this.compactFields&&fields.some(f=>f.type!=='list'))result.unshift({id:'base',title:'基本设置'});
          return result;
        },
        currentFields(){
          return this.fields.filter(f=>f.type==='list'?f.key===this.tab:this.compactFields||this.tab==='base');
        },
        siteUrl(){
          if(this.selected==='authOauth')return '';
          if(this.selected.startsWith('auth'))return '/clientarea.html?view='+({authRegist:'regist',authForget:'forget'}[this.selected]||'login');
          if(this.selected==='productIntro')return '';
          if(this.selected==='domainCatalog')return '/goodsList.html';
          if(this.selected==='domainIntro')return '/domain.html';
          return preview[this.selected]?'/'+preview[this.selected]+'.html':'/';
        },
        campaignSummary(){
          if(this.selected!=='campaigns')return [];
          const now=Date.now();
          const visible=(this.model.items||[]).filter(x=>x.enabled!==false &&
            (!x.startAt||Date.parse(x.startAt+':00+08:00')<=now) &&
            (!x.endAt||Date.parse(x.endAt+':00+08:00')>now))
            .sort((a,b)=>(+b.priority||0)-(+a.priority||0));
          return ['desktop','mobile'].map(device=>{
            const items=visible.filter(x=>!x.device||x.device==='all'||x.device===device);
            const banners=items.filter(x=>x.banner&&(x.img||device==='mobile'&&x.mobile));
            const quick=items.filter(x=>x.quick&&(x.url||x.product));
            const card=items.find(x=>x.card&&(x.url||x.product));
            return (device==='mobile'?'手机':'电脑')+' · 轮播 '+(banners.map(rowName).join('、')||'无')+
              ' · 快捷 '+quick.length+' 项 · 推广卡 '+(card?rowName(card):'常驻内容');
          });
        },
        references(){
          const found=new Map(Object.entries(this.otherUsages).map(([id,names])=>[id,new Set(names)]));
          const visit=(fields,obj,section)=>{
            for(const f of fields){
              if(f.type==='list')for(const row of obj[f.key]||[])visit(f.fields,row,section);
              if(f.type==='ref'||f.type==='refs')for(const id of [].concat(obj[f.key]||[])){
                if(!found.has(id))found.set(id,new Set());
                found.get(id).add(section.label+' / '+f.label);
              }
            }
          };
          for(const s of this.sections)visit(s.fields,s.key===this.selected?this.model:this.records[s.key]?.content||{},s);
          return found;
        }
      },
      methods:{
        editor(){return this;},
        ask(title,message,action,danger=false){
          if(this.question)return Promise.resolve(false);
          window.HXHelp.close();
          return new Promise(resolve=>{this.question={title,message,action,danger,resolve};});
        },
        answer(accepted){
          const question=this.question;
          this.question=null;
          question?.resolve(accepted);
        },
        definition(key){return this.sections.find(item=>item.key===key);},
        usages(id){return Array.from(this.references.get(id)||[]);},
        openForm(){this.opened=true;if(!this.dirty&&!this.loading)this.load(this.lang);},
        closeForm(){this.dispatch(()=>{this.opened=false;});},
        mergeVisible(source) {
          const copyModel=copy(this.model);
          for(const f of this.fields){
            if(source[f.key]===undefined)delete copyModel[f.key];
            else copyModel[f.key]=copy(source[f.key]);
          }
          this.model=copyModel;
          this.renderId++;
        },
        ruleFor(row){
          const id=String(row.id);
          return (this.model[this.ruleNameKey]||[]).find(x=>x.id===id)||{id,enabled:true};
        },
        editRule(row){
          if(!this.canEdit||this.dirty)return;
          // 轮播标题可包含整段 HTML 和 CSS，弹窗沿用样式预览的轮播编号。
          const label=this.page==='banner'?'轮播图 #'+row.id:row.title||row.name||'第 '+row.id+' 项';
          this.ruleName=label+' · 展示设置';
          this.ruleDraft=copy(this.ruleFor(row));this.error='';
        },
        async saveRule(row){
          if(!this.canEdit||this.dirty)return;
          const key=this.ruleNameKey;
          const before=copy(this.model);
          const list=this.model[key]||(this.model[key]=[]);
          const i=list.findIndex(x=>x.id===row.id);
          if(i<0)list.push(copy(row));else list.splice(i,1,copy(row));
          if(!this.dirty || await this.save())this.ruleDraft=null;
          else this.model=before;
        },
        revert(){this.model=copy(this.record.content);this.error='';this.renderId++;},
        async restoreDefaults(){
          const inUse=this.fields.filter(f=>f.type==='list').flatMap(f=>this.model[f.key]||[]).flatMap(row=>this.usages(row.id));
          if(inUse.length)return this.$message.warning('先移除引用：'+[...new Set(inUse)].join('、'));
          if(await this.ask('恢复本栏目的默认设置？','仅清空当前语言下本栏目的自定义内容，保存后生效。原有资料会保留。','恢复默认',true))this.mergeVisible({});
        },
        async useChinese(){
          if(!this.canEdit || this.lang==='zh-cn')return;
          if(Object.keys(this.model).length && !await this.ask('复制简体版到草稿？','当前编辑内容将被简体版替换，保存前可以撤销。','复制到草稿'))return;
          this.importing=true;
          try{
            const result=(await Axios.get(api,{params:{lang:'zh-cn',section:this.selected}})).data;
            const saved=result.data?.records?.[this.selected]?.content;
            if(!saved || !Object.keys(saved).length)throw Error('请先保存本栏目的简体中文内容。');
            this.mergeVisible(this.sidebarDraft(saved));
            this.$message.success('已复制到草稿。请翻译文案并核对本语言的联系资料和引用。');
          }catch(e){this.$message.error(e.message||'无法读取原版本');}
          finally{this.importing=false;}
        },
        async importOld(){
          if(!this.canEdit)return;
          if(Object.keys(this.model).length&&!await this.ask('读取原有资料？','将用原有资料替换当前草稿，保存前可以撤销。','读取资料'))return;
          this.importing=true;
          try{
            const data=await window.HX_IMPORTERS[this.active.importFrom]();
            if(!data||!Object.keys(data).length)throw Error('未读取到可用资料');
            this.mergeVisible(prepare(this.fields,data,false));
            this.$message.success('已读取到编辑区，请核对公开范围并保存');
          }catch(e){this.$message.error(e.message || '读取失败，请重试');}
          finally{this.importing=false;}
        },
        dispatch(fn){if(this.saving||this.importing)return;if(this.dirty)this.pending=fn;else fn();},
        chooseArea(key){
          if(key===this.selected||this.loading||!this.areas.some(item=>item.key===key))return;
          this.dispatch(()=>{
            const url=new URL(location.href);
            url.searchParams.set('area',key);
            url.searchParams.delete('entry');url.searchParams.delete('source');
            history.replaceState(history.state,'',url);
            this.selection=null;
            this.sections=[];this.records={};this.model={};
            this.selected=key;
            this.load(this.lang);
          });
        },
        chooseLanguage(lang){if(lang!==this.lang&&!this.loading)this.dispatch(()=>this.load(lang));},
        completeChange(){const fn=this.pending;this.pending=null;if(fn)fn();},
        reload(){this.dispatch(()=>this.load(this.lang));},
        async load(lang){
          this.loading=true;this.error='';
          try{
            const result=(await Axios.get(api,{params:{lang,section:this.selected}})).data;
            if(Number(result?.status)!==200||!result.data?.sections?.length)throw Error(result?.msg||'未获得官网栏目信息');
            this.lang=lang;this.sections=result.data.sections;this.records=result.data.records||{};this.otherUsages=result.data.usages||{};this.locations=result.data.locations||{};
            this.editable=!!result.data.editable;
            if(!this.active)throw Error('请核对页面与控制器版本');
            this.tab=this.tabs[0]?.id||'base';this.revert();this.readPlace();
          }catch(e){this.error=e?.response?.data?.msg||e.message||'读取失败，请重新加载';}
          finally{this.loading=false;}
        },
        async save(andContinue=false){
          if(!this.canEdit||!this.dirty)return false;
          this.error='';
          try{
            validate(this.active.fields,this.model);
            this.saving=true;
            const content=this.sidebarPayload(copy(this.model));
            const result=(await Axios.post(api,{section:this.selected,lang:this.lang,revision:this.record.revision,content})).data;
            if(Number(result?.status)!==200||!result.data?.revision)throw Error(result?.msg||'保存未成功，请重试');
            this.records[this.selected]=result.data;this.model=copy(this.record.content);
            this.$message.success('设置已保存');
            if(andContinue)this.completeChange();
            return true;
          }catch(e){
            this.pending=null;this.error=e?.response?.data?.msg||e.message||'保存失败，已保留输入';this.$message.error(this.error);
            return false;
          }finally{this.saving=false;}
        },
        leaving(e){if(this.dirty){e.preventDefault();e.returnValue='';}}
      },
      mounted(){
        window.addEventListener('beforeunload',this.leaving);
        const params=new URLSearchParams(location.search);
        const language=params.get('language');
        if(['zh-cn','zh-tw','en-us'].includes(language))this.lang=language;
        const area=params.get('area');
        if(this.areas.some(item=>item.key===area))this.selected=area;
        if(this.mode!=='modal'||this.ruleNameKey)this.load(this.lang);
        else if(area===this.selected)this.openForm();
      },
      beforeUnmount(){this.answer(false);window.removeEventListener('beforeunload',this.leaving);}
  };
  window.HXOriginal={
    mixin(page){
      return {
        data(){return {hxController:null};},
        mounted(){this.hxController=this.$refs.hxPage;},
        computed:{hxBusy(){return !this.hxController?.canEdit||this.hxController?.dirty;}},
        methods:{
          hxVisible(row){return !this.hxController?.ruleFor(row)?.hidden;},
          hxEdit(row){this.hxController?.editRule(row);},
          hxToggle(row,value){
            const editor=this.hxController;
            if(editor && !this.hxBusy)return editor.saveRule({...editor.ruleFor(row),hidden:!value});
          },
        }
      };
    }
  };
  function mount(){
    const node=document.querySelector('[data-hx-standalone]');
    if(node)window.HuixinAdmin.mount(node,{components:{HxConfig:window.HXConfig}});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
