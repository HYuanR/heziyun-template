<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton } from '@arco-design/web-vue'
import { clientRequest, safeUrl } from '../product-api.js'
import messages from '../product-locales.js'
const {t}=useI18n({useScope:'local',messages})
const busy=ref(false),error=ref('')
async function openConsole(){if(busy.value)return;busy.value=true;error.value='';try{const id=new URLSearchParams(location.search).get('id')||'';const [list,auth]=await Promise.all([clientRequest('/baidu_cloud/list',{params:{id}}),clientRequest('/baidu_cloud/token')]);const redirect=safeUrl(list.url);if(!redirect||!auth.token)throw new Error(t('invalidConsole'));const query=new URLSearchParams({redirectUrl:redirect,signinSecurityToken:auth.token});location.href=`https://console.vcp.baidu.com/api/loginvcp/login/securitytoken?${query}`}catch(failure){error.value=failure.message||t('failed');busy.value=false}}
</script>
<template><section class="baidu-page ca-panel"><h2>{{t('baidu')}}</h2><p>{{t('baiduHint')}}</p><AAlert v-if="error" type="error">{{error}}</AAlert><AButton type="primary" :loading="busy" @click="openConsole">{{t('openConsole')}}</AButton></section></template>
<style scoped>.baidu-page{padding:28px;background:#fff;border:1px solid #e5e8ef;border-radius:6px}.baidu-page h2{font-size:22px;margin:0 0 16px}.baidu-page p{color:#798394;margin-bottom:24px}.baidu-page :deep(.arco-alert){margin-bottom:18px}</style>
