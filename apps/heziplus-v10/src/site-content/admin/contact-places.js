;(function(){
  const targets={
    footerContacts:'footer_nav_new.htm?area=footerContacts',
    siteSidebar:'lateral_new.htm?area=siteSidebar',
  };
  const isChannel=row=>row.kind==='contacts'||row.kind==='group';
  const expired=row=>row.endAt && Date.parse(row.endAt+(row.endAt.length===16?':00':'')+'+08:00')<=Date.now();
  function unavailable(row,isGroup){
    if(row.enabled===false)return '已停用';
    if(isGroup)return row.members?.length||row.backup?'':'未选择成员';
    if(expired(row))return '已过期';
    if(!row.value&&!row.url&&!row.image)return '待补资料';
    return '';
  }
  window.HXDisplay={
    data(){return {locations:{},selection:null};},
    computed:{
      directory(){return this.selected==='contacts'||this.selected==='contactGroups';},
      showHere(){return this.selected==='footerContacts'?'页脚':'侧边浮窗';},
      placementKey(){return this.selected==='footerContacts'?'placements':'items';},
      existingPlace(){
        if(!this.selection)return null;
        const {id,isGroup}=this.selection;
        return (this.model[this.placementKey]||[]).find(item=>{
          if(this.selected==='footerContacts')return item.contact===id;
          return isGroup ? item.kind==='group' && item.group===id
            : item.kind==='contacts' && item.members?.includes(id);
        });
      },
    },
    methods:{
      sidebarDraft(value){
        if(this.selected!=='siteSidebar'||!Array.isArray(value.items))return value;
        const items=value.items.filter(isChannel);
        return {...value,items:value.custom?items:items.map(row=>({...row,enabled:false}))};
      },
      sidebarPayload(value){
        if(this.selected!=='siteSidebar')return value;
        // Keep older imported copies in storage without putting them back in the editor.
        const old=this.records.siteSidebar?.content?.items?.filter(row=>!isChannel(row))||[];
        return {...value,custom:true,items:[...(value.items||[]),...old]};
      },
      placeStatus(row){
        const group=this.selected==='contactGroups';
        const problem=unavailable(row,group);
        if(problem)return problem;
        const locations=this.locations[row.id]||[];
        if(locations.length)return locations.join('、');
        const refs=this.usages(row.id);
        const other=refs.filter(label=>!/^(客服组|联系资料|侧边服务入口|页脚联系与二维码) \//.test(label));
        if(other.length)return [...new Set(other.map(name=>name.split(' / ')[0]))].join('、');
        return refs.some(label=>label.startsWith('客服组 / '))?'仅加入客服组，未设置入口':'未设置展示位置';
      },
      visitPlace(area,row){
        this.dispatch(()=>{
          const dest=new URL(targets[area],location.href);
          dest.searchParams.set('language',this.lang);
          if(row && this.record.content.items?.some(item=>item.id===row.id)){
            dest.searchParams.set('source',this.selected);
            dest.searchParams.set('entry',row.id);
          }
          location.assign(dest.href);
        });
      },
      readPlace(){
        const query=new URLSearchParams(location.search);
        this.selection=null;
        if(!targets[this.selected] || query.get('area')!==this.selected || !query.get('entry'))return;
        if(this.lang!==(query.get('language')||'zh-cn'))return;
        const source=query.get('source');
        const isGroup=source==='contactGroups';
        if(source!=='contacts' && !(isGroup && this.selected==='siteSidebar'))return;
        const row=this.records[source]?.content?.items?.find(item=>item.id===query.get('entry'));
        if(!row){this.error='未找到这条已保存的资料，请返回列表刷新后再试。';return;}
        this.selection={id:row.id,title:row.title,isGroup,issue:row.issue||''};
        this.tab=this.placementKey;
      },
      async addPlacement(){
        const pick=this.selection;
        if(!pick||pick.issue||!this.canEdit)return;
        const existing=this.existingPlace;
        const footer=this.selected==='footerContacts';
        if(footer&&!this.model.custom){
          const message='保存后，页脚联系区将改用这里的清单。请把需要保留的号码和二维码一并选入。';
          if(!await this.ask('启用页脚联系清单？',message,'加入草稿'))return;
        }
        this.model.custom=true;
        const list=this.model[this.placementKey]||(this.model[this.placementKey]=[]);
        if(existing)existing.enabled=true;
        else{
          const item={id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,10),enabled:true,device:'all'};
          if(footer)item.contact=pick.id;
          else Object.assign(item,{title:pick.title,scope:'all'},pick.isGroup
              ?{kind:'group',group:pick.id}:{kind:'contacts',members:[pick.id]});
          list.push(item);
        }
        this.tab=this.placementKey;
        this.$message.success('已加入草稿，核对后点“保存设置”生效。');
      },
    }
  };
})();
