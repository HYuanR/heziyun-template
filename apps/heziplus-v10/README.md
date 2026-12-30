# HeziPlus

## 服务器模块 Hezi 模板

`plugins/server/mf_cloud/template/clientarea/pc/Hezi` 与 `plugins/server/mf_dcim/template/clientarea/pc/Hezi` 是对照当前最新版 default 适配后的模块模板。只修改 `auth/License.php` 中的页面 heredoc，不动原 CSS 与两个 default 模板。部署包与说明在 `Hezi-server-deploy/`，与 Vite 生成的官网 `HeziPlus/` 分开发布。

`node tests/mf-cloud-upgrade.mjs`、`node tests/mf-dcim-upgrade.mjs` 检查新版控件参数与独立模块续费行为，全部使用模拟接口。`tests/product-module.mjs --build` 支持设置 `HEZI_MODULE_TEMPLATE_ROOT` 为本仓库根目录，直接验证暂存 Hezi 模板与当前生产会员中心的集成；不设置时仍读取本机安装目录。

## 首页轮播样式

- `theme.banner = '1'`：`HzBanner.vue`，在组件内部解析 `（blue-文字）` 等文字样式标记。
- `theme.banner = '2'` 对应 `HzBannerTwo.vue`，左侧放活动导航，右侧放标题、说明和按钮，手机端将导航放在底部横向滚动。
- 两种主题共用通栏尺寸和加载占位。桌面高度为 `35rem`，窗口宽度不超过 `768px` 时高度为 `75vw`。
- 两种组件均接收 `banner` 数组。主题二用 `title` 和 `details` 渲染主区富文本，轮播指示器从 `title` 和 `small` 提取纯文本。背景和按钮链接分别读取 `img` 和 `url`。
- 本地预览可修改 `dev/heziyunData.js` 中的 `theme.banner`。启动开发服务后，运行 `node tests/banner.mjs http://127.0.0.1:5173` 检查轮播。

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd) 
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
pnpm install
```

### Compile and Hot-Reload for Development

```sh
pnpm dev
```

### Compile and Minify for Production

```sh
pnpm build
```

## 云服务器选购指南

- 本地启动 `pnpm dev` 后访问 `http://127.0.0.1:5173/cloudGuide.html`。
- 页面入口为 `cloudGuide.html`，内容与中英文文案分别位于 `src/views/cloudGuide/`、`src/lang/zh-CN.js` 和 `src/lang/en-US.js`；头部、底部复用现有公共模板。
- 运行 `pnpm build` 后，部署插件会将 `打包后文件夹/HeziPlus/cloudGuide.html` 中的资源标签替换为本次构建文件，输出到 `HeziPlus/cloudGuide.html`。将完整 `HeziPlus` 目录按现有方式发布至 `/web/HeziPlus/`，不要直接发布未经构建替换的源部署模板。
- 将后台导航的链接指向新模板对应的 `cloudGuide.html` 页面，并按需要为 `cloudGuide` 配置 SEO 标题、关键词和描述。生产页面需要经过现有后端模板渲染才能载入公共头部、底部及后台配置；直接打开生成的 HTML 文件不能代替生产部署验证。

## 云服务器选购列表

- 开发预览：`http://127.0.0.1:5173/goodsList.html`。入口为 `src/views/goodsList/index.vue`，商品展示和分类交互复用 `src/components/index/shopList.vue`；完整页传入 `:embedded="false"`。公共头部、底部和现有多页初始化保持原样。
- 完整页按产品地域和产品系列筛选。商品卡片在桌面排成四列，窄屏调整为两列或一列。卡片显示价格和计费单位，描述通过 `v-html` 显示经过处理的 HTML/JSON 配置内容。
- 完整页商品网格自然撑高，不设固定高度，不显示网格滚动条或已加载商品数量，不额外添加设计图中的版权栏。页面向下接近列表底部时自动加载下一批，并保留加载、失败重试和新卡片入场反馈。
- 列表默认选中当前地域下的第一个系列，也支持链接指定系列。普通商品按当前系列分页，每页请求 12 个。切换地域、系列或搜索词时取消旧请求，从第一页重新加载。
- 首页 shop 组件继续使用自己的固定高度滚动区域（桌面 600px、手机 560px），由该区域滚动触发加载；商品内容中的滚动条隐藏，内容仍可滚动。完整页的自然高度设置不会覆盖首页。
- 搜索支持 250ms 防抖、Enter 立即搜索、输入法组合输入保护以及清空后恢复焦点。分类显示名称会移除中英文圆括号及其中内容；原始接口数据不修改。月付每日估算使用实际价格除以 30，其他未知计费规则不推算。
- API 适配位于 `api/product.js` 和 `src/views/goodsList/utils/catalog.js`，沿用 `/console/v1`、现有登录信息和后端下单规则。购买按钮使用后端商品对应的现有购买地址。
- 启动开发服务后，运行 `node src/views/goodsList/tests/verify.mjs` 检查分类、分页、搜索、价格、富文本及移动端。测试使用隔离 GET 数据，不下单、不修改购物车；截图保存在 `.tmp/goods-list-check/`。构建仍使用现有 Vite 多页和后端部署模板流程。

## 公开页面 SEO

- 按现有流程完整发布 `HeziPlus` 构建目录，包括 `controller/`、模板和带哈希的静态资源。确认后台的站点网址 `website_url` 为正式域名。SEO 使用该设置生成规范网址。会员或商城入口模式继续使用原有跳转。
- 官网启用并选用 HeziPlus 后，正式域名根目录的 `/sitemap.xml` 返回公开页面清单，`/robots.txt` 指向站点地图。服务器已有实体 `robots.txt` 时，在该文件加入同一地址。两个请求需要经现有网站根目录转发规则到达 PHP。若 Web 服务器另有 `.xml` 或 `.txt` 的静态拦截规则，请为这两个地址放行。
- 在正式环境匿名打开官网首页、新闻列表 `/new_Smell.html?Class=1`、公告列表 `/new_Smell.html?Class=2` 和任意已发布的详情。查看页面源代码，核对页面标题、规范网址以及新闻正文。抽查不存在的文章返回 `404`，会员和订单流程页面没有进入站点地图。确认后将站点地图提交到站长平台。
