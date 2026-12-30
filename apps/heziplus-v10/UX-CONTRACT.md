# HeziPlus 商品购买流程

视觉沿用 [DESIGN.md](DESIGN.md) 的商品目录约定。此文件记录新增购买页面的行为；原首页 `shopList.vue` 保持恢复后的版本。

## 页面和组件归属

### Canonical UI Map

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
| --- | --- | --- | --- | --- |
| Table Selection | Arco Table / Checkbox | `src/views/shoppingCar/index.vue` | 全部符合搜索的可选商品，保留原始 position | `src/views/shoppingCar/tests/verify-browser.mjs` |
| Select/Listbox | Arco Select | `@arco-design/web-vue` | 商品系列、优惠活动、支付方式 | `src/views/shoppingCar/tests/verify-browser.mjs` |
| Form | Arco 输入/校验与后端模块 | `src/views/goods/index.vue`、`ModuleConfiguration.vue` | 本地表单 novalidate；商品模块保留原校验 | `src/views/commerce/tests/verify.mjs` |
| Scrollbar | 购买页共享样式 | `src/views/commerce/styles.less` | 表格内部横向滚动，页面自然滚动 | `src/views/settlement/tests/browser.mjs` |
| Toast | Arco Message + Alert | `@arco-design/web-vue` | 成功短通知；失败行内保留 | `src/views/shoppingCar/tests/verify-browser.mjs` |
| CRUD | 购物车 API 与页面 | `api/commerce.js`、`src/views/shoppingCar/index.vue` | 写后刷新、身份比对、失败锁定旧位置 | `src/views/shoppingCar/tests/verify-browser.mjs` |

| 能力 | 唯一实现与约定 |
| --- | --- |
| 页面框架、面包屑、标题、窄屏布局 | `src/views/commerce/components/CommercePage.vue`，页面保持自然文档滚动 |
| 颜色、间距、字号、焦点、滚动条 | `src/views/commerce/styles.less`；沿用目录蓝色 `#0052d9`、背景 `#f5f7fa`、白色细边框面板 |
| 表单/搜索/数值/Select/Listbox | 已安装 Arco Design Vue；选择器与弹层由组件库维护键盘和焦点行为 |
| 表格、购物车选择 | Arco Table 与 Checkbox；原始购物车数组下标是服务端 position，过滤和分页不得重编号 |
| 弹窗/删除确认 | Arco Modal；名称与删除数量明确，失败保留弹窗，Escape/取消恢复焦点 |
| 加载、空白、错误、状态通知 | Arco Spin / Empty / Alert / Message；关键失败保留可重试的行内提示 |
| 商品配置 | `ModuleConfiguration.vue` 复用服务端商品模块的原配置表单与校验，在独立文档中运行旧模块；新页用 Arco 提供操作和导航 |
| 共享配置与价格门控 | `useCommerceCommon.js` 复用 `/api/product.js` 的公共配置缓存和当前登录/语言上下文 |
| API/支付 | `/api/commerce.js` 复用商品 API 客户端；`PaymentDialog.vue` 统一管理订单读取、支付方式及结果查询 |
| 语言 | 现有全局 i18n 与 Arco locale；页面局部消息提供完整 zh-CN/en-US 文案 |

## 导航与数据

