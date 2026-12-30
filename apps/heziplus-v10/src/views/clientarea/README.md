# 原生会员中心

入口是 `/clientarea.html?view=home`，由 `index.vue` 加载对应 Vue 3 页面，使用 Arco Design、共享页头/侧栏及 `SlidingTabs`。`routes.js` 的 `clientHref(view, params)` 生成站内链接，`migratedHref` 将已迁移的旧 `.htm/.php` 地址转换到此入口并保留查询参数。营销用 `/finance.html` 不属于会员财务入口。

用户后续明确要求恢复迁移前视觉：按真实 HeziPlus 首页、原会员头部侧栏、登录/注册/忘记密码/OAuth 和账户页重写布局，统一圆角 0。首页联系信息读取 `/huixin/getMy`，认证页 Logo、宣传文案、链接和备案版权读取 `/huixin/getGroup`；不将截图中的示例账号、联系方式或宣传内容写入页面。`zero-radius.less` 最后导入，仅作用于会员迁移入口及其 body 弹层。

业务标题 24px、认证标题最多 28px、宣传标题 24px、强调数字 28px。正文及常规表单字号为 14.5px，紧凑模式壳字号为 13.5px，小号控件为 12.5px。最近访问链接使用 12px、20px 行高。生产检查覆盖三语及 1440/1280/1024/768/390/360px，旧 Safari 使用普通媒体查询和固定字号回退。

## 页面映射

| view | 实现 |
| --- | --- |
| `home` | `HomePage.vue` 读取 `/console/v1/common` 的 `home_theme`。`Hezi` 显示主题 1（`hezi-home`），`HeziPlus` 显示主题 2（`hp-home`）。 |
| `account` | `AccountPage.vue`、`AccountSecurity.vue` |
| `finance` | `FinancePage.vue`；订单、交易、余额、代金券、合同、信用额、平台币 |
| `orderDetail`、`withdrawal` | `OrderDetailPage.vue`、`WithdrawalPage.vue` |
| `productList`、`crossModule` | `ProductList.vue`；普通与跨模块产品列表 |
| `product` | `ProductModulePage.vue`；按导航 ID 读取专属模块列表，运行于独立模块文档 |
| `productdetail`、`product_list` | `ProductDetail.vue`、`ProductBaidu.vue` |
| `security`、`security_ssh`、`security_log`、`security_group` | `SecurityPage.vue` 及安全子页 |
| `group_rules` | `SecurityRules.vue` |
| `login`、`regist`、`forget`、`oauth` | 登录、注册、找回密码、OAuth 页面及 `AuthFlow.vue` |
| `agreement`、`newsView`、`transfer` | 协议、消息正文、离站确认页面 |
| `ticket`、`ticketCreate`、`ticketDetail` | `TicketPage.vue` 统一检查插件与权限，按需加载工单列表、新建和详情 |
| `404`、`NotFound`、`networkErro`、`noPermissions` | `StatusPage.vue` |

旧 `clientarea/template/pc/Hezi/home.php` 已废弃，不作为首页依据；`header.php`、`footer.php`、`mainLoading.php`、空白示例 `template.php` 属于壳或骨架。除此之外，原目录 25 个业务 PHP 均有对应 view。

## API 与迁移边界

- `api/clientarea.js` 统一访问 `/console/v1`，沿用登录令牌和当前语言；写请求显式调用，不自动重试。`context.js` 从服务器读取账户、权限、菜单和插件元数据，未知权限/插件不按全部开放处理。生产部署模板直接使用服务器提供的 `addons` 列表；开发环境未注入时只读取 `/home.htm` 的插件元数据，不执行旧页面脚本。
- 通用会员页面及工单三页由本项目直接渲染。产品模块返回的专属控制台，以及合同签署、实名认证等后台插件页面，在当前会员布局内运行各自的原始模板与脚本。插件继续通过服务器校验访问权限。
- 充值和订单支付复用 `commerce/components/PaymentDialog.vue`；财务页支付取消后保留当前原生页。提前还信用额时禁用信用支付。订单文档通过浏览器“打印 / 保存 PDF”导出。
- 侧栏保留后台 Logo 跳转和新标签设置；需要二次提醒的外链先进入原生 `transfer` 页面。导航与富文本附件链接过滤不安全协议。
- 文案按简中、英文及 `withTraditional` 生成的繁中维护；后端内容仍使用后端当前语言。

