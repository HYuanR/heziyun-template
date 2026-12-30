# 自写 CSS 单位方案

适用于官网、会员中心和购物车的自写样式。先确认当前文档的根字号，再选择单位。保留已有页面的尺寸和断点，新增或重做区块时按下表执行。

## PC 与移动端

| 场景 | PC（≥ 769px） | 移动端（≤ 768px） |
| --- | --- | --- |
| 官网 | 沿用 `.Heziyun-defaultWidth` 的 `80rem`。随版心缩放的间距、插图用 `rem`，正文设可读下限。 | 容器宽 `100%`，沿用两侧 `5vw` 留白。横幅等比例区域可用 `vw`，正文用 `px` 或带上下限的 `clamp()`。 |
| 会员中心 | 继承 `--client-font-size`（默认 14.5px），间距用 `px`。内容宽度随侧栏伸缩，用 `%`、`fr`。 | 正文继承字号，独立正文建议 14–16px，页边距复用 `--client-content-default-padding`（15px）。窄屏改为单列，长文本换行，宽表格局部横向滚动。 |
| 购物车与结算 | 正文沿用 `14px`，间距用 `px`。独立页顶部预留 `3.6rem`。宽度 ≤ 960px 时侧栏改为单列。 | 独立页顶部预留 `15vw`，≤ 640px 时工具栏、合计区允许换行。嵌入页由外层预留页头空间。 |

细边框用 `1px`，随文字缩放的图标用 `1em`，正文行高用无单位数值。可用宽度取决于父容器时用 `100%`，避免 `100vw` 越过侧栏。顶层页面需要铺满可视高度时，先写 `vh` 回退，再写 `dvh`。

在会员中心新增卡片时，横向留白可以用 `clamp(12px, 3.5vw, 22px)`，在 390px 宽的屏幕上约为 14px。自写菜单入口建议保留至少 44px 的可点击高度，可用内边距扩展，图标本身仍可保持 16–20px。整页占位使用公共的 `ClientPageLoading`，内嵌页面可用 `--client-page-height` 获取扣除顶部栏和内容内边距后的高度。

## 根字号与换算

- 官网公共头部和独立购物车都加载 [fontSize.js](src/utils/fontSize.js)。以模拟的 `documentElement.clientWidth` 执行脚本，宽度为 390、768、1024px 时，`1rem` 分别为 4.875、9.6、12.8px。1280 至 1559px 时为 16px，1560px 起为 18.25px。仅在 16px 这一档，设计稿的 16px 才正好等于 `1rem`。
- [会员中心入口](src/views/clientarea/index.js)没有加载官网缩放脚本，根字号跟随浏览器设置。[会员中心正文](src/views/clientarea/styles.less)的 14.5px 是局部字号。生产环境的 `?view=cart` 由[部署模板](打包后文件夹/HeziPlus/clientarea.html)引入官网头部，外层沿用官网缩放。
- `iframe` 内的 `rem` 取子文档根字号。例如[产品模块](src/views/clientarea/module-document.js)在移动端按文档宽度除以 7.5 设置根字号。[嵌入购物车](src/views/clientarea/pages/CartPage.vue)按内容实高调整外框，子页保持自然高度，避免用 `100vh` 撑开内容。

## 新区块示例

```css
/* 官网卡片，外层已提供版心和左右留白 */
.solution-summary {
    padding: 1.5rem;
    font-size: 16px;
    font-size: clamp(15px, 1rem, 18px);
    line-height: 1.6;
}
/* 会员中心内容区，宽度随侧栏变化 */
.account-summary-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    overflow-wrap: anywhere;
}
@media (max-width: 768px) {
    .solution-summary { padding: 16px; }
    .account-summary-grid { grid-template-columns: 1fr; }
}
```

## 迁移与验收

1. 先修复小屏文字过小、整页横向溢出和固定头部遮挡，再归并同一区块的重复尺寸。每次只调整一个区块，保留根字号脚本和公共断点，避免批量换算。
2. 对比修改前后的 375、390、768/769、1280、1559/1560、1920px 画面。购物车补测 640/641、960/961px。用浏览器检查 `html` 和正文的实际字号，分别核对主文档与子文档。
3. 切换侧栏展开、折叠和紧凑模式，测试长英文、200% 缩放、购物车独立和嵌入入口。确认正文无裁切、页面无意外横向滚动、页头不重复占位，增删商品后外框高度能增能减。
