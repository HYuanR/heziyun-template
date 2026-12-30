# BT reference reproduction QA

The cloud guide added on 2026-10-22 has a separate QA record below. The BT record is retained for its original page scope.

final result: passed

## Comparison target

- Source: user-attached green BT design in this conversation, 941 × 1672 px. The source is an attachment, not a local editable design file.
- Implementation: `http://127.0.0.1:5173/bt.html`.
- Desktop evidence: `.tmp/bt-check/desktop.png`; focused evidence: `.tmp/bt-check/hero.png` and `.tmp/bt-check/intro.png`.
- Responsive evidence: `.tmp/bt-check/mobile.png` and `.tmp/bt-check/wide.png`.
- Reference viewport: 941 × 1672 CSS px, deviceScaleFactor 1. No density normalization was required. The shared HeziPlus navigation/footer were hidden only during reference screenshots because they are absent from the supplied design. Their header clearance was checked before hiding them.
- State: default CentOS/RHEL installation command, default BT mount command, first FAQ expanded, no toast.

## Visual comparison and iterations

The supplied attachment and the rendered captures were visually reviewed at matching width. This is a visual comparison, not a pixel-difference score or a claim that the generated artwork is identical to source pixels.

1. Replaced the previous CSS panel, drawn cubes, and character-based symbols with generated reference-based imagery and library SVG icons. Rebuilt the hero, paired introduction cards, six feature cards, OS row, command panels, and FAQ to the reference's measurements.
2. First browser capture exposed the shared header covering the top of the artwork, an overly heavy local font, the wrong vertical Ubuntu mark, and statistics spaced too far apart. Added header clearance, selected a lighter system body font, switched to the circular Ubuntu mark, and corrected title/statistic widths.
3. Second capture exposed accumulated section-height drift and a mobile illustration constrained by the generic image max-width. Corrected feature/OS/FAQ padding and line height, explicitly sized the mobile artwork, and recaptured at the same viewport. Final desktop section positions are recorded in `results.json`: introduction y491, features y738, system support y1048, installation y1181, mount y1329, FAQ y1475. Content gutter: 22 px. The final full-view and focused captures were inspected after these fixes.

No remaining P0/P1/P2 issues were identified in the requested BT page scope.

## Functional evidence

`node tests/bt.mjs` passed:

- All page illustrations, SVG icons, and fonts loaded; no page JavaScript errors or failed page assets.
- Demo URL is `https://demo.bt.cn/login`.
- Install action scrolls to the command section.
- Every installation and mount selector changes its command.
- Real clipboard success and injected clipboard failure show the corresponding feedback.
- FAQ responds to Enter and exposes accurate expanded state.
- No page overflow at 1440, 768, 390, or 320 px; 941 px reference screenshot verified.
- Reduced-motion preference exercised.

`npm run build -- --config .tmp/bt-build.config.mjs` passed using the project's production minifier and obfuscation settings, targeting the changed BT page in `.tmp/bt-build`. Existing Vite `polyfillModulePreload` deprecation warnings remain. This is a page-scoped build, not a full-site deployment.

## Remaining P3 differences

- Hero panel perspective, tiny in-image symbols/labels, graph curves, handwritten text, and glass-cube surfaces were recreated from the reference and retain small differences. The source illustration layers were not supplied.
- Filled feature icons use the closest Remix Icon shapes, and OS icons use Devicon brand artwork; they are not custom tracings of the screenshot.
- System fonts can render differently across operating systems. The responsive phone layout is an adaptation; the provided reference is desktop-only.

---

# Cloud server buying guide QA — 2026-10-22

final result: passed

## Comparison target and evidence

