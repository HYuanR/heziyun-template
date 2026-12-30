<?php
namespace DivCloud\HeziDcim;

if (!\defined('WEB_ROOT')) { \http_response_code(404); exit; }

final class License
{
    public static function render(string $page, array $addons = []): void
    {
        if (!\headers_sent()) {
            \header('Cache-Control: private, no-store, max-age=0');
        }
        echo $page === 'product_detail' ? self::productDetail($addons) : self::productList();
    }

    private static function productDetail(array $addons): string
    {
$template = <<<'HEZI_TEMPLATE'
<!-- 统计图表 -->
<!-- 页面独有样式 -->
<!--HEZI_PARTITION_STYLE-->
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/module.css?v=20261120-compact">
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/product-detail.css?v=20261124-mobile-overview">
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/dialogs.css?v=20261124-pc-padding">
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/interactions.css?v=20261119-module">
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/square.css?v=20261120-square">

<div class="template" id="product_detail_cloud" data-hezi-module="mf_dcim">
  <transition name="hezi-loading-fade">
  <div class="pro-des-loading" v-if="initLoading">
    <div id="mainLoading" role="status" aria-live="polite" aria-atomic="true" :aria-label="lang.goods_loading">
      <div class="ddr ddr1"></div>
      <div class="ddr ddr2"></div>
      <div class="ddr ddr3"></div>
      <div class="ddr ddr4"></div>
      <div class="ddr ddr5"></div>
    </div>
  </div>
  </transition>
  <!-- 自己的东西 -->
  <div class="main-card">
    <div class="card-top">
      <button type="button" class="hezi-back" @click="goBack">
        <svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/detail-icons.svg#back"></use></svg>{{lang.hezi_detail_back}}
      </button>
      <div class="top-operation">
        <div class="operation-row1">
          <h1 class="top-product-name">{{hostData.product_name}}</h1>
          <div class="operation-row3" v-show="hostData.status == 'Active'">
            <button type="button" class="yes-notes" v-if="hostData.notes" @click="doEditNotes" :title="hostData.notes">
              <i class="el-icon-edit notes-icon" aria-hidden="true"></i>
              <span class="notes-text">{{hostData.notes}}</span>
            </button>
            <button type="button" class="no-notes" v-else @click="doEditNotes" :title="lang.cloud_add_notes" :aria-label="lang.cloud_add_notes">
              <i class="el-icon-edit" aria-hidden="true"></i>
            </button>
          </div>
        </div>
        <div class="operation-row2">
          <div class="row2-action-group" v-show="hostData.status == 'Active' && !initLoading">
            <div class="row2-right">
              <span class="on-off">
                <el-popover placement="bottom" v-model="onOffvisible" trigger="click" popper-class="hezi-power-popover">
                  <div class="sure-remind">
                    <span class="text">{{lang.common_cloud_text9}}</span>
                    <span class="status">{{status == 'on' ? lang.common_cloud_text11 : lang.common_cloud_text10}}</span>
                    <span>?</span>
                    <span class="sure-btn" v-if="status == 'on'" @click="doPowerOff">{{lang.common_cloud_btn10}}</span>
                    <span class="sure-btn" v-else @click="doPowerOn">{{lang.common_cloud_btn10}}</span>
                  </div>
                  <button type="button" class="hezi-header-btn hezi-power" :title="statusText"
                    v-show="status != 'operating' && status != 'pending' && status != 'fault'" slot="reference">
                    <svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/detail-icons.svg#power-control"></use></svg><span>{{status == 'on' ? lang.common_cloud_text11 : lang.common_cloud_text10}}</span>
                  </button>
                </el-popover>
                <button type="button" class="hezi-header-btn hezi-power-busy" disabled
                  v-if="status === 'operating' || status === 'pending'">
                  <i class="el-icon-loading" aria-hidden="true"></i>{{lang.common_cloud_text12}}
                </button>
                <button type="button" class="hezi-header-btn hezi-power-fault" disabled :title="statusText" v-if="status === 'fault'">
                  <i class="el-icon-warning-outline" aria-hidden="true"></i>{{lang.hezi_detail_fault}}
                </button>
              </span>
              <unsubscribe class="hezi-unsubscribe"
                v-if="addonsArr.includes('IdcsmartRefund') && ((refundData && refundData.id) || refundData === null)"
                :id="id" :host-data="hostData" :refund-data="refundData"
                :client_operate_password.sync="client_operate_password" @refresh-refund-msg="getRefundMsg">
              </unsubscribe>
              <img class="fault" src="/plugins/server/mf_dcim/template/clientarea/pc/default/img/cloudDetail/fault.png"
                v-show="isRescue && status != 'operating'" :title="lang.common_cloud_text14">
            </div>
          </div>
        </div>
      </div>
      
      <div class="top-msg">
        <!-- 实例信息 -->
        <div class="msg-l">
          <div class="hezi-overview">
            <div class="hezi-illustration" aria-hidden="true">
              <img src="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/server-illustration.svg?v=20261124-soft-air" alt="" width="200" height="200">
            </div>
            <div class="hezi-instance">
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
              <dl class="hezi-instance-info">
                <div><dt><i class="hezi-field-icon el-icon-postcard" aria-hidden="true"></i>{{lang.hezi_detail_instance}}</dt><dd>{{hostData.name || id}}</dd></div>
                <div><dt><i class="hezi-field-icon el-icon-location-outline" aria-hidden="true"></i>{{lang.common_cloud_label1}}</dt><dd class="hezi-location">
                  <img v-if="cloudData.data_center?.iso" class="country-img" :src="'/upload/common/country/' + cloudData.data_center.iso + '.png'" :alt="cloudData.data_center?.country_name" :title="cloudData.data_center?.country_name" width="22" height="14">
                  {{cloudData.data_center?.city || cloudData.data_center?.country_name}}
                </dd></div>
                <div><dt><i class="hezi-field-icon el-icon-date" aria-hidden="true"></i>{{lang.cloud_creat_time}}</dt><dd>{{hostData.active_time | formateTime}}</dd></div>
              </dl>
            </div>
          </div>
          <div class="hezi-specs hezi-spec-panel">
            <div class="hezi-spec-card">
              <span class="hezi-spec-name"><svg class="hezi-spec-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"></path></svg>CPU</span>
              <strong class="hezi-spec-capacity hezi-spec-model" :title="cloudData.model_config?.cpu">{{cloudData.model_config?.cpu || '--'}}</strong>
            </div>
            <div class="hezi-spec-card">
              <span class="hezi-spec-name"><svg class="hezi-spec-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h20v11H2zM5 9h5v5H5zm9 0h5v5h-5zM5 17v3m4-3v3m6-3v3m4-3v3"></path></svg>{{lang.common_cloud_text31}}</span>
              <strong class="hezi-spec-capacity hezi-spec-model" :title="cloudData.model_config?.memory">{{cloudData.model_config?.memory || '--'}}</strong>
            </div>
          </div>
          <div class="hezi-config">
            <section class="hezi-config-group hezi-connection-group">
              <div class="hezi-connection-heading">
                <h3>{{lang.hezi_detail_connection_group}}</h3>
                <button type="button" @click="copyLoginInfo" v-show="rescueStatusData.username" class="copy-btn" :title="lang.copy_login_info" :aria-label="lang.copy_login_info">
                  <i class="el-icon-document-copy" aria-hidden="true"></i>{{lang.copy_login_info}}
                </button>
              </div>
              <div class="l-b">
            <div class="info-item hezi-info-public-ip">
              <div class="label"><i class="hezi-field-icon el-icon-connection" aria-hidden="true"></i>{{lang.common_cloud_title3}}:</div>
              <div class="value">
            <span class="ip">
              {{ipDetails.dedicate_ip}}
              <el-popover placement="top" trigger="hover" v-if="ipDetails.ip_num > 1">
                <div class="ips">
                  <p v-for="(item,index) in allIp" :key="index">
                    {{item}}
                    <button type="button" class="hezi-inline-action" @click="copyIp(item)" :aria-label="lang.hezi_detail_copy_value" :title="lang.hezi_detail_copy_value"><i class="el-icon-document-copy" aria-hidden="true"></i></button>
                  </p>
                </div>
                <span slot="reference" class="base-color">
                  ({{ipDetails.ip_num}})
                </span>
              </el-popover>
              <button type="button" class="hezi-inline-action" v-if="ipDetails.ip_num > 0" @click="copyIp(allIp)" :aria-label="lang.hezi_detail_copy_value" :title="lang.hezi_detail_copy_value"><i class="el-icon-document-copy" aria-hidden="true"></i></button>
            </span>
              </div>
            </div>
            <div class="info-item">
              <div class="label"><i class="hezi-field-icon el-icon-monitor" aria-hidden="true"></i>{{lang.cloud_os}}:</div>
              <div class="value" :title="rescueStatusData.image_name || cloudData.image?.name">{{rescueStatusData.image_name || cloudData.image?.name}}</div>
            </div>
            <div class="info-item">
              <div class="label"><i class="hezi-field-icon el-icon-user" aria-hidden="true"></i>{{lang.common_cloud_label14}}:</div>
              <div class="value" :title="rescueStatusData.username">{{rescueStatusData.username}}</div>
            </div>
            <div class="info-item" v-if="typeof rescueStatusData.password === 'string'">
              <div class="label"><i class="hezi-field-icon el-icon-lock" aria-hidden="true"></i>{{lang.login_pass}}:</div>
              <div class="value">
                <template v-if="rescueStatusData.password">
                  <span>{{isShowPass ? rescueStatusData.password : passHidenCode}}</span>
                  <button type="button" class="hezi-inline-action" @click="isShowPass=!isShowPass" :aria-label="isShowPass ? lang.hezi_detail_hide_password : lang.hezi_detail_show_password" :title="isShowPass ? lang.hezi_detail_hide_password : lang.hezi_detail_show_password"><img class="eyes"
                  :src="isShowPass ? '/plugins/server/mf_dcim/template/clientarea/pc/default/img/cloud/pass-show.png' : '/plugins/server/mf_dcim/template/clientarea/pc/default/img/cloud/pass-hide.png'"
                  alt="" aria-hidden="true" /></button>
                  <button type="button" class="hezi-inline-action" @click="copyPass(rescueStatusData.password)" :aria-label="lang.hezi_detail_copy_value" :title="lang.hezi_detail_copy_value"><i class="el-icon-document-copy" aria-hidden="true"></i></button>
                </template>
                <span v-else>—</span>
                <button type="button" class="hezi-inline-action" v-if="!initLoading && hostData.status === 'Active'"
                  :disabled="loading5 || isRescue || status === 'operating' || status === 'pending'"
                  :title="lang.common_cloud_title13" :aria-label="lang.common_cloud_title13" @click="showRePass">
                  <i class="el-icon-refresh" aria-hidden="true"></i>
                </button>
              </div>
            </div>
            <div class="info-item">
              <div class="label"><i class="hezi-field-icon el-icon-link" aria-hidden="true"></i>{{lang.common_cloud_label13}}:</div>
              <div class="value">{{rescueStatusData.port}}</div>
            </div>
              </div>
            </section>
            <section class="hezi-config-group hezi-resource-group">
              <h3>{{lang.hezi_detail_resource_group}}</h3>
              <div class="l-b">
            <div class="info-item hezi-info-disk">
              <i class="hezi-resource-icon el-icon-receiving" aria-hidden="true"></i>
              <div class="label">{{lang.mf_disk}}:</div>
              <div class="value" :title="cloudData.model_config?.disk">{{cloudData.model_config?.disk}}</div>
            </div>
            <div class="info-item hezi-info-gpu">
              <i class="hezi-resource-icon el-icon-cpu" aria-hidden="true"></i>
              <div class="label">{{lang.mf_gpu}}:</div>
              <div class="value" :title="cloudData.model_config?.gpu">{{cloudData.model_config?.gpu || '--'}}</div>
            </div>
            <div class="info-item hezi-info-bandwidth" v-if="cloudData.line?.bill_type === 'flow'">
              <i class="hezi-resource-icon el-icon-data-line" aria-hidden="true"></i>
              <div class="label">{{lang.mf_flow}}:</div>
              <div class="value" v-if="cloudData.flow !==0">{{cloudData.flow}}G</div>
              <div class="value" v-else>{{lang.mf_tip28}}</div>
            </div>
            <div class="info-item hezi-info-bandwidth" v-else>
              <i class="hezi-resource-icon el-icon-data-line" aria-hidden="true"></i>
              <div class="label">{{lang.mf_bw}}:</div>
              <div class="value">
                {{cloudData.bw === 'NC' ? cloudData.bw_show ? cloudData.bw_show : lang.actual_bw : (cloudData.bw +
                'Mbps') }}
              </div>
            </div>
            <div class="info-item hezi-info-defense" v-if="cloudData.line?.sync_firewall_rule == 0">
              <i class="hezi-resource-icon el-icon-lock" aria-hidden="true"></i>
              <div class="label">{{lang.peak_defence}}:</div>
              <div class="value">
                <span v-if="cloudData.peak_defence * 1">{{cloudData.peak_defence}}G</span>
                <span v-else>{{lang.no_defense}}</span>
              </div>
            </div>
            <div class="info-item hezi-info-ip-count">
              <i class="hezi-resource-icon el-icon-share" aria-hidden="true"></i>
              <div class="label">{{lang.common_cloud_title15}}:</div>
              <div class="value">{{rescueStatusData.ip_num}}{{lang.common_cloud_title43}}</div>
            </div>
              </div>
            </section>
            <section class="hezi-config-group hezi-extra-fields" v-if="self_defined_field.length || customManualField.length">
              <h3>{{lang.hezi_detail_extra_group}}</h3>
              <div class="l-b">
            <div class="info-item" v-for="(item,index) in self_defined_field" :key="item.id">
              <div class="label" :title="item.field_name">{{item.field_name}}:</div>
              <div class="value">
                <span v-if="item.field_type === 'password'">
                  <span v-if="!item.hidenPass && item.value">{{item.value.replace(/./g, '*')}}</span>
                  <span v-else>{{item.value || '--'}}</span>
                </span>
                <span v-else-if="item.field_type === 'textarea'" class="word-pre">{{item.value || '--'}}</span>
                <span v-else>{{item.value || '--'}}</span>
              <button type="button" class="hezi-inline-action" v-if="item.field_type === 'password' && item.value" @click="item.hidenPass=! item.hidenPass" :aria-label="item.hidenPass ? lang.hezi_detail_hide_password : lang.hezi_detail_show_password" :title="item.hidenPass ? lang.hezi_detail_hide_password : lang.hezi_detail_show_password"><img class="eyes"
                :src="item.hidenPass ? '/plugins/server/mf_dcim/template/clientarea/pc/default/img/cloud/pass-show.png' : '/plugins/server/mf_dcim/template/clientarea/pc/default/img/cloud/pass-hide.png'"
                 alt="" aria-hidden="true" /></button>
              <button type="button" class="hezi-inline-action" v-if="(item.field_type === 'password' || item.field_type === 'link') && item.value" @click="copyPass(item.value)" :aria-label="lang.hezi_detail_copy_value" :title="lang.hezi_detail_copy_value"><i class="el-icon-document-copy" aria-hidden="true"></i></button>
              </div>
            </div>
            <!-- 手动资源自定义展示字段 -->
            <div class="info-item" v-for="(item,index) in customManualField" :key="item.id">
              <div class="label" :title="item.name">{{item.name}}:</div>
              <div class="value">
                <span v-if="item.type === 'password' && item.value">
                  <span v-if="!item.hidenPass">{{item.value.replace(/./g, '*')}}</span>
                  <span v-else>{{item.value || '--'}}</span>
                </span>
                <span v-else :title="item.value || '--'">{{item.value || '--'}}</span>
              <button type="button" class="hezi-inline-action" v-if="item.type === 'password' && item.value" @click="changeCustomPassword(item)" :aria-label="item.hidenPass ? lang.hezi_detail_hide_password : lang.hezi_detail_show_password" :title="item.hidenPass ? lang.hezi_detail_hide_password : lang.hezi_detail_show_password"><img class="eyes" :src="item.hidenPass ? '/plugins/server/mf_dcim/template/clientarea/pc/default/img/cloud/pass-show.png' :
                '/plugins/server/mf_dcim/template/clientarea/pc/default/img/cloud/pass-hide.png'"
                 alt="" aria-hidden="true" /></button>
              <button type="button" class="hezi-inline-action" v-if="item.value" @click="copyPass(item.value)" :aria-label="lang.hezi_detail_copy_value" :title="lang.hezi_detail_copy_value"><i class="el-icon-document-copy" aria-hidden="true"></i></button>
              </div>
            </div>
              </div>
            </section>
          </div>
        </div>
        <section class="hezi-flow-overview" aria-labelledby="hezi-dcim-flow-heading"
          v-if="$options.heziOverview && $options.heziOverview.showFlow">
          <header class="hezi-flow-overview-header">
            <h2 id="hezi-dcim-flow-heading">{{lang.common_cloud_title4}}</h2>
            <el-button size="small" type="primary" @click="buyPackage" v-if="$options.heziOverview.canBuyFlow">
              {{lang.buy_package}}
            </el-button>
          </header>
          <div aria-live="polite" :aria-busy="$options.heziOverview.flowStatus === 'loading'">
            <dl class="hezi-flow-overview-metrics" v-if="$options.heziOverview.hasQuota">
              <div>
                <dt>{{lang.hezi_detail_flow_used}}</dt>
                <dd><strong>{{flowData.used || '--'}}</strong> / {{flowData.total || '--'}}</dd>
              </div>
              <div>
                <dt>{{lang.common_cloud_label25}}</dt>
                <dd>{{flowData.leave || '--'}}</dd>
              </div>
              <div>
                <dt>{{lang.common_cloud_label26}}</dt>
                <dd>{{flowData.reset_flow_date || '--'}}</dd>
              </div>
            </dl>
            <p v-if="$options.heziOverview.flowStatus === 'unavailable'">
              {{ $options.heziOverview.hasQuota ? lang.hezi_detail_stale_usage : '--' }}
            </p>
            <p v-else-if="!$options.heziOverview.hasQuota">{{lang.hezi_detail_loading_usage}}</p>
          </div>
        </section>
        <!-- 付款信息 -->
        <div class="hezi-billing">
          <section class="hezi-billing-card">
            <div class="hezi-card-heading">
              <i class="hezi-currency-icon" aria-hidden="true">¥</i>
              <h2>{{lang.cloud_pay_title}}</h2>
              <button type="button" @click="applyCashback" class="common-cashback" v-if="isShowCashBtn">{{lang.apply_cashback}}</button>
            </div>
            <div class="hezi-billing-rows">
              <div class="hezi-billing-row">
                <div class="label">{{lang.cloud_due_time}}:</div>
                <div class="value" :class="isRead?'red':''">{{hostData.due_time | formateTime}}</div>
              </div>
              <div class="hezi-billing-row">
                <div class="label">{{lang.cloud_pay_style}}:</div>
                <div class="value">{{hostData.billing_cycle_name + lang.common_cloud_text17}}</div>
              </div>
              <div class="hezi-billing-row hezi-renew-row">
                <div class="label">{{lang.cloud_re_text}}:</div>
                <div class="value">{{commonData.currency_prefix + showRenewPrice + commonData.currency_suffix}}</div>
                <button type="button" v-show="hostData.status == 'Active' || hostData.status == 'Suspended'" v-loading="renewBtnLoading"
              v-plugin="'IdcsmartRenew'" class="top-renew-btn" @click="showRenew"
              v-if="!refundData || refundData?.status=='Cancelled' || refundData?.status=='Reject'">{{lang.cloud_re_btn}}</button>
            <button type="button" disabled v-plugin="'IdcsmartRenew'" v-show="hostData.status == 'Active'" class="top-renew-btn-disable"
              v-else>{{lang.cloud_re_btn}}</button>
              </div>
            </div>
          </section>
          <section class="hezi-billing-card">
            <div class="hezi-card-heading">
              <span class="hezi-heading-icon" aria-hidden="true"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/detail-icons.svg#order"></use></svg></span>
              <h2>{{lang.hezi_detail_order}}</h2>
            </div>
            <div class="hezi-billing-rows">
              <div class="hezi-billing-row">
                <div class="label">{{lang.cloud_creat_time}}:</div>
                <div class="value">{{hostData.active_time | formateTime}}</div>
              </div>
              <div class="hezi-billing-row">
                <div class="label">{{lang.cloud_first_pay}}:</div>
                <div class="value">{{commonData.currency_prefix + hostData.first_payment_amount +
                  commonData.currency_suffix}}</div>
              </div>
              <div class="hezi-billing-row">
                <div class="label">{{lang.cloud_code}}:</div>
                <div class="value" :title="codeString">{{codeString?codeString:'--'}}</div>
              </div>
            </div>
          </section>
          <!-- 继续由原续费插件控制显示和更新。 -->
          <!--HEZI_AUTO_RENEW-->
        </div>
      </div>

      <el-tabs class="tabs" v-model="activeName" @tab-click="handleClick"
        v-show="hostData.status == 'Active' && !initLoading">
        <!-- 统计图表 -->
        <el-tab-pane :label="lang.common_cloud_tab1" name="1" v-if="cloudConfig?.manual_resource === 0">
          <span slot="label"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/detail-icons.svg#chart"></use></svg>{{lang.common_cloud_tab1}}</span>
          <el-select class="time-select" v-model="chartSelectValue" @change="chartSelectChange">
            <el-option value='1' :label="lang.common_cloud_tab12"></el-option>
            <el-option value='2' :label="lang.common_cloud_tab13"></el-option>
            <el-option value='3' :label="lang.common_cloud_tab14"></el-option>
          </el-select>

          <div class="echart-main">
            <!-- 网络带宽 -->
            <div id="bw-echart" class="my-echart" v-loading="echartLoading"></div>
          </div>
        </el-tab-pane>
        <el-tab-pane :label="lang.common_cloud_tab2" name="2">
          <span slot="label"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/detail-icons.svg#server"></use></svg>{{lang.common_cloud_tab2}}</span>
          <div class="manage-content">
            <div class="manage-item hezi-power-card">
            <button type="button" class="hezi-power-main hezi-action-power-on" @click="showPowerDialog('on')" >
              <span class="hezi-manage-icon hezi-operation-power" aria-hidden="true"></span>
              <span class="hezi-manage-copy">
                <span class="item-top-btn">{{lang.common_cloud_text10}}</span>
                <span class="item-bottom">
                  <span class="bottom-row">{{lang.hezi_detail_power_hint}}</span>
                </span>
              </span>
            </button>
              <el-dropdown trigger="click" placement="bottom-end" class="hezi-power-menu" @command="showPowerDialog($event)">
                <button type="button" class="hezi-card-dropdown" :aria-label="lang.hezi_detail_power_actions" aria-haspopup="menu">
                  <i class="el-icon-arrow-down" aria-hidden="true"></i>
                </button>
                <el-dropdown-menu slot="dropdown" class="hezi-detail-menu hezi-power-actions-menu">
                  <el-dropdown-item class="hezi-power-on" command="on">{{lang.common_cloud_text10}}</el-dropdown-item>
                  <el-dropdown-item class="hezi-power-off" command="off">{{lang.common_cloud_text11}}</el-dropdown-item>
                  <el-dropdown-item class="hezi-power-reboot" command="rebot">{{lang.common_cloud_text13}}</el-dropdown-item>
                </el-dropdown-menu>
              </el-dropdown>
            </div>
            <button type="button" class="manage-item hezi-action-console" @click="getVncUrl" :disabled="!cloudConfig || cloudConfig.manual_resource_control_mode === 'not_support'" v-loading="loading4">
              <span class="hezi-manage-icon hezi-operation-console" aria-hidden="true"></span>
              <span class="hezi-manage-copy">
                <span class="item-top-btn">{{lang.common_cloud_btn11}}</span>
                <span class="item-bottom">
                  <span class="bottom-row">{{lang.hezi_detail_console_hint}}</span>
                </span>
              </span>
              <i class="hezi-manage-arrow el-icon-arrow-right" aria-hidden="true"></i>
            </button>
            <button type="button" class="manage-item hezi-action-password" @click="showRePass" >
              <span class="hezi-manage-icon hezi-operation-password" aria-hidden="true"></span>
              <span class="hezi-manage-copy">
                <span class="item-top-btn">{{lang.common_cloud_title13}}</span>
                <span class="item-bottom">
                  <span class="bottom-row">{{lang.hezi_detail_password_hint}}</span>
                </span>
              </span>
              <i class="hezi-manage-arrow el-icon-arrow-right" aria-hidden="true"></i>
            </button>
            <button type="button" class="manage-item hezi-action-rescue" @click="showRescueDialog" v-if="!isRescue">
              <span class="hezi-manage-icon hezi-operation-rescue" aria-hidden="true"></span>
              <span class="hezi-manage-copy">
                <span class="item-top-btn">{{lang.common_cloud_tab7}}</span>
                <span class="item-bottom">
                  <span class="bottom-row">{{lang.hezi_detail_rescue_hint}}</span>
                </span>
              </span>
              <i class="hezi-manage-arrow el-icon-arrow-right" aria-hidden="true"></i>
            </button>
            <button type="button" class="manage-item hezi-action-rescue" @click="showQuitRescueDialog" v-else>
              <span class="hezi-manage-icon hezi-operation-rescue" aria-hidden="true"></span>
              <span class="hezi-manage-copy">
                <span class="item-top-btn">{{lang.common_cloud_btn14}}</span>
                <span class="item-bottom">
                  <span class="bottom-row">{{lang.hezi_detail_rescue_hint}}</span>
                </span>
              </span>
              <i class="hezi-manage-arrow el-icon-arrow-right" aria-hidden="true"></i>
            </button>
            <button type="button" class="manage-item hezi-action-reinstall" @click="showReinstall" >
              <span class="hezi-manage-icon hezi-operation-reinstall" aria-hidden="true"></span>
              <span class="hezi-manage-copy">
                <span class="item-top-btn">{{lang.common_cloud_btn15}}</span>
                <span class="item-bottom">
                  <span class="bottom-row">{{lang.hezi_detail_reinstall_hint}}</span>
                </span>
              </span>
              <i class="hezi-manage-arrow el-icon-arrow-right" aria-hidden="true"></i>
            </button>
            <button type="button" class="manage-item hezi-action-upgrade" @click="showUpgrade" >
              <span class="hezi-manage-icon hezi-operation-upgrade" aria-hidden="true"></span>
              <span class="hezi-manage-copy">
                <span class="item-top-btn">{{lang.common_cloud_btn16}}</span>
                <span class="item-bottom">
                  <span class="bottom-row">{{lang.hezi_detail_upgrade_hint}}</span>
                </span>
              </span>
              <i class="hezi-manage-arrow el-icon-arrow-right" aria-hidden="true"></i>
            </button>
            <!-- 商品升降级入口仍保持关闭；不添加设计图中的未启用功能。 -->
          </div>
        </el-tab-pane>
        <el-tab-pane :label="lang.common_cloud_tab4" name="4">
          <span slot="label"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/detail-icons.svg#network"></use></svg>{{lang.common_cloud_tab4}}</span>
          <div class="net">
            <div class="title">
              <span>{{lang.common_cloud_title3}}</span>
            </div>
            <div class="main_table">
              <el-table v-loading="netLoading" :data="netDataList" style="width: 100%;margin-bottom: .2rem;">
                <el-table-column prop="ip" :label="lang.common_cloud_label21" min-width="200" align="left">
                </el-table-column>
                <el-table-column prop="gateway" width="400" :label="lang.common_cloud_label22" align="left">
                </el-table-column>
                <el-table-column prop="subnet_mask" width="400" :label="lang.common_cloud_label23" align="left">
                </el-table-column>
              </el-table>
              <pagination :page-data="netParams" @sizechange="netSizeChange" @currentchange="netCurrentChange">
              </pagination>
            </div>
            <template v-if="cloudConfig?.manual_resource === 0">
              <!-- 流量包 -->
              <div class="title flow-box">
                {{lang.common_cloud_title4}}
                <el-button type="primary" size="small" @click="buyPackage"
                  v-if="$options.heziOverview && $options.heziOverview.canBuyFlow">{{lang.buy_package}}</el-button>
              </div>
              <div class="flow-content">
                <div class="flow-item">
                  <div class="flow-label">{{lang.common_cloud_label24}}:</div>
                  <div class="flow-value">{{flowData.total || '--'}}</div>
                </div>
                <div class="flow-item">
                  <div class="flow-label">{{lang.common_cloud_label25}}:</div>
                  <div class="flow-value">{{flowData.leave || '--'}}</div>
                </div>
                <div class="flow-item">
                  <div class="flow-label">{{lang.common_cloud_label26}}:</div>
                  <div class="flow-value">{{flowData.reset_flow_date || '--'}}</div>
                </div>
              </div>
              <!-- <el-select class="time-select" v-model="chartSelectValue" @change="chartSelectChange">
                <el-option value='1' :label="lang.common_cloud_label15"></el-option>
                <el-option value='2' :label="lang.common_cloud_label16"></el-option>
                <el-option value='3' :label="lang.common_cloud_label17"></el-option>
              </el-select> -->
            </template>
          </div>
        </el-tab-pane>
        <el-tab-pane :label="lang.common_cloud_tab6" name="6">
          <span slot="label"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/detail-icons.svg#log"></use></svg>{{lang.common_cloud_tab6}}</span>
          <div class="log">
            <div class="main_table">
              <el-table v-loading="logLoading" :data="logDataList" style="width: 100%;margin-bottom: .2rem;">
                <el-table-column prop="id" :label="lang.common_cloud_label32" width="400" align="left">
                </el-table-column>
                <el-table-column prop="create_time" width="400" :label="lang.common_cloud_label33" align="left">
                  <template slot-scope="scope">
                    <span>{{scope.row.create_time | formateTime}}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="description" :label="lang.common_cloud_label34" min-width="400" align="left"
                  :show-overflow-tooltip="true">
                </el-table-column>
              </el-table>
              <pagination :page-data="logParams" :show-custom-buttons="true" layout="sizes, jumper"
                :cur-page-length="logDataList.length" @sizechange="logSizeChange" @currentchange="logCurrentChange">
              </pagination>
            </div>
          </div>
        </el-tab-pane>
        <el-tab-pane :label="lang.ip_defase_config" name="ip_defance" v-if="cloudData.line?.sync_firewall_rule == 1">
          <span slot="label"><i class="el-icon-lock" aria-hidden="true"></i>{{lang.ip_defase_config}}</span>
          <div v-if="activeName === 'ip_defance'">
            <ip-defase module="mf_dcim" :listmode="hostData?.agent ? 'remf_dcim' : 'mf_dcim'" :showip="showIp" :id="id"
              :product_id="product_id" :billing_cycle_time="hostData.billing_cycle_time">
            </ip-defase>
          </div>
        </el-tab-pane>
      </el-tabs>

      <!-- 所有IP -->
      <!-- <div class="notes-dialog all-ip-dialog">
        <el-dialog width="5.2rem" :visible.sync="ipDialog" :show-close=false>
          <div class="dialog-title">
            {{lang.all_ips}}
          </div>
          <div class="dialog-main">
            <p class="ip-item" v-for="(item,index) in allIps" :key="index">{{item}}</p>
          </div>
          <div class="dialog-footer">
            <div class="btn-no" @click="ipDialog = false">{{lang.appstore_text307}}</div>
          </div>
        </el-dialog>
      </div> -->
      <!-- 修改备注弹窗 -->
      <div class="notes-dialog">
        <el-dialog width="6.2rem" :visible.sync="isShowNotesDialog" :show-close=false @close="notesDgClose" custom-class="hezi-dialog hezi-dialog-notes" :title="hostData.notes ? lang.common_cloud_title7 : lang.common_cloud_title8">
          <div class="dialog-title" slot="title" role="heading" aria-level="2">
            {{hostData.notes?lang.common_cloud_title7:lang.common_cloud_title8}}
          </div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_label29}}</div>
            <el-input class="notes-input" v-model="notesValue"></el-input>
          </div>
          <div class="dialog-footer" slot="footer">
            <button type="button" class="btn-ok" @click="subNotes">{{lang.common_cloud_btn28}}</button>
            <button type="button" class="btn-no" @click="notesDgClose">{{lang.common_cloud_btn29}}</button>
          </div>
        </el-dialog>
      </div>
      <!-- 重装系统弹窗 -->
      <div class="reinstall-dialog">
        <el-dialog width="6.2rem" :visible.sync="isShowReinstallDialog" :show-close=false @close="reinstallDgClose" custom-class="hezi-dialog hezi-dialog-reinstall" :title="lang.common_cloud_title9">
          <div class="dialog-title" slot="title" role="heading" aria-level="2">
            {{lang.common_cloud_title9}}
          </div>
          <div class="dialog-main">
            <div class="hezi-reinstall-fields">
              <div class="hezi-field hezi-field-wide">
                <div class="label">{{lang.common_cloud_label6}}</div>
                <div class="os-content">
                  <!-- 镜像组选择框 -->
                  <el-select class="os-select os-group-select" v-model="reinstallData.osGroupId"
                    @change="osSelectGroupChange">
                    <img class="os-group-img" :src="osIcon" slot="prefix" alt="">
                    <el-option v-for="item in calcImageList" :key='item.id' :value="item.id" :label="item.name">
                      <div class="option-label">
                        <img class="option-img"
                          :src="'/plugins/server/mf_dcim/template/clientarea/pc/default/img/mf_dcim/' + item.name + '.svg'"
                          alt="">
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
              </div>
              <div class="hezi-field hezi-field-wide">
                <label class="label" for="hezi-reinstall-password">{{lang.common_cloud_label7}}</label>
                <div class="pass-content">
                  <el-select class="pass-select" v-model="reinstallData.type">
                    <el-option value="pass" :label="lang.common_cloud_label7"></el-option>
                  </el-select>
                  <el-popover placement="top-start" width="200" trigger="hover" :content="lang.common_cloud_tip33">
                    <i class="el-icon-question help-icon" slot="reference"></i>
                  </el-popover>
                  <el-input id="hezi-reinstall-password" class="pass-input" type="password" show-password autocomplete="new-password" v-model="reinstallData.password" :placeholder="lang.ticket_label12"
                    v-show="reinstallData.type=='pass'">
                    <button type="button" class="pass-btn" slot="suffix" @click="autoPass">{{lang.common_cloud_btn1}}</button>
                  </el-input>
                  <div class="key-select" v-show="reinstallData.type=='key'">
                    <el-select v-model="reinstallData.key">
                      <el-option v-for="item in sshKeyData" :key="item.id" :value="item.id"></el-option>
                    </el-select>
                  </div>
                </div>
              </div>
              <div class="hezi-field">
                <label class="label" for="hezi-reinstall-port">{{lang.common_cloud_label13}}</label>
                <el-input id="hezi-reinstall-port" class="pass-input" v-model="reinstallData.port" :placeholder="lang.ticket_label12">
                  <button type="button" class="pass-btn" slot="suffix" @click="autoPort">{{lang.common_cloud_btn1}}</button>
                </el-input>
              </div>
              <template v-if="cloudConfig?.reinstall_sms_verify === 1">
                <div class="hezi-field">
                  <label class="label" for="hezi-reinstall-code">{{lang.ticket_label19}}</label>
                  <el-input id="hezi-reinstall-code" class="pass-input" v-model="reinstallData.code" :placeholder="lang.account_tips33">
                    <div class="pass-btn" slot="suffix" v-if="isSendCodeing">{{sendTime}}{{lang.account_tips54}}</div>
                    <button type="button" class="pass-btn" slot="suffix" v-loading="sendFlag" @click="sendCode" v-else>
                      {{lang.account_tips55}}
                    </button>
                  </el-input>
                </div>
              </template>
              <dcim-partition-fields v-if="isShowReinstallDialog && $options.components.dcimPartitionFields"
                class="hezi-field-wide" v-show="reinstallData.osId" ref="reinstallPartitionFields"
                :endpoint="'/mf_dcim/' + id + '/partition_options'" :image="reinstallData.osId"
                :default-on-error="true" :stacked="true" @change="reinstallData.partition = $event"></dcim-partition-fields>
              <template v-if="isWindows && !reinstallData.partition?.partition_mode">
                <div class="hezi-field hezi-field-wide hezi-partition-field">
                  <div class="label">{{lang.op_tips2}}</div>
                  <el-radio-group v-model="reinstallData.part_type">
                    <el-radio :label="0">{{lang.op_tips3}}</el-radio>
                    <el-radio :label="1">{{lang.op_tips4}}</el-radio>
                  </el-radio-group>
                </div>
              </template>
            </div>

            <div class="pay-img" v-show="isPayImg">
              <div class="pay-price-with-discount"
                style="display: inline-flex; align-items: center; column-gap: 0.08rem;">
                <span>{{lang.common_cloud_tip28}}{{commonData.currency_prefix}}{{filterMoney(payMoney)}}{{commonData.currency_suffix}}{{lang.common_cloud_text26}}</span>
                <el-popover placement="top-start" width="200" trigger="hover" v-if="payDiscount > 0 || payCodePrice > 0 || $data.imageActivityDiscount > 0">
                  <div class="show-config-list" v-if="payDiscount > 0">
                    {{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}}{{filterMoney(payDiscount)}}{{commonData.currency_suffix}}
                  </div>
                  <div class="show-config-list" v-if="payCodePrice > 0">
                    {{lang.common_cloud_text28}}：{{commonData.currency_prefix}}{{filterMoney(payCodePrice)}}{{commonData.currency_suffix}}
                  </div>
                  <div class="show-config-list" v-if="$data.imageActivityDiscount > 0">{{lang.goods_text4}}：{{commonData.currency_prefix}}{{filterMoney($data.imageActivityDiscount)}}{{commonData.currency_suffix}}</div>
                  <i class="el-icon-warning-outline total-icon pay-discount-icon" slot="reference"></i>
                </el-popover>
              </div>

              <span class="img-buy-btn" @click="payImg">{{lang.common_cloud_btn5}}</span>
            </div>

            <div class="alert">
              <el-alert :title="errText" type="error" show-icon :closable="false" v-show="errText">
              </el-alert>

              <div class="remind" v-show="!errText">{{lang.common_cloud_tip29}}</div>
            </div>
          </div>
          <div class="dialog-footer" slot="footer">
            <button type="button" class="btn-ok" @click="doReinstall">{{lang.common_cloud_btn28}}</button>
            <button type="button" class="btn-no" @click="reinstallDgClose">{{lang.common_cloud_btn29}}</button>
          </div>
        </el-dialog>
      </div>
      <!-- 加入安全组 -->
      <el-dialog width="6.8rem" :visible.sync="safeDialogShow" :show-close=false @close="safeClose" class="safe-dialog" custom-class="hezi-dialog hezi-dialog-security-group" :title="lang.add_to_group">
        <div class="dialog-title" slot="title" role="heading" aria-level="2">{{lang.add_to_group}}</div>
        <div class="dialog-main">
          <div class="safe-main-card">
            <div class="safe-box">
              <span>{{lang.choose_group}}：</span>
              <el-select v-model="safeID">
                <el-option v-for="item in safeOptions" :key="item.id" :label="item.name" :value="item.id">
                </el-option>
              </el-select>
            </div>
          </div>
        </div>
        <div class="dialog-footer" slot="footer">
          <button type="button" class="btn-ok" @click="subAddSafe">{{lang.finance_text70}}</button>
          <button type="button" class="btn-no" @click="safeClose">{{lang.finance_text71}}</button>
        </div>
      </el-dialog>
      <!-- 续费弹窗 -->
      <renew-dialog v-if="product_id" ref="renewDialog" :id="id" :product-id="product_id" :is-demand-fee="false"
        @renew-success="handleRenewSuccess" @renew-pay="handleRenewPay">
      </renew-dialog>
      <!-- <div class="renew-dialog">
        <el-dialog width="6.9rem" :visible.sync="isShowRenew" :show-close=false @close="renewDgClose">
          <div class="dialog-title">
            {{lang.common_cloud_title10}}
          </div>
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
                  <el-popover placement="top-start" width="200" trigger="hover"
                    v-if="(isShowLevel && renewParams.clDiscount*1 > 0) || (isShowPromo && renewParams.isUseDiscountCode) ">
                    <div class="show-config-list">
                      <p v-if="isShowLevel">{{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}} {{
                        renewParams.clDiscount | filterMoney}}</p>
                      <p v-if="isShowPromo && renewParams.isUseDiscountCode">
                        {{lang.shoppingCar_tip_text4}}：{{commonData.currency_prefix}} {{ renewParams.code_discount |
                        filterMoney }}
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
                      @get-discount="getRenewDiscount(arguments)" scene='renew' :product_id="product_id"
                      :amount="renewParams.base_price" :billing_cycle_time="renewParams.duration">
                    </discount-code>
                  </div>
                  <div class="code-number-text">
                    <div class="discount-codeNumber" v-show="renewParams.customfield.promo_code">{{
                      renewParams.customfield.promo_code }}
                      <i class="el-icon-circle-close remove-discountCode" @click="removeRenewDiscountCode"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="subRenew">{{lang.common_cloud_btn30}}</div>
            <div class="btn-no" @click="renewDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div> -->

      <!-- 新增VPC网络 -->
      <el-dialog width="6.8rem" :visible.sync="isShowAddVpc" :show-close=false @close="addVpcClose"
        class="addVpc-dialog" custom-class="hezi-dialog hezi-dialog-vpc" :title="lang.common_cloud_title20">
        <div class="dialog-title" slot="title" role="heading" aria-level="2">{{lang.common_cloud_title20}}</div>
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
                <div class="custom">
                  <el-select v-model="vpc_ips.vpc1.value" @change="changeVpcIp">
                    <el-option v-for="item in vpc_ips.vpc1.select" :key="item" :label="item" :value="item">
                    </el-option>
                  </el-select>
                  <span>·</span>
                  <el-tooltip :content="vpc_ips.vpc1.tips" placement="top" effect="light">
                    <el-input-number :disabled="vpc_ips.vpc1.value === 192" v-model="vpc_ips.vpc2" :step="1"
                      :controls="false" :min="vpc_ips.min" :max="vpc_ips.max"></el-input-number>
                  </el-tooltip>
                  <span class="mr-5 ml-5">·</span>
                  <el-tooltip :content="vpc_ips.vpc3Tips" placement="top" effect="light" :disabled="!vpc_ips.vpc3Tips">
                    <el-input-number :disabled="vpc_ips.vpc6.value === 16" @blur="changeVpc3" v-model="vpc_ips.vpc3"
                      :step="1" :controls="false" :min="0" :max="255">
                    </el-input-number>
                  </el-tooltip>
                  <span class="mr-5 ml-5">·</span>
                  <el-tooltip :content="vpc_ips.vpc4Tips" placement="top" effect="light" :disabled="!vpc_ips.vpc4Tips">
                    <el-input-number :disabled="vpc_ips.vpc6.value < 25" @blur="changeVpc4" v-model="vpc_ips.vpc4"
                      :step="1" :controls="false" :min="0" :max="255">
                    </el-input-number>
                  </el-tooltip>
                  <span class="mr-5 ml-5">/</span>
                  <el-select v-model="vpc_ips.vpc6.value" style="width: 70px" @change="changeVpcMask">
                    <el-option v-for="item in vpc_ips.vpc6.select" :key="item" :label="item" :value="item">
                    </el-option>
                  </el-select>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="dialog-footer" slot="footer">
          <button type="button" class="btn-ok" @click="subAddVpc">{{lang.subaccount_text31}}</button>
          <button type="button" class="btn-no" @click="addVpcClose">{{lang.subaccount_text32}}</button>
        </div>
      </el-dialog>
      <!-- 分配主机 -->
      <el-dialog width="6.8rem" :visible.sync="isShowengine" :show-close=false @close="engineClose"
        class="engine-dialog" custom-class="hezi-dialog hezi-dialog-engine" :title="lang.common_cloud_title35">
        <div class="dialog-title" slot="title" role="heading" aria-level="2">{{lang.common_cloud_title35}}</div>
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
            <button type="button" class="btn-ok" @click="subAddEngine">{{lang.subaccount_text31}}</button>
            <button type="button" class="btn-no" @click="engineClose">{{lang.subaccount_text32}}</button>
          </div>
        </div>
      </el-dialog>
      <!-- 新增附加IP -->
      <el-dialog width="6.8rem" :visible.sync="isShowIp" :show-close=false @close="ipClose" class="ip-dialog" custom-class="hezi-dialog hezi-dialog-ip" :title="lang.common_cloud_title3">
        <div class="dialog-title" slot="title" role="heading" aria-level="2">{{lang.common_cloud_title3}}</div>
        <div class="dialog-main">
          <div class="label">{{lang.common_cloud_title40}} {{netDataList.length}}
            {{lang.common_cloud_title43}},{{lang.common_cloud_title45}}
          </div>
          <div class="ip-main-card">
            <div class="ip-item" :class="ipValue === item.value ? 'active' : ''" v-for="item in ipValueData"
              :key="item.value" @click="selectIpValue(item.value)">
              {{item.value}} {{lang.common_cloud_title43}}
            </div>
          </div>
        </div>
        <div class="dialog-footer" slot="footer">
          <div class="hezi-dialog-total">
          <span class="text">{{lang.common_cloud_title44}}:</span>
          <span class="num" v-loading="ipPriceLoading">
            {{commonData.currency_prefix}}{{ipMoney >=0 ? ipMoney : 0}}
            <el-popover placement="top-start" width="200" trigger="hover">
              <div class="show-config-list">{{lang.common_cloud_text27}}：{{commonData.currency_prefix}}{{
                ipDiscountkDisPrice }}</div>
              <div class="show-config-list">{{lang.common_cloud_text28}}：{{commonData.currency_prefix}}{{ ipCodePrice }}
              </div>
              <i class="el-icon-warning-outline total-icon" slot="reference" v-if="isShowLevel || isShowPromo"></i>
            </el-popover>
          </span>
          </div>
          <div class="hezi-dialog-actions">
          <button type="button" class="btn-ok" @click="subAddIp">{{lang.finance_text74}}</button>
          <button type="button" class="btn-no" @click="ipClose">{{lang.finance_text75}}</button>
          </div>
        </div>
      </el-dialog>
      <!-- 停用弹窗（删除实例） -->

      <!-- <div class="refund-dialog">
        <el-dialog width="6.8rem" :visible.sync="isShowRefund" :show-close=false @close="refundDgClose">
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
                    <div class="right-row-item">CPU：{{cloudData.model_config?.cpu}}</div>
                    <div class="right-row-item">{{lang.common_cloud_text286}}：{{cloudData.model_config?.memory}}</div>
                    <div class="right-row-item">{{lang.mf_system}}：{{cloudData.model_config?.disk}}</div>
                    <div class="right-row-item">{{lang.common_cloud_text288}}：{{cloudData.bw}} M </div>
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
            <div class="label">{{lang.common_cloud_label40}}</div>
            <el-select v-model="refundParams.type">

              <el-option value="Immediate" :label="lang.common_cloud_label42"></el-option>
            </el-select>
            <div class="label" v-if="refundPageData.allow_refund == 1">{{lang.common_cloud_label43}}</div>
            <div class="amount-content" v-if="refundPageData.allow_refund == 1">
              {{commonData.currency_prefix}}{{refundPageData.host.amount}}
            </div>
          </div>
          <div class="dialog-footer">
            <span class="refund-tip" v-show="refundPageData.allow_refund === 0">{{lang.refund_tip}}</span>
            <div class="btn-ok" @click="subRefund">{{refundPageData.allow_refund == 1? lang.common_cloud_btn31:
              lang.common_cloud_btn32}}</div>
            <div class="btn-no" @click="refundDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div> -->

      <!-- 重置密码弹窗 -->
      <div class="repass-dialog">
        <el-dialog width="6.8rem" :visible.sync="isShowRePass" :show-close=false @close="rePassDgClose" custom-class="hezi-dialog hezi-dialog-password" :title="lang.common_cloud_title13">
          <div class="dialog-title" slot="title" role="heading" aria-level="2">
            {{lang.common_cloud_title13}}
            <span class="second-title">{{lang.common_cloud_text23}}</span>
          </div>
          <div class="dialog-main">
            <label class="label" for="hezi-reset-password">
              {{lang.common_cloud_label7}}
              <el-popover placement="top-start" width="200" trigger="hover" :content="lang.common_cloud_tip33">
                <i class="el-icon-question" slot="reference"></i>
              </el-popover>
            </label>
            <el-input id="hezi-reset-password" class="pass-input" type="password" show-password autocomplete="new-password" v-model="rePassData.password" :placeholder="lang.ticket_label12">
              <button type="button" class="pass-btn" slot="suffix" @click="autoPass">{{lang.common_cloud_btn1}}</button>
            </el-input>

            <label class="label" for="hezi-reset-code" v-if="cloudConfig?.reset_password_sms_verify === 1">{{lang.ticket_label19}}</label>
            <el-input id="hezi-reset-code" class="pass-input" v-model="rePassData.code"
              :placeholder="lang.account_tips33" v-if="cloudConfig?.reset_password_sms_verify === 1">
              <div class="pass-btn" slot="suffix" v-if="isSendCodeing">{{sendTime}}{{lang.account_tips54}}</div>
              <button type="button" class="pass-btn" slot="suffix" v-loading="sendFlag" @click="sendCode" v-else>{{lang.account_tips55}}
              </button>
            </el-input>

            <div class="alert" v-show="powerStatus=='off'">
              <div class="title">{{lang.common_cloud_tip30}}</div>
              <div class="row"><span class="dot"></span> {{lang.common_cloud_tip31}}</div>
              <div class="row"><span class="dot"></span> {{lang.common_cloud_tip32}}
              </div>
            </div>
            <el-checkbox v-model="rePassData.checked"
              v-show="powerStatus=='off'">{{lang.common_cloud_text24}}</el-checkbox>
            <div class="alert-err-text">
              <el-alert :title="errText" type="error" show-icon :closable="false" v-show="errText">
              </el-alert>
            </div>
          </div>
          <div class="dialog-footer" slot="footer">
            <button type="button" :disabled="loading5" class="btn-ok" @click="rePassSub" v-loading="loading5">{{lang.common_cloud_btn28}}</button>
            <button type="button" class="btn-no" @click="rePassDgClose">{{lang.common_cloud_btn29}}</button>
          </div>
        </el-dialog>
      </div>
      <!-- 救援系统弹窗 -->
      <div class="rescue-dialog">
        <el-dialog width="6.8rem" :visible.sync="isShowRescue" :show-close=false @close="rescueDgClose" custom-class="hezi-dialog hezi-dialog-rescue" :title="lang.common_cloud_tab7">
          <div class="dialog-title" slot="title" role="heading" aria-level="2">
            {{lang.common_cloud_tab7}}
            <span class="second-title">{{lang.common_cloud_tip34}}</span>
          </div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_tab8}}</div>
            <el-select class="os-select" v-model="rescueData.type">
              <img class="os-img"
                :src="'/plugins/server/mf_dcim/view/img/' + (rescueData.type==1?'Windows':'Linux') + '.png'"
                slot="prefix" alt="">
              <el-option value="1" label="Windows">
                <div class="os-item">
                  <img class="item-os-img" src="/plugins/server/mf_dcim/view/img/Windows.png" alt="">
                  <span class="item-os-text">Windows</span>
                </div>
              </el-option>
              <el-option value="2" label="Linux">
                <div class="os-item">
                  <img class="item-os-img" src="/plugins/server/mf_dcim/view/img/Linux.png" alt="">
                  <span class="item-os-text">Linux</span>
                </div>
              </el-option>
            </el-select>

            <!-- <div class="label">{{lang.common_cloud_tab9}}</div>
             <el-input class="pass-input" v-model="rescueData.password" :placeholder="lang.ticket_label12">
              <div class="pass-btn" slot="suffix" @click="autoPass">{{lang.common_cloud_btn1}}</div>
            </el-input> -->
            <div class="alert">
              <el-alert :title="errText" type="error" show-icon :closable="false" v-show="errText">
              </el-alert>
              <!-- <div class="remind" v-show="!errText">{{lang.common_cloud_tip29}}</div> -->
            </div>
          </div>
          <div class="dialog-footer" slot="footer">
            <button type="button" :disabled="loading3" class="btn-ok" @click="rescueSub" v-loading="loading3">{{lang.withdraw_btn1}}</button>
            <button type="button" class="btn-no" @click="rescueDgClose">{{lang.withdraw_btn2}}</button>
          </div>
        </el-dialog>
      </div>
      <!-- 确认退出救援模式弹窗 -->
      <div class="quitRescu">
        <el-dialog width="6.8rem" :visible.sync="isShowQuit" :show-close=false @close="quitDgClose" custom-class="hezi-dialog hezi-dialog-quit-rescue" :title="lang.common_cloud_btn14">
          <div class="dialog-title" slot="title" role="heading" aria-level="2">
            {{lang.common_cloud_btn14}}
          </div>
          <div class="dialog-main">
            {{lang.common_cloud_btn33}}
          </div>
          <div class="dialog-footer" slot="footer">
            <button type="button" class="btn-ok" @click="reQuitSub">{{lang.common_cloud_btn34}}</button>
            <button type="button" class="btn-no" @click="quitDgClose">{{lang.common_cloud_btn29}}</button>
          </div>
        </el-dialog>
      </div>
      <!-- 升降级弹窗 -->
      <div class="upgrade-dialog">
        <el-dialog width="9.5rem" :visible.sync="isShowUpgrade" :show-close=false @close="upgradeDgClose" custom-class="hezi-dialog hezi-dialog-upgrade" :title="lang.common_cloud_btn16">
          <div class="dialog-title" slot="title" role="heading" aria-level="2">
            {{lang.common_cloud_btn16}}
          </div>
          <div class="dialog-main">
            <el-form ref="orderForm" label-position="left" label-width="100px" hide-required-asterisk>

              <!-- 灵活机型独有 -->
              <template v-if="packageObj.id > 0 ">
                <!-- 内存 -->
                <template v-if="curPackageDetails.optional_memory.length > 0">
                  <el-form-item :label="lang.memory_optional">
                    <div class="opt-content">
                      <span class="opt-item" v-for="(item, index) in curPackageDetails.optional_memory" :key="item.id"
                        :class="{active: item.checked, dis:calcConfigDisabled(item) }"
                        @click="checkOption('optional_memory', item, calcConfigDisabled(item))">
                        {{item.value}}
                      </span>
                      <div class="tip-box">
                        <span class="tip"
                          v-if="curPackageDetails.mem_max_num !== 0">{{lang.mf_dcim_tip1}}{{calcMemoryNum}}{{lang.mf_dcim_tip2}}</span>
                        <span class="tip"
                          v-if="curPackageDetails.mem_max_num !== 0 && curPackageDetails.mem_max !== 0">，</span>
                        <span class="tip"
                          v-if="curPackageDetails.mem_max !== 0">{{lang.mf_dcim_tip4}}{{curPackageDetails.mem_max}}G{{lang.cloud_memery}}</span>
                      </div>
                    </div>
                  </el-form-item>
                  <!-- 循环添加配置 -->
                  <template v-if="packageObj.optional_memory.length > 0">
                    <el-form-item :label="item.value" v-for="item in packageObj.optional_memory" :key="item.id">
                      <el-input-number v-model="item.num" @change="getCycleList" :min="1" :max="calcMemMax(item)"
                        :precision="0" :controls="false" class="config-number"></el-input-number>
                    </el-form-item>
                  </template>
                </template>
                <!-- 硬盘 -->
                <template v-if="curPackageDetails.optional_disk.length > 0">
                  <el-form-item :label="lang.disk_optional">
                    <div class="opt-content">
                      <span class="opt-item" v-for="(item, index) in curPackageDetails.optional_disk" :key="item.id"
                        :class="{active: item.checked, dis: item.fix || calcDiskDisabled(item)}"
                        @click="checkOption('optional_disk', item, item.fix || calcDiskDisabled(item))">
                        {{item.value}}
                      </span>
                      <div class="tip-box">
                        <span class="tip">{{lang.mf_dcim_tip7}}，</span>
                        <span class="tip"
                          v-if="curPackageDetails.disk_max_num !== 0">{{lang.mf_dcim_tip8}}{{calcDiskNum}}{{lang.mf_dcim_tip3}}。</span>
                        <span class="tip">{{lang.mf_dcim_tip9}}</span>
                      </div>
                    </div>
                  </el-form-item>
                  <!-- 循环添加配置 -->
                  <template v-if="packageObj.optional_disk.length > 0">
                    <el-form-item :label="item.value" v-for="item in packageObj.optional_disk" :key="item.id">
                      <el-input-number v-model="item.num" @change="getCycleList" :min="item.min || 1"
                        :max="calcDiskMax(item)" :precision="0" :controls="false"
                        class="config-number"></el-input-number>
                    </el-form-item>
                  </template>
                </template>
              </template>
              <!-- 灵活机型独有 end -->

              <!-- 固定机型增值选配 -->
              <template v-if="cloudData.model_config.id">
                <!-- 内存 -->
                <template v-if="curPackageDetails.optional_memory.length > 0">
                  <el-form-item :label="lang.add_memory">
                    <div class="opt-content" v-if="packageObj.optional_memory.length > 0">
                      <div class="opt-item" v-for="(item, index) in packageObj.optional_memory" :key="index">
                        <el-select v-model="packageObj.optional_memory[index].id"
                          :placeholder="`${lang.placeholder_pre2}${lang.cloud_memery}`"
                          @change="changeMemory($event, index)">
                          <el-option v-for="item in curPackageDetails.optional_memory" :key="item.id"
                            :label="item.value" :value="item.id" :class="{active: item.checked}"
                            :disabled="calcConfigDisabled(item, packageObj.optional_memory[index].num)">
                          </el-option>
                        </el-select>
                        <el-input-number v-model="packageObj.optional_memory[index].num" @change="getCycleList" :min="1"
                          :max="calcMemMax(item)" :precision="0" class="config-number">
                        </el-input-number>
                        <i class="el-icon-remove-outline del" @click="delConfig('optional_memory', index)"></i>
                      </div>
                    </div>
                    <div class="tip-box">
                      <p class="add" @click="checkOption('optional_memory')" v-if="showAddMemory">
                        <i class="el-icon-circle-plus-outline icon"></i>
                        <span>{{lang.increase_memory}}</span>
                      </p>
                      <span class="tip" v-if="curPackageDetails.mem_max_num !== 0">{{lang.mf_dcim_tip1}}<span
                          class="num">{{calcMemoryNum}}</span> {{lang.mf_dcim_tip2}}</span>
                      <span class="tip"
                        v-if="curPackageDetails.mem_max_num !== 0 && curPackageDetails.mem_max !== 0">，</span>
                      <span class="tip" v-if="curPackageDetails.mem_max !== 0">{{lang.mf_dcim_tip4}}<span
                          class="num">{{calcMemoryCapacity}}G</span>{{lang.cloud_memery}}</span>
                    </div>
                  </el-form-item>
                </template>

                <!-- 硬盘 -->
                <template v-if="curPackageDetails.optional_disk.length > 0">
                  <el-form-item :label="lang.add_disk">
                    <div class="opt-content" v-if="packageObj.optional_disk.length > 0">
                      <div class="opt-item" v-for="(item, index) in packageObj.optional_disk" :key="index">
                        <el-select v-model="packageObj.optional_disk[index].id"
                          :placeholder="`${lang.placeholder_pre2}`" @change="getCycleList" :disabled="item.fix">
                          <el-option v-for="item in curPackageDetails.optional_disk" :key="item.id" :label="item.value"
                            :value="item.id" :disabled="calcDiskDisabled(item)">
                          </el-option>
                        </el-select>
                        <el-input-number v-model="packageObj.optional_disk[index].num" @change="getCycleList"
                          :min="item.min" :max="calcDiskMax(item)" :precision="0" class="config-number">
                        </el-input-number>
                        <i class="el-icon-remove-outline del" @click="delConfig('optional_disk', index)"
                          v-if="!item.fix"></i>
                      </div>
                    </div>
                    <div class="tip-box">
                      <p class="add" @click="checkOption('optional_disk')" v-if="showAddDisk">
                        <i class="el-icon-circle-plus-outline icon"></i>
                        <span>{{lang.increase_disk}}</span>
                      </p>
                      <span class="tip">{{lang.mf_dcim_tip7}}，</span>
                      <span class="tip" v-if="curPackageDetails.disk_max_num !== 0">{{lang.mf_dcim_tip8}}<span
                          class="num">{{calcDiskNum}}</span>{{lang.mf_dcim_tip3}}。</span>
                      <span class="tip">{{lang.mf_dcim_tip9}}</span>
                    </div>
                  </el-form-item>
                </template>
                <!-- 显卡 -->
                <template v-if="curPackageDetails.optional_gpu.length > 0">
                  <el-form-item :label="lang.add_gpu">
                    <div class="opt-content" v-if="packageObj.optional_gpu.length > 0">
                      <div class="opt-item" v-for="(item, index) in packageObj.optional_gpu" :key="index">
                        <el-select v-model="packageObj.optional_gpu[index].id" :placeholder="`${lang.placeholder_pre2}`"
                          @change="getCycleList">
                          <el-option v-for="item in curPackageDetails.optional_gpu" :key="item.id" :label="item.value"
                            :value="item.id" :disabled="calcGpuDisabled(item)">
                          </el-option>
                        </el-select>
                        <el-input-number v-model="packageObj.optional_gpu[index].num" @change="getCycleList" :min="1"
                          :max="calcGpuMax(item)" :precision="0" class="config-number">
                        </el-input-number>
                        <i class="el-icon-remove-outline del" @click="delConfig('optional_gpu', index)"></i>
                      </div>
                    </div>
                    <div class="tip-box">
                      <p class="add" @click="checkOption('optional_gpu')" v-if="showAddGpu">
                        <i class="el-icon-circle-plus-outline icon"></i>
                        <span>{{lang.increase_gpu}}</span>
                      </p>
                      <span class="tip" v-if="curPackageDetails.max_gpu_num !== 0">{{lang.mf_dcim_tip1}}<span
                          class="num">{{calcGpuNum}}</span>{{lang.mf_dcim_tip12}}</span>
                    </div>
                  </el-form-item>
                </template>
              </template>

              <el-form-item :label="lang.common_cloud_title15" v-if="!showFlexIp && cloudData.model_config.id > 0">
                <span class="only-show">
                  {{params.ip_num}}{{lang.mf_one}}
                </span>
                <span
                  class="only-show-tip">{{lang.mf_dcim_tip10}}{{lang.common_cloud_title15}}{{lang.common_cloud_btn16}}。{{lang.mf_dcim_tip11}}</span>
              </el-form-item>
              <!-- IP数量 -->
              <el-form-item :label="lang.common_cloud_title15" v-if="showFlexIp">
                <el-radio-group v-model="ipName" @input="changeIp($event)" v-if="calcIPList[0].type === 'radio'">
                  <!-- calcIpUnit(c.value) -->
                  <!-- :disabled="cloudData.model_config.id > 0 && disabledIp(c.value)" -->
                  <el-radio-button :label="c.desc"
                    :disabled="cloudData.line?.sync_firewall_rule == 1 && disabledIp(c.value)"
                    v-for="(c,cInd) in calcIPList" :key="cInd">
                  </el-radio-button>
                </el-radio-group>
                <!-- cloudData.line?.sync_firewall_rule == 1 ? cloudData.ip_num * 1 :  -->
                <el-tooltip effect="light" v-else :content="lang.mf_range + ipv4Tip" placement="top-end">
                  <el-slider v-model="params.ip_num" show-input :step="1" :min="calcIPList[0].min_value"
                    :max="calcIPList[calcIPList.length - 1].max_value" @change="changeIpNum('ipv4', $event)">
                  </el-slider>
                </el-tooltip>
              </el-form-item>
              <!-- 带宽 -->
              <!-- 灵活机型 -->
              <el-form-item :label="lang.mf_bw" v-if="lineDetail.bw && !showFlexBw && cloudData.model_config.id > 0">
                <span class="only-show">
                  {{params.bw}}M
                </span>
                <span
                  class="only-show-tip">{{lang.mf_dcim_tip10}}{{lang.mf_bw}}{{lang.common_cloud_btn16}}。{{lang.mf_dcim_tip11}}</span>
              </el-form-item>
              <template v-if="showFlexBw">
                <el-form-item :label="lang.mf_bw" v-if="lineDetail.bill_type === 'bw' && lineDetail.bw.length > 0">
                  <!-- 单选 -->
                  <el-radio-group v-model="params.bw" v-if="lineDetail.bw[0].type === 'radio'" @input="changeBw">
                    <el-radio-button :label="c.value === 'NC' ? 'NC' : c.value * 1" v-for="(c,cInd) in calcBwRange"
                      :key="cInd" :class="{'com-dis': c.disabled}">
                      {{c.value === 'NC' ? c.value_show == '' ? lang.actual_bw : c.value_show : (c.value + 'M')}}
                    </el-radio-button>
                  </el-radio-group>
                  <!-- 拖动框 -->
                  <el-tooltip effect="light" v-else :content="lang.mf_range + bwTip" placement="top">
                    <div class="slider-box" v-if="calcBwRange.length > 0">
                      <el-slider v-model="params.bw" :step="1" :show-tooltip="false" :min="calcBwRange[0] * 1"
                        :max="calcBwRange[calcBwRange.length -1] * 1" @change="changeBwNum">
                      </el-slider>
                      <el-input-number v-model="params.bw" @change="changeBwNum" :min="calcBwRange[0] * 1"
                        :max="calcBwRange[calcBwRange.length -1] * 1" size="small">
                      </el-input-number>
                    </div>
                  </el-tooltip>
                </el-form-item>
                <el-form-item label=" " v-if="lineDetail.bw && lineDetail.bw[0].type !== 'radio'">
                  <div class="marks">
                    <!-- <span class="item" v-for="(item,index) in Object.keys(bwMarks)">{{bwMarks[item]}}Mbps</span> -->
                    <span class="item">{{calcBwRange[0]}}M</span>
                    <span class="item">{{calcBwRange[calcBwRange.length - 1]}}M</span>
                  </div>
                </el-form-item>
              </template>
              <!-- 流量 -->
              <el-form-item :label="lang.mf_flow" v-if="lineDetail.bill_type === 'flow' && lineDetail.flow.length > 0">
                <el-radio-group v-model="params.flow" @input="changeFlow">
                  <el-radio-button :label="c.value * 1" v-for="(c,cInd) in calcFlowList" :key="cInd">
                    {{c.value > 0 ? (c.value + 'G') : lang.mf_tip28}}
                  </el-radio-button>
                </el-radio-group>
              </el-form-item>
              <!-- 防御 -->
              <el-form-item :label="lang.mf_defense"
                v-if="cloudData.line?.sync_firewall_rule == 0  && lineDetail.defence && lineDetail.defence.length >0">
                <el-radio-group v-model="defenseName">
                  <el-radio-button :label="c.desc" v-for="(c,cInd) in lineDetail.defence" :key="cInd"
                    @click.native="chooseDefence($event,c)">
                  </el-radio-button>
                </el-radio-group>
              </el-form-item>
              <!-- 指定IP降级 -->
              <el-form-item :label="lang.ip_down_tip" v-if="showFlexIp && calcDelNum > 0">
                <div class="ip-down">
                  <el-select v-model="ipv4DelArr" :placeholder="lang.placeholder_pre2" multiple clearable filterable
                    multiple collapse-tags :disabled="calcDelNum === 0" :multiple-limit="calcDelNum">
                    <el-option v-for="item in allIp" :key="item" :label="item" :value="item"> </el-option>
                  </el-select>
                  <span class="tip">
                    {{lang.ip_down_tip1}}<span
                      class="num">{{calcDelNum - ipv4DelArr.length}}</span>{{lang.ip_down_tip2}}
                  </span>
                </div>
              </el-form-item>
            </el-form>
          </div>

          <div class="dialog-footer">
            <div class="footer-top">
              <div class="money-text">{{lang.common_cloud_btn37}}：</div>
              <div class="money" v-loading="upgradePriceLoading">
                <span class="money-num">{{commonData.currency_prefix }} {{ (($options.computed.configUpgradePayable ? configUpgradePayable : upParams.totalPrice) * 1).toFixed(2) |
                  filterMoney}}</span>
                <el-popover placement="top-start" width="200" trigger="hover"
                  v-if="$data.upgradeQuotes?.config?.discount > 0 || isShowLevel || (isShowPromo && upParams.isUseDiscountCode) ">
                  <div class="show-config-list">
                    <p v-if="$data.upgradeQuotes?.config?.discount > 0">{{lang.goods_text4}}：{{commonData.currency_prefix}}{{filterMoney($data.upgradeQuotes.config.discount)}}</p>
                    <p v-if="isShowLevel">{{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}} {{
                      upParams.clDiscount | filterMoney }}</p>
                    <p v-if="isShowPromo && upParams.isUseDiscountCode">
                      {{lang.shoppingCar_tip_text4}}：{{commonData.currency_prefix}} {{ upParams.code_discount |
                      filterMoney}}
                    </p>
                  </div>
                  <i class="el-icon-warning-outline total-icon" slot="reference"></i>
                </el-popover>
                <p class="original-price" v-if="($options.computed.configUpgradePayable ? configUpgradePayable : upParams.totalPrice) != upParams.original_price">
                  {{commonData.currency_prefix}} {{ upParams.original_price.toFixed(2) | filterMoney}}
                </p>
                <div class="code-box">
                  <!-- 优惠码 -->
                  <discount-code v-show="isShowPromo" ref="discountCode" @get-discount="getUpDiscount(arguments)"
                    @remove-discount="removeUpDiscountCode" scene='upgrade' :product_id="product_id"
                    :amount="upParams.original_price" :billing_cycle_time="hostData.billing_cycle_time">
                  </discount-code>
                </div>
                <!-- <div class="code-number-text">
                  <div class="discount-codeNumber" v-show="upParams.customfield.promo_code">{{
                    upParams.customfield.promo_code }}
                    <i class="el-icon-circle-close remove-discountCode" @click="removeUpDiscountCode"></i>
                  </div>
                </div> -->
              </div>
            </div>
            <div class="footer-bottom">
              <el-button class="btn-ok" @click="upgradeSub" :loading="loading4">{{lang.finance_btn6}}</el-button>
              <button type="button" class="btn-no" @click="upgradeDgClose">{{lang.finance_btn7}}</button>
            </div>
          </div>
        </el-dialog>
      </div>
      <!-- 商品升降级弹窗 -->
      <div class="upgrade-dialog product-upgrade-dialog" v-show="isShowProductUpgrade">
        <div class="product-upgrade-mask" @click.self="productUpgradeDgClose">
          <div class="product-upgrade-panel">
            <div class="dialog-title">{{lang.mf_dcim_product_upgrade_title}}</div>
            <div class="dialog-main product-upgrade-main">
              <div class="product-upgrade-layout">
                <div class="product-upgrade-form">
                  <el-form label-position="left" label-width="100px" hide-required-asterisk>
                    <el-form-item :label="lang.mf_dcim_product_upgrade_target_product">
                      <el-select v-model="productUpgrade.product_id" class="w-select"
                        @change="productUpgradeProductChange">
                        <el-option v-for="item in productUpgradeList" :key="item.id" :label="item.name"
                          :value="item.id">
                        </el-option>
                      </el-select>
                    </el-form-item>
                    <template v-if="productUpgradeConfig.config_type === 'custom'">
                      <div class="product-upgrade-section">{{lang.mf_dcim_base_config}}</div>
                      <el-form-item :label="lang.mf_dcim_data_center">
                        <el-select v-model="productUpgrade.data_center_id" class="w-select"
                          @change="productUpgradeDataCenterChange">
                          <el-option v-for="item in productUpgradeDataCenterList()" :key="item.id" :label="item.name"
                            :value="item.id">
                          </el-option>
                        </el-select>
                      </el-form-item>
                      <el-form-item :label="lang.mf_dcim_line">
                        <el-select v-model="productUpgrade.line_id" class="w-select" @change="productUpgradeLineChange">
                          <el-option v-for="item in productUpgradeLineList()" :key="item.id" :label="item.name"
                            :value="item.id">
                          </el-option>
                        </el-select>
                      </el-form-item>
                      <el-form-item :label="lang.mf_dcim_model_config">
                        <el-select v-model="productUpgrade.model_config_id" class="w-select"
                          @change="productUpgradeFieldChange">
                          <el-option v-for="item in productUpgradeConfig.model_config" :key="item.id"
                            :label="productUpgradeModelLabel(item)" :value="item.id">
                          </el-option>
                        </el-select>
                      </el-form-item>
                      <div class="product-upgrade-section">{{lang.mf_dcim_network_config}}</div>
                      <template v-if="(productUpgradeLineConfig().ip || []).length > 0">
                        <el-form-item :label="lang.mf_dcim_ip_num">
                          <el-radio-group v-model="productUpgrade.ip_num" @change="productUpgradeFieldChange"
                            v-if="productUpgradeOptionIsRadio('ip')">
                            <el-radio-button :label="productUpgradeOptionValue(item)"
                              v-for="item in productUpgradeLineConfig().ip" :key="item.value">
                              {{productUpgradeOptionText(item, '个')}}
                            </el-radio-button>
                          </el-radio-group>
                          <el-input-number v-model="productUpgrade.ip_num"
                            :min="productUpgradeRangeOption('ip').min_value * 1"
                            :max="productUpgradeRangeOption('ip').max_value * 1"
                            :step="productUpgradeRangeOption('ip').step * 1 || 1" :precision="0"
                            @change="productUpgradeFieldChange" v-else>
                          </el-input-number>
                        </el-form-item>
                      </template>
                      <template
                        v-if="productUpgradeLineConfig().bill_type === 'bw' && (productUpgradeLineConfig().bw || []).length > 0">
                        <el-form-item :label="lang.mf_dcim_bw">
                          <el-radio-group v-model="productUpgrade.bw" @change="productUpgradeFieldChange"
                            v-if="productUpgradeOptionIsRadio('bw')">
                            <el-radio-button :label="productUpgradeOptionValue(item)"
                              v-for="item in productUpgradeLineConfig().bw" :key="item.value">
                              {{productUpgradeOptionText(item, 'M')}}
                            </el-radio-button>
                          </el-radio-group>
                          <el-input-number v-model="productUpgrade.bw"
                            :min="productUpgradeRangeOption('bw').min_value * 1"
                            :max="productUpgradeRangeOption('bw').max_value * 1"
                            :step="productUpgradeRangeOption('bw').step * 1 || 1" :precision="0"
                            @change="productUpgradeFieldChange" v-else>
                          </el-input-number>
                        </el-form-item>
                      </template>
                      <template
                        v-if="productUpgradeLineConfig().bill_type === 'flow' && (productUpgradeLineConfig().flow || []).length > 0">
                        <el-form-item :label="lang.mf_dcim_flow">
                          <el-radio-group v-model="productUpgrade.flow" @change="productUpgradeFieldChange">
                            <el-radio-button :label="productUpgradeOptionValue(item)"
                              v-for="item in productUpgradeLineConfig().flow" :key="item.value">
                              {{productUpgradeOptionText(item, 'G')}}
                            </el-radio-button>
                          </el-radio-group>
                        </el-form-item>
                      </template>
                      <template v-if="(productUpgradeLineConfig().defence || []).length > 0">
                        <el-form-item label="防御">
                          <el-radio-group v-model="productUpgrade.peak_defence" @change="productUpgradeFieldChange">
                            <el-radio-button :label="productUpgradeOptionValue(item)"
                              v-for="item in productUpgradeLineConfig().defence" :key="item.value">
                              {{productUpgradeOptionText(item, 'G')}}
                            </el-radio-button>
                          </el-radio-group>
                        </el-form-item>
                      </template>
                    </template>
                  </el-form>
                </div>
                <div class="product-upgrade-summary">
                  <div class="summary-card">
                    <div class="summary-title">{{lang.mf_dcim_product_upgrade_current_config}}</div>
                    <p v-for="row in productUpgradeCurrentRows()" :key="row.label">
                      <span>{{row.label}}</span><b>{{row.value}}</b>
                    </p>
                  </div>
                  <div class="summary-card target">
                    <div class="summary-title">{{lang.mf_dcim_product_upgrade_target_config}}</div>
                    <p v-for="row in productUpgradeTargetRows()" :key="row.label">
                      <span>{{row.label}}</span><b>{{row.value}}</b>
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div class="dialog-footer">
              <div class="footer-top">
                <div class="money-text">{{lang.common_cloud_btn37}}：</div>
                <div class="money" v-loading="productUpgradePriceLoading">
                  <span class="money-num">{{commonData.currency_prefix }} {{ (productUpgrade.totalPrice * 1).toFixed(2) |
                  filterMoney}}</span>
                  <el-popover placement="top-start" width="200" trigger="hover"
                    v-if="productUpgrade.clDiscount * 1 > 0 || (isShowPromo && productUpgrade.isUseDiscountCode)">
                    <div class="show-config-list">
                      <p v-if="productUpgrade.clDiscount * 1 > 0 && productUpgrade.exclude_with_client_level != 1">
                        {{lang.shoppingCar_tip_text2}}：{{commonData.currency_prefix}}
                        {{ productUpgrade.clDiscount | filterMoney}}
                      </p>
                      <p v-if="isShowPromo && productUpgrade.isUseDiscountCode">
                        {{lang.shoppingCar_tip_text4}}：{{commonData.currency_prefix}}
                        {{ productUpgrade.code_discount | filterMoney}}
                      </p>
                    </div>
                    <i class="el-icon-warning-outline total-icon" slot="reference"></i>
                  </el-popover>
                  <p class="original-price" v-if="productUpgrade.totalPrice * 1 != productUpgrade.original_price * 1">
                    {{commonData.currency_prefix}} {{ productUpgrade.original_price.toFixed(2) | filterMoney}}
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
              <div class="footer-bottom">
                <el-button class="btn-ok" @click="productUpgradeSub"
                  :loading="loading4">{{lang.finance_btn6}}</el-button>
                <button type="button" class="btn-no" @click="productUpgradeDgClose">{{lang.finance_btn7}}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- 电源操作确认弹窗 -->
      <div class="power-dialog">
        <el-dialog width="6.2rem" :visible.sync="isShowPowerChange" :show-close=false @close="powerDgClose" custom-class="hezi-dialog hezi-dialog-power" :title="lang.common_cloud_text34 + powerTitle + lang.common_cloud_text35">
          <div class="dialog-title" slot="title" role="heading" aria-level="2">
            {{lang.common_cloud_text34}}{{powerTitle}}{{lang.common_cloud_text35}}
          </div>
          <div class="dialog-main">
            <div class="label">{{lang.common_cloud_text36}}</div>
            <div class="value">{{hostData.name}}</div>
          </div>
          <div class="dialog-footer" slot="footer">
            <button type="button" :disabled="loading1" class="btn-ok" @click="toChangePower" v-loading="loading1">{{lang.common_cloud_btn28}}</button>
            <button type="button" class="btn-no" @click="powerDgClose">{{lang.common_cloud_btn29}}</button>
          </div>
        </el-dialog>
      </div>
      <!-- 自动续费确认弹窗 -->
      <!-- <div class="power-dialog">
        <el-dialog width="6.2rem" :visible.sync="isShowAutoRenew" :show-close=false :close-on-click-modal=false>
          <div class="dialog-title">
            {{lang.common_cloud_text37}}{{isShowPayMsg? lang.common_cloud_text38 :
            lang.common_cloud_text39}}{{lang.auto_renew}}
          </div>
          <div class="dialog-main">
            <div class="label">{{lang.fin_host}}</div>
            <div class="value">{{hostData.name}}</div>
          </div>
          <div class="dialog-footer">
            <div class="btn-ok" @click="doAutoRenew">{{lang.common_cloud_btn28}}</div>
            <div class="btn-no" @click="autoRenewDgClose">{{lang.common_cloud_btn29}}</div>
          </div>
        </el-dialog>
      </div> -->
      <!-- 安全验证 -->
      <safe-confirm ref="safeRef" :password.sync="client_operate_password" @confirm="hadelSafeConfirm"></safe-confirm>
      <flow-packet :id="id" module="mf_dcim" ref="flowPacket"
        v-if="$options.heziOverview && $options.heziOverview.canBuyFlow"
        :line-type="cloudData.line?.bill_type" :show-package="showPackage" @cancledialog="cancleDialog"
        :currency_prefix="commonData.currency_prefix" @sendpackid="$options.heziOverview.startFlowPayment($event)">
      </flow-packet>
      <pay-dialog ref="topPayDialog"
        @payok="$options.heziOverview ? $options.heziOverview.paymentSucceeded($event) : paySuccess($event)"
        @paycancel="payCancel"></pay-dialog>
      <!-- 申请返现 -->
      <cash-back :id="id" :show-cash="isShowCashDialog" @cancledialog="cancleDialog" @showbtn="showBtn"></cash-back>
      <!-- 图形验证码 -->
      <captcha-dialog :is-show-captcha="isShowCaptcha" ref="captcha" captcha-id="mf-dcim-detail-captcha"
        @get-captcha-data="getData" @captcha-cancel="captchaCancel"></captcha-dialog>
    </div>
  </div>
