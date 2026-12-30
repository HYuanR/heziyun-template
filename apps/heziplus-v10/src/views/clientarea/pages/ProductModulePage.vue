<script setup>
import ClientPageLoading from '../components/ClientPageLoading.vue'
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import {useI18n} from 'vue-i18n'
import {Alert as AAlert,Button as AButton} from '@arco-design/web-vue'
import {clientRequest} from '../product-api.js'
import {CLIENT_ENTRY,clientHref,commerceEntryPaths,migratedHref,navigateClient,productDetailBackHref,productListReturnHref} from '../routes.js'
import {theme} from '@/theme/index.js'
import themeCss from '@/theme/base.less?inline'
import memberFrameCss from '../plugin-frame.less?inline'
import messages from '../module-locales.js'
const props=defineProps({hostId:String,permissions:[String,Array],addons:{type:Array,default:()=>[]},commonData:{type:Object,default:()=>({})},context:Object})
const {t,locale}=useI18n({useScope:'local',messages})
const query=new URLSearchParams(location.search),menuId=query.get('m')||'',resourceId=props.hostId||menuId
const validProductId=value=>/^\d+$/.test(value)&&Number.isSafeInteger(Number(value))&&Number(value)>0
const validId=validProductId(resourceId)
const legacyHref=`/product.htm?${new URLSearchParams({m:menuId})}`
const defaultDetailPath='/console/v1/heziplus/productdetail'
const fallbackKey=`hezi.module.fallback:${legacyHref}`
const allProductsHref=clientHref('productList',{tab:'all'})
const frame=ref(null),frameRequested=ref(false),loading=ref(false),ready=ref(false),error=ref(''),height=ref(400),generation=ref(0)
const compatibility=ref(false),empty=ref(false)
const defaultDetailSlow=ref(false)
const frameWindow=ref(null),modalOpen=ref(false)
const contextReady=computed(()=>props.context?props.context.permissionsLoaded&&props.context.addonsLoaded:props.permissions==='all'||Array.isArray(props.permissions)&&props.permissions.length>0)
const frameQuery=new URLSearchParams(query)
for(const key of ['view','returnUrl','queryParam'])frameQuery.delete(key)
if(props.hostId)frameQuery.set('id',props.hostId)
const defaultDetailHref=`${defaultDetailPath}?${frameQuery}`
// Refresh the iframe entry whenever the member shell's production bundle changes.
if(import.meta.env.PROD)frameQuery.set('heziBuild',new URL(import.meta.url).pathname.split('/').pop())
const source=`${import.meta.env.BASE_URL}product-module.html?${frameQuery}`
const returnHref=props.hostId?productDetailBackHref(query):productListReturnHref(location.href)
let controller,deadline,payload,bootstrapReady=false,bootstrapFailed=false,version=0,session='',stopped=false
let defaultDocument
let modalRoot,previousOverflow,previousFocus
function alignModal(){
    if(!modalRoot||!frameWindow.value)return
    const rect=frameWindow.value.parentElement.getBoundingClientRect()
    modalRoot.style.setProperty('--hezi-inline-width',rect.width+'px')
    modalRoot.style.setProperty('--hezi-inline-left',rect.left+'px')
    modalRoot.style.setProperty('--hezi-inline-top',rect.top+'px')
}
function setModal(open){
    if(open===modalOpen.value)return
    const shell=frameWindow.value
    if(open){
        const documentInFrame=frame.value?.contentDocument
        if(!ready.value||!shell||!documentInFrame?.querySelector('[data-hezi-module-content]'))return
        modalRoot=documentInFrame.documentElement
        previousFocus=documentInFrame.activeElement
        previousOverflow=document.documentElement.style.overflow
        alignModal()
        modalRoot.dataset.heziFrameModal=''
        modalOpen.value=true
        if(typeof shell.showModal==='function')shell.showModal()
        document.documentElement.style.overflow='hidden'
        window.addEventListener('resize',alignModal)
    }else{
        delete modalRoot.dataset.heziFrameModal
        for(const property of ['--hezi-inline-width','--hezi-inline-left','--hezi-inline-top'])modalRoot.style.removeProperty(property)
        modalRoot=undefined
        if(shell?.open)shell.close()
        modalOpen.value=false
        document.documentElement.style.overflow=previousOverflow
        window.removeEventListener('resize',alignModal)
        if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true})
        previousFocus=undefined
    }
}
function reset(){
    setModal(false)
    version++
    controller?.abort()
    clearTimeout(deadline)
    payload=undefined
    bootstrapReady=false
    bootstrapFailed=false
    session=''
    frameRequested.value=false
    ready.value=false
    loading.value=false
    error.value=''
    compatibility.value=false
    defaultDetailSlow.value=false
    defaultDocument=undefined
    empty.value=false
}
function fail(message=t('failed')){
    reset()
    error.value=message
}
function showCompatibility(){
    fail(t('compatibility'))
    compatibility.value=true
}
function defaultDetailFailed(){
    fail(t('detailUnavailable'))
}
function openDefaultDetail(){
    if(!validId)return
    if(window.frameElement?.classList.contains('original-product-detail')){defaultDetailFailed();return}
    reset()
    generation.value++
    loading.value=true
    deadline=setTimeout(()=>{defaultDetailSlow.value=true},30000)
}
function useLegacyPage(){
    reset()
    // A host can rewrite the original URL back to this view. Switch at most once until embedding succeeds.
    try{
        if(!sessionStorage.getItem(fallbackKey)){
            sessionStorage.setItem(fallbackKey,'1')
            loading.value=true
            navigateClient(legacyHref,{replace:true})
            return
        }
    }catch{}
    showCompatibility()
}
function bootstrapFailure(){
    if(payload)useLegacyPage()
    else bootstrapFailed=true
}
function navigate(value,newTab=false){
    try{
        const target=new URL(migratedHref(value),location.origin)
        if(target.origin!==location.origin||target.pathname!==CLIENT_ENTRY&&!commerceEntryPaths.has(target.pathname))return false
        const view=target.pathname===CLIENT_ENTRY?target.searchParams.get('view'):null
        if(!props.hostId&&view==='productdetail'){
            if(!target.searchParams.has('m'))target.searchParams.set('m',menuId)
            if(returnHref)target.searchParams.set('returnUrl',returnHref)
        }
        if(view==='login'){
            const returnUrl=location.pathname+location.search
            target.searchParams.set('returnUrl',returnUrl)
            try{sessionStorage.setItem('redirectUrl',returnUrl)}catch{}
        }
        const href = target.pathname + target.search + target.hash
        if(newTab)window.open(href,'_blank','noopener');else navigateClient(href)
        return true
    }catch{return false}
}
async function load(){
    reset()
    if(!validId||!contextReady.value)return
    const own=version,request=new AbortController()
    controller=request
    loading.value=true
    // The frame is only a static bootstrap until an authorized payload arrives.
    generation.value++
    frameRequested.value=true
    try{
        const data=await clientRequest(`/menu/${resourceId}/host`,{signal:request.signal})
        if(stopped||own!==version)return
        if(typeof data?.content!=='string'){fail(t('response'));return}
        if(!data.content.trim()){
            reset()
            empty.value=true
            return
        }
        payload=data
        if(bootstrapFailed){useLegacyPage();return}
        session=`${Date.now()}-${Math.random().toString(36).slice(2)}`
        deadline=setTimeout(useLegacyPage,30000)
        initializeFrame()
    }catch(failure){
        if(!stopped&&own===version&&!request.signal.aborted)fail(failure.message||t('failed'))
    }
}
function initializeFrame(){
    if(!bootstrapReady||!frame.value||!payload)return
    bootstrapReady=false
    const snapshot=JSON.parse(JSON.stringify({addons:props.addons,commonData:props.commonData,menu:props.context?.menu||[]}))
    frame.value.contentWindow.postMessage({type:'hezi-module-init',session,menuId,hostId:props.hostId||'',returnHref,module:typeof payload.module==='string'?payload.module:'',content:payload.content,...snapshot,language:({'zh-CN':'zh-cn','en-US':'en-us','zh-HK':'zh-hk'})[locale.value]||'zh-cn',theme:theme.mode},location.origin)
}
function loaded(event){
    if(event.target!==frame.value||!frameRequested.value)return
    try{
        const url=new URL(frame.value.contentWindow.location.href)
        if(url.href==='about:blank')return
        if(url.pathname!==new URL(source,location.origin).pathname){
            if(!payload){bootstrapFailure();return}
            if(!navigate(url.href)){clearTimeout(deadline);ready.value=true;loading.value=false}
            return
        }
        if(frame.value.contentDocument?.querySelector('[data-hezi-module-content]'))return
        bootstrapReady=true
        initializeFrame()
    }catch(failure){
        if(payload&&failure.name==='SecurityError'){clearTimeout(deadline);ready.value=true;loading.value=false}
        else bootstrapFailure()
    }
}
function frameFailed(event){if(event.target===frame.value&&frameRequested.value)bootstrapFailure()}
function connectDefaultDetail(){
    if(!props.hostId||!frame.value||error.value)return
    const doc=frame.value.contentDocument
    if(doc?.URL==='about:blank')return
    if(!doc?.body){defaultDetailFailed();return}
    if(doc===defaultDocument)return
    const url=new URL(doc.URL)
    if(url.pathname!==defaultDetailPath||url.searchParams.get('id')!==resourceId){
        const target=new URL(migratedHref(url.href),location.origin)
        if(['login','account','plugin'].includes(target.searchParams.get('view'))&&navigate(target.href))return
        defaultDetailFailed()
        return
    }
    defaultDocument=doc
    clearTimeout(deadline)
    defaultDetailSlow.value=false
    loading.value=false
    ready.value=true
    // A server error page can still contain useful information. Offer retry alongside it.
    if(!doc.querySelector('.product_detail,script[src*="/js/productdetail.js"]'))error.value=t('detailUnavailable')
    const style=doc.createElement('style')
    style.textContent=themeCss+memberFrameCss
    doc.head.append(style)
    doc.documentElement.classList.add('hezi-plugin-frame')
    doc.documentElement.dataset.theme=theme.mode
    doc.defaultView.history.back=()=>navigate(returnHref)
    doc.addEventListener('click',event=>{
        const link=event.target.closest?.('a[href]')
        if(!link||event.defaultPrevented||event.button!==0||event.altKey||link.hasAttribute('download')||link.getAttribute('href').startsWith('#'))return
        if(link.target&&link.target!=='_self'&&link.target!=='_blank')return
        if(navigate(link.href,link.target==='_blank'||event.ctrlKey||event.metaKey||event.shiftKey))event.preventDefault()
    })
}
function receive(event){
    if(event.origin!==location.origin||!frame.value||event.source!==frame.value.contentWindow)return
    const data=event.data
    if(props.hostId&&data?.type==='hezi-default-detail-document'){connectDefaultDetail();return}
    if(!session||data?.session!==session||String(data.menuId)!==menuId)return
    if(data.type==='hezi-module-ready'){
        clearTimeout(deadline)
        ready.value=true
        loading.value=false
        if(!props.hostId)try{sessionStorage.removeItem(fallbackKey)}catch{}
    }
    else if(data.type==='hezi-module-size'&&!modalOpen.value&&Number.isFinite(data.height))height.value=Math.max(320,Math.min(30000,Math.ceil(data.height)))
    else if(data.type==='hezi-module-modal'&&typeof data.open==='boolean')setModal(data.open)
    else if(data.type==='hezi-module-error'){
        if(data.reason==='request')fail(typeof data.message==='string'&&data.message.trim()?data.message:t('failed'))
        else useLegacyPage()
    }
    else if(data.type==='hezi-module-leaving'){setModal(false);ready.value=false;loading.value=true;clearTimeout(deadline);deadline=setTimeout(fail,30000)}
    else if(data.type==='hezi-module-navigate')navigate(data.url,Boolean(data.newTab))
}
window.addEventListener('message',receive)
// The default template loads its own host, permissions and contract state.
if(props.hostId)openDefaultDetail()
else watch([contextReady,()=>props.addons,()=>props.commonData,locale],load,{immediate:true})
watch(()=>theme.mode,mode=>{
    if(props.hostId&&ready.value&&frame.value?.contentDocument)frame.value.contentDocument.documentElement.dataset.theme=mode
    else if(session)frame.value?.contentWindow?.postMessage({type:'hezi-module-theme',session,theme:mode},location.origin)
})
onBeforeUnmount(()=>{stopped=true;reset();window.removeEventListener('message',receive)})
</script>
<template><section class="product-module-page" :aria-busy="loading" :style="{minHeight:ready?height+'px':undefined}">
    <AAlert v-if="!validId" type="warning">{{t('missing')}}<template #action><AButton :href="allProductsHref">{{t('allProducts')}}</AButton></template></AAlert>
    <AAlert v-else-if="!hostId&&!contextReady&&!context?.loading" type="warning">{{t('metadata')}}<template #action><AButton v-if="context?.refresh" @click="context.refresh({force:true})">{{t('retry')}}</AButton></template></AAlert>
    <AAlert v-else-if="empty" type="info">{{t('empty')}}<template #action><AButton @click="load">{{t('retry')}}</AButton><AButton :href="allProductsHref">{{t('allProducts')}}</AButton></template></AAlert>
    <AAlert v-else-if="error" :type="compatibility?'warning':'error'">{{error}}<template #action><AButton v-if="compatibility" :href="legacyHref">{{t('openLegacy')}}</AButton><AButton v-else @click="hostId ? openDefaultDetail() : load()">{{t('retry')}}</AButton></template></AAlert>
    <AAlert v-else-if="defaultDetailSlow" type="info">{{t('detailSlow')}}<template #action><AButton @click="openDefaultDetail">{{t('retry')}}</AButton></template></AAlert>
    <ClientPageLoading v-else-if="!ready" :class="hostId?'detail-state':'module-loading'">{{t('loading')}}</ClientPageLoading>
    <dialog v-if="frameRequested" :key="generation" ref="frameWindow" class="module-window" :class="{'is-modal':modalOpen}" :aria-label="t('title')" @cancel.prevent>
        <iframe ref="frame" :src="source" :title="t('title')" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads" :style="{height:height+'px',visibility:ready&&!error?'visible':'hidden',position:ready&&!error?'static':'absolute'}" @load="loaded" @error="frameFailed"/>
    </dialog>
    <iframe v-if="hostId&&validId&&(loading||ready)" :key="'default-'+generation" ref="frame" class="original-product-detail" :src="defaultDetailHref" :title="t('title')" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads allow-modals" @load="connectDefaultDetail" @error="defaultDetailFailed"/>
</section></template>
<style scoped>
.product-module-page{position:relative;min-width:0}
.module-window{display:block;position:static;inset:auto;margin:0;padding:0;border:0;width:100%;max-width:none;max-height:none;background:transparent;overflow:visible}
.module-window[open],.module-window.is-modal{position:fixed;inset:0;width:100%;height:100%;overflow:hidden;z-index:1000}
.module-window::backdrop{background:transparent}
.module-window iframe{display:block;width:100%;border:0;min-width:0}
.module-window.is-modal iframe{height:100%!important}
.original-product-detail{display:block;width:100%;height:var(--client-page-height);border:0}
</style>
