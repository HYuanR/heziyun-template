<?php
namespace DivCloud\HeziCloud;

if (!\defined('WEB_ROOT')) { \http_response_code(404); exit; }

final class License
{
    public static function render(string $page, array $addons = []): void
    {
        if (!\headers_sent()) {
            \header('Cache-Control: private, no-store, max-age=0');
        }
        echo $page === 'product_detail' ? self::productDetail() : self::productList();
    }

    private static function productDetail(): string
    {
$template = <<<'HEZI_CLOUD_DETAIL'
<!-- 统计图表 -->
<!-- 页面独有样式 -->
<style>
.mf-cloud-detail-page .hezi-reset-password {
  flex: none; padding: 0 4px; background: transparent; color: var(--color-primary);
  border: 0; cursor: pointer; font-size: 15px;
}
.mf-cloud-detail-page .hezi-reset-password:disabled,
.mf-cloud-detail-page .mf-cloud-cron-snap button:disabled,
.mf-cloud-cron-snap-dialog button:disabled { cursor: not-allowed; opacity: .55; }
.mf-cloud-detail-page .mf-cloud-cron-snap .top-btn,
.mf-cloud-cron-snap-dialog .dialog-footer button,
.mf-cloud-detail-page .repass-dialog .dialog-footer button { border: 0; font-family: inherit; }
.mf-cloud-cron-snap-dialog .dialog-footer button { min-height: 34px; padding: 0 16px; cursor: pointer; }
.mf-cloud-cron-snap-dialog .dialog-footer .btn-ok { background: var(--color-primary, #0052d9); color: #fff; }
.mf-cloud-cron-snap-dialog .dialog-footer .btn-no { background: var(--hz-soft, #f2f3f5); color: var(--hz-text, #333); }
.mf-cloud-cron-snap-dialog .dialog-footer button:disabled { cursor: not-allowed; }
.mf-cloud-cron-snap-dialog.el-dialog { max-width: calc(100% - 32px); }
.mf-cloud-cron-snap-dialog .el-form { margin-top: 16px; }
.mf-cloud-cron-snap-dialog .el-form-item { margin-bottom: 12px; }
.mf-cloud-cron-snap-dialog .el-form-item__label { line-height: 22px; padding-bottom: 4px; }
.mf-cloud-cron-snap-dialog .el-select,
.mf-cloud-cron-snap-dialog .el-date-editor,
.mf-cloud-cron-snap-dialog .el-input-number { width: 100%; }
.mf-cloud-cron-snap-dialog__interval { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.mf-cloud-cron-snap-dialog .dialog-footer { display: flex; justify-content: flex-end; gap: 12px; margin-top: 0; }
</style>
<link rel="stylesheet" href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/css/module.css?v=20261124-pc-padding" />
<link rel="stylesheet" href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/css/cloudTop.css?v=20261124-os-popup" />
<link rel="stylesheet" href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/css/cloudDetail.css?v=20261119-module" />

<link rel="stylesheet" href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/css/product-detail.css?v=20261124-mobile-overview" />
<link rel="stylesheet" href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/css/square.css?v=20261120-square" />

<div class="template mf-cloud-detail-page" id="product_detail_cloud" data-hezi-module="mf_cloud">
  <div class="pro-des-loading" v-if="initLoading">
    <div id="mainLoading">
      <div class="ddr ddr1"></div>
      <div class="ddr ddr2"></div>
      <div class="ddr ddr3"></div>
      <div class="ddr ddr4"></div>
      <div class="ddr ddr5"></div>
    </div>
  </div>
  <!-- 自己的东西 -->
  <div class="main-card">
    <div class="card-top">
      <button type="button" class="hezi-back" @click="goBack"><svg t="1749023272025" viewBox="0 0 1024 1024"  class="hezi-icon" version="1.1"
            xmlns="http://www.w3.org/2000/svg" p-id="20485" width="26" height="26">
            <path
              d="M672.426667 209.92H455.68v-136.533333l-295.253333 170.666666 295.253333 170.666667v-136.533333h215.04C819.2 278.186667 938.666667 397.653333 938.666667 546.133333s-119.466667 267.946667-267.946667 267.946667H52.906667c-18.773333 0-34.133333 15.36-34.133334 34.133333s15.36 34.133333 34.133334 34.133334h619.52c186.026667 0 336.213333-150.186667 336.213333-336.213334s-151.893333-336.213333-336.213333-336.213333z"
              p-id="20486" fill="var(--color-primary)"></path>
          </svg>{{lang.hezi_detail_back}}</button><div class="top-operation">
        <div class="operation-row1">
          
          <span class="top-product-name">{{hostData.product_name}}</span>
          
          
        <div class="operation-row3" v-show="hostData.status == 'Active'">
          <!-- 有备注 -->
          <span class="yes-notes" v-if="hostData.notes" @click="doEditNotes">
            <i class="el-icon-edit notes-icon"></i>
            <span class="notes-text">{{hostData.notes}}</span>
          </span>
          <!-- 无备注 -->
          <span class="no-notes" v-else @click="doEditNotes"> {{lang.cloud_add_notes + ' +'}} </span>
        </div></div>
        <div class="operation-row2">
          <div class="row2-action-group" v-show="hostData.status == 'Active' && !initLoading">
            
            <div class="row2-right">
            <!-- 退订|停用-->
            <unsubscribe class="hezi-unsubscribe" v-if="isRefundPlugin && ((refundData && refundData.id) || refundData === null)"
              ref="unsubscribe" :id="id" :host-data="hostData" :refund-data="refundData"
              :extra-condition="cloudData.support_apply_for_suspend === 1" :is-demand-fee="isDemandFee"
              :client_operate_password.sync="client_operate_password" @refresh-refund-msg="getRefundMsg">
            </unsubscribe>
            <!-- <span class="refund" v-if="isRefundPlugin && cloudData.support_apply_for_suspend === 1">
              <span class="refund-status"
                v-if="refundData && refundData.status != 'Cancelled' && refundData.status != 'Reject'">{{refundStatus[refundData.status]}}</span>
              <span class="refund-stop-btn"
                v-if="refundData && (refundData.status=='Pending' || refundData.status=='Suspend' || refundData.status=='Suspending')"
                @click="quitRefund">
                {{lang.common_cloud_btn8}}
              </span>
              <span class="refund-btn" @click="showRefund"
                v-if="hostData.change_billing_cycle_id === 0 && !refundData || (refundData && (refundData.status=='Reject')) || (refundData && (refundData.status=='Cancelled'))">
                {{lang.common_cloud_btn9}}
              </span>
            </span> -->
            <!-- 控制台 -->
            <!-- <img class="console-img" src="/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloudDetail/console.png" :title="lang.common_cloud_text8" @click="doGetVncUrl" v-show="status != 'operating'"> -->
            <!-- 开关机 -->
            <span class="on-off">
              <el-popover placement="bottom" v-model="onOffvisible" trigger="click">
                <div class="sure-remind">
                  <span class="text">{{lang.common_cloud_text9}}</span>
                  <span class="status">{{status == 'on'?lang.common_cloud_text11:lang.common_cloud_text10}} </span>
                  <span>?</span>
                  <!-- 关机确认 -->
                  <span class="sure-btn" v-if="status == 'on'" @click="doPowerOff">{{lang.common_cloud_btn10}}</span>
                  <!-- 开机确认 -->
                  <span class="sure-btn" v-else @click="doPowerOn">{{lang.common_cloud_btn10}}</span>
                </div>
                <button type="button" slot="reference" class="hezi-header-btn hezi-cloud-power" :title="statusText"><img :src="'/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloudDetail/'+status+'.png'"
                  :title="statusText" v-show="(status != 'operating') && (status != 'pending') && (status != 'fault')"
                   /><span>{{status == 'on' ? lang.common_cloud_text11 : lang.common_cloud_text10}}</span></button>
              </el-popover>
              <span class="hezi-header-btn hezi-power-busy" aria-disabled="true"><i class="el-icon-loading" :title="lang.common_cloud_text12"
                v-show="status == 'operating' || status == 'pending'"></i>{{lang.common_cloud_text12}}</span>
              <span class="hezi-header-btn hezi-power-fault" aria-disabled="true"><img :src="'/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloudDetail/'+status+'.png'"
                :title="statusText" v-show="status == 'fault'" />{{statusText}}</span>
            </span>

            
            <!-- 重启 -->
            <!-- <span class="restart">
              <el-popover placement="bottom" v-model="rebotVisibel" trigger="click">
                <div class="sure-remind">
                  <span class="text">{{lang.common_cloud_text9}}</span>
                  <span class="status">{{lang.common_cloud_text13}}</span>
                  <span>?</span>
                  <span class="sure-btn" @click="doReboot">{{lang.common_cloud_btn10}}</span>
                </div>
                <img src="/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloudDetail/restart.png" :title="lang.common_cloud_text13" v-show="status != 'operating'" slot="reference">
              </el-popover>
            </span> -->

            <!-- 救援模式 -->
            <img class="fault" src="/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloudDetail/fault.png"
              v-show="isRescue && status != 'operating'" :title="lang.common_cloud_text14" />
          </div>
          </div>
        </div>
        
      </div>
      <!-- <div class="refund-msg" v-if="isRefundPlugin">
        <div class="refund-success" v-if="refundData && refundData.status == 'Suspending'">
          ({{lang.common_cloud_tip6}}{{refundData.create_time | formateTime}}{{lang.common_cloud_tip7}}
          {{refundData.type=='Expire'?lang.common_cloud_tip8:lang.common_cloud_tip9}}，{{lang.common_cloud_tip13}}<span
            v-if="refundData.type=='Expire'">{{hostData.due_time | formateTime}}</span>{{refundData.type=='Expire'? lang.common_cloud_tip10:lang.common_cloud_tip11}}
          {{lang.common_cloud_tip12}})
        </div>
        <div class="refund-fail" v-if="refundData && refundData.status == 'Reject'">
          ({{lang.common_cloud_tip6}}{{refundData.create_time | formateTime}}{{lang.common_cloud_tip7}}
          {{refundData.type=='Expire'?lang.common_cloud_tip8:lang.common_cloud_tip9}}
          {{lang.common_cloud_tip14}}，
          <el-popover placement="top-start" trigger="hover">
            <span>{{refundData.reject_reason}}</span>
            <span class="reason-text" slot="reference">{{lang.common_cloud_text15}}</span> </el-popover>)
        </div>
      </div> -->
      <div class="top-msg">
        <!-- 实例信息 -->
        <div class="msg-l">
<div class="hezi-overview">
<div class="hezi-illustration" aria-hidden="true"></div>
<div class="hezi-instance hezi-cloud-identity">
<div class="hezi-state-summary">
  <div class="hezi-status-row">
    <div class="hezi-status-label"><i class="hezi-field-icon el-icon-price-tag" aria-hidden="true"></i>{{lang.hezi_detail_service_status}}</div>
    <host-status :id="id" :status="hostData.status" class="hezi-service-status">
      <div class="host-status" @click="goPay" :class="hostData.status">{{hostData.status_name}}</div>
    </host-status>
  </div>
  <div class="hezi-status-row">
    <div class="hezi-status-label"><i class="hezi-field-icon el-icon-odometer" aria-hidden="true"></i>{{lang.hezi_detail_status}}</div>
    <span class="hezi-live-state" :class="status" role="status">{{statusText || lang.common_cloud_text12}}</span>
  </div>
</div>
<dl class="hezi-instance-info"><div><dt><i class="hezi-field-icon el-icon-postcard" aria-hidden="true"></i>{{lang.hezi_detail_instance}}</dt><dd><span class="name hezi-host-name">{{hostData.name}}</span></dd></div>
<div><dt><i class="hezi-field-icon el-icon-location-outline" aria-hidden="true"></i>{{lang.common_cloud_label1}}</dt><dd class="hezi-location"><img v-if="cloudData.data_center?.iso" class="country-img" :src="'/upload/common/country/' + cloudData.data_center.iso + '.png'" :alt="cloudData.data_center?.country_name" :title="cloudData.data_center?.country_name">{{cloudData.data_center?.country_name}} {{cloudData.data_center?.city}}</dd></div>
<div><dt><i class="hezi-field-icon el-icon-date" aria-hidden="true"></i>{{lang.cloud_creat_time}}</dt><dd>{{hostData.active_time | formateTime}}</dd></div></dl></div></div>
<div class="hezi-specs hezi-spec-panel">
  <div v-for="spec in [
         { key: 'cpu', label: 'CPU', capacity: cloudData.cpu, unit: lang.common_cloud_text30,
           rate: $options.heziOverview?.canShowMetrics() ? $options.heziOverview.cpuUsage() : null },
         { key: 'memory', label: lang.common_cloud_text31, capacity: cloudData.memory, unit: configData?.config?.memory_unit,
           rate: $options.heziOverview?.canShowMetrics() ? $options.heziOverview.memoryUsage() : null }
       ]" :key="spec.key" class="info-item hezi-spec-card" :class="'hezi-cloud-' + spec.key">
    <span class="hezi-spec-name">
      <svg class="hezi-spec-glyph" viewBox="0 0 24 24" aria-hidden="true">
        <path v-if="spec.key === 'cpu'" d="M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>
        <path v-else d="M2 6h20v11H2zM5 9h5v5H5zm9 0h5v5h-5zM5 17v3m4-3v3m6-3v3m4-3v3"/>
      </svg>
      {{spec.label}}
    </span>
    <strong class="hezi-spec-capacity">
      <template v-if="spec.capacity != null && spec.capacity !== ''">{{spec.capacity}}<span v-if="spec.unit" class="hezi-spec-unit">{{spec.unit}}</span></template>
      <template v-else>--</template>
    </strong>
    <div class="hezi-spec-reading">
      <span>{{lang.hezi_detail_usage_rate}}</span>
      <span v-if="spec.rate" class="hezi-spec-track" aria-hidden="true"><i :style="{ width: spec.rate }"></i></span>
      <span class="hezi-spec-rate" :class="{ 'is-unavailable': !spec.rate }">{{spec.rate || lang.subaccount_text55}}</span>
    </div>
  </div>
</div>
<section class="hezi-config-group hezi-connection-group">
<div class="l-t">
            <div class="l-t-l">
              <span class="l-t-l-text"> {{lang.hezi_detail_connection_group}}</span>
              <span @click="copyLoginInfo" v-show="rescueStatusData.username" class="copy-btn"> {{lang.copy_login_info}}
              </span>
              <span @click="downloadRpd" style="margin-left: calc(var(--mf-cloud-viewport-unit) * 0.1)" v-loading="downloadLoading"
                v-show="cloudData.image?.image_group_name === 'Windows' || cloudData.image?.image_group_name === 'windows'"
                class="copy-btn" v-if="hostData.status === 'Active'">
                {{lang.download_rpd}}
              </span>
              <el-popover v-if="hostData.status === 'Active'"
                v-show="cloudData.image?.image_group_name === 'Windows' || cloudData.image?.image_group_name === 'windows'"
                placement="top" trigger="hover">
                <div class="sure-remind">{{lang.rdp_tip}}</div>
                <span class="help" slot="reference">?</span>
              </el-popover>
            </div>
            <!-- 模拟物理机运行 -->
            <div class="r-t-r"
              v-if="cloudConfig?.manual_manage === 0 && cloudConfig?.simulate_physical_machine_enable === 1">
              <span>{{lang.simulate_physical}}：</span>
              <el-switch :value="rescueStatusData.simulate_physical_machine" active-color="var(--color-primary)"
                @change="physicalChange" :active-value="1" :inactive-value="0"> </el-switch>
              <el-popover placement="top" trigger="hover" popper-class="physicalPop">
                <div class="sure-remind">{{lang.simulate_physical_tip}}</div>
                <div class="help" slot="reference">?</div>
              </el-popover>
            </div>
          </div>
<div class="l-b"><div class="info-item hezi-info-public-ip" v-if="ipDetails.dedicate_ip"><div class="label"><i class="hezi-field-icon el-icon-connection" aria-hidden="true"></i>{{lang.common_cloud_title3}}:</div><div class="value"><span class="ip" v-if="ipDetails.dedicate_ip">
              {{ipDetails.dedicate_ip}}
              <el-popover placement="top" trigger="hover" v-if="ipDetails.ip_num > 1">
                <div class="ips">
                  <p v-for="(item,index) in allIp" :key="index">
                    {{item}}
                    <i class="el-icon-document-copy base-color" @click="copyIp(item)"></i>
                  </p>
                </div>
                <span slot="reference" class="base-color"> ({{ipDetails.ip_num}}) </span>
              </el-popover>
              <i class="el-icon-document-copy base-color" v-if="ipDetails.ip_num > 0" @click="copyIp(allIp)"></i>
            </span></div></div><div class="info-item hezi-cloud-private-ip" v-if="cloudData.network_type === 'vpc' && cloudData.vpc_private_ip"><div class="value"><span class="vpc-ip" v-if="cloudData.network_type === 'vpc' && cloudData.vpc_private_ip">
              {{lang.vpc_private_ip}}：{{cloudData.vpc_private_ip}}
              <i class="el-icon-document-copy base-color" @click="copyIp(cloudData.vpc_private_ip)"></i>
            </span></div></div>
<div class="info-item">
              <div class="label">{{lang.cloud_os}}:</div>
              <div class="value" :title="cloudData.image?.name">{{ cloudData.image?.name}}</div>
            </div>
<div class="info-item">
              <div class="label">{{lang.common_cloud_label14}}:</div>
              <div class="value">{{rescueStatusData.username}}</div>
            </div>
<div class="info-item" v-if="cloudData.ssh_key?.id > 0 || (cloudData.ssh_key?.id === 0 && (rescueStatusData.password || ($options.computed.canResetInstance && canResetInstance)))">
              <div class="label" v-if="cloudData.ssh_key?.id > 0">{{lang.security_tab1}}:</div>
              <div class="label" v-else>{{lang.common_cloud_label7}}:</div>
              <div class="value" v-if="cloudData.ssh_key?.id === 0">
                <template v-if="rescueStatusData.password">
                  <span>{{isShowPass ? rescueStatusData.password : rescueStatusData.password.replace(/./g, '*')}}</span>
                  <img class="eyes"
                  :src="isShowPass ? '/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloud/pass-show.png':'/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloud/pass-hide.png'"
                  @click="isShowPass=!isShowPass" />
                  <i class="el-icon-document-copy copy-password" @click="copyPass(rescueStatusData.password)"></i>
                </template>
                <span v-else>—</span>
                <button type="button" class="hezi-reset-password" v-if="$options.computed.canResetInstance && canResetInstance"
                  :disabled="!!instanceResetDisabledReason" :title="instanceResetDisabledReason || lang.common_cloud_btn12"
                  :aria-label="lang.common_cloud_btn12" @click="showRePass"><i class="el-icon-refresh" aria-hidden="true"></i></button>
              </div>
              <div class="value" v-else>
                <span style="color: var(--color-primary); cursor: pointer"
                  @click="goSSHpage">{{cloudData.ssh_key?.name}}</span>
              </div>
            </div>
<div class="info-item">
              <div class="label">{{lang.common_cloud_label13}}:</div>
              <div class="value">{{rescueStatusData.port}}</div>
            </div>
<div class="info-item" v-if="Number(cloudConfig?.show_panel_password_enable) === 1">
              <div class="label">{{lang.panel_password}}:</div>
              <div class="value">
                <template v-if="rescueStatusData.panel_pass">
                  <span>{{isShowPanelPass ? rescueStatusData.panel_pass : rescueStatusData.panel_pass.replace(/./g, '*')}}</span>
                  <img class="eyes"
                  :src="isShowPanelPass ? '/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloud/pass-show.png':'/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloud/pass-hide.png'"
                  @click="isShowPanelPass=!isShowPanelPass" />
                  <i class="el-icon-document-copy copy-password" @click="copyPass(rescueStatusData.panel_pass)"></i>
                </template>
                <span v-else>—</span>
              </div>
            </div>
</div></section>
<section class="hezi-config-group hezi-resource-group"><div class="l-b">
<div class="info-item hezi-info-gpu">
              <div class="label">GPU:</div>
              <div class="value">
                <span :title="cloudData.gpu">{{cloudData.gpu || '--'}}</span>
              </div>
            </div>
<div class="info-item hezi-info-bandwidth" v-if="cloudData.line?.bill_type === 'flow'">
              <div class="label">{{lang.mf_flow}}:</div>
              <template v-if="!isDemandFee">
                <div class="value" v-if="cloudData.flow !==0">{{cloudData.flow}}G</div>
                <div class="value" v-else>{{lang.mf_tip28}}</div>
              </template>
              <template v-else>{{lang.mf_demand_fee}}</template>
            </div>
<div class="info-item hezi-info-bandwidth">
              <div class="label">{{lang.mf_bw}}:</div>
              <div class="value">
                <template v-if="cloudData.bw">
                  {{cloudData.bw}}Mbps
                </template>
                <template v-else>{{lang.not_limited}}</template>
              </div>
            </div>
<div class="info-item hezi-info-defense" v-if="cloudData.line?.sync_firewall_rule == 0">
              <div class="label">{{lang.peak_defence}}:</div>
              <div class="value">
                <span v-if="cloudData.peak_defence * 1">{{cloudData.peak_defence}}G</span>
                <span v-else>{{lang.no_defense}}</span>
              </div>
            </div>
<div class="info-item hezi-info-ip-count">
              <div class="label">IPv4{{lang.shoppingCar_goodsNums}}:</div>
              <div class="value">
                <!-- ipDetails.ip_num - cloudData.ipv6_num <= 0 -->
                <template v-if="ipv4Select.length <= 0"> {{lang.mf_none}} </template>
                <template v-else>{{ipv4Select.length}}{{lang.mf_one}}</template>
              </div>
            </div>
<div class="info-item hezi-info-ip-count">
              <div class="label">IPv6{{lang.shoppingCar_goodsNums}}:</div>
              <div class="value">
                <template v-if="cloudData.ipv6_num === 0"> {{lang.mf_none}} </template>
                <template v-else>{{cloudData.ipv6_num}}{{lang.mf_one}}</template>
              </div>
            </div>
</div></section>
<div class="hezi-extra-fields"><div class="l-b">
<div class="info-item" v-for="(item,index) in self_defined_field" :key="item.id">
              <div class="label">{{item.field_name}}:</div>
              <div class="value">
                <span v-if="item.field_type === 'password'">
                  <span v-if="!item.hidenPass && item.value">{{item.value.replace(/./g, '*')}}</span>
                  <span v-else>{{item.value || '--'}}</span>
                </span>
                <span v-else-if="item.field_type === 'textarea'" class="word-pre">{{item.value || '--'}}</span>
                <span v-else>{{item.value || '--'}}</span>
              </div>
              <img class="eyes" v-if="item.field_type === 'password' && item.value"
                :src="item.hidenPass ? '/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloud/pass-show.png' : '/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloud/pass-hide.png'"
                @click="item.hidenPass=! item.hidenPass" />
              <i class="el-icon-document-copy"
                v-if="(item.field_type === 'password' || item.field_type === 'link') && item.value"
                style="font-size: 14px; margin-left: 3px; cursor: pointer; color: var(--color-primary)"
                @click="copyPass(item.value)"></i>
            </div>
<div class="info-item" v-for="(item,index) in customManualField" :key="item.id">
              <div class="label" :title="item.name">{{item.name}}:</div>
              <div class="value">
                <span v-if="item.type === 'password' && item.value">
                  <span v-if="!item.hidenPass">{{item.value.replace(/./g, '*')}}</span>
                  <span v-else>{{item.value || '--'}}</span>
                </span>
                <span v-else :title="item.value || '--'">{{item.value || '--'}}</span>
              </div>
              <img class="eyes" v-if="item.type === 'password' && item.value" :src="item.hidenPass ? '/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloud/pass-show.png' :
                  '/plugins/server/mf_cloud/template/clientarea/pc/default/img/cloud/pass-hide.png'"
                @click="changeCustomPassword(item)" />
              <i class="el-icon-document-copy" v-if="item.value"
                style="font-size: 14px; margin-left: 3px; cursor: pointer; color: var(--color-primary)"
                @click="copyPass(item.value)"></i>
            </div>
</div></div>
</div>
        <section class="hezi-flow-summary" aria-labelledby="hezi-cloud-flow-heading"
          v-if="$options.heziOverview && $options.heziOverview.canShowFlow()">
          <header class="hezi-flow-summary-header">
            <h2 id="hezi-cloud-flow-heading">{{lang.common_cloud_title4}}</h2>
            <div class="hezi-flow-summary-actions" v-if="$options.heziOverview.canBuyFlow()">
              <el-button size="small" type="primary" @click="buyPackage">{{lang.buy_package}}</el-button>
              <flow-packet ref="flowPacket" :id="id" module="mf_cloud" display-mode="dialog"
                :line-type="cloudData.line?.bill_type" :show-package="showPackage"
                :currency_prefix="commonData.currency_prefix" @cancledialog="cancleDialog"
                @sendpackid="$options.heziOverview.startFlowPayment($event)"></flow-packet>
            </div>
          </header>
          <div aria-live="polite" :aria-busy="$options.heziOverview.flowLoading">
            <dl class="hezi-flow-summary-values" v-if="$options.heziOverview.hasFlowQuota()">
              <div>
                <dt>{{lang.hezi_detail_flow_used}}</dt>
                <dd><strong>{{flowData.used || '--'}}</strong> / {{flowData.total || '--'}}</dd>
              </div>
              <div>
                <dt>{{lang.common_cloud_label25}}</dt>
                <dd>{{flowData.leave || '--'}}</dd>
              </div>
              <div v-if="flowData.flow_reset_time || flowData.reset_flow_date">
                <dt>{{lang.common_cloud_label26}}</dt>
                <dd>{{flowData.flow_reset_time || flowData.reset_flow_date || '--'}}</dd>
              </div>
            </dl>
            <p v-else class="hezi-flow-summary-state">
              {{ $options.heziOverview.flowLoading ? lang.hezi_detail_loading_usage : '--' }}
            </p>
            <p v-if="$options.heziOverview.hasFlowQuota() && !$options.heziOverview.flowLoaded && !$options.heziOverview.flowLoading"
              class="hezi-flow-summary-stale">{{lang.hezi_detail_flow_refresh_failed}}</p>
          </div>
        </section>
        <!-- 付款信息 -->
        <div class="hezi-billing hezi-cloud-billing">
<section class="hezi-billing-card hezi-cloud-payment-card">
<div class="hezi-card-heading"><i class="hezi-heading-icon hezi-currency-icon" aria-hidden="true">&#165;</i>
<div class="r-t-l">
              <span class="r-t-l-text">{{lang.cloud_pay_title}}</span>
              <span @click="applyCashback" class="common-cashback" v-if="isShowCashBtn">{{lang.apply_cashback}}</span>
            </div>
<span class="history-bill" v-if="hostData.status === 'Grace' || hostData.status === 'Keep'"
              @click="showBillList">{{lang.mf_demand_tip19}}</span>
</div>
<div class="hezi-billing-rows">
<div class="row-l hezi-billing-row" v-if="!isDemandFee">
                <div class="label">{{lang.cloud_due_time}}:</div>
                <div class="value" :class="isRead?'red':''">{{hostData.due_time | formateTime}}</div>
              </div>
<div class="row-l hezi-billing-row" v-else>
                <div class="label">{{lang.mf_demand_tip4}}:</div>
                <div class="value">{{hostData.next_payment_time | formateTime}}</div>
              </div>
<div class="row-l hezi-billing-row">
                <div class="label">{{lang.cloud_pay_style}}:</div>
                <div class="value" v-if="!isDemandFee">
                  {{hostData.billing_cycle_name + lang.common_cloud_text17}}
                  <span class="renew-btn" v-if="hostData.product_on_demand?.duration_to_on_demand
                    && hostData.change_billing_cycle_id === 0
                    && cloudData.line?.bill_type === 'bw'
                    && cloudData.line?.sync_firewall_rule != 1" @click="tranferDemand">
                    {{lang.mf_demand}}
                  </span>
                  <template v-if="hostData.change_billing_cycle_id">
                    ({{lang.mf_demand_tip24}})
                    <span class="renew-btn" @click="cancelTransferDemand">{{lang.mf_demand_tip16}}</span>
                  </template>
                </div>
                <div class="value" v-else>
                  {{lang.mf_demand_fee}}
                  <span class="renew-btn" v-if="canTransfer" @click="showRenew('demand')">{{lang.mf_demand_tip5}}</span>
                </div>
              </div>
<div class="hezi-cloud-renew-line">
<div class="row-l hezi-billing-row" v-if="!isDemandFee">
                <div class="label">{{lang.cloud_re_text}}:</div>
                <div class="value">{{commonData.currency_prefix + showRenewPrice + commonData.currency_suffix}}</div>
              </div>
<div class="row-l hezi-billing-row" v-else>
                <div class="label">{{lang.mf_demand_tip18}}:</div>
                <div class="value">{{commonData.currency_prefix + hostData.renew_amount}}/{{lang.mf_hour}}</div>
              </div>
<template v-if="isRenewPlugin && hostData.change_billing_cycle_id === 0">
              <span v-show="hostData.status == 'Active' || hostData.status == 'Suspended'"
                v-loading="renewBtnLoading" class="top-renew-btn" @click="showRenew"
                v-if="!refundData || refundData || (refundData && refundData.status=='Cancelled') || (refundData && refundData.status=='Reject')">{{lang.cloud_re_btn}}</span>
              <span v-show="hostData.status == 'Active'" class="top-renew-btn-disable" v-else>{{lang.cloud_re_btn}}
              </span>
            </template>
</div>
<div class="row hezi-billing-row hezi-cloud-demand-flow" v-if="isDemandFee && cloudData.line?.bill_type === 'flow'">
              <div class="row-l">
                <div class="label">{{lang.mf_flow}}:</div>
                <div class="value">{{commonData.currency_prefix + hostData.on_demand_flow_price}}/GB</div>
              </div>
            </div>
</div></section>
<section class="hezi-billing-card hezi-cloud-order-card">
<div class="hezi-card-heading"><span class="hezi-heading-icon" aria-hidden="true"><svg class="hezi-icon"><use href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/img/cloudDetail/detail-icons.svg#order"></use></svg></span><h2>{{lang.hezi_detail_order}}</h2></div>
<div class="hezi-billing-rows">
<div class="row-r hezi-billing-row">
                <div class="label">{{lang.cloud_creat_time}}:</div>
                <div class="value">{{hostData.active_time | formateTime}}</div>
              </div>
<div class="row-r hezi-billing-row" v-if="!isDemandFee">
                <div class="label">{{lang.cloud_first_pay}}:</div>
                <div class="value">
                  {{commonData.currency_prefix + hostData.first_payment_amount + commonData.currency_suffix}}
                </div>
              </div>
<div class="row-r hezi-billing-row" v-if="isDemandFee">
                <div class="label">{{lang.mf_demand_tip6}}:</div>
                <div class="value">
                  {{hostData.auto_release_time | formateTime}}
                  <template v-if="hostData.product_on_demand?.client_auto_delete">
                    <span class="renew-btn" @click="handleReleaseTime"
                      v-if="hostData.auto_release_time === 0">{{lang.mf_demand_tip8}}</span>
                    <span class="renew-btn" v-else @click="submitReleaseTime">{{lang.common_cloud_btn29}}</span>
                  </template>
                </div>
              </div>
<div class="row-r hezi-billing-row">
                <div class="label">{{lang.cloud_code}}:</div>
                <div class="value" :title="codeString">{{codeString?codeString:'--'}}</div>
              </div>
</div></section>
<section class="hezi-billing-card hezi-auto-renew hezi-cloud-auto-renew"><div class="hezi-card-heading">
<span class="hezi-heading-icon" aria-hidden="true"><svg class="hezi-icon"><use href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/img/cloudDetail/detail-icons.svg#shield"></use></svg></span>
<div class="r-t-r" v-show="hostData.status == 'Active'"
              v-if="isRenewPlugin && !isDemandFee && hostData.change_billing_cycle_id === 0">
              <span>{{lang.common_cloud_text16}}：</span>
              <!-- <el-switch v-model="isShowPayMsg" active-color="var(--color-primary)" @change="autoRenewChange">
              </el-switch> -->
              <auto-renew v-if="hasAutoRenew" :id="id" :is-auto-renew="isShowPayMsg" @update="getRenewStatus">
              </auto-renew>
              <el-popover placement="top" trigger="hover">
                <div class="sure-remind">{{lang.common_cloud_tip15}}</div>
                <div class="help" slot="reference">?</div>
              </el-popover>
            </div>
</div><p class="hezi-cloud-auto-hint">{{lang.hezi_detail_auto_renew_hint}}</p></section></div>
      </div>

      <el-tabs class="tabs" v-model="activeName" @tab-click="handleClick"
        v-show="(hostData.status === 'Active' || hostData.status === 'Grace') && !initLoading">
        <el-tab-pane :label="lang.common_cloud_tab1" name="1"
          v-if="cloudData.type !== 'hyperv' && cloudConfig?.manual_manage === 0"><span slot="label" class="hezi-cloud-tab-label"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/img/cloudDetail/detail-icons.svg#chart"></use></svg>{{lang.common_cloud_tab1}}</span>
          <el-select class="time-select" v-model="chartSelectValue" @change="chartSelectChange">
            <el-option value="1" :label="lang.common_cloud_label15"></el-option>
            <el-option value="2" :label="lang.common_cloud_label16"></el-option>
            <el-option value="3" :label="lang.common_cloud_label17"></el-option>
          </el-select>

          <div class="echart-main">
            <!-- cpu用量图 -->
            <div id="cpu-echart" class="my-echart" v-loading="echartLoading1"></div>
            <!-- 网络带宽 -->
            <div id="bw-echart" class="my-echart" v-loading="echartLoading2"></div>
            <!-- 磁盘IO -->
            <div id="disk-io-echart" class="my-echart" v-loading="echartLoading3"></div>
            <!-- 内存用量 -->
            <div id="memory-echart" class="my-echart" v-loading="echartLoading4"></div>
          </div>
        </el-tab-pane>
        <el-tab-pane :label="lang.common_cloud_tab2" name="2"><span slot="label" class="hezi-cloud-tab-label"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/img/cloudDetail/detail-icons.svg#server"></use></svg>{{lang.common_cloud_tab2}}</span>
          <!-- 管理 -->
          <div class="manage-content">
            <!-- 第一行 -->
            <el-row>
              <el-col :span="8">
                <div class="manage-item hezi-cloud-operation-power" role="button" tabindex="0" @click="showPowerDialog" @keydown.enter.self.prevent="showPowerDialog" @keydown.space.self.prevent="showPowerDialog">
                  <div class="item-top">
                    <el-select v-model="powerStatus" @click.native.stop>
                      <el-option v-for="item in powerList" :key="item.id" :value="item.value"
                        :label="item.label"></el-option>
                    </el-select>
                    <div class="item-top-btn">{{lang.common_cloud_btn10}}</div>
                  </div>
                  <div class="item-bottom">
                    <div class="bottom-row">{{lang.common_cloud_tip16}}</div>
                  </div>
                </div>
              </el-col>
              <el-col :span="8">
                <button type="button" class="manage-item hezi-cloud-operation-console" @click="getVncUrl" :disabled="!cloudConfig || cloudConfig.manual_resource_control_mode === 'not_support' || loading2">
                  <span class="item-top-btn" style="background: #eee; cursor: not-allowed; color: #999"
                    v-if="cloudConfig?.manual_resource_control_mode === 'not_support'">
                    {{lang.common_cloud_btn11}}
                  </span>
                  <span class="item-top-btn" v-loading="loading2" v-else>{{lang.common_cloud_btn11}}
                  </span>
                  <span class="item-bottom">
                    <span class="bottom-row">{{lang.common_cloud_tip17}}</span>
                    <span class="bottom-row">{{lang.common_cloud_tip18}}</span>
                  </span>
                </button>
              </el-col>
              <el-col :span="8">
                <button type="button" class="manage-item hezi-cloud-operation-password" @click="showRePass"
                  :disabled="!!($options.computed.instanceResetDisabledReason && instanceResetDisabledReason)"
                  :title="$options.computed.instanceResetDisabledReason && instanceResetDisabledReason">
                  <span class="item-top-btn">{{lang.common_cloud_btn12}}</span>
                  <span class="item-bottom">
                    <span class="bottom-row">{{lang.common_cloud_tip19}}</span>
                    <span class="bottom-row">{{lang.common_cloud_tip20}}</span>
                  </span>
                </button>
              </el-col>
              <!-- 第二行 -->
              <el-col :span="8" v-if="cloudConfig && cloudConfig.manual_resource_control_mode !== 'not_support'">
                <button type="button" class="manage-item hezi-cloud-operation-rescue" @click="isRescue ? showQuitRescueDialog() : showRescueDialog()">
                  <span class="item-top-btn" v-if="!isRescue">{{lang.common_cloud_btn13}}</span>
                  <span class="item-top-btn" v-else>{{lang.common_cloud_btn14}}</span>
                  <span class="item-bottom">
                    <span class="bottom-row">{{lang.common_cloud_tip21}}</span>
                    <span class="bottom-row">{{lang.common_cloud_tip22}}</span>
                  </span>
                </button>
              </el-col>
              <!-- 手动资源不支持控制方式的时候，同时显示救援，和退出救援 -->
              <template v-else>
                <el-col :span="8">
                  <button type="button" class="manage-item hezi-cloud-operation-rescue" @click="showRescueDialog">
                    <span class="item-top-btn">{{lang.common_cloud_btn13}}</span>
                    <span class="item-bottom">
                      <span class="bottom-row">{{lang.common_cloud_tip21}}</span>
                      <span class="bottom-row">{{lang.common_cloud_tip22}}</span>
                    </span>
                  </button>
                </el-col>
                <el-col :span="8">
                  <button type="button" class="manage-item hezi-cloud-operation-rescue" @click="showQuitRescueDialog">
                    <span class="item-top-btn">{{lang.common_cloud_btn14}}</span>
                    <span class="item-bottom">
                      <span class="bottom-row">{{lang.common_cloud_tip21}}</span>
                      <span class="bottom-row">{{lang.common_cloud_tip22}}</span>
                    </span>
                  </button>
                </el-col>
              </template>

              <el-col :span="8">
                <button type="button" class="manage-item hezi-cloud-operation-reinstall" @click="showReinstall">
                  <span class="item-top-btn">{{lang.common_cloud_btn15}}</span>
                  <span class="item-bottom">
                    <span class="bottom-row">{{lang.common_cloud_tip23}}</span>
                  </span>
                </button>
              </el-col>
              <el-col :span="8">
                <button type="button" class="manage-item hezi-cloud-operation-upgrade" @click="showUpgrade" :disabled="hostData.change_billing_cycle_id !== 0">
                  <!-- v-if="cloudConfig?.manual_manage === 0"  style="background: #eee; cursor: not-allowed; color: #999"-->
                  <span class="item-top-btn" v-if="hostData.change_billing_cycle_id === 0">
                    {{lang.common_cloud_btn16}}
                  </span>
                  <span class="item-top-btn" v-else style="background: #eee; cursor: not-allowed; color: #999">
                    {{lang.common_cloud_btn16}}
                  </span>
                  <span class="item-bottom">
                    <span class="bottom-row">{{lang.common_cloud_tip24}}</span>
                  </span>
                </button>
              </el-col>
              <el-col :span="8">
                <button type="button" class="manage-item hezi-cloud-operation-upgrade" @click="productUpgradeCanOperate ? showProductUpgrade() : ''" :disabled="hostData.change_billing_cycle_id !== 0 || !productUpgradeCanOperate">
                  <span class="item-top-btn" :class="{'product-upgrade-disabled': !productUpgradeAvailable || productUpgradeLoading}"
                    v-loading="productUpgradeLoading"
                    v-if="hostData.change_billing_cycle_id === 0">
                    {{lang.mf_cloud_product_upgrade_title}}
                  </span>
                  <span class="item-top-btn" v-else style="background: #eee; cursor: not-allowed; color: #999">
                    {{lang.mf_cloud_product_upgrade_title}}
                  </span>
                  <span class="item-bottom">
                    <span class="bottom-row">{{lang.mf_cloud_product_upgrade_desc}}</span>
                  </span>
                </button>
              </el-col>
              <!-- 第三行 -->
              <el-col :span="8">
                <button type="button" class="manage-item" disabled>
                  <span class="item-top-btn" style="background: #eee; cursor: not-allowed; color: #999">
                    {{lang.common_cloud_btn17}}
                  </span>
                  <span class="item-bottom">
                    <span class="bottom-row">{{lang.common_cloud_tip25}}</span>
                  </span>
                </button>
              </el-col>
              <el-col :span="8">
                <button type="button" class="manage-item" disabled>
                  <span class="item-top-btn" style="background: #eee; cursor: not-allowed; color: #999">
                    {{lang.common_cloud_btn18}}
                  </span>
                  <span class="item-bottom">
                    <span class="bottom-row">{{lang.common_cloud_tip26}}</span>
                  </span>
                </button>
              </el-col>
              <el-col :span="8">
                <button type="button" class="manage-item" disabled>
                  <span class="item-top-btn" style="background: #eee; cursor: not-allowed; color: #999">
                    {{lang.common_cloud_btn19}}
                  </span>
                  <span class="item-bottom">
                    <span class="bottom-row">{{lang.common_cloud_tip27}}</span>
                  </span>
                </button>
              </el-col>
            </el-row>
          </div>
        </el-tab-pane>
        <!-- 磁盘 -->
        <el-tab-pane :label="lang.common_cloud_tab3" name="3" v-if="cloudConfig?.manual_manage === 0"><span slot="label" class="hezi-cloud-tab-label"><i class="el-icon-receiving" aria-hidden="true"></i>{{lang.common_cloud_tab3}}</span>
          <div class="disk-top-operation" v-if="!isPackage">
            <el-button v-if="trueDiskLength != 0" type="primary" class="btn1"
              @click="showExpansion">{{lang.common_cloud_btn20}}</el-button>
          </div>
          <div class="no-disk" v-if="diskList.length == 0">
            <span class="text">{{lang.common_cloud_text18}}</span>
            <span class="text2">{{lang.common_cloud_text19}}</span>
          </div>
          <div class="yes-disk" v-else>
            <div class="main-table">
              <el-table v-loading="diskLoading" :data="diskList" style="width: 100%">
                <el-table-column prop="name" :label="lang.common_cloud_label18" min-width="300" align="left">
                </el-table-column>
                <el-table-column prop="create_time" min-width="200" :label="lang.common_cloud_label19" align="left">
                  <template slot-scope="scope"> {{scope.row.create_time | formateTime}} </template>
                </el-table-column>
                <el-table-column prop="size" :label="lang.common_cloud_label20" min-width="120" align="left"
                  :show-overflow-tooltip="true">
                  <template slot-scope="scope">
                    <span>{{scope.row.size + 'G'}}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="disk_limit" :label="lang.disk_limit" min-width="280" align="left"
                  :show-overflow-tooltip="true" v-if="showDiskLimitColumn">
                  <template slot-scope="scope">
                    <span v-if="!scope.row.disk_limit || scope.row.disk_limit == 0">{{lang.mf_no}}</span>
                    <span v-else>{{lang.disk_limit_read_bytes}}：{{scope.row.read_bytes}}/{{scope.row.write_bytes}} MB/s、{{lang.disk_limit_read_iops}}：{{scope.row.read_iops}}/{{scope.row.write_iops}} IOPS/s</span>
                  </template>
                </el-table-column>
                <el-table-column prop="op" :label="lang.common_cloud_label30" width="150" align="left"
                  :show-overflow-tooltip="true">
                  <template slot-scope="scope">
                    <span class="text-btn" v-if="scope.row.id > 0 && scope.row.type2 === 'data' && scope.row.status === 0"
                      @click="handelMount(scope.row.id)">{{lang.common_cloud_title16}}</span>
                    <span class="text-btn" v-if="scope.row.id > 0 && scope.row.type2 === 'data' && scope.row.status === 1"
                      @click="handelUnload(scope.row.id)">{{lang.common_cloud_title17}}</span>
                    <span class="text-btn" v-if="(scope.row.id > 0 || scope.row.local_key) && scope.row.type2 !== 'system' && scope.row.is_free !== 1 && !isPackage"
                      @click="handelDelete(scope.row.id || scope.row.local_key)">
                      {{lang.referral_btn4}}
                    </span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
          <span v-show="dataDiskList.length > 0 && !isPackage " class="buy-btn" @click="showDg">
            {{lang.common_cloud_btn22}}
          </span>
          <!-- 弹性磁盘 -->
          <div class="yes-disk net" v-if="elasticDisk.length > 0 && !isSync">
            <div class="title top-box">
              <span>{{lang.elastic_disk}}</span>
              <div></div>
            </div>
            <div class="main-table">
              <el-table v-loading="elasticDiskLoading" :data="elasticDisk" style="width: 100%">
                <el-table-column prop="name" :label="lang.common_cloud_label18" min-width="300" align="left">
                </el-table-column>
                <el-table-column prop="due_time" min-width="200" :label="lang.common_cloud_text144" align="left">
                  <template slot-scope="scope"> {{scope.row.due_time | formateTime}} </template>
                </el-table-column>
                <el-table-column prop="size" :label="lang.common_cloud_label20" min-width="120" align="left"
                  :show-overflow-tooltip="true">
                  <template slot-scope="scope">
                    <span>{{scope.row.size + 'G'}}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="disk_limit" :label="lang.disk_limit" min-width="280" align="left"
                  :show-overflow-tooltip="true">
                  <template slot-scope="scope">
                    <span v-if="!scope.row.disk_limit || scope.row.disk_limit == 0">{{lang.mf_no}}</span>
                    <span v-else>{{lang.disk_limit_read_bytes}}：{{scope.row.read_bytes}}/{{scope.row.write_bytes}} MB/s、{{lang.disk_limit_read_iops}}：{{scope.row.read_iops}}/{{scope.row.write_iops}} IOPS/s</span>
                  </template>
                </el-table-column>
                <el-table-column prop="op" :label="lang.common_cloud_label30" width="150" align="left"
                  :show-overflow-tooltip="true">
                  <template slot-scope="{row}">
                    <a href="javascript:;" class="ip-btn" v-if="!row.rel_host_id"
                      @click="handlerConnect('mf_cloud_disk','add',row)">{{lang.common_cloud_title16}}</a>
                    <a href="javascript:;" class="ip-btn" v-if="row.rel_host_id === id"
                      @click="handlerConnect('mf_cloud_disk','cancle',row)">{{lang.common_cloud_title17}}</a>
                    <a :href="`productdetail.htm?id=${row.id}`" class="ip-btn"
                      target="_blank">{{lang.cloud_table_head_5}}</a>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-tab-pane>
        <el-tab-pane :label="lang.common_cloud_tab4" name="4" v-if="cloudConfig?.manual_manage === 0"><span slot="label" class="hezi-cloud-tab-label"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/img/cloudDetail/detail-icons.svg#network"></use></svg>{{lang.common_cloud_tab4}}</span>
          <div class="net">
            <!-- 公网IP -->
            <div class="title top-box">
              <span>{{lang.common_cloud_title3}}</span>
              <div class="flow-btn" type="primary" @click="showIpDia" v-if="!isPackage">{{lang.common_cloud_title18}}
              </div>
            </div>
            <!-- ipv4 -->
            <div class="main_table">
              <el-table v-loading="netLoading" :data="netDataList" style="width: 100%; margin-bottom: calc(var(--mf-cloud-viewport-unit) * 0.2)">
                <el-table-column prop="ip" :label="lang.common_cloud_label21" min-width="200" align="left">
                </el-table-column>
                <el-table-column prop="gateway" min-width="200" :label="lang.common_cloud_label22" align="left">
                  <template slot-scope="{row}"> {{row.gateway || '--'}} </template>
                </el-table-column>
                <el-table-column prop="subnet_mask" min-width="200" :label="lang.common_cloud_label23" align="left">
                  <template slot-scope="{row}"> {{row.subnet_mask || '--'}} </template>
                </el-table-column>
              </el-table>
              <pagination :page-data="netParams" v-if="netParams.total" @sizechange="netSizeChange"
                @currentchange="netCurrentChange"> </pagination>
            </div>
            <!-- ipv6 -->
            <div class="main_table" style="margin-top: calc(var(--mf-cloud-viewport-unit) * 0.2)" v-if="cloudData.network_type !== 'vpc'">
              <el-table v-loading="ipv6Loading" :data="ipv6DataList" style="width: 100%; margin-bottom: calc(var(--mf-cloud-viewport-unit) * 0.2)">
                <el-table-column prop="ipv6" :label="lang.ipv6_address" min-width="200" align="left"> </el-table-column>
                <el-table-column prop="gateway" min-width="200" :label="lang.common_cloud_label22" align="left">
                  <template slot-scope="{row}"> {{row.gateway || '--'}} </template>
                </el-table-column>
                <el-table-column prop="subnet_mask" min-width="200" :label="lang.common_cloud_label23" align="left">
                  <template slot-scope="{row}"> {{row.subnet_mask || '--'}} </template>
                </el-table-column>
              </el-table>
              <pagination :page-data="ipv6Params" v-if="ipv6Params.total" @sizechange="ipv6SizeChange"
                @currentchange="netCurrentChange"> </pagination>
            </div>
            <!-- 弹性IP -->
            <div class="title top-box" v-if="elasticList.length > 0 && !isSync">
              <span>{{lang.public_elastic_ip}}</span>
              <div></div>
            </div>
            <div class="main_table" v-if="elasticList.length > 0 && !isSync">
              <el-table v-loading="elasticLoading" :data="elasticList" style="width: 100%; margin-bottom: calc(var(--mf-cloud-viewport-unit) * 0.2)">
                <el-table-column prop="ip" :label="lang.common_cloud_label21" min-width="200" align="left">
                </el-table-column>
                <el-table-column prop="gateway" min-width="200" :label="lang.common_cloud_label22" align="left">
                </el-table-column>
                <el-table-column prop="subnet_mask" min-width="200" :label="lang.common_cloud_label23" align="left">
                </el-table-column>
                <el-table-column prop="due_time" :label="lang.cloud_table_head_4" width="200">
                  <template slot-scope="scope"> {{scope.row.due_time | formateTime}} </template>
                </el-table-column>
                <el-table-column prop="op" :label="lang.finance_label6" width="200">
                  <template slot-scope="{row}">
                    <a href="javascript:;" class="ip-btn" v-if="!row.rel_host_id"
                      @click="handlerConnect('mf_cloud_ip','add',row)">{{lang.allocation}}</a>
                    <a href="javascript:;" class="ip-btn" v-if="row.rel_host_id === id"
                      @click="handlerConnect('mf_cloud_ip','cancle',row)">{{lang.idle}}</a>
                    <a :href="`productdetail.htm?id=${row.id}`" class="ip-btn"
                      target="_blank">{{lang.cloud_table_head_5}}</a>
                  </template>
                </el-table-column>
              </el-table>
              <pagination :page-data="elasticParams" @sizechange="elasticSizeChange"
                @currentchange="elasticCurrentChange"> </pagination>
            </div>
            <!-- VPC -->
            <template v-if="cloudData.network_type === 'vpc'">
              <div class="title top-box">
                <span>{{lang.common_cloud_title19}}</span>
                <div class="flow-btn" type="primary" @click="handelAddVpc">{{lang.common_cloud_title20}}</div>
              </div>
              <div class="main_table">
                <el-table v-loading="vpcLoading" :data="vpcDataList" style="width: 100%; margin-bottom: calc(var(--mf-cloud-viewport-unit) * 0.2)">
                  <el-table-column prop="name" min-width="300" :label="lang.common_cloud_title21" align="left">
                  </el-table-column>
                  <el-table-column prop="ips" width="300" :label="lang.common_cloud_title22" align="left">
                    <template slot-scope="scope">
                      {{scope.row.ips || '--'}}
                    </template>
                  </el-table-column>
                  <el-table-column min-width="300" :label="lang.common_cloud_title23" align="left">
                    <template slot-scope="scope">
                      <el-tooltip placement="top" v-if="scope.row.host.length > 1">
                        <div slot="content">
                          <template v-for="items in scope.row.host"> {{items.name}}<br /> </template>
                        </div>
                        <span v-if="scope.row.host.length > 1">{{scope.row.host[0].name}}...</span>
                      </el-tooltip>
                      <span v-else-if="scope.row.host.length === 1">{{scope.row.host[0].name }}</span>
                      <span v-else>--</span>
                    </template>
                  </el-table-column>
                  <el-table-column width="200" :label="lang.common_cloud_label30" align="left">
                    <template slot-scope="scope">
                      <span class="text-btn" @click="handelEngine(scope.row)">{{lang.common_cloud_title24}}</span>
                      <span class="text-btn" @click="handDelVpc(scope.row.id)">{{lang.common_cloud_title25}}</span>
                    </template>
                  </el-table-column>
                </el-table>
                <pagination :page-data="vpcParams" @sizechange="vpcSizeChange" @currentchange="vpcCurrentChange">
                </pagination>
              </div>
            </template>
            <!-- 安全组：2025.11.25下游也支持安全组 v-if="!isSync" -->
            <template>
              <div class="title">{{lang.common_cloud_title26}}</div>
              <div class="safe-conten">
                <div class="safe-box" v-if="cloudData.security_group && cloudData.security_group.id !==0">
                  <span>{{lang.common_cloud_title27}} <span
                      style="color: var(--color-primary)">{{cloudData.security_group.name}}</span></span>
                  <div class="flow-btn" @click="goSecurityPage">{{lang.common_cloud_title28}}</div>
                </div>
                <div class="safe-box" v-else>
                  <span>{{lang.common_cloud_title29}}</span>
                  <div class="flow-btn" type="primary" @click="handelSafeOpen">{{lang.common_cloud_title30}}</div>
                </div>
              </div>
            </template>
            <template v-if="cloudData.type !== 'hyperv'">
              <!-- 流量包 -->
              <div class="title flow-box">
                {{lang.common_cloud_title4}}
                <el-button type="primary" size="small" @click="buyPackage"
                  v-if="$options.heziOverview && $options.heziOverview.canBuyFlow()">{{lang.buy_package}}</el-button>
              </div>
              <div class="flow-content" v-if="!isDemandFee">
                <div class="flow-item">
                  <div class="flow-label">{{lang.common_cloud_label24}}:</div>
                  <div class="flow-value">{{flowData.total}}</div>
                </div>
                <div class="flow-item">
                  <div class="flow-label">{{lang.common_cloud_label25}}:</div>
                  <div class="flow-value">{{flowData.leave}}</div>
                </div>
                <div class="flow-item" v-if="flowData.flow_reset_time || flowData.reset_flow_date">
                  <div class="flow-label">{{lang.common_cloud_label26}}:</div>
                  <div class="flow-value">{{flowData.flow_reset_time || flowData.reset_flow_date || '--'}}</div>
                </div>
              </div>
              <el-select class="time-select" v-model="chartSelectValue" @change="chartSelectChange">
                <el-option value="1" :label="lang.common_cloud_label15"></el-option>
                <el-option value="2" :label="lang.common_cloud_label16"></el-option>
                <el-option value="3" :label="lang.common_cloud_label17"></el-option>
              </el-select>
              <div class="echart-main">
                <!-- 网络流量 -->
                <div id="flow-echart" class="my-echart" v-loading="echartLoading2"></div>
              </div>
            </template>
          </div>
        </el-tab-pane>
        <!-- nat转发建站 -->
        <el-tab-pane :label="calcNat" name="nat"
          v-if="(cloudData.nat_acl_limit || cloudData.nat_web_limit) && cloudConfig?.manual_manage === 0"><span slot="label" class="hezi-cloud-tab-label"><i class="el-icon-connection" aria-hidden="true"></i>{{calcNat}}</span>
          <div class="main-content" v-if="cloudData.nat_acl_limit > 0">
            <div class="content-top">
              <div class="top-title">NAT{{lang.nat_acl}} （{{aclList.length}}/{{cloudData.nat_acl_limit}}）</div>
              <div class="top-btn nat-btn" @click="showCreateNat('acl')"
                v-if="aclList.length < cloudData.nat_acl_limit">{{lang.invoice_text47}}{{lang.nat_acl}}</div>
            </div>
            <div class="main-table">
              <el-table v-loading="aclLoading" :data="aclList" style="width: 100%">
                <el-table-column prop="id" label="ID" width="100"> </el-table-column>
                <el-table-column prop="name" :label="lang.common_cloud_title21" :show-overflow-tooltip="true">
                </el-table-column>
                <el-table-column prop="ip" :label="lang.forward_ip_port" :show-overflow-tooltip="true" min-width="150">
                  <template slot-scope="{row}">
                    <span>{{row.ip}}</span>
                    <i class="el-icon-document-copy base-color" @click="copyIp(row.ip)"></i>
                  </template>
                </el-table-column>
                <el-table-column prop="int_port" :label="lang.int_port" width="150" :show-overflow-tooltip="true">
                </el-table-column>
                <el-table-column prop="protocol" :label="lang.protocol" width="150" :show-overflow-tooltip="true">
                  <template slot-scope="{row}"> {{calcProtocol(row.protocol)}} </template>
                </el-table-column>
                <el-table-column width="100" :label="lang.common_cloud_label30" align="left">
                  <template slot-scope="{row, $index}">
                    <span class="text-btn" @click="handDelacl(row)"
                      v-if="$index !== aclList.length - 1">{{lang.common_cloud_title25}}</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
          <div class="main-content" v-if="cloudData.nat_web_limit > 0">
            <div class="content-top">
              <div class="top-title">NAT{{lang.nat_web}} （{{webList.length}}/{{cloudData.nat_web_limit}}）</div>
              <div class="top-btn nat-btn" @click="showCreateNat('web')"
                v-if="webList.length < cloudData.nat_web_limit">{{lang.invoice_text47}}{{lang.nat_web}}</div>
            </div>
            <div class="main-table">
              <el-table v-loading="webLoading" :data="webList" style="width: 100%">
                <el-table-column prop="id" label="ID" width="100"> </el-table-column>
                <el-table-column prop="domain" :label="lang.domain" :show-overflow-tooltip="true"> </el-table-column>
                <el-table-column prop="ext_port" :label="lang.ext_port" width="150" :show-overflow-tooltip="true">
                </el-table-column>
                <el-table-column prop="int_port" :label="lang.int_port" width="150" :show-overflow-tooltip="true">
                </el-table-column>
                <el-table-column width="100" :label="lang.common_cloud_label30" align="left">
                  <template slot-scope="{row}">
                    <span class="text-btn" @click="handDelweb(row)">{{lang.common_cloud_title25}}</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane :label="cloudData.type === 'hyperv' ? lang.common_cloud_title5 : lang.common_cloud_tab5" name="5"
          v-if="cloudConfig?.manual_manage === 0"><span slot="label" class="hezi-cloud-tab-label"><i class="el-icon-copy-document" aria-hidden="true"></i>{{cloudData.type === 'hyperv' ? lang.common_cloud_title5 : lang.common_cloud_tab5}}</span>
          <div v-if="$options.methods.openCronForm && cronEnabled" class="main-content mf-cloud-cron-snap">
            <div class="content-top">
              <div class="top-title">
                {{cronText.title}}
                <el-tooltip v-if="cronTimePeriods.length" placement="top" effect="light">
                  <div slot="content">
                    <div>{{cronText.timePeriod}}</div>
                    <div v-for="(period, index) in cronTimePeriods" :key="index">{{period.start}} - {{period.end}}</div>
                  </div>
                  <i class="el-icon-warning-outline" tabindex="0" :aria-label="cronText.timePeriod"
                    style="margin-left: .25em; color: #e6a23c; cursor: help;"></i>
                </el-tooltip>
              </div>
              <button type="button" class="top-btn" :disabled="cronCreateDisabled" @click="openCronForm">
                {{cronText.create}}
              </button>
            </div>
            <div class="main-table" v-loading="cronLoading">
              <template v-if="cronError">
                <el-alert :title="cronError" type="error" :closable="false" show-icon></el-alert>
                <el-button type="text" @click="loadCronPlans">{{cronText.retry}}</el-button>
              </template>
              <template v-else>
                <el-table :data="cronPlans" :empty-text="cronLoading ? cronText.loading : cronText.empty">
                  <el-table-column :label="cronText.type" min-width="105">
                    <template slot-scope="scope">{{cronText[scope.row.type]}}</template>
                  </el-table-column>
                  <el-table-column :label="cronText.disk" min-width="140" show-overflow-tooltip>
                    <template slot-scope="scope">{{cronDiskNames(scope.row)}}</template>
                  </el-table-column>
                  <el-table-column prop="point" :label="cronText.point" min-width="100"></el-table-column>
                  <el-table-column :label="cronText.frequency" min-width="105">
                    <template slot-scope="scope">{{scope.row.frequency}} {{cronText[scope.row.cycle]}}</template>
                  </el-table-column>
                  <el-table-column :label="lang.common_cloud_label30" width="95">
                    <template slot-scope="scope">
                      <el-button type="text" :disabled="cronLoading || cronDeleting || cronSaving"
                        @click="removeCronPlan(scope.row)">{{cronText.remove}}</el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </template>
            </div>
            <el-dialog :title="cronText.create" :visible.sync="cronFormVisible" width="calc(var(--mf-cloud-viewport-unit) * 6.8)" top="6vh" append-to-body
              custom-class="mf-cloud-cron-snap-dialog" :close-on-click-modal="false" :close-on-press-escape="!cronSaving"
              :show-close="!cronSaving">
              <el-alert :title="cronText.quota" type="info" :closable="false" show-icon></el-alert>
              <el-form label-position="top" :disabled="cronSaving" @submit.native.prevent="saveCronPlan">
                <el-form-item :label="cronText.type" required>
                  <el-select v-model="cronForm.type">
                    <el-option v-for="option in cronTypeOptions" :key="option.value" :label="option.text" :value="option.value"></el-option>
                  </el-select>
                </el-form-item>
                <el-form-item :label="cronText.disk" required>
                  <el-select v-model="cronForm.disk" multiple filterable collapse-tags :loading="cronDiskLoading" :no-data-text="cronText.noDisks">
                    <el-option v-for="disk in cronDisks" :key="disk.id" :value="disk.id" :label="disk.name || String(disk.id)"></el-option>
                  </el-select>
                  <div v-if="cronDiskError" role="alert">
                    {{cronDiskError}} <el-button type="text" @click="loadCronDisks">{{cronText.retry}}</el-button>
                  </div>
                </el-form-item>
                <el-form-item :label="cronText.point" required>
                  <el-time-picker v-model="cronForm.point" format="HH:mm" value-format="HH:mm" :clearable="false"></el-time-picker>
                </el-form-item>
                <el-form-item :label="cronText.frequency" required>
                  <div class="mf-cloud-cron-snap-dialog__interval">
                    <el-input-number v-model="cronForm.frequency" :min="1" :max="24" :precision="0"></el-input-number>
                    <el-select v-model="cronForm.cycle" :aria-label="cronText.cycle">
                      <el-option v-for="option in cronCycleOptions" :key="option.value" :label="option.text" :value="option.value"></el-option>
                    </el-select>
                  </div>
                </el-form-item>
              </el-form>
              <el-alert v-if="cronFormError" :title="cronFormError" type="error" :closable="false" show-icon></el-alert>
              <div slot="footer" class="dialog-footer">
                <button type="button" class="btn-ok" :disabled="cronSaving || !cronDisks.length || cronDiskLoading || !!cronDiskError"
                  v-loading="cronSaving" @click="saveCronPlan">{{cronText.save}}</button>
                <button type="button" class="btn-no" :disabled="cronSaving" @click="cronFormVisible = false">
                  {{cronText.cancel}}
                </button>
              </div>
            </el-dialog>
          </div>
          <!-- 备份 -->
          <!-- 启用备份: 两种情况：按备份数量 | 按备份空间 -->
          <div class="main-content" v-if="cloudData.backup_num > 0 || cloudData.backup_mode === 'space'">
            <div class="content-top">
              <div class="top-title">
                {{lang.common_cloud_title5}}<span
                  v-if="cloudData.backup_mode !== 'space'">（{{dataList1.length}}/{{cloudData.backup_num}}）</span>
                <span class="ip-btn" @click="handleBackUpgrade('back')"
                  v-if="cloudData.backup_mode !== 'space'">{{lang.common_cloud_btn16}}</span>
              </div>
              <div class="top-btn" @click="showCreateBs('back')"
                v-if="cloudData.backup_mode === 'space' || dataList1.length < cloudData.backup_num">
                {{lang.common_cloud_btn23}}
              </div>
            </div>
            <div class="main-table">
              <el-table v-loading="backLoading" :data="dataList1" style="width: 100%">
                <el-table-column prop="name" :label="lang.common_cloud_label27" width="300" align="left">
                </el-table-column>
                <el-table-column prop="create_time" width="300" :label="lang.common_cloud_label28" align="left">
                  <template slot-scope="scope"> {{scope.row.create_time | formateTime}} </template>
                </el-table-column>
                <el-table-column prop="notes" :label="lang.common_cloud_label29" min-width="400" align="left"
                  :show-overflow-tooltip="true"> </el-table-column>
                <el-table-column prop="type" :label="lang.common_cloud_label30" width="150" align="left">
                  <template slot-scope="scope">
                    <el-popover placement="top-start" trigger="hover" v-if="scope.row.status === 1">
                      <div class="operation">
                        <div class="operation-item" @click="showhyBs('back',scope.row)">{{lang.common_cloud_btn24}}
                        </div>
                        <div class="operation-item" @click="showDelBs('back',scope.row)">{{lang.common_cloud_btn25}}
                        </div>
                      </div>
                      <span class="more-operation" slot="reference">
                        <div class="dot"></div>
                        <div class="dot"></div>
                        <div class="dot"></div>
                      </span>
                    </el-popover>
                    <div v-else><i class="el-icon-loading"></i>{{lang.common_cloud_title31}}</div>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
          <!-- 没有启用备份 -->
          <div class="no-bs no-back" v-else>
            <span class="no-bs-title">{{lang.common_cloud_title5}}</span>
            <div class="no-bs-content">
              <span class="text">{{lang.common_cloud_text20}}</span>
              <div class="btn" v-if="configObj?.backup_enable == 1" @click="openBs('back')">{{lang.common_cloud_btn26}}
              </div>
            </div>
          </div>
          <!-- 快照 -->
          <template v-if="cloudData.type !== 'hyperv'">
            <div class="main-content" v-if="cloudData.snap_num > 0">
              <div class="content-top">
                <div class="top-title">
                  {{lang.common_cloud_title6}} （{{dataList2.length}}/{{cloudData.snap_num}}）
                  <span class="ip-btn" @click="handleBackUpgrade('snap')">{{lang.common_cloud_btn16}}</span>
                </div>
                <div class="top-btn" @click="showCreateBs('snap')" v-if="dataList2.length < cloudData.snap_num">
                  {{lang.common_cloud_btn27}}
                </div>
              </div>
              <div class="main-table">
                <el-table v-loading="snapLoading" :data="dataList2" style="width: 100%">
                  <el-table-column prop="name" :label="lang.common_cloud_label31" width="300" align="left">
                  </el-table-column>
                  <el-table-column prop="create_time" width="300" :label="lang.common_cloud_label28" align="left">
                    <template slot-scope="scope"> {{scope.row.create_time | formateTime}} </template>
                  </el-table-column>
                  <el-table-column prop="notes" :label="lang.common_cloud_label29" min-width="400" align="left"
                    :show-overflow-tooltip="true"> </el-table-column>
                  <el-table-column prop="type" :label="lang.common_cloud_label30" width="150" align="left">
                    <template slot-scope="scope">
                      <el-popover placement="top-start" trigger="hover" v-if="scope.row.status === 1">
                        <div class="operation">
                          <div class="operation-item" @click="showhyBs('snap',scope.row)">{{lang.common_cloud_btn24}}
                          </div>
                          <div class="operation-item" @click="showDelBs('snap',scope.row)">{{lang.common_cloud_btn25}}
                          </div>
                        </div>
                        <span class="more-operation" slot="reference">
                          <div class="dot"></div>
                          <div class="dot"></div>
                          <div class="dot"></div>
                        </span>
                      </el-popover>
                      <div v-else><i class="el-icon-loading"></i>{{lang.common_cloud_title31}}</div>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </div>
            <div class="no-bs no-snap" v-else>
              <span class="no-bs-title">{{lang.common_cloud_title6}}</span>
              <div class="no-bs-content">
                <span class="text">{{lang.common_cloud_text21}}</span>
                <div class="btn" v-if="configObj?.snap_enable == 1" @click="openBs('snap')">{{lang.common_cloud_btn26}}
                </div>
              </div>
            </div>
          </template>
        </el-tab-pane>

        <el-tab-pane :label="lang.common_cloud_tab6" name="6"><span slot="label" class="hezi-cloud-tab-label"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/img/cloudDetail/detail-icons.svg#log"></use></svg>{{lang.common_cloud_tab6}}</span>
          <div class="log">
            <div class="main_table">
              <el-table v-loading="logLoading" :data="logDataList" style="width: 100%; margin-bottom: calc(var(--mf-cloud-viewport-unit) * 0.2)">
                <el-table-column prop="id" :label="lang.common_cloud_label32" width="400" align="left">
                </el-table-column>
                <el-table-column prop="create_time" width="400" :label="lang.common_cloud_label33" align="left">
                  <template slot-scope="scope">
                    <span>{{scope.row.create_time | formateTime}}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="description" :label="lang.common_cloud_label34" min-width="400" align="left"
                  :show-overflow-tooltip="true"> </el-table-column>
              </el-table>
              <pagination :page-data="logParams" :show-custom-buttons="true" layout="sizes, jumper"
                :cur-page-length="logDataList.length" @sizechange="logSizeChange" @currentchange="logCurrentChange">
              </pagination>
            </div>
          </div>
        </el-tab-pane>
        <el-tab-pane class="mf-cloud-detail-tab-pane" :label="lang.security_group" name="security"
          v-if="detailTabsAvailable"><span slot="label" class="hezi-cloud-tab-label"><i class="el-icon-lock" aria-hidden="true"></i>{{lang.security_group}}</span>
          <section class="mf-cloud-security-tab">
            <el-alert v-if="securityBoundGroupId === 0 && !securityCanOperateHost" class="mf-cloud-security-tab__error"
              :title="lang.mf_security_active_only" type="warning" :closable="false" show-icon></el-alert>

            <section v-if="securityBoundGroupId === 0 && !securityIsPreviewingGroup"
              class="mf-cloud-security-tab__groups-card">
              <div class="mf-cloud-security-tab__groups-toolbar">
                <el-button type="primary" :disabled="securityCatalogueBusy || !securityCanView"
                  @click="openSecurityGroupDialog('create')">{{lang.create_security_group}}</el-button>
              </div>

              <el-alert v-if="securityGroupListError" class="mf-cloud-security-tab__error"
                :title="securityGroupListError" type="error" :closable="false" show-icon>
                <el-button type="text" :disabled="securityCatalogueBusy"
                  @click="loadSecurityGroups">{{lang.status_text4}}</el-button>
              </el-alert>

              <el-table key="security-group-catalogue" v-loading="securityGroupListLoading"
                class="member-table mf-cloud-security-tab__groups-table mf-cloud-security-table"
                :data="securityGroupList" row-key="id" :empty-text="lang.subaccount_text55">
                <el-table-column :label="lang.security_label1" min-width="220">
                  <template slot-scope="scope">
                    <a href="#" class="mf-cloud-security-tab__group-link"
                      @click.prevent="openSecurityGroupRules(scope.row)">{{scope.row.name || '--'}}</a>
                  </template>
                </el-table-column>
                <el-table-column prop="host_num" :label="lang.cloud_menu_1" width="130" align="center">
                  <template slot-scope="scope">{{formatSecurityCount(scope.row.host_num)}}</template>
                </el-table-column>
                <el-table-column prop="rule_num" :label="lang.rules" width="120" align="center">
                  <template slot-scope="scope">{{formatSecurityCount(scope.row.rule_num)}}</template>
                </el-table-column>
                <el-table-column prop="description" :label="lang.security_label8" min-width="240" show-overflow-tooltip>
                  <template slot-scope="scope">{{scope.row.description || '--'}}</template>
                </el-table-column>
                <el-table-column :label="lang.security_label4" width="180">
                  <template slot-scope="scope">{{formatSecurityTime(scope.row.create_time)}}</template>
                </el-table-column>
                <el-table-column :label="lang.security_label3" width="220" align="center" fixed="right">
                  <template slot-scope="scope">
                    <div class="mf-cloud-security-tab__group-actions">
                      <el-button type="text" :disabled="securityCatalogueBusy"
                        @click="openSecurityGroupDialog('edit', scope.row)">{{lang.edit}}</el-button>
                      <el-button type="text" :disabled="securityCatalogueBusy || !securityCanOperateHost"
                        @click="confirmJoinSecurityGroup(scope.row)">{{lang.mf_security_bind}}</el-button>
                      <el-button type="text" class="is-danger" :disabled="securityCatalogueBusy"
                        @click="confirmDeleteSecurityGroup(scope.row)">{{lang.security_btn4}}</el-button>
                    </div>
                  </template>
                </el-table-column>
              </el-table>
              <pagination v-if="securityGroupParams.total > 0" :page-data="securityGroupParams"
                :disabled="securityGroupListLoading || securityCatalogueBusy"
                @sizechange="handleSecurityGroupSizeChange" @currentchange="handleSecurityGroupCurrentChange">
              </pagination>
            </section>

            <section v-if="securityActiveGroupId > 0" class="mf-cloud-security-tab__rules-card">
              <div class="mf-cloud-security-tab__rules-heading">
                <el-tabs v-if="activeName === 'security'" v-model="securityDirection"
                  class="mf-cloud-security-tab__direction-tabs member-tabs member-tabs--header-only"
                  @tab-click="handleSecurityDirectionChange">
                  <el-tab-pane :label="lang.in_rules" name="in" :disabled="securityRuleBusy"></el-tab-pane>
                  <el-tab-pane :label="lang.out_rules" name="out" :disabled="securityRuleBusy"></el-tab-pane>
                </el-tabs>
                <div class="mf-cloud-security-tab__current-group">
                  <span>{{lang.security_group}}：</span>
                  <strong>{{securityActiveGroupName}}</strong>
                </div>
              </div>

              <div class="mf-cloud-security-tab__toolbar">
                <div v-if="securityBoundGroupId > 0" class="mf-cloud-security-tab__actions">
                  <el-button type="primary" :disabled="securityRuleBusy || !securityCanEditRules"
                    @click="openCreateSecurityRule">{{lang.mf_security_add_rule}}</el-button>
                  <el-button :disabled="securityRuleBusy || !securityCanEditRules"
                    @click="openBatchSecurityRule">{{lang.batch_add}}</el-button>
                  <el-button type="danger" plain
                    :disabled="securityRuleBusy || !securityCanEditRules || !securitySelectedRules.length"
                    @click="confirmDeleteSelectedSecurityRules">{{lang.batch_delete}}</el-button>
                </div>
                <el-button v-else type="text" :disabled="securityCatalogueBusy"
                  @click="backToSecurityGroupList">{{lang.mf_security_back}}</el-button>

                <el-button v-if="securityBoundGroupId > 0" type="danger" plain :loading="securityUnbindSubmitting"
                  :disabled="securityRuleBusy"
                  @click="confirmUnbindSecurityGroup">{{lang.mf_security_unbind}}</el-button>
                <el-button v-else type="primary" :loading="securityJoinSubmitting"
                  :disabled="securityCatalogueBusy || !securityCanOperateHost"
                  @click="confirmJoinSecurityGroup(securityPreviewGroup)">{{lang.mf_security_bind}}</el-button>
              </div>

              <el-alert v-if="securityActiveRuleState.error" class="mf-cloud-security-tab__error"
                :title="securityActiveRuleState.error" type="error" :closable="false" show-icon>
                <el-button type="text" :disabled="securityRuleBusy"
                  @click="loadActiveSecurityRules">{{lang.status_text4}}</el-button>
              </el-alert>

              <el-table key="security-group-rules" ref="securityRuleTable" v-loading="securityActiveRuleState.loading"
                class="member-table mf-cloud-security-tab__table mf-cloud-security-table"
                :data="securityActiveRuleState.list" row-key="id" :empty-text="lang.subaccount_text55"
                @selection-change="handleSecurityRuleSelection">
                <el-table-column v-if="securityBoundGroupId > 0" type="selection" width="52"
                  :selectable="isSecurityRuleSelectable"></el-table-column>
                <el-table-column prop="id" label="ID" width="76"></el-table-column>
                <el-table-column :label="lang.protocol" min-width="120">
                  <template slot-scope="scope">{{securityProtocolLabel(scope.row.protocol)}}</template>
                </el-table-column>
                <el-table-column prop="port" :label="lang.port_range" min-width="130">
                  <template slot-scope="scope">{{scope.row.port || '--'}}</template>
                </el-table-column>
                <el-table-column prop="ip" :label="lang.auth_ip" min-width="170">
                  <template slot-scope="scope">{{scope.row.ip || '--'}}</template>
                </el-table-column>
                <el-table-column prop="description" :label="lang.security_label8" min-width="180" show-overflow-tooltip>
                  <template slot-scope="scope">{{scope.row.description || '--'}}</template>
                </el-table-column>
                <el-table-column :label="lang.security_label4" width="180">
                  <template slot-scope="scope">{{formatSecurityTime(scope.row.create_time)}}</template>
                </el-table-column>
                <el-table-column v-if="securityBoundGroupId > 0" :label="lang.security_label3" width="150"
                  align="center" fixed="right">
                  <template slot-scope="scope">
                    <div class="mf-cloud-security-tab__rule-actions">
                      <el-button type="text" :disabled="securityRuleBusy || !securityCanEditRules"
                        @click="openEditSecurityRule(scope.row)">{{lang.edit}}</el-button>
                      <el-button type="text" class="is-danger" :disabled="securityRuleBusy || !securityCanEditRules"
                        @click="confirmDeleteSecurityRule(scope.row)">{{lang.security_btn4}}</el-button>
                    </div>
                  </template>
                </el-table-column>
              </el-table>
              <pagination v-if="securityActiveRuleState.params.total > 0" :page-data="securityActiveRuleState.params"
                :disabled="securityActiveRuleState.loading || securityRuleBusy"
                @sizechange="handleSecurityRuleSizeChange" @currentchange="handleSecurityRuleCurrentChange">
              </pagination>
            </section>
          </section>
        </el-tab-pane>
        <el-tab-pane :label="lang.mf_app_preset || '应用预设'" name="app_preset"><span slot="label" class="hezi-cloud-tab-label"><i class="el-icon-menu" aria-hidden="true"></i>{{lang.mf_app_preset || '应用预设'}}</span>
          <div class="app-preset-client-panel">
            <el-table v-loading="appPresetTaskLoading" :data="appPresetTasks" style="width: 100%">
              <el-table-column :label="lang.mf_app_preset_task_app_action || '应用 / 触发动作'" min-width="230">
                <template slot-scope="scope">
                  <div class="app-preset-task-app">
                    <div class="app-preset-task-icon">
                      <img v-if="scope.row.icon" :src="scope.row.icon" :alt="scope.row.preset_name"
                        @error="scope.row.icon = ''">
                      <i v-else class="el-icon-menu"></i>
                    </div>
                    <div class="app-preset-task-app-info">
                      <div class="app-preset-task-name" :title="scope.row.preset_name">
                        {{scope.row.preset_name || '--'}}
                      </div>
                      <div class="app-preset-task-action">
                        {{appPresetTaskAction(scope.row.operation === 'uninstall' ? 'uninstall' : scope.row.source_action)}}
                      </div>
                    </div>
                  </div>
                </template>
              </el-table-column>
              <el-table-column :label="lang.mf_app_preset_task_status || '状态'" min-width="150">
                <template slot-scope="scope">
                  <div class="app-preset-task-status-wrap">
                    <span class="app-preset-task-status" :class="'status-' + Number(scope.row.status)">
                      {{appPresetTaskStatus(scope.row.status)}}
                    </span>
                    <div class="app-preset-task-progress">
                      <span :style="{width: appPresetTaskProgress(scope.row.progress) + '%'}"></span>
                    </div>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="create_time" :label="lang.mf_app_preset_task_time || '时间'" min-width="170">
                <template slot-scope="scope">
                  <span class="app-preset-task-time">{{scope.row.create_time || '--'}}</span>
                </template>
              </el-table-column>
              <el-table-column :label="lang.mf_app_preset_task_access_credential || '访问凭据'" min-width="170">
                <template slot-scope="scope">
                  <span v-if="scope.row.operation === 'uninstall'">-</span>
                  <span class="text-btn" v-else-if="scope.row.credentials_valid"
                    @click="showAppPresetTaskCredential(scope.row)">
                    {{lang.mf_app_preset_view_credential || '查看凭据'}}
                  </span>
                  <span v-else-if="[0, 1].includes(Number(scope.row.status))" class="app-preset-task-pending">
                    {{lang.mf_app_preset_credential_pending || '安装完成后显示'}}
                  </span>
                  <span v-else class="app-preset-task-pending">
                    {{lang.mf_app_preset_credential_expired || '凭据已失效'}}
                  </span>
                </template>
              </el-table-column>
              <el-table-column :label="lang.mf_app_preset_task_execution_log || '执行日志'" min-width="170">
                <template slot-scope="scope">
                  <span class="text-btn app-preset-task-log-btn" @click="showAppPresetTaskLog(scope.row)">
                    <i class="el-icon-document"></i>{{lang.mf_app_preset_task_view_log || '查看执行日志'}}
                  </span>
                </template>
              </el-table-column>
              <el-table-column :label="lang.common_cloud_label30" width="140" align="center">
                <template slot-scope="scope">
                  <div class="app-preset-task-operation-actions">
                    <span class="text-btn" v-if="scope.row.retryable"
                      @click="retryAppPresetTaskRow(scope.row)">
                      {{lang.mf_app_preset_retry || '重试'}}
                    </span>
                    <span class="text-btn" v-if="scope.row.uninstallable && scope.row.is_current_binding && scope.row.binding_id" @click="uninstallAppPresetRow(scope.row)">{{lang.mf_app_preset_uninstall || '卸载'}}</span>
                    <span class="text-btn" v-if="canInstallAppPresetTask(scope.row)" @click="installAppPresetTask(scope.row)">{{lang.mf_app_preset_reinstall || '重装'}}</span>
                    <span v-if="!scope.row.retryable && !scope.row.uninstallable && !canInstallAppPresetTask(scope.row)">-</span>
                  </div>
                </template>
              </el-table-column>
            </el-table>
            <div class="app-preset-task-pagination" v-if="appPresetTaskParams.total">
              <pagination :page-data="appPresetTaskParams" @sizechange="appPresetTaskSizeChange"
                @currentchange="appPresetTaskCurrentChange">
              </pagination>
            </div>
            <div class="app-preset-empty" v-if="!appPresetTaskLoading && appPresetTasks.length === 0">
              {{lang.mf_app_preset_no_task || '暂无应用安装任务'}}
            </div>
          </div>
        </el-tab-pane>
        <el-tab-pane :label="lang.ip_defase_config" name="ip_defance" v-if="cloudData.line?.sync_firewall_rule == 1"><span slot="label" class="hezi-cloud-tab-label"><i class="el-icon-lock" aria-hidden="true"></i>{{lang.ip_defase_config}}</span>
          <div v-if="activeName === 'ip_defance'">
            <ip-defase module="mf_cloud" :listmode="hostData?.agent ? 'remf_cloud' : 'mf_cloud'" :showip="showIp"
              :id="id" :product_id="product_id" :billing_cycle_time="hostData.billing_cycle_time">
            </ip-defase>
          </div>
        </el-tab-pane>
      </el-tabs>

      <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 7.5)" :visible.sync="appPresetTaskLogVisible"
        :title="lang.mf_app_preset_log || '应用安装日志'">
        <div class="app-preset-client-dialog app-preset-client-log-dialog">
          <div class="app-preset-client-log-list">
            <div v-for="item in appPresetTaskLogs" :key="item.id" class="app-preset-client-log">
              <span>{{item.create_time}}</span>
              <span class="app-preset-client-log-stage">{{lang['mf_app_preset_stage_' + item.stage] || item.stage}}</span>
              <em>{{item.message}}</em>
            </div>
            <div v-if="!appPresetTaskLogs.length && !appPresetTaskFullLog">
              {{lang.mf_app_preset_no_log || '暂无日志'}}
            </div>
          </div>
          <div v-if="appPresetTaskFullLog" class="app-preset-client-full-log-section">
            <div class="app-preset-client-full-log-header">
              <span>{{lang.mf_app_preset_full_log || '完整安装日志'}}</span>
              <span v-if="appPresetTaskLogTruncated" class="app-preset-client-log-truncated">
                {{lang.mf_app_preset_log_truncated || '已截断'}}
              </span>
            </div>
            <pre class="app-preset-client-full-log">{{appPresetTaskFullLog}}</pre>
          </div>
        </div>
      </el-dialog>
      <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6)" :visible.sync="appPresetTaskCredentialVisible"
        :title="lang.mf_app_preset_credential || '应用凭据'">
        <div class="app-preset-client-dialog">
          <div v-if="appPresetTaskCredentialLoading" class="app-preset-client-loading">
            <i class="el-icon-loading"></i>
            <span>{{lang.mf_app_preset_loading || '加载中...'}}</span>
          </div>
          <template v-else>
            <div v-for="item in appPresetTaskCredentials" :key="item.key" class="app-preset-client-credential">
              <b>{{item.label}}</b>
              <div class="app-preset-client-credential-value">
                <pre>{{item.value}}</pre>
                <span class="text-btn app-preset-client-credential-copy" @click="copyPass(item.value)">
                  <i class="el-icon-document-copy"></i>{{lang.mf_app_preset_copy || '复制'}}
                </span>
              </div>
            </div>
            <div v-if="!appPresetTaskCredentials.length">
              {{lang.mf_app_preset_credential_invalid || '凭据已失效或尚未生成'}}
            </div>
          </template>
        </div>
      </el-dialog>

      <!-- 安全组规则编辑 -->
      <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.2)" append-to-body destroy-on-close
        custom-class="common-dialog mf-cloud-detail-dialog mf-cloud-security-dialog mf-cloud-security-rule-dialog"
        :title="securityRuleDialogTitle" :visible.sync="securityRuleDialogVisible"
        :show-close="false" :close-on-click-modal="!securityRuleMutationSubmitting"
        :close-on-press-escape="!securityRuleMutationSubmitting" @closed="resetSecurityRuleDialog">
        <p class="mf-cloud-security-dialog__title">{{securityRuleDialogTitle}}</p>
        <el-form ref="securityRuleForm" :model="securityRuleForm" :rules="securityRuleFormRules"
          :disabled="securityRuleMutationSubmitting" label-position="left">
          <el-form-item :label="lang.protocol" prop="protocol">
            <el-select class="mf-cloud-security-dialog__full-control" v-model="securityRuleForm.protocol"
              @change="handleSecurityProtocolChange">
              <el-option v-for="item in securityProtocolOptions" :key="item.value" :label="item.label"
                :value="item.value"></el-option>
            </el-select>
          </el-form-item>
          <el-form-item :label="lang.mf_security_port" prop="port" required>
            <el-input v-model.trim="securityRuleForm.port"
              :disabled="securityRuleMutationSubmitting || securityIsPresetProtocol"
              :placeholder="lang.security_tip2"></el-input>
          </el-form-item>
          <el-form-item :label="lang.auth_ip" prop="ip" required>
            <el-input v-model.trim="securityRuleForm.ip" :placeholder="lang.auth_ip"></el-input>
          </el-form-item>
          <el-form-item :label="lang.security_label8" prop="description">
            <el-input v-model="securityRuleForm.description" type="textarea" :rows="4" maxlength="1000" show-word-limit
              :placeholder="lang.security_label8"></el-input>
          </el-form-item>
          <div class="dialog-footer mf-cloud-security-dialog__actions">
            <el-button type="primary" class="btn-ok" :loading="securityRuleMutationSubmitting"
              @click="submitSecurityRule">{{lang.security_btn5}}</el-button>
            <el-button class="btn-no" :disabled="securityRuleMutationSubmitting"
              @click="securityRuleDialogVisible=false">{{lang.security_btn6}}</el-button>
          </div>
        </el-form>
      </el-dialog>

      <!-- 安全组规则批量添加 -->
      <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.6)" append-to-body destroy-on-close
        custom-class="common-dialog mf-cloud-detail-dialog mf-cloud-security-dialog mf-cloud-security-batch-dialog"
        :title="lang.batch_add_rules" :visible.sync="securityBatchDialogVisible"
        :show-close="false" :close-on-click-modal="!securityRuleMutationSubmitting"
        :close-on-press-escape="!securityRuleMutationSubmitting" @closed="resetSecurityBatchDialog">
        <p class="mf-cloud-security-dialog__title">{{lang.batch_add_rules}}</p>
        <el-form ref="securityBatchForm" :model="securityBatchForm" :rules="securityBatchFormRules"
          :disabled="securityRuleMutationSubmitting" label-width="calc(var(--mf-cloud-viewport-unit) * .7)" label-position="left">
          <p class="mf-cloud-security-dialog__preset-title">
            <span class="mf-cloud-security-dialog__required">*</span>{{lang.common_port}}
          </p>
          <el-form-item class="mf-cloud-security-dialog__preset-form-item">
            <div class="mf-cloud-security-dialog__preset-list">
              <section v-for="(section, sectionIndex) in securityBatchPresets" :key="section.title"
                class="mf-cloud-security-dialog__preset-section">
                <p class="mf-cloud-security-dialog__preset-parent">
                  <el-checkbox :indeterminate="isSecurityPresetIndeterminate(section)"
                    :value="isSecurityPresetSectionChecked(section)" :disabled="securityRuleMutationSubmitting"
                    @change="toggleSecurityPresetSection(sectionIndex, $event)">{{section.title}}</el-checkbox>
                </p>
                <el-checkbox-group v-model="securityBatchForm.protocols"
                  class="mf-cloud-security-dialog__preset-options" :disabled="securityRuleMutationSubmitting">
                  <el-checkbox v-for="item in section.items" :key="item.protocol" :label="item.protocol">
                    {{item.label}}
                  </el-checkbox>
                </el-checkbox-group>
              </section>
            </div>
          </el-form-item>
          <el-form-item :label="lang.auth_ip" prop="ip" required>
            <el-input v-model.trim="securityBatchForm.ip" :placeholder="lang.auth_ip"></el-input>
          </el-form-item>
          <el-form-item :label="lang.security_label8" prop="description">
            <el-input v-model="securityBatchForm.description" type="textarea" :rows="4" maxlength="1000" show-word-limit
              :placeholder="lang.security_label8"></el-input>
          </el-form-item>
          <div class="dialog-footer mf-cloud-security-dialog__actions">
            <el-button type="primary" class="btn-ok" :loading="securityRuleMutationSubmitting"
              @click="submitSecurityBatchRules">{{lang.security_btn5}}</el-button>
            <el-button class="btn-no" :disabled="securityRuleMutationSubmitting"
              @click="securityBatchDialogVisible=false">{{lang.security_btn6}}</el-button>
          </div>
        </el-form>
      </el-dialog>

      <!-- 创建/编辑安全组 -->
      <el-dialog width="620px" append-to-body destroy-on-close
        custom-class="common-dialog mf-cloud-detail-dialog mf-cloud-security-dialog mf-cloud-security-group-dialog"
        :title="securityGroupDialogTitle" :visible.sync="securityGroupDialogVisible"
        :show-close="!securityGroupMutationSubmitting" :close-on-click-modal="!securityGroupMutationSubmitting"
        :close-on-press-escape="!securityGroupMutationSubmitting" @closed="resetSecurityGroupDialog">
        <el-form ref="securityGroupForm" :model="securityGroupForm" :rules="securityGroupFormRules"
          :disabled="securityGroupMutationSubmitting" label-position="top">
          <el-form-item :label="lang.security_label1" prop="name">
            <el-input v-model.trim="securityGroupForm.name" maxlength="100" show-word-limit></el-input>
          </el-form-item>
          <el-form-item :label="lang.security_label8" prop="description">
            <el-input v-model="securityGroupForm.description" type="textarea" :rows="5" maxlength="1000"
              show-word-limit></el-input>
          </el-form-item>
        </el-form>
        <el-alert v-if="securityGroupDialogError" class="mf-cloud-security-dialog__error"
          :title="securityGroupDialogError" type="error" :closable="false" show-icon></el-alert>
        <span slot="footer" class="mf-cloud-security-dialog__actions">
          <el-button :disabled="securityGroupMutationSubmitting"
            @click="securityGroupDialogVisible=false">{{lang.security_btn6}}</el-button>
          <el-button type="primary" :loading="securityGroupMutationSubmitting"
            @click="submitSecurityGroup">{{lang.security_btn5}}</el-button>
        </span>
      </el-dialog>

      <!-- 修改备注弹窗 -->
      <div class="notes-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.2)" :visible.sync="isShowNotesDialog" :show-close="false" @close="notesDgClose">
          <div class="dialog-title">{{hostData.notes?lang.common_cloud_title7:lang.common_cloud_title8}}</div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_label29}}</div>
            <el-input class="notes-input" v-model="notesValue"></el-input>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="subNotes">{{lang.common_cloud_btn28}}</div>
            <div class="btn-no" @click="notesDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 重装系统弹窗 -->
      <div class="reinstall-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 8)" :visible.sync="isShowReinstallDialog" :show-close="false" @close="reinstallDgClose">
          <div class="dialog-title">{{lang.common_cloud_title9}}</div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_label6}}</div>
            <div class="os-content">
              <!-- 公共镜像|镜像市场 -->
              <el-select v-model="imageType" @change="getImage">
                <el-option key="public" value="public" :label="lang.public_image"></el-option>
                <el-option key="market" value="market" :label="lang.image_market" v-if="marketImageCount"></el-option>
              </el-select>
              <!-- 镜像组选择框 -->
              <el-select class="os-select os-group-select" v-model="reinstallData.osGroupId"
                @change="osSelectGroupChange" popper-class="group-select-popup mf-cloud-os-group-popup">
                <img class="os-group-img" :src="osIcon" slot="prefix" alt="" />
                <el-option v-for="item in calcImageList" :key="item.id" :value="item.id" :label="item.name">
                  <div class="option-label">
                    <img class="option-img"
                      :src="item.icon_url || ('/plugins/server/mf_cloud/template/clientarea/pc/default/img/mf_cloud/' + item.icon + '.svg')"
                      alt="" />
                    <span class="option-text">{{item.name}}</span>
                  </div>
                </el-option>
              </el-select>
              <!-- 镜像实际选择框 -->
              <el-select class="os-select" v-model="reinstallData.osId" @change="osSelectChange">
                <el-option v-for="item in osSelectData" :key="item.id" :value="item.id"
                  :label="item.name +'-' + commonData.currency_prefix + item.price"></el-option>
              </el-select>
            </div>
            <div class="app-preset-reinstall" v-loading="appPresetLoading">
              <div class="label">{{lang.mf_app_preset || '应用预设'}}</div>
              <el-select v-model="reinstallData.app_preset_id" class="app-preset-reinstall-select" :placeholder="lang.mf_none || '不安装'" @change="checkReinstallAppPreset">
                <el-option :value="0" :label="lang.mf_none || '不安装'"></el-option>
                <el-option v-for="item in appPresetList.filter(item => item.available !== false)" :key="item.id" :value="Number(item.id)"
                  :disabled="item.available === false"
                  :label="item.name + ' ' + (item.charge === 1 && item.price * 1 > 0 ? (item.purchased ? (lang.mf_app_preset_purchased || '已购买') : commonData.currency_prefix + item.price) : (lang.mf_free || '免费'))">
                  <span class="app-preset-option">
                    <img v-if="item.icon_url" class="app-preset-option-icon" :src="item.icon_url" alt="">
                    <span class="app-preset-option-name">{{item.name}}</span>
                    <span class="app-preset-price is-purchased" v-if="item.charge === 1 && item.price * 1 > 0 && item.purchased">{{lang.mf_app_preset_purchased || '已购买'}}</span>
                    <span class="app-preset-price" v-else-if="item.charge === 1 && item.price * 1 > 0">{{commonData.currency_prefix}}{{item.price}}</span>
                    <span class="app-preset-price is-free" v-else>{{lang.mf_free || '免费'}}</span>
                  </span>
                </el-option>
              </el-select>
            </div>
            <div class="pay-img pay-app-preset" v-show="isPayAppPreset">
              <div class="pay-price-with-discount" style="display: inline-flex; align-items: center; column-gap: calc(var(--mf-cloud-viewport-unit) * 0.08);">
                <span>{{lang.mf_app_preset_pay_tip}}{{commonData.currency_prefix}}{{formatReinstallMoney(appPresetPayMoney)}}{{commonData.currency_suffix}}{{lang.common_cloud_text26}}</span>
                <el-popover placement="top-start" width="200" trigger="hover">
                  <div class="show-config-list">{{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}}{{formatReinstallMoney(appPresetPayDiscount)}}{{commonData.currency_suffix}}</div>
                  <div class="show-config-list">{{lang.common_cloud_text28}}：{{commonData.currency_prefix}}{{formatReinstallMoney(appPresetPayCodePrice)}}{{commonData.currency_suffix}}</div>
                  <i class="el-icon-warning-outline total-icon pay-discount-icon" slot="reference" v-if="isShowLevel || isShowPromo"></i>
                </el-popover>
              </div>
              <span class="img-buy-btn" :class="{ 'is-loading': appPresetOrderLoading }" @click="payAppPreset">{{appPresetOrderLoading ? (lang.mf_app_preset_loading || '加载中...') : lang.common_cloud_btn5}}</span>
            </div>
            <div class="label">{{lang.common_cloud_label7}}</div>
            <div class="pass-content">
              <el-select class="pass-select" v-model="reinstallData.type">
                <el-option value="pass" :label="lang.common_cloud_label7"></el-option>
                <el-option value="key" v-if="configObj?.support_ssh_key === 1 && cloudConfig?.manual_manage === 0"
                  label="ssh"></el-option>
              </el-select>
              <el-popover placement="top-start" width="200" trigger="hover" :content="lang.common_cloud_tip33">
                <i class="el-icon-question help-icon" slot="reference"></i>
              </el-popover>
              <el-input class="pass-input" v-model="reinstallData.password" :placeholder="lang.ticket_label12"
                v-show="reinstallData.type=='pass'">
                <div class="pass-btn" slot="suffix" @click="autoPass">{{lang.common_cloud_btn1}}</div>
              </el-input>
              <div class="key-select" v-show="reinstallData.type=='key'">
                <el-select v-model="reinstallData.ssh_key_id">
                  <el-option v-for="item in sshKeyData" :key="item.id" :value="item.id" :label="item.name"></el-option>
                </el-select>
              </div>
            </div>
            <div class="label">{{lang.common_cloud_label13}}</div>
            <el-input class="pass-input" v-model="reinstallData.port" :placeholder="lang.ticket_label12"
              :disabled="configObj?.rand_ssh_port === 2">
              <div class="pass-btn" slot="suffix" @click="autoPort" :class="{hide: configObj?.rand_ssh_port === 2}">
                {{lang.common_cloud_btn1}}
              </div>
            </el-input>

            <template v-if="cloudConfig?.reinstall_sms_verify === 1">
              <div class="label">{{lang.ticket_label19}}</div>
              <el-input class="pass-input" v-model="reinstallData.code" :placeholder="lang.account_tips33">
                <div class="pass-btn" slot="suffix" v-if="isSendCodeing">{{sendTime}}{{lang.account_tips54}}</div>
                <!-- 增加图形验证码 -->
                <div class="pass-btn" slot="suffix" v-loading="sendFlag" @click="sendCode" v-else>
                  {{lang.account_tips55}}
                </div>
              </el-input>
            </template>

            <div class="pay-img" v-show="isPayImg">
              <div class="pay-price-with-discount" style="display: inline-flex; align-items: center; column-gap: calc(var(--mf-cloud-viewport-unit) * 0.08);">
                <span>{{lang.common_cloud_tip28}}{{commonData.currency_prefix}}{{formatReinstallMoney(payMoney)}}{{commonData.currency_suffix}}{{lang.common_cloud_text26}}</span>
                <el-popover placement="top-start" width="200" trigger="hover" v-if="payDiscount > 0 || payCodePrice > 0 || $data.imageActivityDiscount > 0">
                  <div class="show-config-list" v-if="payDiscount > 0">{{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}}{{formatReinstallMoney(payDiscount)}}{{commonData.currency_suffix}}</div>
                  <div class="show-config-list" v-if="payCodePrice > 0">{{lang.common_cloud_text28}}：{{commonData.currency_prefix}}{{formatReinstallMoney(payCodePrice)}}{{commonData.currency_suffix}}</div>
                  <div class="show-config-list" v-if="$data.imageActivityDiscount > 0">{{lang.goods_text4}}：{{commonData.currency_prefix}}{{formatReinstallMoney($data.imageActivityDiscount)}}{{commonData.currency_suffix}}</div>
                  <i class="el-icon-warning-outline total-icon pay-discount-icon" slot="reference"></i>
                </el-popover>
              </div>

              <span class="img-buy-btn" @click="payImg">{{lang.common_cloud_btn5}}</span>
            </div>
            <el-checkbox v-model="reinstallData.format_data_disk"
              style="margin-top: calc(var(--mf-cloud-viewport-unit) * 0.2)">{{lang.format_data_disk}}</el-checkbox>
            <div class="alert">
              <el-alert :title="errText" type="error" show-icon :closable="false" v-show="errText"> </el-alert>
              <div class="remind" v-show="!errText">{{lang.common_cloud_tip29}}</div>
            </div>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="doReinstall">{{lang.common_cloud_btn28}}</div>
            <div class="btn-no" @click="reinstallDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>
      <!-- 加入安全组 -->
      <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="safeDialogShow" :show-close="false" @close="safeClose"
        class="safe-dialog" append-to-body custom-class="mf-cloud-join-security-dialog">
        <div class="dialog-title">{{lang.add_to_group}}</div>
        <div class="dialog-main">
          <div class="safe-main-card">
            <div class="safe-box">
              <span>{{lang.choose_group}}：</span>
              <el-select v-model="safeID">
                <el-option v-for="item in safeOptions" :key="item.id" :label="item.name" :value="item.id"> </el-option>
              </el-select>
            </div>
          </div>
        </div>
        <div class="dialog-footer">
          <div class="btn-ok" @click="subAddSafe">{{lang.finance_text70}}</div>
          <div class="btn-no" @click="safeClose">{{lang.finance_text71}}</div>
        </div>
      </el-dialog>

      <!-- 续费 | 转包年包月 弹窗 -->
      <renew-dialog v-if="product_id" ref="renewDialog" :id="id" :product-id="product_id" :is-demand-fee="isDemandFee"
        @renew-success="handleRenewSuccess" @renew-pay="handleRenewPay">
      </renew-dialog>
      <!-- <div class="renew-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.9)" :visible.sync="isShowRenew" :show-close="false" @close="renewDgClose">
          <div class="dialog-title">{{renewTitle}}</div>
          <div class="dialog-main">
            <div class="renew-content">
              <div class="renew-item" :class="renewActiveId==item.id?'renew-active':''" v-for="item in renewPageData"
                :key="item.id" @click="renewItemChange(item)">
                <div class="item-top">{{item.customfield?.multi_language?.billing_cycle || item.billing_cycle}}</div>
                <div class="item-bottom" v-if="isShowPromo && renewParams.isUseDiscountCode">
                  {{commonData.currency_prefix + item.base_price}}
                </div>
                <div class="item-bottom" v-else>{{commonData.currency_prefix + item.price}}</div>
                <div class="item-origin-price"
                  v-if="item.price*1 < item.base_price*1 && !renewParams.isUseDiscountCode">
                  {{commonData.currency_prefix + item.base_price}}
                </div>
                <i class="el-icon-check check" v-show="renewActiveId==item.id"></i>
              </div>
            </div>
            <div class="pay-content">
              <div class="pay-price">
                <div class="money" v-loading="renewLoading">
                  <span class="text">{{lang.common_cloud_label11}}:</span>
                  <span>{{commonData.currency_prefix}}{{renewParams.totalPrice | filterMoney}}</span>
                  <el-popover placement="top-start" width="200" trigger="hover" v-if="(isShowLevel && renewParams.clDiscount*1 > 0)
                    || (isShowPromo && renewParams.isUseDiscountCode)">
                    <div class="show-config-list">
                      <p v-if="isShowLevel && renewParams.clDiscount*1 > 0">
                        {{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}}
                        {{ renewParams.clDiscount | filterMoney}}
                      </p>
                      <p v-if="isShowPromo && renewParams.isUseDiscountCode">
                        {{lang.shoppingCar_tip_text4}}：{{commonData.currency_prefix}}
                        {{ renewParams.code_discount | filterMoney }}
                      </p>

                    </div>
                    <i class="el-icon-warning-outline total-icon" slot="reference"></i>
                  </el-popover>
                  <p class="original-price"
                    v-if="renewParams.customfield.promo_code && renewParams.totalPrice != renewParams.base_price">
                    {{commonData.currency_prefix}} {{ renewParams.base_price | filterMoney}}
                  </p>
                  <p class="original-price"
                    v-if="!renewParams.customfield.promo_code && renewParams.totalPrice != renewParams.original_price">
                    {{commonData.currency_prefix}} {{ renewParams.original_price | filterMoney}}
                  </p>
                  <div class="code-box">
                    <discount-code v-show="isShowPromo && !renewParams.customfield.promo_code"
                      @get-discount="getRenewDiscount(arguments)"
                      :scene="isDemandFee ? 'change_billing_cycle' : 'renew'" :product_id="product_id"
                      :amount="renewParams.base_price" :billing_cycle_time="renewParams.duration"></discount-code>
                  </div>
                  <div class="code-number-text">
                    <div class="discount-codeNumber" v-show="renewParams.customfield.promo_code">
                      {{ renewParams.customfield.promo_code }}
                      <i class="el-icon-circle-close remove-discountCode" @click="removeRenewDiscountCode"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="dialog-footer">
            <el-button :loading="submitLoading" type="primary" class="btn-ok" @click="subRenew">
              {{isDemandFee ? lang.mf_demand_tip9 : lang.common_cloud_btn30}}
            </el-button>
            <div class="btn-no" @click="renewDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div> -->

      <!-- 新增VPC网络 -->
      <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowAddVpc" :show-close="false" @close="addVpcClose"
        class="addVpc-dialog">
        <div class="dialog-title">{{lang.common_cloud_title20}}</div>
        <div class="dialog-main">
          <div class="vpc-main-card">
            <div class="vpc-item">
              <span class="vpc-leabel">{{lang.common_cloud_title32}}：</span>
              <span class="vpc-value">{{vpcName}}</span>
            </div>
            <div class="vpc-item">
              <span class="vpc-leabel">{{lang.common_cloud_title33}}：</span>
              <el-select v-model="plan_way" class="w-select">
                <el-option :value="0" :label="lang.auto_plan"></el-option>
                <el-option :value="1" :label="lang.custom"></el-option>
              </el-select>
            </div>
            <div class="vpc-item" v-if="plan_way === 1">
              <span class="vpc-leabel">{{lang.common_cloud_title34}}：</span>
              <div class="vpc">
                <!-- 自定义vpc -->
                <div class="custom" :class="{'vpc-error': !vpcCidrValid}">
                  <el-select v-model="vpc_ips.vpc1.value" @change="changeVpcIp">
                    <el-option v-for="item in vpc_ips.vpc1.select" :key="item" :label="item" :value="item"> </el-option>
                  </el-select>
                  <span>·</span>
                  <el-tooltip :content="vpc_ips.vpc1.tips" placement="top" effect="light">
                    <el-input-number :disabled="vpc_ips.vpc1.value === 192" v-model="vpc_ips.vpc2" :step="1"
                      :controls="false" :min="vpc_ips.min" :max="vpc_ips.max"></el-input-number>
                  </el-tooltip>
                  <span class="mr-5 ml-5">·</span>
                  <el-tooltip :content="vpc_ips.vpc3Tips" placement="top" effect="light" :disabled="!vpc_ips.vpc3Tips">
                    <el-input-number :disabled="vpc_ips.vpc6.value === 16" @blur="changeVpc3" v-model="vpc_ips.vpc3"
                      :step="1" :controls="false" :min="0" :max="255"> </el-input-number>
                  </el-tooltip>
                  <span class="mr-5 ml-5">·</span>
                  <el-tooltip :content="vpc_ips.vpc4Tips" placement="top" effect="light" :disabled="!vpc_ips.vpc4Tips">
                    <el-input-number :disabled="vpc_ips.vpc6.value < 25" @blur="changeVpc4" v-model="vpc_ips.vpc4"
                      :step="1" :controls="false" :min="0" :max="255"> </el-input-number>
                  </el-tooltip>
                  <span class="mr-5 ml-5">/</span>
                  <el-select v-model="vpc_ips.vpc6.value" style="width: 70px" @change="changeVpcMask">
                    <el-option v-for="item in vpc_ips.vpc6.select" :key="item" :label="item" :value="item"> </el-option>
                  </el-select>
                </div>
              </div>
            </div>
            <div class="vpc-item">
              <span class="vpc-leabel"></span>
              <p class="vpc-error-tip" v-if="plan_way === 1 && !vpcCidrValid">
                {{lang.vpc_cidr_limit_tip || '所选VPC网段在限制范围内，请选择其他网段'}}
              </p>
            </div>
          </div>
        </div>
        <div class="dialog-footer">
          <div class="btn-ok" @click="subAddVpc">{{lang.subaccount_text31}}</div>
          <div class="btn-no" @click="addVpcClose">{{lang.subaccount_text32}}</div>
        </div>
      </el-dialog>
      <!-- 分配主机 -->
      <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowengine" :show-close="false" @close="engineClose"
        class="engine-dialog">
        <div class="dialog-title">{{lang.common_cloud_title35}}</div>
        <div v-loading="isSubmitEngine">
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_title36}}</div>
            <div class="engine-main-card">
              <div class="engine-box">
                <span>{{lang.common_cloud_title37}}：</span>
                <el-select v-model="engineID" clearable filterable remote reserve-keyword
                  :placeholder="lang.common_cloud_title38" :remote-method="remoteMethod" :loading="engineSearchLoading">
                  <el-option v-for="item in productOptions" :key="item.id" :label="item.name" :value="item.id">
                  </el-option>
                </el-select>
              </div>
            </div>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="subAddEngine">{{lang.subaccount_text31}}</div>
            <div class="btn-no" @click="engineClose">{{lang.subaccount_text32}}</div>
          </div>
        </div>
      </el-dialog>
      <!-- 新增附加IP -->
      <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowIp" :show-close="false" @close="ipClose"
        class="ip-dialog" custom-class="hezi-dialog hezi-dialog-ip" :title="lang.common_cloud_title39">
        <div class="dialog-title" slot="title" role="heading" aria-level="2">{{lang.common_cloud_title39}}</div>
        <div class="dialog-main">
          <!-- ipv4 -->
          <div class="label" v-if="ipValueData.length > 0">
            {{lang.common_cloud_title40}} {{ipv4Select.length}}
            {{lang.common_cloud_title43 + ',' + lang.common_cloud_title41}}：{{cloudData.ip_num}}{{lang.common_cloud_title43
            +
            ',' +lang.common_cloud_title42}}
          </div>
          <div class="ip-main-card" v-if="ipValueData.length > 0">
            <template v-if="ipValueData[0].type === 'radio'">
              <div class="ip-item" :class="ipValue === item.value ? 'active' : ''" v-for="item in calcIPList"
                :key="item.value" @click="selectIpValue(item.value)">
                {{item.value}} {{lang.common_cloud_title43}}
              </div>
            </template>
            <!-- cloudData.line?.sync_firewall_rule == 1 ? cloudData.ip_num :  -->
            <el-tooltip effect="light" v-else :content="lang.mf_range + ipv4Tip" placement="top-end">
              <el-slider v-model="ipValue" show-input :step="1" :min="calcIPList[0]" class="ip-slider"
                :max="calcIPList[calcIPList.length - 1]" @change="changeIpNum('ipv4', $event)">
              </el-slider>
            </el-tooltip>
          </div>
          <!-- 指定IPv4降级 -->
          <div class="ip-down" v-if="ipValueData.length > 0 && calcDelNum('ipv4') > 0">
            <p class="label">{{lang.ip_down_tip}}</p>
            <el-select v-model="ipv4DelArr" :placeholder="lang.placeholder_pre2" clearable filterable multiple
              collapse-tags :disabled="calcDelNum('ipv4') === 0" :multiple-limit="calcDelNum('ipv4')">
              <el-option v-for="item in ipv4Select" :key="item" :label="item" :value="item"> </el-option>
            </el-select>
            <span class="tip">
              {{lang.ip_down_tip1}}<span
                class="num">{{calcDelNum('ipv4') - ipv4DelArr.length}}</span>{{lang.ip_down_tip2}}
            </span>
          </div>
          <!-- ipv6 -->
          <template v-if="ipv6ValueData.length > 0 && cloudData.network_type !== 'vpc'">
            <div class="label">
              {{lang.cur_ipv6}} {{cloudData.ipv6_num}}
              {{lang.common_cloud_title43 + ',' + lang.common_cloud_title41}}：{{cloudData.ipv6_num}}{{lang.common_cloud_title43
              + ',' +lang.cur_ipv6_tip}}
            </div>
            <div class="ip-main-card" v-if="ipv6ValueData.length > 0">
              <template v-if="ipv6ValueData[0].type === 'radio'">
                <div class="ip-item" :class="ipv6Value === item.value ? 'active' : ''" v-for="item in ipv6ValueData"
                  :key="item.value" @click="selectIpv6Value(item.value)">
                  {{item.value}} {{lang.common_cloud_title43}}
                </div>
              </template>
              <el-tooltip effect="light" v-else :content="lang.mf_range + ipv6Tip" placement="top-end">
                <el-slider v-model="ipv6Value" show-input :step="1" :min="ipv6ValueData[0].min_value" class="ip-slider"
                  :max="ipv6ValueData[ipv6ValueData.length - 1].max_value" @change="changeIpNum('ipv6', $event)">
                </el-slider>
              </el-tooltip>
            </div>
            <!-- 指定IPv6降级 -->
            <div class="ip-down" v-if="ipv6ValueData.length > 0 && calcDelNum('ipv6') > 0">
              <p class="label">{{lang.ip_down_tip}}</p>
              <el-select v-model="ipv6DelArr" :placeholder="lang.placeholder_pre2" clearable filterable multiple
                collapse-tags :disabled="calcDelNum('ipv6') === 0" :multiple-limit="calcDelNum('ipv6')">
                <el-option v-for="item in ipv6Select" :key="item" :label="item" :value="item"> </el-option>
              </el-select>
              <span class="tip">
                {{lang.ip_down_tip1}}<span
                  class="num">{{calcDelNum('ipv6') - ipv6DelArr.length}}</span>{{lang.ip_down_tip2}}
              </span>
            </div>
          </template>
        </div>
        <div class="dialog-footer" slot="footer">
          <div class="hezi-dialog-total">
            <span class="text">{{isDemandFee ? lang.mf_demand_tip13 : lang.common_cloud_title44}}:</span>
            <span class="num" v-loading="ipPriceLoading">
              {{commonData.currency_prefix}}{{calcFilterPrice(ipMoney)}}
              <span class="demand-unit" v-if="isDemandFee">/{{lang.mf_hour}}</span>
              <el-popover placement="top-start" width="200" trigger="hover">
                <div class="show-config-list" v-if="$data.upgradeActivityDiscount?.ip > 0">{{lang.goods_text4}}：{{commonData.currency_prefix}}{{calcFilterPrice($data.upgradeActivityDiscount?.ip)}}</div>
                <div class="show-config-list">{{lang.common_cloud_text27}}：{{commonData.currency_prefix}}{{
                  calcFilterPrice(ipDiscountkDisPrice) }}</div>
                <!-- <div class="show-config-list">{{lang.common_cloud_text28}}：{{commonData.currency_prefix}}{{ ipCodePrice }}</div> -->
                <i class="el-icon-warning-outline total-icon" slot="reference" v-if="$data.upgradeActivityDiscount?.ip > 0 || isShowLevel || isShowPromo"></i>
              </el-popover>
            </span>
          </div>
          <div class="hezi-dialog-actions">
            <el-button class="btn-ok" @click="subAddIp" :loading="submitLoaing">{{lang.finance_text74}}</el-button>
            <button type="button" class="btn-no" @click="ipClose">{{lang.finance_text75}}</button>
          </div>
        </div>
      </el-dialog>
      <!-- 停用弹窗（删除实例） -->
      <!-- <div class="refund-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowRefund" :show-close="false" @close="refundDgClose">
          <div class="dialog-title">
            {{refundPageData.allow_refund == 1?lang.common_cloud_title11:lang.common_cloud_title12}}
          </div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_label35}}</div>
            <div class="host-content">
              <div class="host-item">
                <div class="left">{{lang.common_cloud_label36}}:</div>
                <div class="right">
                  <div class="right-row">
                    <div class="right-row-item">{{cloudData.cpu}} {{lang.common_cloud_text285}}CPU</div>
                    <div class="right-row-item">{{(cloudData.memory) + 'GB' + lang.common_cloud_text286}}</div>
                    <div class="right-row-item">{{cloudData.system_disk.size}} GB {{lang.common_cloud_text287}}</div>
                    <div class="right-row-item">{{cloudData.bw}} M {{lang.common_cloud_text288}}</div>
                  </div>
                </div>
              </div>
              <div class="host-item">
                <div class="left">{{lang.common_cloud_label37}}:</div>
                <div class="right">{{refundPageData.host.create_time | formateTime}}</div>
              </div>
              <div class="host-item" v-if="refundPageData.allow_refund == 1">
                <div class="left">{{lang.common_cloud_label38}}:</div>
                <div class="right">{{commonData.currency_prefix + refundPageData.host.first_payment_amount}}</div>
              </div>
            </div>
            <div class="label">{{lang.common_cloud_label39}}</div>
            <el-select v-if="refundPageData.reason_custom == 0" v-model="refundParams.suspend_reason" multiple>
              <el-option v-for="item in refundPageData.reasons" :key="item.id" :value="item.id"
                :label="item.content"></el-option>
            </el-select>
            <el-input v-else v-model="refundParams.suspend_reason"></el-input>
            <template v-if="!isDemandFee">
              <div class="label">{{lang.common_cloud_label40}}</div>
              <el-select v-model="refundParams.type">

                <el-option value="Immediate" :label="lang.common_cloud_label42"></el-option>
              </el-select>
              <div class="label" v-if="refundPageData.allow_refund == 1">{{lang.common_cloud_label43}}</div>
              <div class="amount-content" v-if="refundPageData.allow_refund == 1">
                {{commonData.currency_prefix}}{{refundPageData.host.amount}}
              </div>
            </template>
          </div>
          <div class="demand-stop-tip" v-if="isDemandFee">
            <span>{{lang.mf_demand_tip10}}：</span><br>
            <span>{{lang.mf_demand_tip22}}</span><br>
            <span>{{lang.mf_demand_tip23}}</span>
          </div>
          <div class="dialog-footer">
            <span class="refund-tip"
              v-show="refundPageData.allow_refund === 0 && !isDemandFee">{{lang.refund_tip}}</span>
            <el-button class="btn-ok" @click="subRefund"
              :loading="submitLoaing">{{refundPageData.allow_refund == 1? lang.common_cloud_btn31: lang.common_cloud_btn32}}</el-button>
            <div class="btn-no" @click="refundDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div> -->

      <!-- 重置密码弹窗 -->
      <div class="repass-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowRePass" :show-close="false" @close="rePassDgClose"
          :close-on-click-modal="false" :close-on-press-escape="!($data.resetPasswordLoading ?? loading5)">
          <div class="dialog-title">
            {{lang.common_cloud_title13}}
            <span class="second-title">{{lang.common_cloud_text23}}</span>
          </div>
          <div class="dialog-main">
            <div class="label">
              {{lang.common_cloud_label7}}
              <el-popover placement="top-start" width="200" trigger="hover" :content="lang.common_cloud_tip33">
                <i class="el-icon-question" slot="reference"></i>
              </el-popover>
            </div>
            <el-input class="pass-input" v-model="rePassData.password" :disabled="$data.resetPasswordLoading ?? loading5" :placeholder="lang.ticket_label12">
              <div class="pass-btn" slot="suffix" @click="!($data.resetPasswordLoading ?? loading5) && autoPass()">{{lang.common_cloud_btn1}}</div>
            </el-input>

            <el-input style="margin-top: calc(var(--mf-cloud-viewport-unit) * 0.2)" class="pass-input" v-model="rePassData.code"
              :placeholder="lang.account_tips33" v-if="Number(cloudConfig?.reset_password_sms_verify) === 1" :disabled="$data.resetPasswordLoading ?? loading5">
              <div class="pass-btn" slot="suffix" v-if="isSendCodeing">{{sendTime}}{{lang.account_tips54}}</div>
              <div class="pass-btn" slot="suffix" v-loading="sendFlag" @click="!($data.resetPasswordLoading ?? loading5) && sendCode()" v-else>{{lang.account_tips55}}
              </div>
            </el-input>

            <div class="alert" v-show="$data.resetPasswordLoading == null ? powerStatus === 'off' : status !== 'off'">
              <div class="title">{{lang.common_cloud_tip30}}</div>
              <div class="row"><span class="dot"></span> {{lang.common_cloud_tip31}}</div>
              <div class="row"><span class="dot"></span> {{lang.common_cloud_tip32}}</div>
            </div>
            <el-checkbox v-model="rePassData.checked" :disabled="$data.resetPasswordLoading ?? loading5"
              v-show="$data.resetPasswordLoading == null ? powerStatus === 'off' : status !== 'off'">{{lang.common_cloud_text24}}</el-checkbox>
            <div class="alert-err-text">
              <el-alert :title="errText" type="error" show-icon :closable="false" v-show="errText"> </el-alert>
            </div>
          </div>
          <div class="dialog-footer">
            <button type="button" class="btn-ok" @click="rePassSub" v-loading="$data.resetPasswordLoading ?? loading5"
              :disabled="$options.computed.instanceResetDisabledReason ? !!instanceResetDisabledReason : loading5">{{lang.common_cloud_btn28}}</button>
            <button type="button" class="btn-no" :disabled="$data.resetPasswordLoading ?? loading5" @click="rePassDgClose">{{lang.common_cloud_btn29}}</button>
          </div>
        </el-dialog>
      </div>

      <!-- 救援系统弹窗 -->
      <div class="rescue-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowRescue" :show-close="false" @close="rescueDgClose">
          <div class="dialog-title">
            {{lang.common_cloud_tab7}}
            <span class="second-title">{{lang.common_cloud_tip34}}</span>
          </div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_tab8}}</div>
            <el-select class="os-select" v-model="rescueData.type">
              <img class="os-img"
                :src="'/plugins/server/mf_cloud/template/clientarea/pc/default/img/mf_cloud/' + (rescueData.type==1?'Windows':'Linux') + '.svg'"
                slot="prefix" alt="" />
              <el-option value="1" label="Windows">
                <div class="os-item option-label">
                  <img class="item-os-img"
                    src="/plugins/server/mf_cloud/template/clientarea/pc/default/img/mf_cloud/Windows.svg" alt="" />
                  <span class="item-os-text option-text">Windows</span>
                </div>
              </el-option>
              <el-option value="2" label="Linux">
                <div class="os-item option-label">
                  <img class="item-os-img"
                    src="/plugins/server/mf_cloud/template/clientarea/pc/default/img/mf_cloud/Linux.svg" alt="" />
                  <span class="item-os-text option-text">Linux</span>
                </div>
              </el-option>
            </el-select>
            <div class="label">{{lang.common_cloud_tab9}}</div>
            <el-input class="pass-input" v-model="rescueData.password" :placeholder="lang.ticket_label12">
              <div class="pass-btn" slot="suffix" @click="autoPass">{{lang.common_cloud_btn1}}</div>
            </el-input>
            <div class="alert">
              <el-alert :title="errText" type="error" show-icon :closable="false" v-show="errText"> </el-alert>
              <div class="remind" v-show="!errText">{{lang.common_cloud_tip29}}</div>
            </div>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="rescueSub" v-loading="loading3">{{lang.withdraw_btn1}}</div>
            <div class="btn-no" @click="rescueDgClose">{{lang.withdraw_btn2}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 确认退出救援模式弹窗 -->
      <div class="quitRescu">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowQuit" :show-close="false" @close="quitDgClose">
          <div class="dialog-title">{{lang.common_cloud_btn14}}</div>
          <div class="dialog-main">{{lang.common_cloud_btn33}}</div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="reQuitSub">{{lang.common_cloud_btn34}}</div>
            <div class="btn-no" @click="quitDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 商品升降级弹窗 -->
      <div class="upgrade-dialog product-upgrade-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 12.8)" :visible.sync="isShowProductUpgrade" :show-close="false"
          @close="productUpgradeDgClose">
          <div class="dialog-title">{{lang.mf_cloud_product_upgrade_title}}</div>
          <div class="dialog-main product-upgrade-main">
            <div class="product-upgrade-layout">
              <div class="product-upgrade-form">
                <el-form label-position="left" label-width="96px" hide-required-asterisk>
                  <el-form-item :label="lang.mf_cloud_product_upgrade_target_product">
                    <el-select v-model="productUpgrade.product_id" class="w-select" @change="productUpgradeProductChange">
                      <el-option v-for="item in productUpgradeList" :key="item.id" :label="item.name" :value="item.id">
                      </el-option>
                    </el-select>
                  </el-form-item>
                  <template v-if="productUpgradeConfig.config_type === 'recommend'">
                    <div class="product-upgrade-section">{{lang.can_upgrade}}</div>
                    <div class="product-upgrade-package-list">
                      <div class="product-upgrade-package-card"
                        :class="{active: productUpgrade.recommend_config_id === item.id}"
                        v-for="item in productUpgradeConfig.recommend_config" :key="item.id"
                        @click="productUpgradeRecommendChange(item)">
                        <div class="product-upgrade-package-top">
                          <span>{{item.name}}</span>
                        </div>
                        <div class="product-upgrade-package-info">
                          <p v-for="row in productUpgradeRecommendDetailRows(item)" :key="row.label">
                            <span class="name">{{row.label}}：</span>{{row.value}}
                          </p>
                        </div>
                      </div>
                    </div>
                  </template>
                  <template v-if="productUpgradeConfig.config_type === 'custom'">
                    <div class="product-upgrade-section">{{lang.mf_cloud_base_config}}</div>
                    <el-row :gutter="16">
                      <el-col :span="12">
                        <el-form-item :label="lang.mf_cloud_product_upgrade_data_center">
                          <el-select v-model="productUpgrade.data_center_id" class="w-select"
                            @change="productUpgradeDataCenterChange">
                            <el-option v-for="item in productUpgradeConfig.target_data_center" :key="item.id"
                              :label="[item.country_name,item.city,item.area].filter(Boolean).join('-')" :value="item.id">
                            </el-option>
                          </el-select>
                        </el-form-item>
                      </el-col>
                      <el-col :span="12">
                        <el-form-item :label="lang.mf_cloud_product_upgrade_line">
                          <el-select v-model="productUpgrade.line_id" class="w-select" @change="productUpgradeFieldChange">
                            <el-option v-for="item in productUpgradeLineList" :key="item.id" :label="item.name"
                              :value="item.id">
                            </el-option>
                          </el-select>
                        </el-form-item>
                      </el-col>
                    </el-row>
                    <el-form-item label="CPU" v-if="calcProductUpgradeCpuList.length > 0">
                      <el-radio-group v-model="productUpgrade.cpu" @change="productUpgradeFieldChange">
                        <el-radio-button :label="item.value" v-for="item in calcProductUpgradeCpuList" :key="item.value">
                          {{item.value}}{{lang.mf_cores}}
                        </el-radio-button>
                      </el-radio-group>
                    </el-form-item>
                    <el-form-item :label="lang.cloud_memery"
                      v-if="calcProductUpgradeMemoryList.length > 0 || calcProductUpgradeMemoryRange.length > 0">
                      <el-radio-group v-model="productUpgrade.memory" v-if="productUpgradeMemoryType"
                        @change="productUpgradeFieldChange">
                        <el-radio-button :label="item.value" v-for="item in calcProductUpgradeMemoryList"
                          :key="item.value">
                          {{item.value}}{{productUpgradeMemoryUnit}}
                        </el-radio-button>
                      </el-radio-group>
                      <div class="product-upgrade-slider" v-else>
                        <el-slider v-model="productUpgrade.memory" show-input :show-tooltip="false"
                          :min="calcProductUpgradeMemoryRange[0] * 1"
                          :max="calcProductUpgradeMemoryRange[calcProductUpgradeMemoryRange.length - 1] * 1"
                          :step="1" @change="productUpgradeFieldChange">
                        </el-slider>
                        <span class="unit">{{productUpgradeMemoryUnit}}</span>
                      </div>
                    </el-form-item>
                    <div class="product-upgrade-section">{{lang.mf_cloud_product_upgrade_disk_config}}</div>
                    <el-form-item class="product-upgrade-disk-form-item"
                      v-if="productUpgradeTargetSystemDiskText !== '--' || productUpgradeDataDiskList.length > 0 || productUpgradeDataDiskTypeOptions.length > 0">
                      <div class="product-upgrade-disk-table">
                        <div class="product-upgrade-disk-tr product-upgrade-disk-th">
                          <div>{{lang.mf_purpose}}</div>
                          <div>{{lang.disk_type}}</div>
                          <div>{{lang.disk_size}}</div>
                          <div>{{lang.disk_limit}}</div>
                          <div>{{lang.file_opt}}</div>
                        </div>
                        <div class="product-upgrade-disk-tr" v-if="productUpgradeTargetSystemDiskText !== '--'">
                          <div class="product-upgrade-disk-td" :data-label="lang.mf_purpose">{{lang.mf_system}}</div>
                          <div class="product-upgrade-disk-td" :data-label="lang.disk_type">
                            <div class="product-upgrade-disabled">{{productUpgradeDiskTypeDisplay(productUpgrade.system_disk)}}</div>
                          </div>
                          <div class="product-upgrade-disk-td" :data-label="lang.disk_size">
                            <div class="product-upgrade-disabled">{{productUpgradeDiskSizeText(productUpgrade.system_disk)}}</div>
                          </div>
                          <div class="product-upgrade-disk-td" :data-label="lang.disk_limit">
                            <el-select class="product-upgrade-disk-limit" v-if="productUpgradeSystemDiskLimitOptions.length > 0"
                              v-model="productUpgrade.system_disk.disk_limit_id" clearable :placeholder="lang.disk_limit"
                              @change="productUpgradeSystemDiskLimitChange">
                              <el-option v-for="item in productUpgradeSystemDiskLimitOptions" :key="item.id"
                                :value="item.id" :label="item.label"></el-option>
                            </el-select>
                            <span class="product-upgrade-disabled" v-else>--</span>
                          </div>
                          <div class="product-upgrade-disk-td" :data-label="lang.file_opt">
                            <span class="product-upgrade-disabled">--</span>
                          </div>
                        </div>
                        <div class="product-upgrade-disk-tr" v-for="(item,index) in productUpgradeDataDiskList"
                          :key="item.key">
                          <div class="product-upgrade-disk-td" :data-label="lang.mf_purpose">{{lang.common_cloud_text1}}{{index + 1}}</div>
                          <div class="product-upgrade-disk-td" :data-label="lang.disk_type">
                            <div class="product-upgrade-disabled" v-if="productUpgradeDataDiskIsExisting(item,index)">
                              {{productUpgradeDiskTypeDisplay(item)}}
                            </div>
                            <el-select class="product-upgrade-disk-type" v-else
                              :value="productUpgradeDataDiskTypeValue(item)"
                              :placeholder="lang.placeholder_pre2" @change="productUpgradeDataDiskTypeChange(index, $event)">
                              <el-option v-for="typeItem in productUpgradeDataDiskTypeOptions" :key="typeItem.value"
                                :value="typeItem.value" :label="typeItem.label"></el-option>
                            </el-select>
                          </div>
                          <div class="product-upgrade-disk-td" :data-label="lang.disk_size">
                            <div class="product-upgrade-disk-size-input">
                              <el-tooltip effect="light" :content="productUpgradeDataDiskRangeText(item)" placement="top">
                                <!-- 数据盘容量输入框使用 small 尺寸，与拖动配置右侧输入框保持一致。 -->
                                <el-input-number v-model="productUpgrade.data_disk[index].size" size="small"
                                  :min="item.min" :max="item.max" :step="item.step"
                                  :disabled="item.max <= item.min" :precision="0"
                                  @change="productUpgradeDataDiskChange">
                                </el-input-number>
                              </el-tooltip>
                              <span class="unit">G</span>
                            </div>
                          </div>
                          <div class="product-upgrade-disk-td" :data-label="lang.disk_limit">
                            <el-select class="product-upgrade-disk-limit"
                              v-if="productUpgradeDataDiskLimitOptions(item).length > 0"
                              v-model="productUpgrade.data_disk[index].disk_limit_id" clearable
                              :placeholder="lang.disk_limit" @change="productUpgradeDataDiskLimitChange">
                              <el-option v-for="limitItem in productUpgradeDataDiskLimitOptions(item)"
                                :key="limitItem.id" :value="limitItem.id" :label="limitItem.label"></el-option>
                            </el-select>
                            <span class="product-upgrade-disabled" v-else>--</span>
                          </div>
                          <div class="product-upgrade-disk-td" :data-label="lang.file_opt">
                            <span class="product-upgrade-disk-delete"
                              v-if="!productUpgradeDataDiskIsExisting(item,index)"
                              @click="productUpgradeRemoveDataDisk(index)">{{lang.referral_btn4}}</span>
                            <span class="product-upgrade-disabled" v-else>--</span>
                          </div>
                        </div>
                      </div>
                      <div class="product-upgrade-add-disk" v-if="productUpgradeDataDiskTypeOptions.length > 0">
                        <el-button type="text" icon="el-icon-circle-plus-outline" :disabled="!productUpgradeCanAddDataDisk"
                          @click="productUpgradeAddDataDisk">{{lang.mf_add_disk}}</el-button>
                        <span>{{lang.mf_tip11}}<span class="num">{{productUpgradeRemainDataDiskNum}}</span>{{lang.mf_tip12}}</span>
                      </div>
                    </el-form-item>
                    <div class="product-upgrade-section">{{lang.mf_cloud_network_config}}</div>
                    <template v-if="productUpgradeLineConfig.bill_type === 'bw'">
                      <el-form-item :label="lang.mf_bw" v-if="(productUpgradeLineConfig.bw || []).length > 0">
                        <el-radio-group v-model="productUpgrade.bw"
                          v-if="(productUpgradeLineConfig.bw || [])[0]?.type === 'radio'"
                          @change="productUpgradeFieldChange">
                          <el-radio-button :label="item.value" v-for="item in calcProductUpgradeBwList"
                            :key="item.value">
                            {{item.value}}M
                          </el-radio-button>
                        </el-radio-group>
                        <div class="product-upgrade-slider" v-else>
                          <el-slider v-model="productUpgrade.bw" show-input :show-tooltip="false"
                            :min="calcProductUpgradeBwRange[0] * 1"
                            :max="calcProductUpgradeBwRange[calcProductUpgradeBwRange.length - 1] * 1"
                            :step="1" @change="productUpgradeFieldChange">
                          </el-slider>
                          <span class="unit">M</span>
                        </div>
                      </el-form-item>
                    </template>
                    <template v-if="productUpgradeLineConfig.bill_type === 'flow'">
                      <el-form-item :label="lang.mf_flow" v-if="calcProductUpgradeFlowList.length > 0">
                        <el-radio-group v-model="productUpgrade.flow" @change="productUpgradeFieldChange">
                          <el-radio-button :label="item.value" v-for="item in calcProductUpgradeFlowList"
                            :key="item.value">
                            {{item.value > 0 ? item.value + 'G' : lang.mf_tip28}}
                          </el-radio-button>
                        </el-radio-group>
                      </el-form-item>
                      <el-form-item :label="lang.mf_bw" v-if="productUpgradeFlowBwList.length > 0">
                        <el-radio-group v-model="productUpgrade.bw" @change="productUpgradeFieldChange">
                          <el-radio-button :label="item.out_bw" v-for="item in productUpgradeFlowBwList"
                            :key="item.out_bw">
                            {{item.out_bw === 0 ? lang.not_limited : item.out_bw + 'M'}}
                          </el-radio-button>
                        </el-radio-group>
                      </el-form-item>
                    </template>
                    <el-form-item :label="lang.mf_defense" v-if="calcProductUpgradeDefenceList.length > 0">
                      <el-radio-group v-model="productUpgrade.peak_defence" @change="productUpgradeFieldChange">
                        <el-radio-button :label="item.value" v-for="item in calcProductUpgradeDefenceList"
                          :key="item.value">
                          {{item.desc}}
                        </el-radio-button>
                      </el-radio-group>
                    </el-form-item>
                    <el-form-item label="IPv4" v-if="(productUpgradeLineConfig.ip || []).length > 0">
                      <el-radio-group v-model="productUpgrade.ip_num" v-if="productUpgradeIpType"
                        @change="productUpgradeFieldChange">
                        <el-radio-button :label="item.value" v-for="item in calcProductUpgradeIpList" :key="item.value">
                          {{item.value}}{{lang.common_cloud_title43}}
                        </el-radio-button>
                      </el-radio-group>
                      <div class="product-upgrade-slider" v-else>
                        <el-slider v-model="productUpgrade.ip_num" show-input :show-tooltip="false"
                          :min="calcProductUpgradeIpRange[0] * 1"
                          :max="calcProductUpgradeIpRange[calcProductUpgradeIpRange.length - 1] * 1"
                          :step="1" @change="productUpgradeFieldChange">
                        </el-slider>
                      </div>
                    </el-form-item>
                    <el-form-item label="IPv6" v-if="(productUpgradeLineConfig.ipv6 || []).length > 0">
                      <el-radio-group v-model="productUpgrade.ipv6_num" v-if="productUpgradeIpv6Type"
                        @change="productUpgradeFieldChange">
                        <el-radio-button :label="item.value" v-for="item in calcProductUpgradeIpv6List"
                          :key="item.value">
                          {{item.value}}{{lang.common_cloud_title43}}
                        </el-radio-button>
                      </el-radio-group>
                      <div class="product-upgrade-slider" v-else>
                        <el-slider v-model="productUpgrade.ipv6_num" show-input :show-tooltip="false"
                          :min="calcProductUpgradeIpv6Range[0] * 1"
                          :max="calcProductUpgradeIpv6Range[calcProductUpgradeIpv6Range.length - 1] * 1"
                          :step="1" @change="productUpgradeFieldChange">
                        </el-slider>
                      </div>
                    </el-form-item>
                  </template>
                </el-form>
              </div>
              <div class="product-upgrade-summary"
                v-if="productUpgradeConfig.config_type === 'custom' || productUpgradeConfig.config_type === 'recommend'">
                <div class="summary-card">
                  <div class="summary-title">{{lang.mf_cloud_product_upgrade_current_config}}</div>
                  <template v-if="productUpgradeConfig.config_type === 'recommend'">
                    <p v-for="row in productUpgradeCurrentRecommendSummaryRows" :key="'current-recommend-' + row.label">
                      {{row.label}}：{{row.value}}
                    </p>
                  </template>
                  <template v-else>
                    <p>{{lang.mf_cloud_product_upgrade_data_center}}: {{productUpgradeCurrentDataCenterName}}</p>
                    <p>{{lang.mf_cloud_product_upgrade_line}}: {{productUpgradeCurrentLineName}}</p>
                    <p>CPU：{{productUpgradeConfig.current_config.cpu || cloudData.cpu}}{{lang.mf_cores}}</p>
                    <p>{{lang.cloud_memery}}：{{productUpgradeConfig.current_config.memory || cloudData.memory}}G</p>
                    <p v-if="productUpgradeCurrentSystemDiskText !== '--'">{{lang.mf_system}}：{{productUpgradeCurrentSystemDiskText}}</p>
                    <p v-for="(item,index) in productUpgradeCurrentDataDiskTextList" :key="'current-disk-' + index">{{lang.common_cloud_text1}}{{index + 1}}：{{item}}</p>
                    <template v-if="productUpgradeConfig.current_config.line_type === 'flow'">
                      <p>{{lang.mf_flow}}：{{productUpgradeConfig.current_config.flow > 0 ? productUpgradeConfig.current_config.flow + 'G' : lang.mf_tip28}}</p>
                      <p>{{lang.mf_bw}}：{{productUpgradeConfig.current_config.bw || cloudData.bw || 0}}M</p>
                    </template>
                    <p v-else>{{lang.mf_bw}}：{{productUpgradeConfig.current_config.bw || cloudData.bw || 0}}M</p>
                    <p v-if="(productUpgradeLineConfig.defence || []).length > 0">{{lang.mf_defense}}：{{productUpgradeConfig.current_config.peak_defence || 0}}G</p>
                    <p v-if="(productUpgradeLineConfig.ip || []).length > 0">IPv4：{{productUpgradeConfig.current_config.ip_num || cloudData.ip_num || 0}}{{lang.common_cloud_title43}}</p>
                    <p v-if="(productUpgradeLineConfig.ipv6 || []).length > 0">IPv6：{{productUpgradeConfig.current_config.ipv6_num || cloudData.ipv6_num || 0}}{{lang.common_cloud_title43}}</p>
                  </template>
                </div>
                <div class="summary-card target">
                  <div class="summary-title">{{lang.mf_cloud_product_upgrade_target_config}}</div>
                  <template v-if="productUpgradeConfig.config_type === 'recommend'">
                    <p v-for="row in productUpgradeRecommendSummaryRows(productUpgradeSelectedRecommendConfig)"
                      :key="'target-recommend-' + row.label">
                      {{row.label}}：{{row.value}}
                    </p>
                  </template>
                  <template v-else>
                    <p>{{lang.mf_cloud_product_upgrade_data_center}}: {{productUpgradeTargetDataCenterName}}</p>
                    <p>{{lang.mf_cloud_product_upgrade_line}}: {{productUpgradeTargetLineName}}</p>
                    <p>CPU：{{productUpgrade.cpu || 0}}{{lang.mf_cores}}</p>
                    <p>{{lang.cloud_memery}}：{{productUpgrade.memory || 0}}{{productUpgradeMemoryUnit}}</p>
                    <p v-if="productUpgradeTargetSystemDiskText !== '--'">{{lang.mf_system}}：{{productUpgradeTargetSystemDiskText}}</p>
                    <p v-for="(item,index) in productUpgradeTargetDataDiskTextList" :key="'target-disk-' + index">{{lang.common_cloud_text1}}{{index + 1}}：{{item}}</p>
                    <p v-if="productUpgradeLineConfig.bill_type === 'bw'">{{lang.mf_bw}}：{{productUpgrade.bw || 0}}M</p>
                    <template v-if="productUpgradeLineConfig.bill_type === 'flow'">
                      <p>{{lang.mf_flow}}：{{productUpgrade.flow > 0 ? productUpgrade.flow + 'G' : lang.mf_tip28}}</p>
                      <p>{{lang.mf_bw}}：{{productUpgrade.bw || 0}}M</p>
                    </template>
                    <p v-if="(productUpgradeLineConfig.defence || []).length > 0">{{lang.mf_defense}}：{{productUpgrade.peak_defence || 0}}G</p>
                    <p v-if="(productUpgradeLineConfig.ip || []).length > 0">IPv4：{{productUpgrade.ip_num || 0}}{{lang.common_cloud_title43}}</p>
                    <p v-if="(productUpgradeLineConfig.ipv6 || []).length > 0">IPv6：{{productUpgrade.ipv6_num || 0}}{{lang.common_cloud_title43}}</p>
                  </template>
                </div>
              </div>
            </div>
          </div>
          <div class="dialog-footer">
            <div class="footer-top">
              <div class="money-text">{{lang.common_cloud_btn37}}：</div>
              <div class="money" v-loading="productUpgradePriceLoading">
                <span class="money-num">{{commonData.currency_prefix }} {{ calcFilterPrice(productUpgrade.price) }}</span>
                <el-popover placement="top-start" width="200" trigger="hover"
                  v-if="productUpgrade.activityDiscount > 0 || productUpgrade.clDiscount * 1 > 0 || (isShowPromo && productUpgrade.isUseDiscountCode)">
                  <div class="show-config-list">
                    <p v-if="productUpgrade.activityDiscount > 0">{{lang.goods_text4}}：{{commonData.currency_prefix}}{{calcFilterPrice(productUpgrade.activityDiscount)}}</p>
                    <p v-if="productUpgrade.clDiscount * 1 > 0 && productUpgrade.exclude_with_client_level != 1">
                      {{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}}
                      {{ calcFilterPrice(productUpgrade.clDiscount)}}
                    </p>
                    <p v-if="isShowPromo && productUpgrade.isUseDiscountCode">
                      {{lang.shoppingCar_tip_text4}}：{{commonData.currency_prefix}}
                      {{ productUpgrade.code_discount | filterMoney}}
                    </p>
                  </div>
                  <i class="el-icon-warning-outline total-icon" slot="reference"></i>
                </el-popover>
                <p class="original-price" v-if="productUpgrade.price * 1 != productUpgrade.original_price * 1">
                  {{commonData.currency_prefix}} {{ calcFilterPrice(productUpgrade.original_price)}}
                </p>
                <div class="code-box" v-if="productUpgrade.product_id">
                  <discount-code v-show="isShowPromo" ref="productUpgradeDiscountCode"
                    @get-discount="getProductUpgradeDiscount(arguments)"
                    @remove-discount="removeProductUpgradeDiscountCode" scene="upgrade"
                    :product_id="productUpgrade.product_id" :amount="productUpgrade.promo_base_price"
                    :billing_cycle_time="hostData.billing_cycle_time">
                  </discount-code>
                </div>
              </div>
            </div>
            <el-button class="btn-ok" @click="productUpgradeSub" :loading="loading4">
              {{lang.security_btn5}}
            </el-button>
            <div class="btn-no" @click="productUpgradeDgClose">{{lang.security_btn6}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 升降级弹窗 -->
      <div class="upgrade-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 9.5)" :visible.sync="isShowUpgrade" :show-close="false" @close="upgradeDgClose">
          <div class="dialog-title">{{lang.common_cloud_btn16}}</div>
          <div class="dialog-main">
            <!-- 自定义配置升降级 -->
            <el-form ref="orderForm" label-position="left" label-width="100px" hide-required-asterisk v-if="!isPackage">
              <el-form-item :label="lang.mf_instance_spec" v-if="lineSpecMode">
                <el-select v-model="params.line_spec_id" @change="selectLineSpec" :placeholder="lang.line_spec_required">
                  <el-option v-for="spec in lineSpecOptions" :key="spec.id" :value="Number(spec.id)"
                    :label="(spec.name || spec.value) + ' · ' + spec.other_config.cpu + lang.mf_cores + ' / ' + spec.other_config.memory + spec.other_config.memory_unit + (spec.other_config.tag ? ' · ' + spec.other_config.tag : '')"></el-option>
                </el-select>
                <p v-if="!lineSpecOptions.length">{{lang.line_spec_required}}</p>
              </el-form-item>
              <template v-if="!lineSpecMode">
              <!-- cpu -->
              <el-form-item label="CPU">
                <el-radio-group v-model="params.cpu" @input="changeCpu">
                  <el-radio-button :label="c.value" v-for="(c,cInd) in calcCpuList" :key="cInd">
                    {{c.value}}{{lang.mf_cores}} </el-radio-button>
                </el-radio-group>
              </el-form-item>
              <!-- 内存 -->
              <el-form-item :label="lang.cloud_memery" v-if="memoryList.length > 0" class="move">
                <!-- 单选 -->
                <el-radio-group v-model="params.memory" v-if="memoryType" @input="changeMemory">
                  <el-radio-button :label="c.value" v-for="(c,cInd) in calaMemoryList" :key="cInd"
                    :class="{'com-dis': c.disabled}"> {{c.value}}{{memory_unit}} </el-radio-button>
                </el-radio-group>
                <!-- 拖动框 -->
                <template v-else>
                  <el-tooltip effect="light" :content="lang.mf_range + memoryTip" placement="top-end">
                    <el-slider v-model="params.memory" show-input :show-tooltip="false" :min="calaMemoryList[0] * 1"
                      :max="calaMemoryList[calaMemoryList.length -1] * 1" :show-stops="false" @change="changeMem">
                    </el-slider>
                  </el-tooltip>
                </template>
                <span class="unit" v-if="!memoryType">{{memory_unit}}</span>
              </el-form-item>
              </template>
              <!-- 带宽 -->
              <el-form-item :label="lang.mf_bw" v-if="lineDetail.bill_type === 'bw' && lineDetail.bw.length > 0">
                <!-- 单选 -->
                <el-radio-group v-model="bwName" v-if="lineDetail.bw[0].type === 'radio'" @input="changeBw">
                  <el-radio-button :label="c.value + 'M'" v-for="(c,cInd) in calcBwRange" :key="cInd">
                  </el-radio-button>
                </el-radio-group>
                <!-- 拖动框 -->
                <el-tooltip effect="light" v-else :content="lang.mf_range + bwTip" placement="top">
                  <el-slider v-model="params.bw" show-input :step="1" :min="calcBwRange[0]"
                    :max="calcBwRange[calcBwRange.length - 1]" @change="changeBwNum"> </el-slider>
                </el-tooltip>
              </el-form-item>
              <el-form-item label=" "
                v-if="lineDetail.bw && lineDetail.bw.length > 0 && lineDetail.bw[0].type !== 'radio'">
                <div class="marks">
                  <span class="item" v-for="(item,index) in Object.keys(bwMarks)">{{bwMarks[item]}}MB</span>
                </div>
              </el-form-item>
              <!-- 流量 -->
              <el-form-item :label="lang.mf_flow"
                v-if="!isDemandFee && lineDetail.bill_type === 'flow' && lineDetail.flow.length > 0">
                <p v-if="flowUpgradeLocked">{{lockedFlowLabel}} · {{lang.mf_cloud_flow_locked_tip}}</p>
                <el-radio-group v-else v-model="flowName" @input="changeFlow">
                  <el-radio-button :label="c.value > 0 ? (c.value + 'G') : lang.mf_tip28"
                    v-for="(c,cInd) in calcFlowList" :key="cInd"> </el-radio-button>
                </el-radio-group>
              </el-form-item>
              <!-- 按需流量 -->
              <el-form-item :label="lang.mf_flow"
                v-if="lineDetail.bill_type === 'flow' && lineDetail.flow_on_demand.length > 0 && isDemandFee">
                <p class="flow-bw">{{lang.mf_demand_fee}}</p>
              </el-form-item>
              <!-- 流量类型下面的带宽，显示线路里面的flow.other_config.out_bw -->
              <el-form-item :label="lang.mf_bw" v-if="lineDetail.bill_type === 'flow'">
                <!-- <p class="flow-bw">{{showFlowBw == 0 ? lang.not_limited : showFlowBw + 'M'}}</p> -->
                <el-radio-group v-model="params.bw" @change="getCycleList">
                  <el-radio-button :label="c.out_bw" v-for="(c,cInd) in showFlowBw" :key="cInd">
                    {{c.out_bw === 0 ? lang.not_limited : c.out_bw + 'M'}}
                  </el-radio-button>
                </el-radio-group>
              </el-form-item>
              <!-- 防御 -->
              <el-form-item :label="lang.mf_defense"
                v-if="cloudData.line?.sync_firewall_rule == 0  && calcDefenceList && calcDefenceList.length >0">
                <el-radio-group v-model="defenseName">
                  <el-radio-button :label="c.desc" v-for="(c,cInd) in calcDefenceList" :key="cInd"
                    @click.native="chooseDefence($event,c)"> </el-radio-button>
                </el-radio-group>
              </el-form-item>
            </el-form>
            <!-- 套餐升降级 -->
            <div class="package-box" v-else>
              <div class="cur-package">
                <p class="tit">{{lang.cur_config}}</p>
                <div class="cloud-item active">
                  <div class="top">{{recommend_config.name}}<span class="des">（{{recommend_config.description}}）</span>
                  </div>
                  <div class="info">
                    <p><span
                        class="name">{{lang.mf_specs}}：</span>{{recommend_config.cpu}}{{lang.mf_cores}}{{recommend_config.memory}}G
                    </p>
                    <p>
                      <span class="name">{{lang.mf_system}}：</span>{{recommend_config.system_disk_size}}GB<span
                        v-if="recommend_config.system_disk_type">，{{recommend_config.system_disk_type}}</span>
                    </p>
                    <p v-if="recommend_config.data_disk_size * 1">
                      <span class="name">{{lang.common_cloud_text1}}：</span>{{recommend_config.data_disk_size}}GB<span
                        v-if="recommend_config.data_disk_type">，{{recommend_config.data_disk_type}}</span>
                    </p>
                    <p><span class="name">{{lang.mf_bw}}：</span>{{recommend_config.bw}}M</p>
                    <template v-if="cloudData.line?.bill_type === 'flow'">
                      <p v-if="isDemandFee"><span class="name">{{lang.mf_flow}}：</span>{{lang.mf_demand_fee}}</p>
                      <template v-else>
                        <p v-if="recommend_config.flow"><span
                            class="name">{{lang.mf_flow}}：</span>{{recommend_config.flow}}GB</p>
                        <p v-if="recommend_config.flow===0"><span class="name">{{lang.mf_flow}}：</span>{{lang.mf_tip28}}
                        </p>
                      </template>
                    </template>
                    <p v-if="configData?.free_disk_switch">
                      <span class="name">{{lang.mf_tip37}}：</span>
                      {{configData?.free_disk_size}}GB
                    </p>
                    <p v-if="recommend_config.peak_defence"><span
                        class="name">{{lang.peak_defence}}：</span>{{ recommend_config.peak_defence + 'G'}}</p>
                    <p><span
                        class="name">IPv4{{lang.shoppingCar_goodsNums}}：</span>{{recommend_config.ip_num === 0 ? lang.mf_none : recommend_config.ip_num + lang.common_cloud_title43}}
                    </p>
                    <p><span
                        class="name">IPv6{{lang.shoppingCar_goodsNums}}：</span>{{recommend_config.ipv6_num === 0 ? lang.mf_none : recommend_config.ipv6_num + lang.common_cloud_title43}}
                    </p>
                    <p v-if="recommend_config.gpu_num">
                      <span class="name">GPU{{lang.shoppingCar_goodsNums}}：</span>
                      <span
                        :title="`${recommend_config.gpu_num}*${recommend_config.gpu_name}`">{{cloudData.gpu || '--'}}</span>
                    </p>
                  </div>
                </div>
              </div>
              <div class="package-list">
                <p class="tit">{{lang.can_upgrade}}</p>
                <div class="package-box">
                  <div class="cloud-item" :class="{active: recommend_config_id=== item.id}"
                    v-for="(item,index) in recommendList" :key="index" @click="changeRecommend(item)">
                    <div class="top">{{item.name}}<span class="des">（{{item.description}}）</span></div>
                    <div class="info">
                      <p><span class="name">{{lang.mf_specs}}：</span>{{item.cpu}}{{lang.mf_cores}}{{item.memory}}G</p>
                      <p><span class="name">{{lang.mf_system}}：</span>{{item.system_disk_size}}GB<span
                          v-if="item.system_disk_type">，{{item.system_disk_type}}</span></p>
                      <p v-if="item.data_disk_size * 1">
                        <span class="name">{{lang.common_cloud_text1}}：</span>{{item.data_disk_size}}GB<span
                          v-if="item.data_disk_type">，{{item.data_disk_type}}</span>
                      </p>
                      <p><span class="name">{{lang.mf_bw}}：</span>{{item.bw}}M</p>
                      <template v-if="item.bill_type === 'flow'">
                        <p v-if="isDemandFee"><span class="name">{{lang.mf_flow}}：</span>{{lang.mf_demand_fee}}</p>
                        <template v-else>
                          <p v-if="item.flow"><span class="name">{{lang.mf_flow}}：</span>{{item.flow}}GB</p>
                          <p v-if="item.flow===0"><span class="name">{{lang.mf_flow}}：</span>{{lang.mf_tip28}}</p>
                        </template>
                      </template>
                      <p v-if="configData?.free_disk_switch">
                        <span class="name">{{lang.mf_tip37}}：</span>
                        {{configData?.free_disk_size}}GB
                      </p>
                      <p v-if="item.peak_defence"><span
                          class="name">{{lang.peak_defence}}：</span>{{ item.peak_defence + 'G'}}</p>
                      <p><span
                          class="name">IPv4{{lang.shoppingCar_goodsNums}}：</span>{{item.ip_num === 0 ? lang.mf_none : item.ip_num + lang.common_cloud_title43}}
                      </p>
                      <p><span
                          class="name">IPv6{{lang.shoppingCar_goodsNums}}：</span>{{item.ipv6_num === 0 ? lang.mf_none : item.ipv6_num + lang.common_cloud_title43}}
                      </p>
                      <p v-if="item.gpu_num">
                        <span class="name">GPU{{lang.shoppingCar_goodsNums}}：</span>
                        <span :title="`${item.gpu_num}*${item.gpu_name}`">{{item.gpu_num}}*{{item.gpu_name}}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="dialog-footer">
            <div class="footer-top">
              <div class="money-text">{{isDemandFee ? lang.mf_demand_tip13 : lang.common_cloud_btn37}}：</div>
              <div class="money" v-loading="upgradePriceLoading">
                <span class="money-num">
                  {{commonData.currency_prefix }} {{ calcFilterPrice(upParams.totalPrice) }}
                </span>
                <span class="demand-unit" v-if="isDemandFee">/{{lang.mf_hour}}</span>
                <el-popover placement="top-start" width="200" trigger="hover"
                  v-if="$data.upgradeActivityDiscount?.config > 0 || upParams.clDiscount * 1 > 0 || (isShowPromo && upParams.isUseDiscountCode) ">
                  <div class="show-config-list">
                    <p v-if="$data.upgradeActivityDiscount?.config > 0">{{lang.goods_text4}}：{{commonData.currency_prefix}}{{calcFilterPrice($data.upgradeActivityDiscount?.config)}}</p>
                    <p v-if="upParams.clDiscount * 1 > 0">{{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}}
                      {{ calcFilterPrice(upParams.clDiscount)}}
                    </p>
                    <template v-if="!isDemandFee">
                      <p v-if="isShowPromo && upParams.isUseDiscountCode">
                        {{lang.shoppingCar_tip_text4}}：{{commonData.currency_prefix}}
                        {{ upParams.code_discount | filterMoney}}
                      </p>
                    </template>
                  </div>
                  <i class="el-icon-warning-outline total-icon" slot="reference"></i>
                </el-popover>
                <p class="original-price" v-if="upParams.totalPrice*1 != upParams.original_price*1">
                  {{commonData.currency_prefix}} {{ calcFilterPrice(upParams.original_price)}}
                </p>
                <p class="demand-price" v-if="isDemandFee && lineDetail.bill_type === 'flow' && demandFlowPrice > 0">
                  ({{lang.mf_flow}}: {{commonData.currency_prefix}}<span
                    class="price">{{ calcFilterPrice(demandFlowDiscountPrice) }}</span>
                  <span class="demand-discout"
                    v-if="demandFlowPrice * 1 > 0">{{commonData.currency_prefix}}{{calcFilterPrice(demandFlowPrice)}}</span>/GB)
                </p>
                <div class="code-box" v-if="!isDemandFee">
                  <!-- 优惠码 -->
                  <discount-code v-show="isShowPromo" ref="discountCode" @get-discount="getUpDiscount(arguments)"
                    @remove-discount="removeUpDiscountCode" scene="upgrade" :product_id="product_id"
                    :amount="upParams.original_price" :billing_cycle_time="hostData.billing_cycle_time">
                  </discount-code>
                </div>
              </div>
            </div>
            <div class="footer-bottom">
              <el-button class="btn-ok" @click="upgradeSub" :loading="loading4"> {{lang.security_btn5}} </el-button>
              <div class="btn-no" @click="upgradeDgClose">{{lang.security_btn6}}</div>
            </div>
          </div>
        </el-dialog>
      </div>

      <!-- 订购磁盘弹窗 -->
      <div class="dg-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 12)" :visible.sync="isShowDg" :show-close="false" @close="dgClose">
          <div class="dialog-title">{{lang.common_cloud_btn22}}</div>
          <!-- 当前配置磁盘 -->
          <div class="disk-card disk-old" v-if="oldDiskList2.length > 0">
            <div class="disk-label">{{lang.common_cloud_btn38}}</div>
            <div class="disk-main-card">
              <div class="old-disk-item" v-for="item in oldDiskList2" :key="item.id">
                <span class="disk-item-text">{{item.name}}</span>
                <span class="disk-item-size">{{item.size + 'G'}}</span>
                <!-- <i class="el-icon-remove-outline del" v-if="item.type2 !== 'system' && item.is_free !== 1"
                  @click="delOldSize2(item.id)"></i> -->
              </div>
            </div>
          </div>
          <!-- 新增磁盘 -->
          <div class="disk-card disk-new">
            <div class="disk-label">{{lang.common_cloud_btn39}}</div>
            <div class="disk-main-card" v-if="moreDiskData.length > 0">
              <div class="new-disk-item" v-for="(item,i) in moreDiskData" :key="i">
                <template v-if="item.selectList.length > 0 && (item.selectList[0].type !== 'radio')">
                  <span class="item-name">{{lang.common_cloud_btn40}}{{item.index}}</span>
                  <el-select v-model="item.type" :placeholder="lang.placeholder_pre2"
                    @change="(val)=>changeType(val,item)" style="margin-right: 20px">
                    <el-option v-for="(items,index) in item.selectList[0].disk_typeList" :key="index"
                      :value="items.value" :label="items.label"> </el-option>
                  </el-select>
                  <el-tooltip effect="light" :content="lang.mf_range + item.selectList[0][item.type].tips"
                    placement="top">
                    <el-input-number v-model="item.size" :min="item.selectList[0][item.type].min_value"
                      :max="item.selectList[0][item.type].max_value" :step="diskStep"
                      @change="(val,oldVal)=>changeDataNum(val,oldVal,item,i)">
                    </el-input-number>
                  </el-tooltip>
                  <span class="disk-item-size" style="margin-left: calc(var(--mf-cloud-viewport-unit) * 0.1); margin-right: calc(var(--mf-cloud-viewport-unit) * 0.5)">G</span>
                  <!-- 性能选择 -->
                  <template v-if="calcDiskLimitList(item).length > 0">
                    <el-select v-model="item.disk_limit_id" :placeholder="lang.disk_limit" class="performs-select" clearable>
                      <el-option v-for="(limitItem,index) in calcDiskLimitList(item)" :key="index"
                        :value="limitItem.id" :label="limitItem.label"></el-option>
                    </el-select>
                  </template>
                  <template v-else>
                    <span class="performs-select" style="display: inline-block; color: #999;">--</span>
                  </template>
                  <i class="el-icon-remove-outline del" @click="delMoreDisk(item.index)"></i>
                  <i class="el-icon-circle-plus-outline add" v-show="item.index === moreDiskData.length"
                    @click="addMoreDisk"></i>
                </template>
                <template v-if="item.selectList.length > 0 && item.selectList[0].type === 'radio'">
                  <span class="item-name">{{lang.common_cloud_btn40}}{{item.index}}</span>
                  <el-select v-model="item.type" style="margin-left: 50px" @change="(val)=>addTypeChange(val,item)">
                    <el-option v-for="(items,index) in item.selectList[0].disk_typeList" :key="index"
                      :value="items.value" :label="items.label"></el-option>
                  </el-select>
                  <el-select v-model="item.size" style="margin-left: 50px">
                    <el-option v-for="(itemss,index) in item.selectList[0][item.type]" :key="index"
                      :value="itemss.value" :label="itemss.value + 'G'"></el-option>
                  </el-select>
                  <!-- 性能选择 -->
                  <template v-if="calcDiskLimitList(item).length > 0">
                    <el-select v-model="item.disk_limit_id" :placeholder="lang.disk_limit" style="margin-left: 50px; width: calc(var(--mf-cloud-viewport-unit) * 4);" clearable>
                      <el-option v-for="(limitItem,index) in calcDiskLimitList(item)" :key="index"
                        :value="limitItem.id" :label="limitItem.label">
                      </el-option>
                    </el-select>
                  </template>
                  <template v-else>
                    <span style="margin-left: 50px; width: calc(var(--mf-cloud-viewport-unit) * 4); display: inline-block; color: #999;">--</span>
                  </template>
                  <i class="el-icon-remove-outline del" @click="delMoreDisk(item.index)"></i>
                  <i class="el-icon-circle-plus-outline add" v-show="item.index === moreDiskData.length"
                    @click="addMoreDisk"></i>
                </template>
                <template v-if="item.selectList.length === 0"> {{lang.common_cloud_btn67}} </template>
              </div>
            </div>
            <div class="disk-main-card" v-if="moreDiskData.length === 0">
              <div class="no-disk-btn" @click="addMoreDisk">
                <i class="el-icon-circle-plus-outline add"></i>
                <span>{{lang.mf_add_disk}}</span>
              </div>
            </div>
          </div>
          <div class="dialog-footer">
            <span class="text">{{isDemandFee ? lang.mf_demand_tip25 : lang.common_cloud_btn41}}:</span>
            <span class="num" v-loading="diskPriceLoading">
              {{commonData.currency_prefix}}{{calcFilterPrice(moreDiskPrice)}}
              <span class="demand-unit" v-if="isDemandFee">/{{lang.mf_hour}}</span>
              <el-popover placement="top-start" width="200" trigger="hover">
                <div class="show-config-list" v-if="$data.upgradeActivityDiscount?.disk > 0">{{lang.goods_text4}}：{{commonData.currency_prefix}}{{calcFilterPrice($data.upgradeActivityDiscount?.disk)}}</div>
                <div class="show-config-list">
                  {{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}}{{calcFilterPrice(moreDiscountkDisPrice)
                  }}
                </div>
                <div class="show-config-list" v-if="!isDemandFee">
                  {{lang.common_cloud_text28}}：{{commonData.currency_prefix}}{{ moreCodePrice }}
                </div>
                <i class="el-icon-warning-outline total-icon" slot="reference" v-if="$data.upgradeActivityDiscount?.disk > 0 || isShowLevel || isShowPromo"></i>
              </el-popover>
            </span>
            <div class="btn-ok" @click="toCreateDisk">{{lang.common_cloud_btn28}}</div>
            <div class="btn-no" @click="dgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 扩容磁盘弹窗 -->
      <div class="kr-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 10)" :visible.sync="isShowExpansion" :show-close="false" @close="krClose">
          <div class="dialog-title">{{lang.common_cloud_btn42}}</div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_btn43}}</div>
            <div class="disk-main-card">
              <div class="old-disk-item" v-for="item in oldDiskList" :key="item.id">
                <template
                  v-if="item.type2 ==='data' && item.selectList.length > 0 && (item.selectList[0].type === 'total' || item.selectList[0].type === 'step')">
                  <span class="disk-item-text" :title="item.name">{{item.name}}</span>
                  <span class="disk-item-size">{{item.min_value + 'G'}}</span>
                  <el-slider :min="item.min_value" :step="diskStep" :max="item.max_value" v-model="item.size" show-input
                    @change="(val)=>sliderChange(val,item)"> </el-slider>
                  <span class="item-max-size">{{item.max_value}}G</span>
                  <!-- 扩容性能选择 -->
                  <!-- <template v-if="calcExpansionDiskLimitList(item).length > 0">
                    <el-select v-model="item.disk_limit_id" :placeholder="lang.disk_limit" class="performs-select" clearable>
                      <el-option v-for="(limitItem,index) in calcExpansionDiskLimitList(item)" :key="index"
                        :value="limitItem.id" :label="limitItem.label"></el-option>
                    </el-select>
                  </template>
                  <template v-else>
                    <span class="performs-select" style="color: #999;">--</span>
                  </template> -->
                </template>
                <template
                  v-if="item.type2 ==='data' && item.selectList.length > 0 && item.selectList[0].type === 'radio'">
                  <span class="disk-item-text" :title="item.name">{{item.name}}</span>
                  <span class="disk-item-size">{{item.min_value + 'G'}}</span>
                  <el-select v-model="item.size" style="margin-left: 50px">
                    <el-option v-if="isShowAppendItem(item)" :key="freeDataObj.id" :value="freeDataObj.size"
                      :label="freeDataObj.size + 'G'"></el-option>
                    <el-option v-for="items in item.selectList" :key="items.id" :value="items.value"
                      :label="items.value + 'G'"> </el-option>
                  </el-select>
                  <!-- 扩容性能选择 -->
                  <!-- <template v-if="calcExpansionDiskLimitList(item).length > 0">
                    <el-select v-model="item.disk_limit_id" :placeholder="lang.disk_limit" style="margin-left: 50px; width: calc(var(--mf-cloud-viewport-unit) * 4);" clearable>
                      <el-option v-for="(limitItem,index) in calcExpansionDiskLimitList(item)" :key="index"
                        :value="limitItem.id" :label="limitItem.label"></el-option>
                    </el-select>
                  </template>
                  <template v-else>
                    <span style="margin-left: 50px; width: calc(var(--mf-cloud-viewport-unit) * 4); display: inline-block; color: #999;">--</span>
                  </template> -->
                </template>
                <template v-if="item.selectList.length === 0">
                  <span class="disk-item-text" :title="item.name">{{item.name}}</span>
                  {{lang.common_cloud_btn68}}
                </template>
              </div>
            </div>
          </div>
          <div class="dialog-footer">
            <span class="text">{{isDemandFee ? lang.mf_demand_tip26 : lang.common_cloud_btn44}}:</span>
            <span class="num" v-loading="diskPriceLoading">
              {{commonData.currency_prefix}}
              {{calcFilterPrice(expansionDiskPrice)}}
              <span class="demand-unit" v-if="isDemandFee">/{{lang.mf_hour}}</span>
              <el-popover placement="top-start" width="200" trigger="hover">
                <div class="show-config-list" v-if="$data.upgradeActivityDiscount?.resize > 0">{{lang.goods_text4}}：{{commonData.currency_prefix}}{{calcFilterPrice($data.upgradeActivityDiscount?.resize)}}</div>
                <div class="show-config-list">{{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}}{{
                  calcFilterPrice(expansionDiscount) }}
                </div>
                <div class="show-config-list" v-if="!isDemandFee">
                  {{lang.common_cloud_text28}}：{{commonData.currency_prefix}}{{ expansionCodePrice }}
                </div>
                <i class="el-icon-warning-outline total-icon" slot="reference" v-if="$data.upgradeActivityDiscount?.resize > 0 || isShowLevel || isShowPromo"></i>
              </el-popover>
            </span>
            <div class="btn-ok" @click="subExpansion">{{lang.common_cloud_btn28}}</div>
            <div class="btn-no" @click="krClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>
      <!-- 创建备份/快照弹窗 -->
      <div class="create-bs-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShwoCreateBs" :show-close="false" @close="bsCgClose">
          <div class="dialog-title">{{isBs? lang.common_cloud_btn45 :lang.common_cloud_btn46}}</div>
          <div class="title-second-text">
            {{lang.common_cloud_btn47}}{{isBs? lang.common_cloud_btn45 :lang.common_cloud_btn46}}{{lang.common_cloud_btn48}}
          </div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_tab3}}</div>
            <el-select v-model="createBsData.disk_id">
              <el-option v-for="item in allDiskList" :key="item.id" :value="item.id" :label="item.name"></el-option>
            </el-select>
            <!-- 备份且为备份空间模式 -->
            <template v-if="isBs && cloudData.backup_mode === 'space'">
              <div class="label">{{lang.backup_space}}<span style="color: red;">{{lang.backup_mode_tip}}</span></div>
              <div class="choose-backup">
                <el-select v-model="createBsData.mf_cloud_backup_host_id" style="flex: 1;">
                  <el-option v-for="item in backupSpaceList" :key="item.id" :value="item.id"
                    :label="item.showName"></el-option>
                </el-select>
                <div class="icon">
                  <el-icon class="el-icon-refresh" @click.native="getAvailableBackupSpaceList"
                    v-show="!spaceLoading"></el-icon>
                  <el-icon class="el-icon-loading" v-show="spaceLoading"></el-icon>
                </div>
              </div>
              <a class="space-link" v-show="cloudData.backup_mode === 'space'" :href="cloudData.backup_cart_url"
                target="_blank">
                {{lang.backup_buy_tip}}
              </a>
            </template>
            <div class="label">{{lang.invoice_text139}}</div>
            <el-input v-model="createBsData.name"></el-input>
            <div class="alert">
              <el-alert :title="errText" type="error" show-icon :closable="false" v-show="errText"> </el-alert>
            </div>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="subCgBs" v-loading="cgbsLoading">{{lang.finance_label25}}</div>
            <div class="btn-no" @click="bsCgClose">{{lang.common_cloud_text181}}</div>
          </div>
        </el-dialog>
      </div>
      <!-- 还原备份、快照弹窗 -->
      <div class="restore-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowhyBs" :show-close="false" @close="bshyClose">
          <div class="dialog-title">{{lang.common_cloud_btn49}}</div>
          <div class="dialog-main">
            <span>{{lang.common_cloud_btn50}}{{restoreData.cloud_name}}{{lang.common_cloud_btn51}}</span>
            <span>{{restoreData.time | formateTime}}{{lang.common_cloud_btn52}}{{isBs?lang.common_cloud_btn53:lang.common_cloud_btn54}}</span>
            <span>{{lang.common_cloud_btn55}}{{isBs?lang.common_cloud_btn53:lang.common_cloud_btn54}}</span>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="subhyBs" v-loading="loading3">{{lang.common_cloud_btn56}}</div>
            <div class="btn-no" @click="bshyClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>
      <!-- 删除备份、快照弹窗 -->
      <div class="del-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowDelBs" :show-close="false" @close="delBsClose">
          <div class="dialog-title">
            <i class="el-icon-warning-outline"></i>
            {{isBs?lang.common_cloud_btn57:lang.common_cloud_btn58}}
          </div>
          <div class="dialog-main">
            <span class="row-1">{{isBs?lang.common_cloud_btn57:lang.common_cloud_btn58}}{{delData.name}}</span>
            <span
              class="row-2">{{lang.common_cloud_btn59}}{{delData.cloud_name}}{{lang.common_cloud_btn51}}{{delData.time |
              formateTime}}{{lang.common_cloud_btn52}}{{isBs?lang.common_cloud_btn53:lang.common_cloud_btn54}}{{lang.common_cloud_btn60}}</span>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="subDelBs" v-loading="loading4">{{lang.common_cloud_btn61}}</div>
            <div class="btn-no" @click="delBsClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 开启备份/快照弹窗 -->
      <div class="bs-dialog">
        <el-dialog :width="isEn ? 'calc(var(--mf-cloud-viewport-unit) * 7.5)' : 'calc(var(--mf-cloud-viewport-unit) * 6.5)'" :visible.sync="isShowOpenBs" :show-close="false"
          @close="bsopenDgClose">
          <div class="dialog-title">
            <span v-if="backupType === 'add'"> {{isBs?lang.common_cloud_btn62:lang.common_cloud_btn63}} </span>
            <span v-else>{{lang.common_cloud_btn16}}</span>
          </div>
          <div class="dialog-main">
            <!-- 备份模式选择：按数量或按空间 -->
            <div class="backup-mode-select" v-if="isBs && backupType === 'add' && cloudData.backup_cart_url">
              <div class="label">{{lang.backup_mode}}<span style="color: red;">{{lang.backup_mode_tip}}</span></div>
              <el-radio-group v-model="bsData.backupMode">
                <el-radio-button label="num">{{lang.backup_by_num}}</el-radio-button>
                <el-radio-button label="space">{{lang.backup_by_space}}</el-radio-button>
              </el-radio-group>
            </div>
            <div class="choose-backup">
              <!-- 备份下拉框 - 按数量 -->
              <template v-if="isBs">
                <el-select v-model="bsData.backNum" v-show="bsData.backupMode === 'num'" @change="bsSelectChange">
                  <el-option v-for="item in backup_config" :key="item.id" :value="item.num"
                    :label="item.num + lang.common_cloud_text3">
                  </el-option>
                </el-select>
              </template>
              <!-- 快照下拉框 -->
              <el-select v-model="bsData.snapNum" v-show="!isBs" @change="bsSelectChange">
                <el-option v-for="item in snap_config" :key="item.id" :value="item.num"
                  :label="item.num + lang.common_cloud_text4"></el-option>
              </el-select>
              <div class="flex">
                <div class="top">
                  <span class="num"
                    v-if="!isDemandFee && !(isBs && bsData.backupMode === 'space')">{{lang.common_cloud_text2}}{{isBs?bsData.backNum:bsData.snapNum}}{{lang.mf_one}}{{isBs?lang.common_cloud_title5:lang.common_cloud_btn54}}</span>
                  <span class="num" v-else-if="isDemandFee">{{lang.mf_demand_tip27}}</span>
                  <span class="price" v-loading="bsDataLoading" v-show="!(isBs && bsData.backupMode === 'space')">
                    {{commonData.currency_prefix}}{{calcFilterPrice(bsData.money)}}
                    <template v-if="!isDemandFee">/{{bsData.duration}}</template>
                    <template v-else>/{{lang.mf_hour}}</template>
                    <el-popover placement="top-start" width="200" trigger="hover">
                      <div class="show-config-list" v-if="$data.upgradeActivityDiscount?.backup > 0">{{lang.goods_text4}}：{{commonData.currency_prefix}}{{calcFilterPrice($data.upgradeActivityDiscount?.backup)}}</div>
                      <div class="show-config-list">{{lang.common_cloud_text27}}：{{commonData.currency_prefix}}{{
                        calcFilterPrice(bsData.moneyDiscount)}}</div>
                      <!-- <div class="show-config-list">{{lang.common_cloud_text28}}：{{commonData.currency_prefix}}{{ bsData.codePrice | filterMoney}}</div> -->
                      <i class="el-icon-warning-outline total-icon" slot="reference"
                        v-if="$data.upgradeActivityDiscount?.backup > 0 || isShowLevel || isShowPromo"></i>
                    </el-popover>
                  </span>
                </div>
                <span
                  v-if="!isDemandFee && bsData.backupMode !== 'space'">{{lang.cloud_table_head_4}}：{{hostData.due_time |
                  formateTime}}</span>
              </div>
            </div>
          </div>
          <div class="dialog-footer">
            <el-button class="btn-ok" @click="bsopenSub" :loading="submitLoading"> {{lang.common_cloud_btn28}}
            </el-button>
            <div class="btn-no" @click="bsopenDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 电源操作确认弹窗 -->
      <div class="power-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.2)" :visible.sync="isShowPowerChange" :show-close="false" @close="powerDgClose">
          <div class="dialog-title">{{lang.common_cloud_text34}}{{powerTitle}}{{lang.common_cloud_text35}}</div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_text36}}</div>
            <div class="value">{{hostData.name}}</div>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="toChangePower">{{lang.common_cloud_btn28}}</div>
            <div class="btn-no" @click="powerDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 创建nat 转发建站 -->
      <div class="create-bs-dialog create-nat">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="natDialog" :show-close="false" @close="bsCgClose">
          <div class="dialog-title">{{lang.invoice_text47}}{{natType === 'acl' ? lang.nat_acl :lang.nat_web}}</div>
          <div class="dialog-main">
            <el-form :model="natForm" :rules="natRules" ref="natForm" label-width="100px">
              <el-form-item :label="lang.security_label1" prop="name" v-if="natType === 'acl'">
                <el-input v-model="natForm.name"
                  :placeholder="`${lang.placeholder_pre1}${lang.security_label1}`"></el-input>
              </el-form-item>
              <el-form-item :label="lang.domain" prop="domain" v-if="natType === 'web'">
                <el-input v-model="natForm.domain" :placeholder="`${lang.placeholder_pre1}${lang.domain}`"></el-input>
              </el-form-item>
              <el-form-item :label="lang.ext_port" prop="ext_port">
                <el-input :value="80" disabled v-if="natType === 'web'"></el-input>
                <el-input-number :controls="false" :min="0" :max="65535" :precision="0" v-model="natForm.ext_port"
                  v-else :placeholder="lang.nat_tip1"></el-input-number>
              </el-form-item>
              <el-form-item :label="lang.int_port" prop="int_port">
                <el-input-number :value="natForm.int_port" :controls="false" :min="1" :max="65535" :precision="0"
                  :placeholder="`${lang.int_port}(1-65535)`" @input="changeIntPort"> </el-input-number>
              </el-form-item>
              <el-form-item :label="lang.protocol" prop="protocol" v-if="natType === 'acl'">
                <el-select v-model="natForm.protocol" :placeholder="`${lang.placeholder_pre2}${lang.protocol}`">
                  <el-option v-for="item in protocolArr" :key="item.value" :value="item.value"
                    :label="item.label"></el-option>
                </el-select>
              </el-form-item>
            </el-form>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="submitNat" v-loading="submitLoaing">{{lang.ticket_btn6}}</div>
            <div class="btn-no" @click="bsCgClose">{{lang.ticket_btn9}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 关联/取消关联 IP,磁盘 -->
      <div class="repass-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="isShowConnect" :show-close="false" @close="isShowConnect = false">
          <div class="dialog-title">{{calcDes}}</div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_text36}}</div>
            <p>{{curIp}}</p>
            <template v-if="powerStatus=='off' && connectType === 'mf_cloud_ip'">
              <div class="alert">
                <div class="title">{{lang.common_cloud_tip30}}</div>
                <div class="row"><span class="dot"></span> {{lang.common_cloud_tip31}}</div>
                <div class="row"><span class="dot"></span> {{lang.common_cloud_tip32}}</div>
              </div>
              <el-checkbox v-model="connectCheck">{{lang.common_cloud_text24}}</el-checkbox>
              <div class="alert-err-text">
                <el-alert :title="errText" type="error" show-icon :closable="false" v-show="errText"> </el-alert>
              </div>
            </template>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="submitConnect" v-loading="loading5">{{lang.common_cloud_btn28}}</div>
            <div class="btn-no" @click="isShowConnect = false">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 模拟物理机运行 -->
      <div class="repass-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6.8)" :visible.sync="physicalVisible" :show-close="false" @close="rePassDgClose">
          <div class="dialog-title">{{physicalTitle}}</div>
          <div class="dialog-main">
            <div class="alert" v-show="powerStatus=='off'">
              <div class="title">{{lang.common_cloud_tip30}}</div>
              <div class="row"><span class="dot"></span> {{lang.common_cloud_tip31}}</div>
              <div class="row"><span class="dot"></span> {{lang.common_cloud_tip32}}</div>
            </div>
            <el-checkbox v-model="physicalChecked" v-show="powerStatus=='off'"> {{lang.common_cloud_text24}}
            </el-checkbox>
            <div class="alert-err-text">
              <el-alert :title="errText" type="error" show-icon :closable="false" v-show="errText"> </el-alert>
            </div>
          </div>
          <div class="dialog-footer">
            <el-button type="primary" class="btn-ok" @click="handlePhysical" :loading="submitLoaing">
              {{lang.common_cloud_btn28}} </el-button>
            <div class="btn-no" @click="physicalVisible = false">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 自动释放时间 -->
      <div class="realease-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 6)" :visible.sync="showReleaseTime" :show-close="false" @close="rePassDgClose">
          <div class="dialog-title">{{lang.mf_demand_tip6}}</div>
          <div class="dialog-main">
            <el-form :model="releaseTimeForm" :rules="natRules" ref="releaseTimeForm" label-position="left"
              label-width="auto" hide-required-asterisk>
              <el-form-item :label="lang.placeholder_pre2" prop="auto_release_time">
                <el-date-picker v-model="releaseTimeForm.auto_release_time" type="datetime"
                  :placeholder="lang.mf_demand_tip6" format="yyyy-MM-dd HH:mm">
                </el-date-picker>
              </el-form-item>
              <p class="des">{{lang.mf_demand_tip7}}</p>
            </el-form>
          </div>
          <div class="dialog-footer">
            <el-button type="primary" class="btn-ok" @click="handleSubmitReleaseTime" :loading="submitLoaing">
              {{lang.common_cloud_btn28}} </el-button>
            <div class="btn-no" @click="showReleaseTime = false">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <!-- 支付历史账单 -->
      <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 8)" :visible.sync="historyVisible" :show-close="false" @close="payHistoryClose">
        <div class="dialog-title">{{lang.mf_demand_tip21}}</div>
        <div class="dialog-main">
          <el-table :data="historyList" style="width: 100%">
            <el-table-column prop="id" label="ID" width="100"></el-table-column>
            <el-table-column prop="product_names" :label="lang.appstore_text221" show-overflow-tooltip>
              <template slot-scope="scope">
                <span v-for="(item,index) in scope.row.product_names" :key="index">
                  <span v-if="index > 0">、</span>{{item}}
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="billing_cycle" :label="lang.finance_label2" width="180">
              <template slot-scope="scope">
                <span>{{ commonData.currency_prefix + scope.row.amount}}</span>
              </template>
            </el-table-column>
            <el-table-column prop="create_time" :label="lang.finance_label3" width="180">
              <template slot-scope="scope">
                <span>{{scope.row.create_time | formateTime}}</span>
              </template>
            </el-table-column>
          </el-table>
        </div>
        <div class="dialog-footer">
          <el-button class="btn-ok" v-if="historyList.length" @click="submitCombine"
            :loading="submitLoading">{{lang.mf_demand_tip20}}</el-button>
          <div class="btn-no" @click="payHistoryClose">{{lang.common_cloud_btn29}}</div>
        </div>
      </el-dialog>

      <!-- 包年包月转按需 -->
      <div class="com-auto-renew transfer">
        <el-dialog :visible.sync="showTransferDemand" :show-close="false" custom-class="common-renew-dialog"
          width="calc(var(--mf-cloud-viewport-unit) * 6.2)">
          <div class="dialog-title">
            {{lang.mf_demand_tip14}}
          </div>
          <div class="con">
            <p class="item">
              <span class="label">{{lang.mf_bill_way}}：</span>
              <span class="value">{{lang.mf_demand_fee}}</span>
            </p>
            <p class="item">
              <span class="label">{{lang.common_cloud_text7}}：</span>
              <span
                class="value">{{commonData.currency_prefix}}{{transferDemandForm.on_demand_price}}/{{transferDemandForm.billing_cycle_name}}</span>
            </p>
            <!-- <p class="item">
              <span class="label">{{lang.mf_flow}}({{lang.mf_demand}})：</span>
              <span class="value">{{transferDemandForm.on_demand_price}}/{{}}</span>
            </p>
            <p class="item">
              <span class="label">{{lang.common_cloud_text7}}：</span>
              <span class="value">{{transferDemandForm.name}}</span>
            </p> -->
          </div>
          <p class="des">{{lang.mf_demand_tip15}}</p>
          <div class="footer-price">
            {{lang.common_cloud_label11}}：
            <span class="num">{{commonData.currency_prefix}}{{transferDemandForm.on_demand_price}}</span>
            /{{lang.mf_hour}}
          </div>
          <div class="dialog-footer">
            <el-button class="btn-ok" @click="handleTransferDemand"
              :loading="submitLoading">{{lang.mf_demand_tip9}}</el-button>
            <el-button class="btn-no" @click="showTransferDemand = false">{{lang.auto_renew_cancel}}</el-button>
          </div>
        </el-dialog>
      </div>

      <!-- 取消包年包月转按需 -->
      <div class="power-dialog">
        <el-dialog width="calc(var(--mf-cloud-viewport-unit) * 5.2)" :visible.sync="cancelTransfer" :show-close="false" @close="powerDgClose">
          <div class="dialog-title">{{lang.mf_demand_tip17}}</div>
          <div class="dialog-footer">
            <el-button class="btn-ok" @click="submitCancelTransfer"
              :loading="submitLoading">{{lang.referral_btn6}}</el-button>
            <div class="btn-no" @click="cancelTransfer = false">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div>

      <pay-dialog ref="topPayDialog"
        @payok="$options.heziOverview ? $options.heziOverview.paymentSucceeded($event) : paySuccess($event)"
        @paycancel="payCancel"></pay-dialog>
      <!-- 申请返现 -->
      <cash-back :id="id" :show-cash="isShowCashDialog" @cancledialog="cancleDialog" @showbtn="showBtn"></cash-back>
      <!-- 安全验证 -->
      <safe-confirm ref="safeRef" :password.sync="client_operate_password" @confirm="hadelSafeConfirm"></safe-confirm>
      <!-- 图形验证码 -->
      <captcha-dialog :is-show-captcha="isShowCaptcha" ref="captcha" captcha-id="mf-cloud-detail-captcha"
        @get-captcha-data="getData" @captcha-cancel="captchaCancel"></captcha-dialog>
    </div>
  </div>