- `/goodsList.html` 普通商品进入 `/goods.html?id=…`；SSL 直购进入 `/settlement.html`。域名保留原信息模板/实名流程。
- `/goods.html` 校验商品配置后加入购物车或保存直购参数；编辑购物车商品时先核对服务端 position 对应的原商品配置，再保存并返回 `/shoppingCar.html`。
- `/shoppingCar.html` 去结算保存 `shoppingCartList`（原始 positions）及 `shoppingCartSnapshot`（原商品身份/配置），进入 `/settlement.html?cart=1`。
- `/settlement.html` 从服务端重新获取购物车，并重新报价；提交前再次核对选中 positions 的商品及配置。价格显示和请求结果均由服务端决定，不以存储快照作为报价。
- 直接购买兼容原 `product_information`、`settleItem` 快照；配置中的密码不进入 URL。所有存储写入失败必须显示错误并中止跳转。
- 结算必须同意服务条款与隐私协议；继续原 `before_settle` 账户完善要求。订单创建成功后保留订单 ID，再次操作只重开支付，避免重复创建订单。
- `/goods_iframe.html` 是无公共头尾和页面操作栏的配置嵌入入口，支持同源父页面 `iframeBuy` 请求/结果；`/index_iframe.html` 是同一配置能力的完整页面容器。
- 会员中心迁入后，账户、登录与订单导航进入 `/clientarea.html?view=account|login|finance`；未知脚本网关继续交由原 `/finance.htm`，保留服务端支付插件处理能力。仅服务端 Paid 状态能宣布支付成功。

## 异步、故障与状态

- 数据读取取消或忽略过期请求；写操作不自动重试。忙碌时阻止相同操作重复提交。
- 购物车写后重新读取并报价。读取失败后禁用旧 positions 上的操作；重试成功后才继续。删除重新编号后清空原选择。
- 搜索只筛选当前购物车商品；“全选”作用于全部符合当前搜索的可选商品，并保留明确的已选数量。表格以 10/20/50 条分页，删除后夹紧页码。
- 库存、绑定商品数量、优惠码和活动参数延续原接口；活动优惠由用户明确选择，服务端报价为准。
- 原模块加载失败提供重试和原配置页入口。模块表单与新 Vue 3 页隔离以防旧 Vue 2/CSS 冲突；不将商品描述作为可执行模块。
- 支付请求结果不明时先查询服务端状态，避免重复付款；状态查询有超时与错误恢复，不无限轮询。
- 凭证上传和线下审核沿用原接口；二维码、URL/隐藏表单及受限说明安全解析，不直接执行网关返回的脚本。未知脚本网关由财务中心继续处理。

## 可访问性与验证

语义化链接和按钮区分跳转与操作。键盘焦点用细边框、底色和下划线表示，遵循用户不显示外扩蓝色光圈的要求。窄屏不裁切操作；表格内部横向滚动，外层页面仍自然滚动。减少动态效果设置关闭非必要动画。

验证入口：`src/views/commerce/tests/verify.mjs`、`src/views/shoppingCar/tests/verify-browser.mjs`、`src/views/settlement/tests/verify.mjs`、`src/views/commerce/payment/verify.mjs`。所有购物车、订单和支付请求使用本地模拟，不能以此宣称已完成真实购买/支付。

## 会员中心

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
| --- | --- | --- | --- | --- |
| Console shell / navigation | `src/views/clientarea/index.vue`、`routes.js` | 严格 `/clientarea.html` 入口和迁移 view 白名单 | 已登录业务页固定侧栏；窄屏抽屉；登录/注册/协议/状态页无侧栏 | `tests/clientarea.mjs` |
| Tabs | `components/SlidingTabs.vue` | 同一套直角滑块与活动项状态 | 财务、账户、首页、安全导航；方向键/Home/End 与 reduced motion | 账户、财务、产品 browser tests |
| Form / Select / Table / Modal / Toast | 已安装 Arco Design Vue | 各原生业务页与 API 文件 | 新建/编辑/删除、分页/全选、行内错误、确认与操作锁 | `pages/tests/verify-*-browser.mjs` |
| Plugin / permissions | `context.js` | 原 `addons_js`、子账户权限接口 | 明确启用才显示；元数据错误可重试；子账户未知权限拒绝操作 | shell + 各业务回归 |
| Header / appearance | `ClientHeader.vue`、`appearance.js` | 当前账户、后台语言配置、浏览器外观设置 | 中/英/繁、插件未读数与等级折扣、颜色/密度/折叠 | shell browser test |
| Shape / original layout | `styles.less`、`zero-radius.less` | 用户原稿截图及迁移前 PHP/CSS | 所有迁移表面/控件与 body 弹层圆角 0；独立认证页面无会员头部；原页布局与 API 配置 | shell / zero-radius / auth / home / account browser tests |
| Plugin tools | `components/ClientPluginTools.vue` | 售前咨询配置、Coin 用户配置与活动规则 | 各自插件/服务器开关；当前实例与全部活动；可读规则与商品链接 | 独立 plugin-tools 验证 |
| Auth / security challenge | `pages/AuthFlow.vue`、`AuthCaptcha.vue`、`AuthSecurity.vue` | 原认证协议与后台安全挑战 | 邮箱、手机密码/验证码、OAuth/微信、图片验证码/异常登录校验 | `pages/auth-verify.mjs` |
| Finance / payment | `finance-api.js`、`finance-model.js`、共享 `PaymentDialog.vue` | 服务端余额、报价、订单状态及插件能力 | 充值、提现、订单合并/导出、合同、信用额和平台币；信用还款不再借信用 | finance model/browser tests |