- Source visual truth: `C:/Users/49390/.codex/generated_images/01a162f5-d438-72b1-b716-995ea0671d50/exec-934cb56a-c276-4b2d-8801-6bfef2cafc3d.png`, the exact 879 × 1790 image selected and attached by the user. A local evidence copy is `.tmp/cloud-guide-check/source.png`.
- Implementation: `http://127.0.0.1:5174/cloudGuide.html`; source `src/views/cloudGuide/index.vue`.
- Same-width capture: `.tmp/cloud-guide-check/879-zh-CN.png`. CSS viewport 879 × 1000, deviceScaleFactor 1; full-page screenshot includes the existing project header/footer.
- Full-view comparison in one image: `.tmp/cloud-guide-check/comparison-final.png`. Both columns retain the same 879 px width and 1:1 density. The source body is cropped at y42–1645 (879 × 1603); the implementation body is cropped using its measured bounds (879 × 1905). Header/footer are excluded because the user explicitly requested reuse of the project's own components. Neither column was stretched to force equal page height.
- Focused table/configuration comparison in one image: `.tmp/cloud-guide-check/comparison-detail.png`. Both source and implementation crops were opened and compared together to assess copy, table rules, line icons, type, and section spacing.
- Additional browser-rendered evidence: `1440-zh-CN.png`, `390-zh-CN.png`, `1440-en-US.png`, `390-en-US.png`, `reduced-motion.png`, `observer-fallback.png`, all under `.tmp/cloud-guide-check/`.
- State: Chinese/default theme, first FAQ open, table scrolled to its first column, no form modal/toast/focus outline. English and phone captures are responsive/localized adaptations of a desktop-only visual reference.

## Findings and comparison history

1. Initial combined comparison (`comparison-initial.png`) found P2 density drift at 879 px: oversized headings, tall table rows/configuration sections, and generic Arco configuration icons that did not communicate CPU/memory accurately. The initial screenshot also caught an unsettled scroll position; it was not used to judge header/nav placement.
2. Corrected medium-width typography, table cell padding/alignment, section spacing and configuration/region rhythm. Changed screenshot setup to wait for scrollY=0. Re-captured and reviewed `comparison-second.png`; configuration and region spacing still needed tightening.
3. Tightened those sections, preserved readable phone typography, and replaced configuration symbols with official Lucide CPU/memory/storage/bandwidth assets. Final combined full-view and focused comparisons show the requested section order, neutral bands, large table, narrow blue accents, FAQ/support split and CTA. Background art is generated rather than an exact extraction; library icon details differ slightly from the mock.
4. Functional QA found a P2 stale mobile directory highlight after returning from FAQ to the hero. Fixed shared navigation to restore the first section before its content reaches the sticky strip. Re-captured and reran all seven browser cases with an explicit return-to-top assertion; all passed.
5. Independent built-asset QA then found a P2 mobile direct-jump issue: first-screen FAQ scrolling landed correctly but could leave the previous region highlighted. The observer had used only changed entries, and selection could stop updating before native smooth scrolling completed. Replaced that selection with a common section-position calculation and used it for passive scroll updates too. Added a first-screen direct jump to the browser regression cases. All six production combinations passed after this fix.
6. The new direct-jump regression at 879 px exposed a separate P2 heading overlap: the existing header grows during scrolling, and the FAQ's smaller top padding left the title 8 px beneath the sticky strip. Aligned medium-width FAQ padding with the other sections (34 px). The phone breakpoint retains its own layout. Final seven-case dev and seven-case production reruns passed. At 879 px, the production FAQ heading is y142.2 below the navigation bottom y128; the correct directory item is active. Reopened the refreshed final combined visual after this spacing fix.

No actionable P0/P1/P2 findings remain in the requested page scope. The body is deliberately taller than the raster mock: actions retain a 44 px minimum height, explanatory text stays readable, and real FAQ/English copy wraps naturally. Shared header/footer appearance follows current backend theme configuration, as requested.

## Required fidelity surfaces

