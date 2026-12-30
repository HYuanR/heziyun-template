import themeVariables from '@/theme/base.less?inline'
import moduleTheme from '@/theme/module.less?inline'
import migratedInteractions from '../migrated-interactions.less?inline'
import moduleControls from './module-controls.css?inline'
import moduleDetailMobile from './module-detail-mobile.css?inline'
import moduleOverlay from './module-overlay.css?inline'
import dcimEmbeddedStyles from './modules/mf-dcim/embedded.css?inline'
import {migratedPages,migratedPageHref,pluginPagePath} from './routes.js'

// Installed server modules own this separate document. Their Vue 2 globals never enter the Vue 3 member shell.
const menuId=new URLSearchParams(location.search).get('m')||''
const hostId=new URLSearchParams(location.search).get('id')||''
const base='/clientarea/template/pc/default/'
const script=value=>`<script src="${base+value}"><\/script>`
const style=(css,attributes='')=>`<style${attributes}>${css.replace(/<\/style/gi,'<\\/style')}</style>`
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')
const styles=`${themeVariables}\n${moduleTheme}\nhtml,body{margin:0!important;padding:0!important;min-width:0!important;background:var(--hz-surface,#fff)!important;color:var(--hz-text,#333);font:14px Arial,'Microsoft YaHei',sans-serif}*,*::before,*::after{box-sizing:border-box;border-radius:0!important}a,a:hover,a:focus{text-decoration:none!important}.goods,.template{min-width:0!important;width:100%!important;margin:0!important;padding:0!important;height:auto!important;display:block!important}.main-card{margin:0!important;padding:16px!important;min-width:0!important}.main-card-title,.main-card-title .title-text{font-size:16px!important}.el-input__inner,.el-textarea__inner,.el-button,.el-table,.el-checkbox__label,.el-form-item__label{font-size:13px!important}.el-dialog{max-width:calc(100vw - 24px)!important}.el-dialog__body{max-height:calc(100vh - 150px);overflow:auto}.aside,.top-menu,.aside-menu{display:none!important}@media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}`
const listStyles=`.main-card-search,.right-search{min-width:0}.table,.page{max-width:100%;overflow:auto}html[data-theme='dark'] .el-table,html[data-theme='dark'] .el-table tr,html[data-theme='dark'] .el-table td,html[data-theme='dark'] .el-table__empty-block,html[data-theme='dark'] .el-pagination,html[data-theme='dark'] .el-pagination button,html[data-theme='dark'] .el-pager li{background:var(--hz-surface)!important;color:var(--hz-text)!important;border-color:var(--hz-border)!important}html[data-theme='dark'] .el-table th,html[data-theme='dark'] .el-table__fixed-header-wrapper th{background:var(--hz-soft)!important;color:var(--hz-text)!important}html[data-theme='dark'] .el-table::before,html[data-theme='dark'] .el-table--border::after{background:var(--hz-border)!important}html[data-theme='dark'] .el-table--enable-row-hover .el-table__body tr:hover>td{background:var(--hz-soft)!important}html[data-theme='dark'] .el-pager li.active{color:var(--hz-primary)!important}html[data-theme='dark'] .el-table__empty-text,html[data-theme='dark'] .el-pagination__total,html[data-theme='dark'] .el-pagination__jump{color:var(--hz-muted)!important}@media(max-width:768px){.main-card{padding:12px!important}.main-card-search,.right-search{display:flex!important;flex-wrap:wrap!important;gap:8px;width:100%!important;margin:0!important}.main-card-search>*,.right-search>*{max-width:100%;margin:0!important}.main-card-search .right-search{margin-top:8px!important}.right-search .el-select,.right-search .el-input{flex:1 1 160px;width:auto!important}.page .el-pagination{white-space:nowrap}.list-table-border{min-width:0!important}}`
let initialized=false
const tableTheme=`html[data-theme='dark']{--color-primary:var(--hz-primary);--color-text-tips:var(--hz-muted);--hz-table-heading:var(--hz-soft);--hz-table-row-active:var(--hz-soft)}html[data-theme='dark'] body.goods .template .el-table.el-table td.el-table__cell{background:var(--hz-surface)!important;color:var(--hz-text)!important}html[data-theme='dark'] body.goods .template .el-table.el-table th.el-table__cell{background:var(--hz-soft)!important;color:var(--hz-muted)!important}html[data-theme='dark'] body.goods .template .el-table.el-table .el-table__body tr:hover>td.el-table__cell{background:var(--hz-soft)!important}html[data-theme='dark'] .goods .template .column-id,html[data-theme='dark'] .goods .template .cloud-name,html[data-theme='dark'] .goods .template .packge-name{color:var(--hz-text)!important}html[data-theme='dark'] .goods .template .name{color:var(--hz-muted)!important}`
const compactStyles=`.main-card-title .title-text{color:var(--hz-text)!important}.el-table th.el-table__cell>.cell{white-space:nowrap!important}html[data-theme='dark'] .el-pagination__total{color:var(--hz-muted)!important}@media(max-width:768px){.main-card-search .right-search{flex:1 0 100%!important}.right-search .el-select,.right-search .el-input{flex:1 1 140px!important;min-width:0!important}.main-card-search .search-btn{min-height:28px!important;height:auto!important;padding:6px 10px!important;font-size:12px!important;line-height:16px!important;width:auto!important}.main-card-search .right-search .search-btn{flex:0 0 auto}}`
const controlTheme=`.el-pagination,.el-pagination .el-input__inner,.el-pagination button,.el-pager li,.el-pagination__total,.el-pagination__jump{font-size:12px!important}.el-tabs__item{font-size:13px!important}html[data-theme='dark']{--hz-tab-track:var(--hz-soft);--hz-tab-text:var(--hz-text);--hz-tab-primary:var(--hz-primary);--hz-popup-surface:var(--hz-surface-raised);--hz-popup-soft:var(--hz-soft);--hz-popup-text:var(--hz-text);--hz-popup-muted:var(--hz-muted);--hz-popup-border:var(--hz-border);--hz-table-muted:var(--hz-muted)}html[data-theme='dark'] body.goods .template .el-tabs .el-tabs__item{background:transparent!important;color:var(--hz-text)!important}html[data-theme='dark'] body.goods .template .el-tabs .el-tabs__item.is-active{color:var(--hz-primary)!important}html[data-theme='dark'] body.goods .template .el-tabs .el-tabs__active-bar::before{background:var(--hz-surface-raised)!important}html[data-theme='dark'] body.goods .template .search-btn,html[data-theme='dark'] body.goods .template .el-button--primary:not(.is-disabled){background:var(--hz-primary)!important;border-color:var(--hz-primary)!important;color:#101218!important}html[data-theme='dark'] body.goods .template .search-btn a{color:inherit!important}`
const pagerTheme=`.goods .template .el-tabs__nav-wrap::after{display:none!important}.goods .template .el-tabs__item{border-bottom:0!important;text-decoration:none!important}.goods .template .el-pagination button,.goods .template .el-pagination .el-pager li,.goods .template .el-pagination .el-input__inner{height:28px!important;min-height:28px!important;line-height:26px!important;font-size:12px!important}html[data-theme='dark'] body.goods .template :is(.hz-pagination,.custom-pagination) .el-pagination.el-pagination button,html[data-theme='dark'] body.goods .template :is(.hz-pagination,.custom-pagination) .el-pagination.el-pagination .el-pager li{background:var(--hz-soft)!important;border-color:var(--hz-border)!important;color:var(--hz-text)!important}html[data-theme='dark'] body.goods .template :is(.hz-pagination,.custom-pagination) .el-pagination.el-pagination .el-pager li.active{background:var(--hz-primary)!important;color:#101218!important}html[data-theme='dark'] body.goods .template :is(.hz-pagination,.custom-pagination) .el-pagination.el-pagination button:disabled{color:var(--hz-muted)!important}`
window.addEventListener('message',event=>{
    const data=event.data
    if(initialized||event.source!==parent||event.origin!==location.origin||data?.type!=='hezi-module-init'||String(data.menuId)!==menuId||(data.hostId??'')!==hostId||typeof data.session!=='string'||!data.session||typeof data.content!=='string'||!data.content.trim())return
    initialized=true
    const config={session:data.session,menuId,hostId,returnHref:data.returnHref||'',origin:location.origin,base,module:data.module,...migratedPages,theme:data.theme==='dark'?'dark':'light',language:['zh-cn','en-us','zh-hk'].includes(data.language)?data.language:'zh-cn',commonData:data.commonData||{},addons:Array.isArray(data.addons)?data.addons:[],menu:Array.isArray(data.menu)?data.menu:[]}
    const bootstrap=`(${prepareRuntime.toString()})(${json(config)},${pluginPagePath.toString()},${migratedPageHref.toString()});`
    const bridge=`(${documentBridge.toString()})();`
    const core=['js/common/jquery.mini.js','utils/directive.js','js/common/axios.min.js','utils/request.js','api/common.js','api/product.js','components/payDialog/payDialog.js','components/safeConfirm/safeConfirm.js','components/productFilter/productFilter.js','components/pagination/pagination.js','components/discountCode/discountCode.js','components/countDownButton/countDownButton.js','components/batchRenewpage/batchRenewpage.js','components/autoRenew/autoRenew.js','components/trafficWarning/trafficWarning.js']
    if(hostId){
        core.push('components/flowPacket/flowPacketUsage.js')
        for(const name of ['captchaDialog','securityVerification','hostStatus','cashBack','flowPacket','ipDefase','resetAuth','renewDialog','unsubscribe'])core.push(`components/${name}/${name}.js`)
    }
    const runtime=['js/common/vue.js','js/common/element.js','utils/util.js',`lang/${config.language}/element-lang.js`,`lang/${config.language}/index.js`].map(script).join('')+`<script>ELEMENT.locale(ELEMENT.lang.${({'zh-cn':'zhCN','en-us':'en','zh-hk':'zhTW'})[config.language]});Vue.config.errorHandler=heziModuleError;<\/script>`
    const requestPolicy=`<script>(${installRequestPolicy.toString()})();<\/script>`
    const detailStyles=hostId?`<link rel="stylesheet" href="${base}css/productdetail.css">${style(moduleDetailMobile,' media="(max-width:768px)"')}`:''
    // This legacy sheet imports raw UTF-8 icon glyphs without their own charset.
    let moduleContent=data.content.replace(
        /<link(?=\s[^>]*\bhref=["']\/plugins\/server\/mf_dcim\/template\/clientarea\/pc\/Hezi\/css\/module\.css(?:\?[^"'<>]*)?["'])/i,
        '<link charset="UTF-8" data-hezi-dcim-styles',
    )
    // Remove only the known optional widget when its addon is unavailable.
    const usageScript=/<script\b[^>]*\bsrc\s*=\s*(["'])\/plugins\/addon\/flow_packet\/template\/clientarea\/flowPacketUsage\.js(?:\?[^"'<>]*)?\1[^>]*>\s*<\/script\s*>/gi
    if(hostId&&moduleContent.search(usageScript)!==-1&&!config.addons.some(addon=>/^(?:idcsmart)?flowpacket$/i.test(String(addon?.name||'').replace(/[^a-z]/gi,'')))){
        moduleContent=moduleContent
            .replace(usageScript,'')
            .replace(/<flow-packet-usage\b[\s\S]*?<\/flow-packet-usage\s*>/gi,'')
    }
    const content=hostId?`<div class="product_detail"><div class="config-box"><div class="content">${moduleContent}</div></div></div>`:moduleContent
    const markup=document.createElement('template')
    markup.innerHTML=content
    const touchIpPicker=hostId && matchMedia('(hover: none), (pointer: coarse)').matches
        && markup.content.querySelector('el-popover[popper-class="idcsmart-common-ip-popover"][trigger="hover"]')
    if(touchIpPicker){
        touchIpPicker.setAttribute('trigger','click')
        if(matchMedia('(max-width:768px)').matches){
            const title=touchIpPicker.closest('.common_product_detail')?.querySelector('.main-card-title .title')
            if(title?.textContent.trim()==='{{host.name}}')title.textContent='{{(isFinancecloud && hostData.product_name) || host.name}}'
        }
    }
    // A marked list has its own Element, layout and font styles in the server fragment.
    const ownedList=!hostId&&markup.content.querySelector('#cloudList:is([data-hezi-module="mf_cloud"],[data-hezi-module="mf_dcim"])')?.dataset.heziModule
    const ownsDcimStyles=Boolean(markup.content.querySelector('#product_detail_cloud[data-hezi-module="mf_dcim"]'))
    const frameStyles=ownedList
        ?style(moduleOverlay,' data-hezi-module-overlay-styles')
        :ownsDcimStyles
            ?style(themeVariables+dcimEmbeddedStyles+moduleOverlay,' data-hezi-module-styles')
            :style(styles+listStyles+tableTheme+compactStyles+controlTheme+pagerTheme+migratedInteractions+moduleOverlay,' data-hezi-module-theme')
    // Preserve a module's own mount root and supply the legacy shell hook when absent.
    const loadingHook=markup.content.querySelector('#mainLoading')?'':'<div id="mainLoading" hidden style="display:none"></div>'
    const wrapperClass=markup.content.querySelector('.template')?'':' class="template"'
    let scripts=''
    if(wrapperClass)for(const node of Array.from(markup.content.children)){
        if(node.tagName==='SCRIPT'){scripts+=node.outerHTML;node.remove()}
    }
    const mountContent=wrapperClass?`<div${wrapperClass}>${markup.innerHTML}</div>`:touchIpPicker?markup.innerHTML:content
    const moduleBody=`${loadingHook}<div data-hezi-module-content>${mountContent}</div>${scripts}`
    const overlayOwner=ownedList||(ownsDcimStyles?'mf_dcim':'')
    const legacyStyles=ownedList?'':`<link rel="stylesheet" href="${base}theme/default/index.css"><link rel="stylesheet" href="${base}css/common/reset.css"><link rel="stylesheet" href="${base}css/common/common.css">${ownsDcimStyles?'':style(moduleControls)+detailStyles}`
    const html=`<!doctype html><html class="hezi-migrated" id="addons_js" theme="default" addons_js='${JSON.stringify(config.addons).replace(/&/g,'&amp;').replace(/'/g,'&#39;').replace(/</g,'&lt;')}'${ownedList?' data-hezi-list-owned':` data-theme="${config.theme}"`}${ownsDcimStyles?' data-hezi-embedded="mf_dcim"':''}><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="${config.origin}/"><script>${bootstrap}<\/script>${legacyStyles}${runtime}${core.map(script).join('')}${requestPolicy}${frameStyles}</head><body class="goods hezi-migrated"${overlayOwner?` data-hezi-module-overlay="${overlayOwner}"`:''}>${moduleBody}<script>${bridge}<\/script></body></html>`
    document.open();document.write(html);document.close()
})

function installRequestPolicy(){
    const listPaths=['/mf_cloud','/mf_dcim','/remf_cloud','/remf_dcim','/idcsmart_common/host','/reidcsmart_common/host']
    const isListRequest=config=>!window.__HEZI_MODULE__.hostId && config?.method?.toLowerCase()==='get' && listPaths.includes(config.url)
    function rejectRequest(error){
        if(isListRequest(error.config||error.response?.config)){
            const message=error.data?.msg||error.response?.data?.msg||error.message
            window.heziModuleSend('hezi-module-error',{reason:'request',message})
        }
        return Promise.reject(error)
    }
    Axios.interceptors.request.use(config=>{
        if(String(config.method||'get').toLowerCase()==='get')config.timeout=20000
        return config
    })
    Axios.interceptors.response.use(response=>{
        const status=Number(response.data.status)
        const isRenewal=response.config.url==='/host/renew/batch'
        if([401,405].includes(status)){
            window.heziModuleSend('hezi-module-navigate',{url:'/login.htm'})
            if(isRenewal)return Promise.reject(response)
        }else if(status!==200 && (isListRequest(response.config)||isRenewal))return rejectRequest(response)
        return response
    },rejectRequest)
}

function prepareRuntime(config,pluginPath,migratePage){
    window.__HEZI_MODULE__=config;window.url=config.base;window.system_version=''
    // Registered by the server list even when unused; the legacy member shell stays outside this document.
    window.asideMenu={render:createElement=>createElement()};window.topMenu={render:createElement=>createElement()};window.heziHideMainLoading=()=>{}
    let moduleReady=false
    window.heziModuleSend=(type,detail)=>{
        if(type==='hezi-module-ready')moduleReady=true
        if(type==='hezi-module-error'&&moduleReady)return
        parent.postMessage(Object.assign({type,session:config.session,menuId:config.menuId},detail||{}),config.origin)
    }
    window.heziModuleError=error=>{
        const message=error?.response?.data?.msg||error?.data?.msg
        console.error('Product module:',error?.stack||error?.message||message)
        // A rejected tab request must leave the running module and its other sections available.
        if(!moduleReady){
            const request=Boolean(error?.isAxiosError||error?.config||error?.response?.config)
            heziModuleSend('hezi-module-error',{reason:request?'request':'runtime',message:typeof message==='string'?message:''})
        }
        else if(typeof message==='string'&&message)window.Vue?.prototype?.$message?.error(message)
    }
    window.heziModuleHref=value=>migratePage(new URL(value,document.baseURI),config,pluginPath)
    if(config.hostId)history.back=()=>heziModuleSend('hezi-module-navigate',{url:config.returnHref})
    try{localStorage.setItem('common_set_before',JSON.stringify(config.commonData));localStorage.setItem('frontMenus',JSON.stringify(config.menu));localStorage.setItem('lang',config.language)}catch{}
    // The common.js mixin and rem sizing are required; its unrelated AI/shell injection is not.
    window.mixin={data:()=>({addons_js_arr:[],isShowCashBtn:false,isShowCashDialog:false,hasAutoRenew:false}),methods:{applyCashback(){this.isShowCashDialog=true},showBtn(value){this.isShowCashBtn=value},cancleDialog(){this.isShowCashDialog=false}},mounted(){this.addons_js_arr=config.addons.map(addon=>addon.name);this.hasAutoRenew=this.addons_js_arr.includes('IdcsmartRenew')}}
    const rem=()=>{const width=parseFloat(document.documentElement.style.getPropertyValue('--hezi-inline-width'))||document.documentElement.clientWidth;document.documentElement.style.fontSize=(width>768?Math.max(1200,Math.min(1920,width))/19.2:width/7.5)+'px'}
    rem();addEventListener('resize',rem)
    addEventListener('error',event=>{if(event.error)heziModuleError(event.error)},true)
    addEventListener('unhandledrejection',event=>{event.preventDefault();heziModuleError(event.reason)})
    const originalOpen=window.open.bind(window)
    window.open=(value,target,features)=>{try{const href=window.heziModuleHref(value);if(href){heziModuleSend('hezi-module-navigate',{url:href,newTab:target==='_blank'});return null}}catch{}return originalOpen(value,target,features)}
}

function documentBridge(){
    const config=window.__HEZI_MODULE__,send=window.heziModuleSend
    const ownedList=document.documentElement.hasAttribute('data-hezi-list-owned')
    function theme(mode){if(ownedList)return;document.documentElement.dataset.theme=mode==='dark'?'dark':'light';document.documentElement.style.colorScheme=mode==='dark'?'dark':'light';document.body.setAttribute('arco-theme',mode==='dark'?'dark':'light')}
    theme(config.theme)
    addEventListener('message',event=>{if(event.source===parent&&event.origin===config.origin&&event.data?.session===config.session&&event.data.type==='hezi-module-theme')theme(event.data.theme)})
    document.addEventListener('click',event=>{
        const anchor=event.target.closest?.('a[href]')
        if(!anchor||anchor.hasAttribute('download')||event.defaultPrevented)return
        try{
            const href=window.heziModuleHref(anchor.href)
            if(!href)return
            // Rewrite known links before the browser's default action, preserving Ctrl/cmd and target=_blank.
            const target=new URL(href,config.origin)
            if(target.pathname==='/clientarea.html'&&target.searchParams.get('view')==='productdetail'&&!config.hostId){
                if(config.menuId&&!target.searchParams.has('m'))target.searchParams.set('m',config.menuId)
                if(config.returnHref)target.searchParams.set('returnUrl',config.returnHref)
            }
            anchor.href=target.href
            if(anchor.target==='_blank'||event.ctrlKey||event.metaKey||event.shiftKey)return
            event.preventDefault();send('hezi-module-navigate',{url:anchor.href})
        }catch{}
    })
    addEventListener('beforeunload',()=>send('hezi-module-leaving'))
    let timer,lastHeight=0,observer,measurement
    let content=document.querySelector('[data-hezi-module-content]')
    let overlayObserver,overlayCheck,modalOpen=false
    const modalWrapperSelector='.v-modal,.el-dialog__wrapper,.el-message-box__wrapper,.el-drawer__wrapper,.el-image-viewer__wrapper,.viewer-container.viewer-fixed,.product-upgrade-mask,.el-overlay-dialog,.arco-modal-wrapper,.arco-drawer-wrapper'
    const modalSelector=modalWrapperSelector+',dialog,[role="dialog"],[role="alertdialog"]'
    const supportsNativeModal=window.CSS?.supports?.('selector(:modal)')
    const listMenuSelector='body > :is(.el-dropdown-menu, .el-select-dropdown)'
    const containsModal=node=>node.nodeType===1&&(node.matches(modalSelector)||node.querySelector(modalSelector))
    function checkModal(){
        overlayCheck=undefined
        const open=Array.from(document.querySelectorAll(modalSelector)).some(node=>{
            if(!node.getClientRects().length||getComputedStyle(node).visibility!=='visible')return false
            if(node.matches(modalWrapperSelector))return true
            return (supportsNativeModal&&node.matches(':modal'))||
                (node.getAttribute('aria-modal')==='true'&&node.getAttribute('aria-hidden')!=='true')
        })
        if(open!==modalOpen){
            modalOpen=open
            send('hezi-module-modal',{open})
            if(!open)scheduleMeasurement()
        }
    }
    // Element's detached popups are appended directly to body by the default runtime.
    const detachedPopupSelector=modalSelector+',.el-popover,.el-select-dropdown,.el-dropdown-menu,.el-tooltip__popper,.el-picker-panel,.el-cascader__dropdown,.el-message,.el-notification'
    function markDetachedPopups(nodes){
        if(!ownedList)return
        for(const node of nodes){
            if(node.nodeType===1&&node.matches(detachedPopupSelector))node.dataset.heziModuleOverlay=document.body.dataset.heziModuleOverlay
        }
    }
    function watchModals(){
        markDetachedPopups(document.body.children)
        overlayObserver=new MutationObserver(records=>{
            if(ownedList)for(const record of records){
                if(record.type==='childList'&&record.target===document.body){
                    markDetachedPopups(record.addedNodes)
                    scheduleMeasurement()
                }else if(record.target.closest?.(listMenuSelector))scheduleMeasurement()
            }
            const changed=records.some(record=>record.type==='attributes'
                ? containsModal(record.target)
                : [...record.addedNodes,...record.removedNodes].some(containsModal))
            if((changed||modalOpen)&&overlayCheck===undefined)overlayCheck=requestAnimationFrame(checkModal)
        })
        overlayObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['style','class','hidden','open','role','aria-modal','aria-hidden']})
        checkModal()
    }
    function listMenuBottom(){
        let bottom=0
        for(const menu of document.querySelectorAll(listMenuSelector)){
            const height=menu.offsetHeight
            if(!height)continue
            const reference=menu.__vue__?.referenceElm||(menu.id&&content.querySelector('[aria-controls="'+CSS.escape(menu.id)+'"]'))
            if(!reference||!content.contains(reference))continue
            const {visibility,marginTop,marginBottom}=getComputedStyle(menu)
            if(visibility==='hidden')continue
            // Element clamps to the iframe viewport. Reserve the space below its trigger,
            // including Popper's 5px boundary padding, before it recalculates on resize.
            const anchorBottom=reference.getBoundingClientRect().bottom+window.scrollY
            bottom=Math.max(bottom,anchorBottom+height+(parseFloat(marginTop)||0)+(parseFloat(marginBottom)||0)+5)
        }
        return bottom
    }
    function measure(){
        if(modalOpen)return
        const menuBottom=ownedList?listMenuBottom():0
        const height=Math.ceil(Math.max(content.scrollHeight,content.getBoundingClientRect().height,menuBottom)+4)
        if(height!==lastHeight){lastHeight=height;send('hezi-module-size',{height})}
    }
    function scheduleMeasurement(){
        if(measurement!==undefined)return
        measurement=requestAnimationFrame(()=>{
            measurement=undefined
            measure()
        })
    }
    function repairCachedDcimIcons(){
        const stylesheet=document.querySelector('[data-hezi-dcim-styles]')?.sheet
        if(!stylesheet)return
        let iconRules
        try{
            const icons=Array.from(stylesheet.cssRules).find(rule=>rule.href?.includes('element.scoped.css'))?.styleSheet
            if(!icons)return
            iconRules=Array.from(icons.cssRules)
        }catch{return}
        // Chromium can retain the original parse of an imported CSS URL even
        // after its parent requests UTF-8. Repair only malformed icon content.
        let windows1252,utf8
        for(const rule of iconRules){
            if(!/\.el-icon-[\w-]+::before$/.test(rule.selectorText||''))continue
            const corrupted=rule.style.content.match(/^"([\u00ee\u00ef][^"]{2})"$/)?.[1]
            if(!corrupted)continue
            if(!utf8){
                windows1252=new TextDecoder('windows-1252').decode(Uint8Array.from({length:256},(_,code)=>code))
                utf8=new TextDecoder('utf-8')
            }
            const glyph=utf8.decode(Uint8Array.from(corrupted,char=>windows1252.indexOf(char)))
            if(/^[\ue000-\uf8ff]$/.test(glyph))rule.style.content='"'+glyph+'"'
        }
    }
    function ready(){
        content=document.querySelector('[data-hezi-module-content]')
        const apps=[]
        let uncompiledText=false
        if(content){
            const walker=document.createTreeWalker(content,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_COMMENT|NodeFilter.SHOW_TEXT)
            for(let node=walker.currentNode;node;node=walker.nextNode()){
                const app=node.__vue__
                if(app&&app.$root===app&&!apps.includes(app))apps.push(app)
                if(!uncompiledText&&node.nodeType===Node.TEXT_NODE&&node.data.includes('{{')&&!node.parentElement.matches('script,style,noscript'))uncompiledText=true
            }
        }
        // Static status pages need no Vue app; interactive modules must finish mounting and loading.
        const unmounted=content&&!apps.length&&(content.querySelector('[v-cloak],[v-if],[v-for],[v-show],[v-model]')||uncompiledText)
        if(!content||unmounted||apps.some(app=>app.initLoading===true||app.loading===true)){timer=setTimeout(ready,100);return}
        if(!config.hostId)for(const app of apps){
            const renewal=app.$refs.batchRenewRef
            if(!renewal)continue
            renewal.$on('success',()=>{
                if(renewal.opType!=='renew')return
                const selection=app.$el.querySelector('.el-table-column--selection')
                selection?.closest('.el-table')?.__vue__?.clearSelection()
            })
        }
        repairCachedDcimIcons()
        if(window.Vue)window.Vue.config.errorHandler=window.heziModuleError
        send('hezi-module-ready')
        watchModals()
        measure()
        if(typeof ResizeObserver==='function'){
            observer=new ResizeObserver(scheduleMeasurement)
            observer.observe(content)
        }else{
            observer=new MutationObserver(scheduleMeasurement)
            observer.observe(content,{childList:true,subtree:true,attributes:true,characterData:true})
        }
        content.addEventListener('load',scheduleMeasurement,true)
        addEventListener('resize',scheduleMeasurement)
    }
    addEventListener('pagehide',()=>{
        clearTimeout(timer)
        if(measurement!==undefined)cancelAnimationFrame(measurement)
        observer?.disconnect()
        overlayObserver?.disconnect()
        if(overlayCheck!==undefined)cancelAnimationFrame(overlayCheck)
        content?.removeEventListener('load',scheduleMeasurement,true)
        removeEventListener('resize',scheduleMeasurement)
    },{once:true})
    if(document.readyState==='loading')addEventListener('DOMContentLoaded',ready,{once:true});else ready()
}