</div>
<!-- =======页面独有======= -->
<script src="/plugins/server/mf_dcim/template/clientarea/pc/default/lang/index.js"></script>
<script src="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/lang/detail.js?v=20261122-usage-cards"></script>
<script src="/plugins/server/mf_dcim/template/clientarea/pc/default/api/dcim.js"></script>
<script src="/plugins/server/mf_dcim/template/clientarea/pc/default/js/echarts.js"></script>
<!--HEZI_REINSTALL_SCRIPTS-->
<script src="/plugins/server/mf_dcim/template/clientarea/pc/default/js/dcimDetail.js?v=4.2.3-reinstall-validation"></script>
<script src="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/js/detail-overview.js?v=20261226"></script>

HEZI_TEMPLATE;

$base = 'plugins/server/mf_dcim/template/clientarea/pc/default/';
$scripts = '';
foreach (['reinstall-connection', 'partition-fields'] as $name) {
    $path = $base . 'js/' . $name . '.js';
    if (\is_file(WEB_ROOT . $path)) {
        $scripts .= '<script src="/' . $path . '?v=4.2.3-theme-select"></script>';
    }
}
$style = $base . 'css/reinstall-partition.css';
$template = \str_replace(['<!--HEZI_REINSTALL_SCRIPTS-->', '<!--HEZI_PARTITION_STYLE-->'], [
    $scripts,
    \is_file(WEB_ROOT . $style) ? '<link rel="stylesheet" href="/' . $style . '?v=4.2.3-theme-select">' : '',
], $template);