- Fonts/typography: system Arial/PingFang/Microsoft YaHei stack, dark 600-weight headings, muted body text; medium-width heading/table sizes were reduced after comparison. Phone body copy remains 14–15 px. No title, FAQ or table text is clipped. OS font rendering may vary.
- Spacing/layout: matched content gutters, section order, 2-column configuration layout, numbered regional advice and FAQ/support split. Phone layouts stack; only the semantic comparison table scrolls horizontally, with sticky row labels and a visible hint. Retained sufficient button height and natural wrapping instead of forcing the source's compressed raster density.
- Colors/tokens: restrained blue `#0052d9`, ink `#17202f`, muted `#626d7e`, borders `#e3e7ed`, surface `#f4f6f8`; no glossy cards or 3D decorative hero object. Hover/focus and selected navigation states remain visible.
- Image quality/assets: faint diagonal hero planes use the actual generated PNG; all four configuration icons are official Lucide SVG assets, with upstream license and source recorded in `src/static/img/cloudGuide/`. Navigation arrows use the existing Arco library. No custom-drawn illustration substitutes were used.
- Copy/content: all 82 guide strings, including dynamically constructed table/configuration/region/FAQ paths, exist in both shared language files. Product, website, ecommerce and document destinations follow existing project routes. Advice does not invent product capacities, prices or upgrade guarantees.

## Functional and build verification

- `node tests/i18n.mjs`: passed, 1019 keys per language and 1106 literal references; dynamic guide paths were independently reviewed.
- `node tests/cloudGuide.mjs http://127.0.0.1:5174`: passed seven viewport/language/motion combinations. Checked 1440/879/390 px layouts, Chinese/English, all section anchors clearing the actual header/navigation, selected state, return-to-top reset, FAQ click/Enter/Space, consultation open/close and empty-form validation, contained table scrolling, sticky row labels, reduced motion and missing IntersectionObserver fallback.
- Browser runtime: zero page errors and zero missing translation/unresolved component warnings in those cases. External services were blocked during automated checks; the consultation was not submitted.
- Full `npm run build -- --outDir .tmp/cloud-guide-build`: passed using the existing production targets and minifier. Header/footer includes and generated asset references remain part of the existing deployment template system.
- Independent production bundle smoke: `.tmp/cloud-guide-check/production-results.json`, final build nonce `e7d81857`, status passed. Seven cases cover 1440/390 px Chinese/English with header 2, 1440/390 px Chinese with header 1, and 879 px Chinese with header 2. Real built JS/CSS loaded through a temporary HTTP fixture with development data standing in for backend rendering. Header/footer mounted, background decoded, anchors landed with correct selected state, FAQ toggled, consultation opened/closed and fit the viewport. Zero runtime errors, translation warnings, missing project assets, navigation warnings or consultation submissions. Backend upload/API placeholders are isolated fixture limitations, not page resource failures.
- Existing shared-component regression (`node .tmp/i18n-interactions.mjs`): passed BT/domain interactions and overflow checks at 941/390 px, plus live navigation translation changes on company/guarantee/theServer pages.
- Actual Safari 12 and the production PHP environment were unavailable; Safari build targets were preserved, and browser feature fallbacks were exercised in Chromium. These checks do not claim a live deployment.

## Implementation checklist

- [x] Reuse shared header/footer and existing multi-page initialization.
- [x] Implement all requested body sections, bilingual text and animation states.
- [x] Verify desktop/phone visuals and keyboard/reduced-motion behavior.
- [x] Build production assets and preserve backend template includes.
- [x] Retain source comparison and browser test evidence.

## Follow-up polish

P3 only: the source raster's exact system font metrics, background plane placement and line-icon details are not identical. No source illustration layers or design-system file were supplied.

## User-requested compact sizing follow-up

The user subsequently requested a slightly smaller overall page. Desktop content maximum changed from 1280 to 1200 px, body text from 16 to 15 px, hero title from 42 to 40 px, and section headings from 30 to 28 px. Table rows, buttons, icons and section spacing were tightened proportionally. Phone spacing and headings were reduced gently while retaining readable body copy, 44 px action heights and the existing header clearance.

At the same 1440 px viewport, measured body height changed from 2634.56 to 2449.14 px (about 7% shorter). The combined before/after browser capture `.tmp/cloud-guide-compact/before-after-1440.png` was opened and inspected; the phone crop `.tmp/cloud-guide-compact/phone-top.png` was also inspected. No clipping or hierarchy issue was identified.

The existing seven-case browser check passed again with zero runtime errors or translation warnings, including English/phone layouts, direct anchors, keyboard FAQ, consultation modal and motion fallbacks. Full production build passed, nonce `78b67ffe`. This follow-up changes scoped page styles only; its build is verified locally and has not been deployed.

final result: passed