真实首页来源为 `home/template/pc/HeziPlus`，不采用废弃 `clientarea/.../home.php`。模块专属管理及目录外插件专属业务仍进入其原服务端页面；迁移框架不接管这些页面，也不把侧栏注入其中。原商品模块嵌入方案保持独立文档隔离。

页面初次读取显示占位和加载状态；后续重试保留当前页面和表单。并发读取忽略过期成功与失败，写操作不自动重试，忙碌时禁止重复提交。401 只清理请求时对应的旧凭证，防止登录循环并保护并发产生的新凭证。公共配置、菜单与插件元数据失败给出重试入口，不默认为管理员或全部插件启用。

用户明确切换语言后立即更新本地 Vue I18n 和 Arco，再调用 `/language` 保存；失败保留本次语言并提供重试。保存成功后刷新菜单语言，不重载正在编辑的表单。外链按 `second_reminder` 进入离站确认，Logo 遵循后台配置；不允许可执行协议。设置及最近访问记录无法保存时不得阻断业务。

所有验证中的注册、验证码、账户变更、充值、付款、提现、合同、安全规则等写请求均使用本地模拟；不对真实账户发送操作。构建测试另行检查生产 HTML 的模块入口、CSS 继承和独立 console 布局，避免再次出现只有头尾而无内容的打包产物。

紧凑尺寸保持跨页一致：登录控件 40px，账户表单桌面 36px / 手机 40px，首页充值 32px；卡片按内容自然撑开。短屏弹窗只滚动正文，操作仍可到达。认证页页脚跟随文档布局，长表单可以整页滚动，不能覆盖表单；生产浏览器检查同时覆盖 568/667px 高度和中英繁长内容。

会员页鼠标划入、划出及键盘焦点反馈共用 `styles.less` 的过渡设置。`index.vue` 统一处理正文的进入和退出，目标组件加载完成后再进场，插件内嵌内容在可显示后复用入场时长。首次访问和历史前进、后退共用这一规则。普通跨认证入口和商城的站内链接以淡出衔接浏览器跳转。滚动位置按现有路由规则处理，账户状态和会话验证独立于动画。侧栏宽度、Tab 选中滑块和原有动效各自由其组件维护，弹窗、抽屉和折叠由 Arco 维护。浏览器验证检查过渡中间帧、慢速加载、快速切页、返回和减弱动态效果设置。

官网与会员中心的桌面头像共用 `UserAccountMenu.vue`。下拉菜单里的购物车只显示入口，会员中心顶部的独立购物车保留数量角标。余额和其他数量使用账户接口返回的数据，金额可以显隐，插件入口按启用状态提供。移动端头像直接链接到会员首页。

会员中心仅在整页内容尚未就绪时使用 `ClientPageLoading.vue`，在扣除页头和侧栏后的可见内容区居中。表格、表单、选项卡、弹窗、按钮和卡片内的加载提示保留在各自区域。尺寸约定见[自写 CSS 单位方案](STYLE-UNITS.md)，浏览器回归见 [clientarea-shell.mjs](tests/clientarea-shell.mjs)。