$renewal = <<<'HEZI_RENEWAL'

          <section class="hezi-billing-card hezi-auto-renew">
            <img class="hezi-renew-decoration" src="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/renew-shield.webp" alt="" width="564" height="376" aria-hidden="true">
            <div class="hezi-card-heading r-t-r" v-show="hostData.status == 'Active' || 'Suspended'">
              <span class="hezi-heading-icon" aria-hidden="true"><svg class="hezi-icon" aria-hidden="true" focusable="false"><use href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/Hezi/img/detail-icons.svg#shield"></use></svg></span>
              <h2>{{lang.auto_renew}}</h2>
              <auto-renew v-if="hasAutoRenew" :id="id" :is-auto-renew="isShowPayMsg" @update="getRenewStatus">
              </auto-renew>
              <el-popover placement="top" trigger="hover">
                <div class="sure-remind">{{lang.common_cloud_tip15}}</div>
                <button type="button" class="hezi-help" slot="reference" :aria-label="lang.common_cloud_text16">
                  <i class="el-icon-question" aria-hidden="true"></i>
                </button>
              </el-popover>
            </div>
            <p class="hezi-renew-tip">{{lang.hezi_detail_auto_renew_hint}}</p>
          </section>
          
HEZI_RENEWAL;

return \str_replace('<!--HEZI_AUTO_RENEW-->',
    \in_array('IdcsmartRenew', \array_column($addons, 'name'), true) ? $renewal : '', $template);
    }

    private static function productList(): string
    {
return <<<'HEZI_LIST'
<!-- 页面独有样式 -->
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/base.css?v=20261120-compact">
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/dcimList.css?v=20261120-toolbar40">
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/dialogs.css?v=20261124-pc-padding">
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/interactions.css?v=20261119-module">
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/product-list.css?v=20261120-compact">
<link rel="stylesheet" href="/plugins/server/mf_dcim/template/clientarea/pc/Hezi/css/square.css?v=20261120-square">


<div id="cloudList" data-hezi-module="mf_dcim">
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
        <!-- 数据中心 -->
        <batch-renewpage :tab="params.tab" :ids="multipleSelection" module-type="mf_dcim" @success="$refs.batchRenewRef.opType === 'renew' && $refs.heziHostTable.clearSelection(); inputChange()"
          ref="batchRenewRef">
        </batch-renewpage>
        <traffic-warning module="mf_dcim"></traffic-warning>
        <div class="right-search"> <!-- 数据中心 -->
          <el-select v-model="params.index" @change="centerSelectChange" :filterable="true" :clearable="true"
            :placeholder="lang.cloud_tip_1" v-if="center.length > 0">
            <el-option v-for="(item,index) in center" :key="index" :value="index" :label="item.label">
              <div class="center-option-label">
                <img :src="'/upload/common/country/' + item.country_code + '.png'" class="area-img">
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
            @keyup.enter.native="inputChange">
          </el-input>
          <div class="search-btn" @Click="inputChange">{{lang.referral_btn5}}</div>
        </div>
      </div>
      <div class="table">
        <el-table ref="heziHostTable" v-loading="loading" :data="cloudData" style="width: 100%;margin-bottom: .2rem;"
          @sort-change="sortChange" row-class-name="border-r-none" header-row-class-name="border-r-hover" border
          class="list-table-border" @selection-change="handleSelectionChange">
          <el-table-column type="selection" width="60" :show-overflow-tooltip="true">
          </el-table-column>
          <el-table-column prop="id" label="ID" width="100" align="left">
            <template slot-scope="scope">
              <span class="column-id" @click="toDetail(scope.row)">{{scope.row.id}}</span>
            </template>
          </el-table-column>
          <el-table-column :label="lang.cloud_table_head_1" min-width="200" :show-overflow-tooltip="true"
            v-if="center.length > 0">
            <template slot-scope="scope">
              <div class="area" v-if="scope.row.country">
                <img :src="'/upload/common/country/' + scope.row.country_code + '.png'" class="area-img">
                <span class="area-country">{{scope.row.country}}</span>
                <span>-{{scope.row.city}}-{{scope.row.area}}</span>
              </div>
              <div v-else>--</div>
            </template>
          </el-table-column>
          <el-table-column prop="name" :label="lang.appstore_text221" min-width="170" :show-overflow-tooltip="true">
            <template slot-scope="scope">
              <div class="cloud-name" @click="toDetail(scope.row)">
                <span class="packge-name">{{ scope.row.product_name }}</span>
                <span class="name">{{ scope.row.name }}</span>
              </div>
            </template>
          </el-table-column>
          <!-- 自动续费 -->
          <el-table-column prop="renew" width="120" :label="lang.auto_renew" v-if="hasAutoRenew">
            <template slot-scope="{row}">
              <auto-renew v-if="row.status === 'Active'" :id="row.id" :is-auto-renew="row.is_auto_renew"
                @update="getCloudList">
              </auto-renew>
              <span v-else>--</span>
            </template>
          </el-table-column>
          <el-table-column prop="base_info" :label="lang.module_base_info" min-width="130" v-if="isShowBaseInfo"
            :show-overflow-tooltip="true">
            <template slot-scope="scope">
              {{(scope.row.show_base_info === 1 && scope.row.base_info) || '--'}}
            </template>
          </el-table-column>
          <el-table-column :label="item.field_name" min-width="120" :show-overflow-tooltip="true"
            v-for="item in self_defined_field" :key="item.id + 'fff'">
            <template slot-scope="{row}">
              <span :class="item.field_type === 'textarea' ? 'word-pre' : ''">{{row.self_defined_field[item.id]
                ||'--'}}</span>
            </template>
          </el-table-column>
          <el-table-column prop="power_status" :label="lang.finance_text135" width="80">
            <template slot-scope="scope">
              <div class="power-status">
                <img :src="powerStatus[scope.row.power_status]?.icon" v-if="scope.row.power_status"
                  :title="powerStatus[scope.row.power_status]?.text">
                <div v-else>--</div>
                <!-- <span class="status-text" v-if="scope.row.power_status">{{powerStatus[scope.row.power_status]?.text}}</span> -->
              </div>
            </template>
          </el-table-column>
          <el-table-column label="IP" width="180" :show-overflow-tooltip="true">
            <template slot-scope="scope">
              <template v-if="scope.row.dedicate_ip && scope.row.status !== 'Deleted'">
                <span @click="toDetail(scope.row)">{{scope.row.dedicate_ip}}</span>
                <el-popover placement="top" trigger="hover" v-if="scope.row.ip_num > 1">
                  <div class="ips">
                    <p v-for="(item,index) in scope.row.allIp" :key="index">
                      {{item}}
                      <i class="el-icon-document-copy base-color" @click="copyIp(item)"></i>
                    </p>
                  </div>
                  <span slot="reference" class="base-color">
                    ({{scope.row.ip_num}})
                  </span>
                </el-popover>
                <i class="el-icon-document-copy base-color" @click="copyIp(scope.row.allIp)"
                  v-if="scope.row.ip_num > 0"></i>
              </template>
              <template v-else>--</template>
            </template>
          </el-table-column>
          <el-table-column prop="id" label="OS" width="80" :show-overflow-tooltip="true">
            <template slot-scope="scope">
              <div class="os">
                <img :title="scope.row.image_name" v-if="scope.row.image_icon" class="os-img"
                  :src="'/plugins/server/mf_dcim/template/clientarea/pc/default/img/mf_dcim/'+scope.row.image_icon +'.svg'">
                <!-- <span class="os-text">{{scope.row.image_name.split('-')[1]}}</span> -->
                <span v-else>--</span>
              </div>
            </template>
          </el-table-column>
          <!-- <el-table-column prop="due_time" label="开通时间" width="180">
                    <template slot-scope="scope">
                      {{scope.row.active_time | formateTime}}
                    </template>
                  </el-table-column> -->
          <el-table-column prop="due_time" :label="lang.cloud_table_head_4" width="160" sortable>
            <template slot-scope="scope">
              {{scope.row.due_time | formateTime}}
            </template>
          </el-table-column>
          <el-table-column prop="id" :label="lang.finance_label4" width="100" align="left">
            <template slot-scope="scope">
              <div class="status"
                :style="'color:'+status[scope.row.status].color + ';background:' + status[scope.row.status].bgColor">
                {{status[scope.row.status].text }}
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="client_notes" :label="lang.invoice_text139" min-width="100"
            :show-overflow-tooltip="true">
            <template slot-scope="{row}">
              <span>{{row.client_notes || '--'}}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div class="page">
        <pagination :page-data="params" @sizechange="sizeChange" @currentchange="currentChange" />
      </div>
    </div>
  </div>
</div>
<!-- =======页面独有======= -->
<script src="/plugins/server/mf_dcim/template/clientarea/pc/default/lang/index.js"></script>
<script src="/plugins/server/mf_dcim/template/clientarea/pc/default/api/dcim.js"></script>
<script src="/plugins/server/mf_dcim/template/clientarea/pc/default/js/dcimList.js?v=20261226"></script>

HEZI_LIST;
    }
}