## Exact configuration icons and smaller fonts follow-up

The user requested the same four configuration icons as the selected design, then asked for another overall size reduction focused on typography. Current desktop values are 1160 px content maximum, 38 px hero title, 26 px section headings, 14 px body and 13 px table copy. Phone body copy is 14 px; header clearance, keyboard focus, animation behavior and 44 px action heights are retained.

Replaced the four approximate library SVGs with native-size image viewports of the exact selected artwork. `configuration-reference.png` is byte-for-byte identical to the selected 879 × 1790 reference (SHA-256 equality checked). The four 32 × 32 viewports preserve the thin CPU outline/pins, three-chip memory module, disk with circular detail, and hollow bandwidth bars. All four share one lazy-loaded/cacheable source; coordinates and source invariants are recorded beside the asset. No new illustration was generated or traced.

Latest combined visual evidence: `.tmp/cloud-guide-icons/reference-browser-icons.png`, with the reference and browser icons together at equal magnification. All four shapes and fine details match; pale gray crop edges show no visible seams. Current rendered section captures at 1440, 879 and 390 px are `.tmp/cloud-guide-icons/{width}-configuration.png`. These were checked for cropping, gray boxes and readable text. Earlier full-page comparisons above are retained as implementation history.

- `node .tmp/cloud-guide-icons-check.mjs`: passed at 1440/879/390 px; all four original image viewports loaded and remained 32 × 32 px; no overflow or browser errors. Computed desktop font sizes are 14/38/13 px for body/title/table.
- `node tests/cloudGuide.mjs http://127.0.0.1:5174`: all seven existing language/viewport/motion cases passed with no browser errors or translation warnings.
- Full production build passed, nonce `80d7c143`; the new reference artwork is emitted as `assets/png/Df0wHL6A-80d7c143.png` with its original bytes/dimensions.

final result: passed

---

# Cloud server product catalog QA — 2026-10-26

## Arco component adoption and focus treatment

### Homepage scope follow-up

Homepage shop now exposes ordinary products only: special parent types and parents with no ordinary children are excluded, mixed parents contain only ordinary series, and the first valid ordinary parent is selected. Filtered child metadata is cached per homepage instance; no domain/SSL/cart module is initialized there. The complete catalog keeps all original groups and special panels.

`verify-special.mjs` passed with new mixed/pure-special/legacy-empty-type homepage fixtures, ordinary product requests only, and full-page special-group deep links. `verify.mjs` passed in its standalone rerun, including backend pages of twelve and internal homepage scrolling. Production build passed (82f25b23); Vue compilation and translation checks passed. No business API or purchase contract changed.

final homepage scope result: passed

The user's subsequent request adopts the installed Arco Design Vue library for the catalog. Full-page category/cycle controls and search now use Arco Button/InputSearch. Domain selectors, text input, batch textarea, cart checkboxes and confirmation use Arco controls; SSL filters/table/configuration use RadioGroup/Table/InputNumber/Select. Shared headers/footers, shop cards, rich descriptions, backend paging and existing registration/settlement contracts retain their ownership.

The user explicitly rejected the large outer blue focus rectangles. Removed catalog offset outlines and Arco focus halo shadows; ordinary one-pixel field borders, subtle backgrounds and link underlines provide feedback. Real focused-input inspection returned `outlineStyle: none`, `boxShadow: none`, wrapper border `1px`. Evidence opened: `.tmp/goods-list-check/arco-focus-no-ring.png`, real mobile domain/product captures, and the updated ordinary desktop capture. The search field and action align at 44 px.

Verification: main catalog and Arco domain/SSL browser regressions both passed. The special check includes server quotes/cart failure recovery, Select/InputNumber/Table, modal Escape/focus restoration, and the absence of positive-size focus outlines/halo shadows. Desktop SSL filter options were additionally verified to remain on one row when space is available. Updated SSL desktop/mobile captures were opened and reviewed. Production build passed (5aef954b), translation checks passed (1163 keys per language / 1265 references), scoped strict audit passed with no findings. DESIGN.md lint has no errors and retains its existing missing-YAML warning. Current scope uses Arco Select/Listbox ownership and introduces no dependency.