## 开发、测试与构建

界面设置已恢复原 360px 抽屉结构：配色预览、头部/侧栏颜色、二级菜单展示、密度、固定底部保存状态与恢复默认。新增“显示主题”亮/暗两项，全站 26 个页面入口及旧模块独立文档沿用 `src/theme/index.js` 的主题；标有模块归属的 Hezi 云服务器和独立服务器列表从插件模板加载样式和字体，会员中心为嵌入列表主卡片设置 20px 内边距和白色背景，并适配 iframe 内的弹窗定位和焦点；选择保存到 `hezi.theme.mode`，头侧栏配色按亮/暗分别保存在原 `hui_theme_settings`，兼容旧保存值。存储失败仍可本次使用并提示；设置跨标签同步，恢复默认回到亮色。商品配置的受控同源 iframe 也同步主题，保留原配置校验和通信。

`tests/theme.mjs` 检查首屏启动和入口覆盖，`tests/theme-browser.mjs` 检查菜单/密度、配色、跨页/标签、存储失败和 iframe；`components/tests/verify-appearance.mjs`、`pages/tests/verify-dark.mjs` 及 `src/theme/tests/` 验证设置 UI、会员页与营销/商城暗色。原动效、直角与紧凑尺寸约定继续生效。

开发执行 `pnpm dev`，使用终端显示的实际端口。`/clientarea/` 代理只承接旧资产路径，不能改成会匹配 `/clientarea.html` 的 `/clientarea` 前缀。

会员中心首页直接复用启动时加载的公共配置。仅当 `home_theme` 缺失或无法识别时，沿用原 `client_url` 设置，`0` 对应主题 1，`1` 对应主题 2。回退时，开发环境可用 `/clientarea.html?view=home&homeTheme=0` 临时覆盖 `dev/heziyunData.js` 的设置。生产构建忽略该网址参数。

部署钩子中的“仅会员中心”模式也进入原生首页；`clientarea` 入口不受官网默认跳转拦截，以免登录及会员页面再次跳回旧主题。

测试位置：

- `tests/clientarea.mjs`：真实单入口、壳、首页、语言和插件开关的隔离测试。
- `pages/auth-verify.mjs`：认证流程验证。
- `pages/home-verify.mjs`：实际首页数据、插件权限、代金券与余额提醒。
- `pages/tests/verify-account-browser.mjs`、`verify-product-browser.mjs`：账户和产品业务。
- `pages/tests/verify-finance.mjs`、`verify-finance-browser.mjs`：财务模型、原生页面与资金表单。
- `components/tests/verify-sidebar-navigation.mjs`、`verify-sidebar-browser.mjs`：菜单和 Logo 链接。
- `components/tests/verify-plugin-tools.mjs`、`verify-plugin-tools-browser.mjs`：售前咨询与 Coin 活动、八类规则和窄屏抽屉。
- 根目录 `tests/deploymentHtml.mjs`：构建入口、资源标签和部署模板验证。
- 根目录 `tests/clientarea-build.mjs`：对完整生产包启动隔离静态服务，检查各动态业务页面实际挂载与资源加载。

尺寸复核覆盖中英繁、1440/1280/1024/768/390/360px 宽度和 568/667px 短屏，包含长用户名、邮箱、余额与文章标题。认证控件统一 40px，账户表单桌面 36px / 手机 40px，首页充值 32px；卡片使用自然高度，长弹窗内部滚动，认证页页脚不覆盖表单。生产布局结果记录在 `.tmp/clientarea-build/layout-results.json`。

