<script setup>
import {computed,onBeforeUnmount,reactive,ref,watch} from 'vue'
import {useI18n} from 'vue-i18n'
import {Alert as AAlert,Button as AButton,Form as AForm,FormItem as AFormItem,Input as AInput,InputPassword as AInputPassword,Message,Modal as AModal,Radio as ARadio,RadioGroup as ARadioGroup} from '@arco-design/web-vue'
import {clientHref} from '@/views/clientarea/routes.js'
import {accountApi} from '../account-api.js'
import {authErrorData,strongPassword} from './auth-api.js'
import AuthCaptcha from './AuthCaptcha.vue'
import AuthSecurity from './AuthSecurity.vue'
import messages from '../account-locales.js'
const props=defineProps({visible:Boolean,kind:String,account:{type:Object,default:()=>({})},commonData:{type:Object,default:()=>({})},phoneVerificationRequired:Boolean,phoneIdentity:Object})
const emit=defineEmits(['update:visible','success'])
const {t}=useI18n({useScope:'local',messages})
const form=reactive({old_password:'',password:'',confirm:'',account:'',code:'',phone_code:'86',resetType:'email'})
const stage=ref('new'),busy=ref(false),sending=ref(false),error=ref(''),cooldown=ref(0),captcha=ref(null),security=ref(null)
let timer
const contactKind=computed(()=>props.kind==='reset'?form.resetType:props.kind)
const contact=computed(()=>['phone','email','reset'].includes(props.kind))
const needsOldOperatePassword=computed(()=>props.kind==='operate'&&Number(props.account.set_operate_password)===1)
const missingPhoneIdentity=computed(()=>props.kind==='phone'&&props.phoneVerificationRequired&&!props.phoneIdentity)
const actionType=computed(()=>props.kind==='operate'?'update_operate_password':'update_password')
const title=computed(()=>props.kind==='password'?t('password'):props.kind==='operate'?t('operationPassword'):props.kind==='reset'?t('resetPassword'):t(stage.value==='old'?'oldVerification':'newContact',{type:t(props.kind||'email')}))
function clearCooldown(){clearInterval(timer);cooldown.value=0}
function close(){if(busy.value||sending.value)return;emit('update:visible',false)}
function initialize(){Object.assign(form,{old_password:'',password:'',confirm:'',account:props.kind==='phone'?props.account.phone||'':props.account.email||'',code:'',phone_code:String(props.account.phone_code||86),resetType:props.account.email?'email':'phone'});stage.value=['phone','email'].includes(props.kind)&&props.account[props.kind]?'old':'new';error.value='';clearCooldown()}
async function sendCode(){
    if(sending.value||cooldown.value||busy.value)return
    if(missingPhoneIdentity.value){error.value=t('verifyPhoneFirst');return}
    const kind=contactKind.value,target=props.kind==='reset'?(kind==='email'?props.account.email:props.account.phone):form.account
    if(!target){error.value=t('required',{name:t(kind)});return}
    const action=props.kind==='reset'?'password_reset':stage.value==='old'?'verify':'update'
    sending.value=true;error.value=''
    try{const challenge=Number(props.commonData[`captcha_client_${action}`])===1?await captcha.value.open():{};await accountApi.code(kind,{action,...(kind==='phone'?{phone:target,phone_code:Number(form.phone_code)}:{email:target}),...challenge});Message.success(t('sent'));cooldown.value=60;timer=setInterval(()=>{if(--cooldown.value<=0)clearInterval(timer)},1000)}catch(failure){if(!failure.cancelled)error.value=failure.message||t('failed')}finally{sending.value=false}
}
async function sensitive(path,data){
    try{return await accountApi.change(path,data)}catch(failure){const detail=authErrorData(failure);if(detail.need_security_verify===true&&Array.isArray(detail.available_methods)&&detail.available_methods.length){const verification=await security.value.open(detail.available_methods);return accountApi.change(path,{...data,...verification})}throw failure}
}
async function submit(){
    if(busy.value||sending.value)return false
    error.value=''
    if(missingPhoneIdentity.value){error.value=t('verifyPhoneFirst');return false}
    if(contact.value&&!/^\d{6}$/.test(form.code)){error.value=t('codeInvalid');return false}
    if(!['phone','email'].includes(props.kind)||props.kind==='reset'){
        if(form.password.length<6||form.password.length>32){error.value=t('passwordLength');return false}
        if(form.password!==form.confirm){error.value=t('passwordMismatch');return false}
        if(Number(props.commonData.client_strong_password_rule)===1&&!strongPassword(form.password)){error.value=t('strongPassword');return false}
        if(props.kind==='password'&&!form.old_password){error.value=t('required',{name:t('oldPassword')});return false}
        if(needsOldOperatePassword.value&&!form.old_password){error.value=t('required',{name:t('oldOperationPassword')});return false}
    }
    if(['phone','email'].includes(props.kind)&&stage.value==='new'&&!form.account.trim()){error.value=t('required',{name:t(props.kind)});return false}
    busy.value=true
    try{
        if(props.kind==='password')await sensitive('password',{old_password:form.old_password,new_password:form.password,repassword:form.confirm})
        else if(props.kind==='operate')await sensitive('operate_password',{origin_operate_password:form.old_password,operate_password:form.password,re_operate_password:form.confirm})
        else if(props.kind==='reset')await accountApi.change('password_reset',{type:form.resetType,account:form.resetType==='email'?props.account.email:props.account.phone,phone_code:String(form.phone_code),code:form.code,password:form.password,re_password:form.confirm},'post')
        else if(stage.value==='old'){await accountApi.change(`${props.kind}/old`,{code:form.code});stage.value='new';form.account='';form.code='';clearCooldown();return false}
        else await accountApi.change(props.kind,{code:form.code,...(props.kind==='phone'?{phone_code:Number(form.phone_code),phone:form.account}:{email:form.account})})
        Message.success(t('success'));emit('update:visible',false);emit('success')
        if(props.kind==='password'||props.kind==='reset'){try{localStorage.removeItem('jwt')}catch{}location.href=clientHref('login')}
        return true
    }catch(failure){if(!failure.cancelled)error.value=failure.message||t('failed');return false}finally{busy.value=false}
}
watch(()=>props.visible,visible=>{if(visible)initialize();else{clearCooldown();Object.assign(form,{old_password:'',password:'',confirm:'',code:''})}})
watch(()=>form.resetType,()=>{form.code='';clearCooldown()})
onBeforeUnmount(clearCooldown)
</script>
<template><AModal :visible="visible" :title="title" :ok-text="t(contact&&stage==='old'?'next':'save')" :cancel-text="t('cancel')" :ok-loading="busy" :ok-button-props="{disabled:sending}" :on-before-ok="submit" :mask-closable="false" :esc-to-close="!busy&&!sending" :width="600" :modal-style="{maxWidth:'calc(100vw - 32px)'}" @cancel="close">
    <AForm layout="vertical" novalidate>
        <template v-if="contact"><AAlert>{{ t(stage==='old'&&kind!=='reset'?'verifyHint':'contactHint') }}</AAlert><AFormItem v-if="kind==='reset'" :label="t('safeMethod')"><ARadioGroup v-model="form.resetType"><ARadio v-if="account.email" value="email">{{t('email')}}</ARadio><ARadio v-if="account.phone" value="phone">{{t('phone')}}</ARadio></ARadioGroup></AFormItem><AFormItem v-if="contactKind==='phone'" :label="t('countryCode')"><AInput v-model="form.phone_code" :disabled="stage==='old'||kind==='reset'" inputmode="numeric" /></AFormItem><AFormItem :label="t(contactKind)" required><AInput :model-value="kind==='reset'?(form.resetType==='email'?account.email:account.phone):form.account" :readonly="stage==='old'||kind==='reset'" :input-attrs="{autocomplete:contactKind==='phone'?'tel':'email'}" @update:model-value="form.account=$event" /></AFormItem><AFormItem :label="t('code')" required><div class="account-code"><AInput v-model="form.code" :max-length="6" :input-attrs="{inputmode:'numeric',autocomplete:'one-time-code'}"/><AButton :loading="sending" :disabled="Boolean(cooldown)||busy" @click="sendCode">{{cooldown?t('sentSeconds',{count:cooldown}):t('sendCode')}}</AButton></div></AFormItem></template>
        <template v-if="kind==='phone'&&stage==='new'&&phoneVerificationRequired">
            <AFormItem :label="t('identityName')"><AInput :model-value="phoneIdentity?.card_name||''" disabled/></AFormItem>
            <AFormItem :label="t('identityNumber')"><AInput :model-value="phoneIdentity?.card_number||''" disabled/></AFormItem>
        </template>
        <AFormItem v-if="kind==='password'||needsOldOperatePassword" :label="t(needsOldOperatePassword?'oldOperationPassword':'oldPassword')" required><AInputPassword v-model="form.old_password" autocomplete="current-password"/></AFormItem>
        <template v-if="['password','operate','reset'].includes(kind)"><AFormItem :label="t(kind==='operate'?'newOperationPassword':'newPassword')" required><AInputPassword v-model="form.password" autocomplete="new-password" :max-length="32"/></AFormItem><p v-if="Number(commonData.client_strong_password_rule)===1" class="account-password-hint">{{t('strongPassword')}}</p><AFormItem :label="t('confirmPassword')" required><AInputPassword v-model="form.confirm" autocomplete="new-password" :max-length="32"/></AFormItem></template>
        <AButton v-if="kind==='password'" type="text" @click="emit('update:visible',false);emit('success','reset')">{{t('forgotPassword')}}</AButton><AAlert v-if="error" type="error">{{error}}</AAlert>
    </AForm>
    <AuthCaptcha ref="captcha"/>
</AModal><AuthSecurity ref="security" :common-data="commonData" :action-type="actionType"/></template>
<style scoped>.account-code{display:flex;width:100%;gap:10px}.account-code :deep(.arco-input-wrapper){min-width:0}.account-code :deep(.arco-btn){flex:none}.account-password-hint{margin:-8px 0 18px;color:#86909c;font-size:12.5px}</style>