final Arco result: passed

final result: passed

## Original domain and SSL branches restored

The user's original goodsList HTML and JavaScript were reopened and compared with the new full catalog. They define exactly three branches: ordinary (`normal` or empty type), domain (`domain`) and certificate (`ssl`). Domain and SSL no longer collapse to a link-only fallback. Their existing query, pricing, cart and settlement contracts are restored through separate Vue3 children, without importing the original Vue2 theme scripts or changing shared chrome.

Visual evidence opened and reviewed: `.tmp/goods-list-check/special-domain-desktop.png`, `special-domain-mobile.png`, `special-ssl-desktop.png`, `special-ssl-mobile.png`. The restored panels retain the selected catalog's pale surface, white borders, compact typography and blue controls; 390 px layouts contain fields and actions, with horizontal scrolling limited to the certificate table.

- `node src/views/goodsList/tests/verify-special.mjs`: passed. All backend requests, including cart writes and quote requests, were intercepted. Covers domain search/host context, server registration/renewal prices, WHOIS, single/batch add, year update/removal, original cart indexes, IME/clear, refresh failure locks and retry, SSL filters/configuration/identity, quote failure/retry, stale quote isolation, purchase data, English, special-only default groups and mobile containment.
- `node src/views/goodsList/tests/verify.mjs`: passed unchanged ordinary-card and homepage regression matrix, including 131 products and backend pagination.
- Translation checks passed: 1163 keys per language, 1257 references. Production build passed. Scoped strict audit using `src/views/goodsList/tests/premium-ui.json` passed with zero findings; existing unrelated repository findings remain outside this scope.
- Actual domain registration, certificate issuance and payment were not performed. The original theme continues to own domain information templates, real-name checks and settlement. Plugin ID is resolved only from trusted existing metadata, with fallback to the original selection page when unavailable. External activity-code selection scripts were not reimplemented; original default activity parameters and returned discount display are retained.

final result: passed

## Comparison target and scope

- Selected source: `C:/Users/49390/.codex/generated_images/01a17166-c603-7e81-bc00-8febf5ea5f36/exec-779562b8-cd97-44fb-8c7a-3902e2c2cbca.png`, the horizontal three-row filter and four-card design reattached by the user. The source is 1448 × 1086 px.
- Implementation: `http://127.0.0.1:5173/goodsList.html`, with page wrapper `src/views/goodsList/index.vue` and the canonical shared product component `src/components/index/shopList.vue`.
- User-requested reference exceptions: preserve the current shared site header and footer; do not add the mockup copyright strip; omit loaded-product counts; give the full-page product grid natural height with no internal scrollbar; load subsequent API pages when document scrolling reaches the list bottom.
- Desktop evidence: `.tmp/goods-list-check/desktop.png`, captured at 1440 × 700 CSS px, deviceScaleFactor 1, full-page. The isolated fixture intentionally excludes shared chrome and uses explicit API fixtures rather than the illustration's sample products. This is a structural visual comparison, not a claim of pixel identity or equivalent live inventory.
- Further evidence produced by the browser verification includes `rich-catalog.png`, `mobile.png`, `embedded-mobile.png`, `embedded-desktop.png` and `embedded-loading.png` under `.tmp/goods-list-check/`. These captures were regenerated by the final passing browser run. Real API desktop and mobile captures catalog-live-selected.png and catalog-mobile-top.png were also opened and reviewed.

## Visual review

The selected source and current desktop capture were opened and compared. The body retains the pale page surface, white bordered three-row filter panel, blue outline selection, right-aligned search, category overview and four-column product cards. Cards share the shop title band, compact description styling, price/daily-estimate area and full-width blue purchase action. The captured twelve products occupy three rows at their natural height; there is no clipped outer product viewport, grid scrollbar or loaded-product count. Empty descriptions use the existing fallback, and sold-out cards retain the same card structure with a disabled action.

Reference typography and product content remain adapted to the existing compact shop component and real API data, as explicitly requested. Annual and monthly prices can coexist, so cycle controls represent actual API cycles and include the existing all-cycles choice. Local price sorting acts on currently loaded products and is labeled accordingly. No new page-specific copyright or replacement shared chrome is introduced.