迁移页面共用 `styles.less` 的悬停、焦点和页面过渡。`index.vue` 为正文提供 180ms 淡出和 260ms 淡入，配合小幅垂直位移。首次进入、会员内切换、返回和前进都在目标组件就绪后触发入场，插件 iframe 就绪后复用入场时长。普通跨认证入口和商城的站内链接先执行共享淡出，再使用浏览器跳转。会员壳及局部控件继续按各自时序渲染，共享 Tab 和按钮使用 180ms，侧栏使用 200ms。`SlidingTabs` 统一维护选中滑块，弹层沿用 Arco。`tests/clientarea-navigation.mjs` 验证划入划出、慢速页面加载、历史导航、快速切换及系统减弱动态效果。

会员中心的 `productdetail` 通过同源 iframe 直接打开 `/console/v1/heziplus/productdetail?id=…`，由 `DefaultProductDetail.php` 渲染系统 `pc/default/productdetail.php`。产品数据和合同检查由默认页处理，外层不等待插件列表或预读模块。默认页报错时保留返回的内容，空响应或重定向循环可重试。返回时恢复原产品分类或列表筛选。运行 `node tests/productdetail-loading.mjs` 验证。

浏览器脚本接收本地 Vite 地址，例如 `node src/views/clientarea/pages/tests/verify-finance-browser.mjs http://127.0.0.1:5175`。这些脚本使用拦截的 mock 接口；不要将资金、账户修改测试指向真实后端。

登录页从浏览器页面缓存恢复时（`pageshow.persisted`）重新载入当前登录文档，保留 URL、返回地址及 checkout 片段，清掉冻结的验证码等待状态。验证码请求开始即显示可取消的加载弹窗，取消会保留账号密码并允许重新取得验证码；仍须验码成功后才能提交登录。`node tests/auth-relogin.mjs --build` 使用 WebKit 模拟登录、退出、重登、请求挂起后取消重试及页面恢复；其中页面缓存恢复事件为模拟触发，不代表 iOS 真机验证。手机端“忘记密码”在亮暗和交互状态下均为透明背景蓝色文字。

本次同时验证了购物车及结算导航、商品跳转函数和三语局部词典。旧商品列表整套检查仍含与用户已恢复 `shopList.vue` 不一致的共享卡片架构断言，不能视为整套通过；首页组件保持原 SHA，本次不为旧测试改动它。

生产构建与生产资源浏览器回归已通过。构建仍提示原营销资源 `DINCond-Bold.woff`、`solution/mobile/mode_banner.png` 使用运行时路径，以及既有 `polyfillModulePreload` 配置弃用警告；本次未调整这些原有资源或构建兼容目标。

执行 `pnpm build` 后，以生成的完整 `HeziPlus/` 为部署产物，发布到 `/web/HeziPlus/`。构建插件会使用 `打包后文件夹/HeziPlus/clientarea.html` 作为后端部署模板，并替换为本次生成的 JS/CSS；不要直接发布源模板或手改构建后的资源散列。`view=cart` 与商品列表页共用官网头尾，正文继续嵌入原 `/cart/goodsList.htm`，并隐藏嵌入页的旧导航；其他 view 继续使用会员壳。进出选购页使用文档跳转，以同步切换官网布局和会员布局。开发服务也按 `view=cart` 注入官网头尾。后端认证、API、插件资产和模块控制台仍须由服务器提供。

嵌入页释放原页面壳的固定高度与正文滚动容器，iframe 按正文自然高度撑开；内容加载、增删和屏幕宽度变化后重新测量，整页使用浏览器滚动条。`node tests/clientarea-cart.mjs` 检查官网头尾、桌面/手机布局、动态高度、页脚可达性、嵌入导航及支付后返回订单；加 `--build` 验证生产资源和部署模板。接口与原嵌入页均使用本地模拟，不会操作真实购物车或订单。