其他迁移页 Tab 保留整高白色选中滑块，不显示底部下划线或分隔线；首页按最新参考图使用文字宽度的蓝色选中底线，隐藏导航 `::before` 整行横线和块状滑块。

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
| --- | --- | --- | --- | --- |
| Global light/dark theme | `src/theme/index.js`、`base.less`、`bootstrap.js` | `hezi.theme.mode`，26 个入口和生产 HTML 启动钩子 | 亮/暗两项；跨页与标签页同步；存储失败仅本次生效；Arco 弹层同主题 | `tests/theme.mjs`、生产浏览器回归 |
| Original appearance settings | `components/AppearanceSettings.vue`、`appearance.js` | 原 `components/topMenu/topMenu.js` 设置抽屉与 `header.css` | 配色预览、自定义颜色、菜单模式、桌面密度、自动保存/失败/重置；各主题独立头侧栏颜色 | settings / shell 浏览器检查 |

全局主题只更改呈现，不更改账户、购物车、订单、安全或后台配置。亮色恢复原页面样式，暗色使用维护的主题变量和明确表面选择器。菜单“全部展开”不允许点击隐藏二级菜单；“下拉模式”可开合。长设置面板只滚动正文，关闭与重置始终可达；颜色选择器先关闭再关闭设置抽屉，Escape 和焦点返回行为保持一致。

侧栏展开时只在当前叶子项显示蓝底白字，含子级的分组标题保持普通状态；收起时保留当前分组图标提示，浮层中的当前子项仍蓝底白字。选中项精确路由优先，查询参数更具体者优先，最多一个叶子项；产品/订单/安全组详情可回落到其通用列表入口，不能在缺少模块参数时猜选某个模块。

Migrated links and portals do not add text underlines on hover or keyboard focus; tabs keep the full-height white slider. Account notification switches use native small Arco geometry with square corners. A successful account message read/delete dispatches `clientarea:messages-updated`; the header refreshes its unread count, coalesces updates during an active read, and discards responses after plugin removal or unmount.

Server-owned product lists have a dedicated document and retain their module language resources. A language change reinitializes that document. Marked Hezi cloud and dedicated server lists use the module styles and fonts regardless of the member console theme. Legacy modules still receive global light/dark changes in the existing frame. The member console continues to position embedded modals, lock page scrolling, and restore focus. Native account/auth/finance forms retain their existing language-switch behavior.

Home is the explicit Tab exception: blue bold selected text with a 3px line below the label, matching the user's latest reference. The line tracks the active tab through click and keyboard selection; focus does not remove it, and inactive labels have no line. There is no moving selection block. Product/news View all actions sit at the far right. Other page tabs retain the existing full-height selection block, and links continue to suppress hover underlines.

Scrollbars use the original shared Hezi skin across pages, tables and portals. Only overflowing content gets a scrollbar; sidebar owns a single vertical scroller and keeps its footer control reachable. Visible custom bars match the 6px native skin while preserving library hit tracks/drag calculations; intentionally hidden native bars behind custom controls stay hidden. Native, Arco and Element thumbs have square corners, including in the collapsed sidebar.

In the sidebar's all-expanded mode, parent titles/icons are gray section labels without downward chevrons; clicking a title keeps its children visible. This applies to desktop and the mobile drawer. Dropdown mode restores the usual title color, chevron and toggling, while collapsed popup navigation and blue selected leaves remain unchanged.

Recharge payment methods retain Arco Radio selection, including keyboard input and disabled states. The selected method shows its gateway image and a corner check; selecting or previewing a method never creates a payment. Confirm payment remains the sole payment submission action. Recharge bank-transfer proofs support click/drag selection and in-page image preview with the existing file type/count rules; submitting proofs still preserves server save_name values. The shared image URL validator accepts gateway Base64 images only in image contexts.

A configured plugin menu keeps the member shell while the original plugin handles its own forms, requests and permissions. For a cross-origin plugin configured with a second reminder, show the configured destination before embedding it. A third-party embed has an open-in-new-window action. Product instance details render the module selected by the server after any contract access check.