## Behavior and regression gate

`node src/views/goodsList/tests/verify.mjs` is the catalog gate. The updated checks cover:

- Real backend pages of twelve; page two only near the loading boundary; duplicate-scroll locking; retrying the same failed page; stale response isolation; all 131 fixture products reachable without duplicate IDs.
- Natural-height full-page cards at desktop and phone widths, four/one-column layouts, no loaded-count indicator, contained and usable mobile search.
- Two-level categories, URL state, keyboard selection, search entered during initialization, IME intermediate-input protection, committed Enter search without a duplicate debounce request, and clear restoring focus.
- Actual price/cycle display, zero discounted price, sold-out state, purchase links and common settings loaded before prices or checkout links.
- Shared sanitized HTML and JSON description themes, text entities, repeated labels, styles, hidden but functional inner-description scrolling and monthly daily estimates.
- Homepage shop regression: fixed 600/560 px internal scroll area, no window-scroll loading, first twelve products, append spinner and entry transition, no scrollbar arrows, series scroll reset, popover placement, reduced motion and English/mobile layouts.

Final verification completed:

- Full browser gate passed: IME, Enter, clear, twelve-item paging, 131 unique fixture products and homepage regressions.
- Desktop source and rendered captures compared; real API desktop and 390 px mobile captures reviewed. Mobile search containment measured directly with no document overflow.
- Production build passed (nonce bdd0b37e); translation checks passed with 1076 keys per language and 1150 references.
- Strict audit found only six pre-existing unrelated findings in guarantee/index.vue, company/index.vue and reset.css, with no catalog findings. Evidence: .tmp/goods-list-check/premium-catalog-final.json.
- Existing build warnings for DINCond-Bold.woff, mobile/mode_banner.png and polyfillModulePreload remain outside this change. No deployment performed.

Earlier BT and buying-guide results retain their separate scope.

final result: passed

## Homepage banner theme 2

- The screenshot from the live development page showed old copy markers, oversized type and three list items stretched across the banner. The first size check covered the outer element and missed the extra mobile inset in Theme 1.
- The updated development homepage at 1700 CSS px shows readable campaign text, compact left rows and the blue action above the original shortcut strip. The page uses the configured campaign media. At 390 px, the artwork begins below the site header and the horizontal campaign list reaches both edges. Tests check hidden scrollbar styling and automatic scrolling to the selected row. Evidence is in `.tmp/banner-check/homepage-desktop.png` and `.tmp/banner-check/homepage-mobile.png`.
- The second campaign was selected on the actual homepage at 1700 CSS px. The campaign list starts at the title's top edge, and the title-to-action group centers within the visible area. The lighter overlay leaves the right-hand artwork clear. The same campaign continues to fill the frame during a 1700 to 390 and back to 1700 px viewport resize. Evidence is in `.tmp/banner-check/homepage-second-campaign-hero.png` and `.tmp/banner-check/homepage-second-campaign-mobile.png`.
- `tests/banner.mjs` passed artwork and shortcut geometry checks at 1700, 1440, 1280, 390 and 320 px, including all three shortcut layouts, long copy, current CMS data, keyboard selection, playback and reduced motion. The production build passed.

final result: passed

## 首页商品主题 2

用户提供的「云服务器产品热销榜」截图用于对照卡片布局。保留浅蓝背景、前三名红标、红色月价和底部等宽操作区。卡片右上角复用项目现有的服务器插图。分类栏位于标题与商品之间，默认选中后台配置的第一个分类，手机端分类过多时可横向滑动。

沿用首页公共版心和标题样式。屏宽从 1200px 起每行 4 张，1024–1199px 每行 3 张，661–1023px 每行 2 张，660px 及以下每行 1 张。1440px 下版心宽 1280px，卡片宽 308px，高度随规格换行自适应，同排价格和操作区对齐。商品标题 16px，价格 19.2px。详情和购买按钮统一使用 `min-height: max(30px, 2.1rem)`，在 1440px 屏宽下实测约 33.6px，390px 屏宽下为 30px。