## 2026-11-18 功能复核

对照原 PHP、页面脚本及实际控制器/模型复核，保留后台插件和权限条件，补齐以下迁移差异：

| 范围 | 本次修正与保留 |
| --- | --- |
| 共用样式 | 移除迁移页面、弹层和购物结算链接的悬停下划线；保留 Tab 白块与原过渡。账户通知使用 Arco 原生小开关几何，方形轨道/滑块不再手写错位。 |
| 登录、注册、忘记、OAuth | 原背景/白卡/宣传/备案布局，白卡 480px、控件 40px；区号桌面 84px、手机 76px，验证码按钮靠右相接。自定义注册字段仅在 `ClientCustomField` 明确启用时请求；保留密码提示、协议、安全验证与微信绑定 token 契约。 |
| 账户 | 移除标题刷新；认证状态按真实状态码显示并跟随插件/权限变化刷新；消息筛选及分页恢复，标已读/删除后同步头部未读数。资料、国家/语言、通知、OAuth、自定义字段及四项安全操作继续使用原接口。 |
| 财务 | 补多商品订单费用展开、类型图例、信用有效期/应还信息/账期订单完整信息、长期有效显示、Coin 待领数/规则链接及充值活动提示；原充值、提现/记录、合并付款、批量删单、导出、交易/余额、券、合同、信用还款继续保留。 |
| 普通/跨模块产品 | 尊重 `select_field` 和 `show_base_info`，补 OS 信息，普通列表按真实创建时间排序。专属 `product?m=` 中的 `m` 是导航 ID，通过 `/menu/:m/host` 返回模块内容，不能替换成通用 `/home/host` 表。 |
| 安全组 | 恢复远程登录、Web、数据库三组父选项及半选状态，保留原 11 项预设、校验与提交结构。API/SSH、安全日志、规则与实例关联的原生操作继续保留。 |

付款凭证以后台 `getOssUrl()` 返回的 `{url,name,save_name}` 为准；签名资源下载 URL 不等于文件名，重新提交必须保留原 `save_name`。共享支付回归覆盖审核失败后保留旧凭证并追加新文件，不从签名地址猜文件名。

`product-module.html` 是构建保留的独立静态文档，不需要 PHP 模板替换；Vue 2/Element 仅在该文档承接服务器专属模块内容，不进入原生会员壳。专属模块依赖的原服务端资源仍由服务器提供。同源已迁移链接返回父层原生页面，外层只有一套头部/侧栏；加载失败有超时和重试。

本次验证包括认证流程/三语布局、账户插件与权限恢复、财务模型/浏览器/布局/动效、安全组整组选择、普通/跨模块列表、头部消息并发刷新、首页和共享支付；所有接口写操作均拦截为本地模拟。全项目静态扫描保留原有 8 项结果：2 项为 Arco 插槽触发器识别误报，6 项是本次未变动的营销页链接/文本域/滚动条提示，记录于 `.tmp/migration-revision-audit-notes.json`。

最终生产构建通过。`tests/clientarea-build.mjs` 的 378 个布局检查与 `node tests/product-module.mjs --build` 的 19 项原模块回归均通过；后者直接使用生产 HTML/压缩 JS 和本机原模块资源，覆盖真实模块行跳转、三语亮暗、初始读取超时/恢复、旧响应隔离和 401 登录回跳。生产模块测试将原有授权服务请求在拦截层本地中止，不修改业务授权逻辑、不访问真实账户或资金接口；证据在 `.tmp/product-module-build/results.json`。

迁移页面由 `src/views/migrated-interactions.less` 统一移除元素及伪元素的下划线，包括 Element link、abbr/u/ins 和悬停动画；保留删除价、输入框及表格边框、原 Tab 选中状态。`tests/migrated-underlines.mjs` 覆盖 108 项样式检查；`tests/product-module.mjs --build --styles-only` 验证生产模块样式。

