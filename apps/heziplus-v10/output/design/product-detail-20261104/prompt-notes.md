# product_detail.html 设计预览

- 日期：2026-11-04（Asia/Shanghai）。
- 用户最终确认：购买后的产品详情页；只设计指定页面，其余不变。
- 阶段：静态设计预览，不实施业务逻辑，不修改项目源代码，不替换公共头尾及其他页面。
- 未在当前工作区找到 product_detail.html 源模板。本次以购买后的云服务器实例为演示对象，所有实例、IP、价格、日期和监控数据均为示例，不代表已接入的业务接口或已确认的功能。
- 使用内置 Image Gen；品牌参考来自项目现有截图 .tmp/goods-list-check/arco-live-products-desktop.png。
- 每张为独立布局方案。带有外围框架的预览图仅辅助理解详情内容；公共头尾、全局导航不在本次更改范围内。
- 最终选择以聊天中图片的实际展示顺序为准。

## 实例总览生成提示词

Create realistic, production-quality UI designs with clear hierarchy, strong typography, intentional imagery, and purposeful spacing.
Use case: ui-mockup. Asset type: high-fidelity desktop web UI concept for HeziPlus / 盒子云 product_detail.html, an ALREADY PURCHASED cloud server management detail page. This is a concept preview, not a shopping/configuration page.
Direction name: 实例总览. This name identifies the design direction only; don't write a concept name or option number on the image.
Target dimensions: 1440 x 1024 pixels, a naturally proportioned straight-on full-screen UI screenshot, no browser chrome, no device frame, no perspective. Make all content fit cleanly; do not clip text.
Input image 1 is the existing HeziPlus website screenshot, used as a BRAND REFERENCE only: preserve its blue cube/cloud logo and 盒子云 wordmark treatment, restrained blue-and-white palette, Chinese typography and squared controls. Do not copy its product cards, shopping filters, faded loading state, breadcrumbs or purchase content.
Context: post-purchase user managing one Hong Kong cloud server. The single job is to see whether this server is healthy and open the console. The clear primary action is 控制台; supporting actions 重启 and 更多 are quieter. Put shutdown in a closed 更多 menu rather than a visible dangerous primary button. No purchase or add-to-cart CTA, no checkout, no sales hero, no 3D art, no upsell, no invented notifications or features.
Visual system: white and #f5f7fa surfaces, blue #0052d9, ink #17202f, secondary #7b8696, subtle #e6eaf0 separators, green running status. Typography PingFang SC / Microsoft YaHei, body 14-16 px, main title 26 px, numeric utility DIN-like tabular figures. Use no more than 2 type families. Small 2-4 px corner radii, restrained outlines, minimal shadows. No giant blue focus ring.
Layout: slim 64px white topbar, brand left, 用户中心 beside brand, right 文档中心 / 工单支持 / account avatar. Slim 176px white left navigation with 我的产品 selected in a very pale blue row with a narrow blue marker; other navigation only 总览 and 费用管理. Main content starts at x208 with comfortable 28px gutters.
Top of main: small 返回产品列表 link, then a prominent horizontal instance summary, title 香港云服务器, green dot plus 运行中, compact secondary hz-hk-a1b2. Actions aligned right: filled blue 控制台, outlined 重启, quiet 更多.
Below: flat full-width vital strip containing 公网 IP 203.0.113.24 with a small copy icon, 香港 · BGP, Ubuntu 22.04 LTS, and 到期时间 2026-12-04 with understated 续费 text link. No large feature-card inventory.
Then a simple tab row: 概览 selected with blue underline, 监控, 操作记录.
Main body overview is a two-column composition: left about 730px wide holds 资源监控 with time-range control 近 6 小时 and a tiny refresh icon, a large clean CPU使用率 time-series chart and two smaller equal charts 内存使用率 and 网络流量. Chart lines precise and restrained, blue for CPU, teal for memory, blue/gray for network in/out; real axes and readable legends, no exaggerated gradients. Display current values CPU 12.6%, memory 38.2%, inbound 2.4 Mbps, outbound 680 Kbps. Time axis 08:00,10:00,12:00,14:00.
Right about 280px is a calm 实例信息 section with aligned label/value rows: 实例 ID hz-hk-a1b2, CPU 2 核, 内存 4 GB, 系统盘 40 GB SSD, 带宽 10 Mbps, 操作系统 Ubuntu 22.04 LTS, 计费周期 月付, 续费价格 ¥68.00 / 月, 创建日期 2026-10-04. Break information into sensible small groups by whitespace and hairline rules, not cards inside cards. Keep all details comfortably legible.
A small low-contrast note 示例实例 · 设计预览 appears at bottom. All data are demonstration data. Current date anchor is 2026-11-04 Asia/Shanghai, preserve stated dates and use no inconsistent weekday labels.
Prioritize spacing, grouping, alignment and typography, then separators, then surface tints; shadows last. Do not make every list item a card. Do not cram extra metrics, badges, service guarantees, promotion strips, support widgets or extra navigation. Prefer a focused, credible Chinese hosting customer-center screen with generous whitespace and precise alignment. Text must be crisp accurate Simplified Chinese. Output ONE design only.

