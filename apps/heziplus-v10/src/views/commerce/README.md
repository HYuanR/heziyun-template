# 商品配置、购物车与结算

从原 `cart/template/pc/Hezi` 移植以下五个模板，沿用 Vue 3 多页面结构及项目已安装的 Arco Design Vue：

| 原模板 | 新页面 | 页面源码 |
| --- | --- | --- |
| `goods.php` | `/goods.html?id=商品ID` | `src/views/goods/index.vue` |
| `shoppingCar.php` | `/shoppingCar.html` | `src/views/shoppingCar/index.vue` |
| `settlement.php` | `/settlement.html` / `?cart=1` | `src/views/settlement/index.vue` |
| `goods_iframe.php` | `/goods_iframe.html?id=商品ID` | 复用 goods，隐藏公共头尾与页面操作栏 |
| `index_iframe.php` | `/index_iframe.html?id=商品ID` | 复用 goods 的完整配置容器 |

原 `goodsList` 页面只更新普通商品购买及 SSL 结算入口。恢复后的首页 `shopList.vue` 保持不变。

## 组件与接口

新页面的表格、描述列表、搜索、输入框、数值输入、选择器、勾选、抽屉、弹窗、上传、分页、加载、空白和错误提示使用 Arco。共享框架为 `CommercePage.vue`，公共样式在 `styles.less`，公共数据使用既有商品接口缓存。

接口集中在 `/api/commerce.js`，复用 `/api/product.js` 的 JWT、语言、超时和响应校验；保留 `/console/v1` 的原商品/购物车/结算/支付接口。金额显示来自当前服务端报价。订单 ID 一旦创建就保留，后续只继续支付。

## 后端商品模块兼容边界

原 `goods.php` 的配置表单并不定义在 PHP 模板内，而由 `/product/:id/config_option` 根据商品模块返回，包含模块自己的 Vue 2 脚本、联动规则、自定义字段及校验。

`ModuleConfiguration.vue` 在独立 iframe 中加载现有 `/cart/goods_iframe.htm`。模块完成校验后，使用原先已有的 `iframeBuy` 协议返回配置；外层 Vue 3 页面通过新 Arco 操作栏完成加入购物车、直接购买和保存编辑。接收消息同时核对源窗口、源站和商品 ID。回填使用同源会话存储与原 `change=true` 标记，配置和密码不进入 URL。新购不传空配置，保留模块默认值；校验失败保留已填表单。模块与主应用的 Vue/CSS 保持独立，未复制整套旧主题或自行重写各服务器模块规则。

因此仍需要可用的原 PC 购物车主题和商品模块。此迁移没有把云服务器、物理服务器和通用商品等各个模块的内部配置控件改写为 Arco。原后端授权/登录要求继续生效。当前桥接核对的是原 PC 模块；窄屏测试覆盖新页面的响应式布局，不代表已验证独立手机版模块。原模块确实启用时还需在该环境做一次配置与购买联调。

嵌入新 `/goods_iframe.html` 的同源父页面可发送 `{ type: 'iframeBuy' }`；配置校验和报价成功后返回 `{ type: 'iframeBuy', params, price }`，失败返回 `iframeError`。跨源请求不处理。

## 支付

`PaymentDialog.vue` 支持已安装网关的二维码图片、支付链接及隐藏表单、余额/组合抵扣、信用额、银行转账申请和凭证上传审核。付款成功只认可服务端 Paid 状态。未知网关若依赖任意返回脚本，继续由 `/finance.htm` 处理。

## 开发与部署

运行 `npm run dev`，访问 Vite 输出的地址。开发代理增加 `/cart`、`/clientarea`、`/plugins`，使服务端配置模块及资源在同源环境加载；原 `/console`、`/upload`、`/storage` 代理保留。

`vite.config.js` 已登记五个入口，`打包后文件夹/HeziPlus` 中提供对应部署模板。常规页面通过既有公共头尾渲染；嵌入页为独立无头尾文档。`npm run build` 会一并输出到项目原构建目录。

行为规则见根目录 `UX-CONTRACT.md`。本地回归只使用模拟购物车、订单和支付接口，真实支付与第三方网关回调仍需在实际部署环境验证。