首页 Tab 使用 Arco `type="text"`，按最新截图显示蓝色加粗的选中文字及文字宽度的 3px 底线，不显示块状滑块；产品和资讯区的“查看更多”在导航栏最右侧。其他页面的 Tab 行为保持原样，首页已覆盖三语、亮暗主题、桌面和手机布局检查。

全局滚动条使用 6px 灰色直角滑块和透明轨道。默认、悬停和按下的透明度分别为 .3、.5 和 .6。Arco 和 Element 保留原有拖动区域。侧栏采用覆盖式滚动条，菜单贴齐两侧，桌面折叠按钮位于侧栏底部。

同一会话内的会员中心链接通过浏览器历史切换正文，头部、侧栏和已读取的账户上下文继续复用。页面本身按需读取业务数据，登录和退出由独立文档处理。

除原生工单外，已安装的会员插件通过 `view=plugin` 打开。宿主页保留控制台导航，插件文档使用原路径、后端模板、登录态、接口和正文内边距。后台内嵌菜单按菜单 ID 读取已配置的网址。服务器产品详情由系统默认模板加载模块内容。

## 原生工单维护

`IdcsmartTicket` 的 PHP 控制器、模型、数据库及后台页面继续由原插件维护。HeziPlus 仅实现 Vue 3 + Arco 会员界面，接口集中在 `ticket-api.js`，复用 `/console/v1/ticket`、`/upload` 和已有请求客户端。后台插件升级后，优先核对这些接口的字段和权限契约。

`TicketPage.vue` 要求登录、插件启用及对应子账号权限；页面再按接口返回的 `can_operate`、`can_reply`、部门限制及产品规则控制操作。消息输入与上传共用 `TicketMessageInput.vue`，上传未完成或失败时阻止提交，提交成功后才清理草稿。新消息明确使用 `content_format: text`，历史 HTML 经 `ticket-detail-model.js` 净化后展示。

详情沟通记录采用聊天布局：客服在左、用户在右，使用 Arco 头像、昵称时间和带尾角的气泡，沿用会员中心直角样式及亮暗配色。引用内容和附件在气泡内，引用操作在气泡下方；头像使用客服图标或用户名首字符。

头部、首页工单卡片及侧栏进入原生页。`routes.js` 只转换服务器元数据中真实 `IdcsmartTicket` ID 的三个旧工单地址，并保留参数；其他插件同名页面仍使用原入口。HeziPlus 内的旧插件包装链接也会转换。直接访问服务器原 `/plugin/{id}/*.htm` 仍由插件原模板处理。

运行 `node tests/ticket-routing.mjs` 检查地址转换，`node tests/ticket-create.mjs` 和 `node tests/ticket-detail.mjs` 检查独立页面。构建后运行 `node tests/tickets.mjs`，覆盖生产三页、权限、部门规则、上传重试、引用、下载、轮询保留草稿、账号切换及桌面/手机亮暗布局。浏览器回归拦截所有接口，禁止将这些写入测试连接到真实工单服务。

充值订单的支付方式恢复左侧卡片、右侧支付内容布局，保留紧凑尺寸和零圆角；手机使用两列卡片，360px 时单列。原 `/gateway` 图片字段支持 PNG Base64，选中方式显示蓝色角标与白色对勾。转账凭证支持点击/拖拽选图、站内图片预览，Escape 只关闭图片；PDF 保留安全链接打开。`src/views/commerce/payment/verify.mjs` 保留原 12 项支付回归并增加 6 项充值布局检查，涵盖中英繁、亮暗主题、360×568 短屏、键盘选择、选图/拖图、预览和凭证提交；全部使用本地模拟接口，证据在 `.tmp/recharge-payment-layout/`。