</div>
<!-- =======页面独有======= -->
<script src="/plugins/server/mf_cloud/template/clientarea/pc/default/api/cloud.js"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/pc/default/lang/index.js"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/pc/default/js/echarts.js"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/common/js/limit_rule.js"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/common/js/app_preset_credentials.js"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/common/js/app_preset_reinstall.js"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/lang/detail.js?v=20261122-usage-polish"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/common/js/flow_upgrade_policy.js"></script>
<!--HEZI_CRON_SCRIPT-->
<script>window.mfCloudCronSnapMixin = window.mfCloudCronSnapMixin || {};</script>
<script src="/plugins/server/mf_cloud/template/clientarea/pc/default/js/cloudDetail.js?v=20261214-7"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/js/detail-overview.js?v=20261226"></script>
HEZI_CLOUD_DETAIL;

$cron = 'plugins/server/mf_cloud/template/clientarea/common/js/cron_snap.js';
return \str_replace('<!--HEZI_CRON_SCRIPT-->', \is_file(WEB_ROOT . $cron)
    ? '<script src="/' . $cron . '?v=20261202-cron-snap-display"></script>' : '', $template);
    }

    private static function productList(): string
    {
return <<<'HEZI_CLOUD_LIST'
<!-- 页面独有样式 -->
<link rel="stylesheet" href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/css/module.css?v=20261124-pc-padding" />
<link rel="stylesheet" href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/css/cloudList.css?v=20261120-toolbar40" />
<link rel="stylesheet" href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/css/product-list.css?v=20261120-compact" />
<link rel="stylesheet" href="/plugins/server/mf_cloud/template/clientarea/pc/Hezi/css/square.css?v=20261120-square" />
<div id="cloudList" data-hezi-module="mf_cloud">
  <!-- 自己的东西 -->
  <div class="main-card">
    <div class="main-card-title">
      <span class="title-text">{{lang.cloud_title}}</span>
    </div>

    <!-- 表格 -->
    <div class="main-card-table">
      <product-filter :tab.sync="params.tab" @change="inputChange" :count="countData"></product-filter>
      <!-- 筛选 -->
      <div class="main-card-search">
        <batch-renewpage :tab="params.tab" :ids="multipleSelection" module-type="mf_cloud" @success="$refs.batchRenewRef.opType === 'renew' &amp;&amp; (multipleSelection = [], $refs.heziHostTable.clearSelection()); inputChange()"
          ref="batchRenewRef"> </batch-renewpage>
        <traffic-warning module="mf_cloud"></traffic-warning>
        <div class="right-search">
          <el-select v-model="params.index" @change="centerSelectChange" :filterable="true" :clearable="true"
            :placeholder="lang.cloud_tip_1" v-if="center.length > 0">
            <el-option v-for="(item,index) in center" :key="index" :value="index" :label="item.label">
              <div class="center-option-label">
                <img :src="'/upload/common/country/' + item.country_code + '.png'" class="area-img" />
                <span class="option-text">{{item.label}}</span>
              </div>
            </el-option>
          </el-select>
          <!-- 产品状态 -->
          <el-select v-model="params.status" @change="statusSelectChange"
            :placeholder="lang.com_config.select_pro_status" clearable>
            <el-option v-for="item in statusSelect" :key="item.id" :value="item.status" :label="item.label"></el-option>
          </el-select>
          <el-input v-model="params.keywords" :placeholder="lang.cloud_tip_2" clearable @clear="clearKey"
            @keyup.enter.native="inputChange"> </el-input>
          <div class="search-btn" @Click="inputChange">{{lang.baidu_plugin_text7}}</div>
        </div>
      </div>
      <div class="table">
        <el-table ref="heziHostTable" v-loading="loading" :data="cloudData" style="width: 100%; margin-bottom: calc(var(--mf-cloud-viewport-unit) * 0.2)"
          row-class-name="border-r-none" header-row-class-name="border-r-hover" border class="list-table-border"
          @sort-change="sortChange" @selection-change="handleSelectionChange">
          <el-table-column type="selection" width="60" :show-overflow-tooltip="true"></el-table-column>
          <el-table-column prop="id" label="ID" width="100" align="left">
            <template slot-scope="scope">
              <span class="column-id" @click="toDetail(scope.row)">{{scope.row.id}}</span>
            </template>
          </el-table-column>
          <el-table-column :label="lang.cloud_table_head_1" min-width="200" :show-overflow-tooltip="true"
            v-if="center.length > 0">
            <template slot-scope="scope">
              <div class="area" v-if="scope.row.country" @click="toDetail(scope.row)">
                <img :src="'/upload/common/country/' + scope.row.country_code + '.png'" class="area-img" />
                <span class="area-country">{{scope.row.country}}</span>
                <span>-{{scope.row.city}}-{{scope.row.area}}</span>
              </div>
              <div v-else @click="toDetail(scope.row)">--</div>
            </template>
          </el-table-column>
          <el-table-column key="product-name" prop="product-name" :label="lang.appstore_text221" min-width="170"
            :show-overflow-tooltip="true">
            <template slot-scope="scope">
              <p class="cloud-name" @click="toDetail(scope.row)">
                <span class="packge-name">{{ scope.row.product_name }}</span>
                <span class="name">{{ scope.row.name }}</span>
              </p>
            </template>
          </el-table-column>
          <el-table-column prop="billing_cycle" :label="lang.mf_bill_way" width="130" :show-overflow-tooltip="true">
            <template slot-scope="{row}">
              <span v-if="row.billing_cycle === 'on_demand' || row.billing_cycle === 'recurring_prepayment_on_demand'">
                {{lang.mf_demand_fee}}
              </span>
              <span v-else>{{lang.mf_month_year}}</span>
            </template>
          </el-table-column>
          <!-- 自动续费 -->
          <el-table-column prop="renew" width="120" :label="lang.auto_renew" v-if="hasAutoRenew">
            <template slot-scope="{row}">
              <auto-renew
                v-if="row.status === 'Active' && row.billing_cycle !== 'on_demand' && row.billing_cycle !== 'recurring_prepayment_on_demand'"
                :id="row.id" :is-auto-renew="row.is_auto_renew" @update="getCloudList">
              </auto-renew>
              <span v-else>--</span>
            </template>
          </el-table-column>

          <el-table-column prop="base_info" :label="lang.module_base_info" min-width="130" v-if="isShowBaseInfo"
            :show-overflow-tooltip="true">
            <template slot-scope="scope"> {{(scope.row.show_base_info === 1 && scope.row.base_info) || '--'}}
            </template>
          </el-table-column>
          <el-table-column :label="item.field_name" min-width="120" :show-overflow-tooltip="true"
            v-for="item in self_defined_field" :key="item.id + 'fff'">
            <template slot-scope="{row}">
              <span :class="item.field_type === 'textarea' ? 'word-pre' : ''">{{row.self_defined_field[item.id] ||'--'}}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="power_status" :label="lang.finance_text135" width="80">
            <template slot-scope="scope">
              <div class="power-status">
                <img v-if="scope.row.power_status" :src="powerStatus[scope.row.power_status]?.icon"
                  :title="powerStatus[scope.row.power_status]?.text" />
                <div v-else>--</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="IP" width="180" :show-overflow-tooltip="true" class-name="list-show-ip">
            <template slot-scope="scope">
              <template v-if="scope.row.dedicate_ip && scope.row.status !== 'Deleted'">
                <div class="com-ip-box">
                  <span @click="toDetail(scope.row)">{{scope.row.dedicate_ip}}</span>
                  <el-popover placement="top" trigger="hover" v-if="scope.row.ip_num > 1">
                    <div class="ips">
                      <p v-for="(item,index) in scope.row.allIp" :key="index">
                        {{item}}
                        <i class="el-icon-document-copy base-color" @click="copyIp(item)"></i>
                      </p>
                    </div>
                    <span slot="reference" class="base-color"> ({{scope.row.ip_num}}) </span>
                  </el-popover>
                </div>
                <i class="el-icon-document-copy base-color" @click="copyIp(scope.row.allIp)"
                  v-if="scope.row.ip_num > 0"></i>
              </template>
              <template v-else>--</template>
            </template>
          </el-table-column>
          <el-table-column label="OS" width="80" :show-overflow-tooltip="true">
            <template slot-scope="scope">
              <div class="os">
                <img :title="scope.row.image_name" v-if="scope.row.image_icon" class="os-img"
                  :src="scope.row.image_icon.endsWith('.svg') ? scope.row.image_icon : '/plugins/server/mf_cloud/template/clientarea/pc/default/img/mf_cloud/'+scope.row.image_icon +'.svg'" />
                <span v-else>--</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="due_time" :label="lang.cloud_table_head_4" width="160" sortable>
            <template slot-scope="scope">
              <span>{{scope.row.due_time | formateTime}}</span>
            </template>
          </el-table-column>
          <el-table-column :label="lang.finance_label4" width="100" align="left">
            <template slot-scope="scope">
              <div class="status"
                :style="'color:'+status[scope.row.status].color + ';background:' + status[scope.row.status].bgColor">
                {{status[scope.row.status].text }}
              </div>
            </template>
          </el-table-column>
          <el-table-column :label="lang.invoice_text139" min-width="100" :show-overflow-tooltip="true">
            <template slot-scope="{row}">
              <span>{{row.client_notes || '--'}}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div class="page">
        <pagination :page-data="params" @sizechange="sizeChange" @currentchange="currentChange"></pagination>
      </div>
    </div>
  </div>
</div>
<!-- =======页面独有======= -->
<script src="/plugins/server/mf_cloud/template/clientarea/pc/default/api/cloud.js"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/pc/default/lang/index.js"></script>
<script src="/plugins/server/mf_cloud/template/clientarea/pc/default/js/cloudList.js?v=20261226"></script>
HEZI_CLOUD_LIST;
    }
}