## 管理工作台生成提示词

Create realistic, production-quality UI designs with clear hierarchy, strong typography, intentional imagery, and purposeful spacing.
Use case: ui-mockup. Asset type: high-fidelity desktop web UI concept for HeziPlus / 盒子云 product_detail.html, an ALREADY PURCHASED cloud server management detail page. This is a concept preview, not a shopping/configuration page.
Direction name: 管理工作台. This name identifies the design direction only; don't write a concept name or option number on the image.
Target dimensions: 1440 x 1024 pixels, a naturally proportioned straight-on full-screen UI screenshot, no browser chrome, no device frame, no perspective. Make all content fit cleanly; do not clip text.
Input image 1 is the existing HeziPlus website screenshot, used as a BRAND REFERENCE only: preserve its blue cube/cloud logo and 盒子云 wordmark treatment, restrained blue-and-white palette, Chinese typography and squared controls. Do not copy its product cards, shopping filters, faded loading state, breadcrumbs or purchase content.
Context: post-purchase user managing one Hong Kong cloud server. The single job is to see whether this server is healthy and open the console. The clear primary action is 控制台; supporting actions 重启 and 更多 are quieter. Put shutdown in a closed 更多 menu rather than a visible dangerous primary button. No purchase or add-to-cart CTA, no checkout, no sales hero, no 3D art, no upsell, no invented notifications or features.
Visual system: white and #f5f7fa surfaces, blue #0052d9, ink #17202f, secondary #7b8696, subtle #e6eaf0 separators, green running status. Typography PingFang SC / Microsoft YaHei, body 14-16 px, main title 26 px, numeric utility DIN-like tabular figures. Use no more than 2 type families. Small 2-4 px corner radii, restrained outlines, minimal shadows. No giant blue focus ring.
Layout: Create a clearly different MANAGEMENT WORKBENCH composition. Use a slim 64px white global header with the reference brand at left, 用户中心 beside it, right 文档中心 / 工单支持 / account avatar. Do not use a large global side navigation in this direction. Main surface has a quiet very pale gray background with 48px outer gutters.
A compact page header at top: 返回产品列表 link, then 香港云服务器 with hz-hk-a1b2 in muted small type beside the green-dot 运行中 state. Keep this page header only 100px tall.
Below the header, divide the workspace into a 300px left instance-information column and a wide 1000px monitoring work area, separated by 24px whitespace. One cohesive workspace; no nested card stacks.
The LEFT white column is a persistent instance control center with no oversized illustration: label 当前实例, name 香港云服务器, green 运行中, IP 203.0.113.24 with small copy affordance. Beneath are a filled blue full-width 控制台 button, then understated side-by-side 重启 and 更多 actions. Organize the remaining configuration into compact two-column rows using hairlines only: 地域 香港 · BGP, CPU 2 核, 内存 4 GB, 系统盘 40 GB SSD, 带宽 10 Mbps, 系统 Ubuntu 22.04 LTS. Lower billing details: 月付, ¥68.00 / 月, 到期时间 2026-12-04 with a quiet 续费 text link, 创建日期 2026-10-04. No intimidating wall of tiny type. Only one full-width sidebar surface, no individual cards for each fact.
The RIGHT monitoring workspace starts with a flat tab strip 概览 / 监控 / 操作记录, 概览 selected. Three generous but borderless numeric readouts sit on one row with slender vertical separators: CPU 使用率 12.6%, 内存使用率 38.2%, 网络入/出 2.4 Mbps / 680 Kbps. Small restrained blue sparklines are allowed, no additional metric cards.
Below a broad primary chart area: title 资源监控; indicator tabs CPU selected / 内存 / 网络; far right 近 6 小时 dropdown and a small refresh control. One large expressive clean blue CPU time-series chart with obvious 0-100% y-axis, thin gridlines and 08:00,10:00,12:00,14:00 x-axis. Current value and last-point marker 12.6%. Chart occupies about 420px vertical space and most of the right column. A small horizontal chart footer legend CPU 使用率 and hint 数据每 5 分钟更新. Keep a natural calm empty margin at bottom rather than filling it with marketing panels or invented logs.
Compared with an ordinary dashboard, the signature is a practical always-visible left instance control column and one large graph, no wall of cards. Ensure a full UI screenshot, clear horizontal alignment and strong legibility.
A small low-contrast note 示例实例 · 设计预览 appears at bottom. All data are demonstration data. Current date anchor is 2026-11-04 Asia/Shanghai, preserve stated dates and use no inconsistent weekday labels.
Prioritize spacing, grouping, alignment and typography, then separators, then surface tints; shadows last. Do not make every list item a card. Do not cram extra metrics, badges, service guarantees, promotion strips, support widgets or extra navigation. Prefer a focused, credible Chinese hosting customer-center screen with generous whitespace and precise alignment. Text must be crisp accurate Simplified Chinese. Output ONE design only.

## 监控优先生成提示词

undefined