首页后台现有 CPU、内存、系统盘、数据盘、带宽、防御六个整数规格。空值和 0 视为未配置，全部未填时隐藏规格区。若接口另行提供 `specs` 数组，按其中的 `label` 和 `value` 顺序展示，保留显式零值。用本地模拟数据检查了 0 至 6 项规格、已有单位、8 项自定义列表和长文本。320px 下未出现横向溢出。

分类切换时下划线在 220ms 内收展，商品列表或空状态在 260ms 内上移 8px 并淡入。浏览器测试覆盖普通动效和减少动态效果两种设置。快速连续切换到另一分类、空分类再返回首个分类时，12 张商品卡片恢复，商品接口仍只请求一次。

`tests/home-shop-two.mjs` 通过 1920、1440、1200、1199、1024、1023、768、661、660、390、320px 共 11 档浏览器检查。用本地模拟数据验证了首个分类 12 件商品完整展示，切换到其他分类时序号从 TOP1 开始，进入空分类再切回时商品恢复，整个过程商品接口只请求一次。核对了选中态、布局尺寸、详情及购买链接。序号沿用分类内的接口返回顺序，接口未提供可核实的热度数值。主题 1 的分类和跳转通过了 `src/views/goodsList/tests/verify-special.mjs` 回归。

金额显示已核对。折扣字段为数字 `0`、字符串 `"0"` 或 `"0.00"` 时隐藏标签，实际价格为零仍显示 `¥0`。金额 `178.00` 和 `310.20` 分别显示为 `178` 和 `310.2`，`130` 和 `322.08` 保持原值。

桌面与手机截图分别保存在 `.tmp/home-shop-two/shop-1440.png` 和 `.tmp/home-shop-two/shop-390.png`。

final result: passed

## 2026-12-16 商品选购页主题 2

按用户提供的三张截图核对桌面分类、手机工具栏和全屏商品筛选。证据在 `.tmp/goods-list-sidebar/`。参照图为对话附件，以下为视觉和交互核对，未进行逐像素差分。

- 桌面使用 1700 × 850 CSS 像素、1.5 倍显示的 `wide.png`。扣除公共页头预留位置后，250px 白色侧栏、12px 内边距、45px 分类按钮、选中项的淡蓝底和双边线、18px 正文间隔与图一对应。商品公告、价格排序和商品内容继续由原页面提供。
- 手机使用 375 × 815 CSS 像素、1.36 倍显示的 `mobile.png` 和 `filter.png`。初稿分类间距偏大，第二组选项向下偏移约 7 个图像像素。收紧标题与按钮的间隔，调整按钮高度和选中背景后，分类标题、两列选项和右侧导航位置与图三相符。图标采用项目已有定位图和 Arco 搜索、筛选及箭头图标，线条与示意图有细节差异。
- `production-desktop.png`、`production-mobile.png`、`production-filter.png` 使用临时生产构建、模拟服务端模板取值和本地商品接口。公共页头、浮动工具和实际后台分类保持站点原样。手机上的两个同名系列都显示为“云服务器”，不再追加括号中的地区说明，见 `live-filter.png`。亮暗主题、导航选中与国旗均已检查。
- 使用延迟响应核对桌面分类展开、普通商品切换和手机域名、证书筛选。切换期间旧商品保留且无法点击，页面不显示加载文字或旋转图标。检查桌面箭头和手机导航选中的过渡及减少动态效果设置。
- 在 390 × 844 的手机视口中切换系列和重新点选当前系列，筛选关闭后首张卡片距吸顶筛选栏约 10px。对应截图为 `located-changed.png` 和 `located-same.png`。向下滚动时，搜索和筛选栏保持在页头下方，见 `live-sticky.png`。返回及 Escape 保留原位置，延迟返回的普通商品、域名和证书均在结果显示后定位。
- 在 320 至 1700px 的桌面和移动视口检查目录宽度，未发现新增横向溢出。长列表双向定位、收起、返回、Escape、切换视口、跨组选择、搜索及清空、专属域名入口和主题 1 回归通过。生产模板取值为 0 和 1 时，反向预览参数均未改变正式布局。未进行真实下单。

final result: passed
