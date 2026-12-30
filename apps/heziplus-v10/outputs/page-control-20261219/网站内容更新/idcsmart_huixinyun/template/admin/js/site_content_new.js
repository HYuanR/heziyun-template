window.HX_AREAS={"contacts":[{"key":"contacts","label":"联系方式"},{"key":"contactGroups","label":"客服分组"}],"siteFooter":[{"key":"siteFooter","label":"底部导航"},{"key":"footerContacts","label":"联系与二维码"},{"key":"footerServices","label":"服务优势"}],"solutionWebsite":[{"key":"homeSolutions","label":"首页推荐"},{"key":"solutionWebsite","label":"网站建设"},{"key":"solutionGamePlan","label":"游戏云"},{"key":"solutionMobile","label":"移动云"},{"key":"solutionFinance","label":"金融云"},{"key":"solutionEcommerce","label":"电商云"}],"agent":[{"key":"agent","label":"代理合作"},{"key":"cps","label":"推广合作"}],"domainIntro":[{"key":"domainIntro","label":"域名介绍"},{"key":"domainCatalog","label":"域名选购"}],"authCommon":[{"key":"authCommon","label":"通用帮助"},{"key":"authLogin","label":"登录"},{"key":"authRegist","label":"注册"},{"key":"authForget","label":"找回密码"},{"key":"authOauth","label":"账号关联"}]};
// 每页按 section.field 或 section.list.field 读取，通用字段名用于未单独指定的场景。
;(function (win) {
    'use strict'

    win.HX_PAGE_HELP = {
        authCommon: '这里设置共用帮助。默认宣传沿用全局设置的登录注册引导，各页可单独填写。',
        authLogin: '调整登录页宣传、扫码和密码帮助。可让访客自行选择记住登录方式，原登录开关仍生效。',
        authRegist: '说明注册步骤，给现有资料字段配示例。注册渠道、必填项和密码规则沿用系统设置。',
        authForget: '按短信和邮箱分别给出排查方法，补充人工申诉入口。原有验证和重置流程不变。',
        authOauth: '说明第三方账号为何需要关联，给补充资料配示例。绑定方式由原授权渠道决定。',
        domainIntro: '设置查询默认后缀和推荐卡。只能推荐当前可售后缀，价格以查询返回为准。',
        domainCatalog: '维护常用后缀组合、批量导入样例和实名帮助。注册费、续费与年限取实际报价。',
        contacts: '先录入可公开的号码、二维码或客服地址，再到页脚或侧边栏选用。资料变更只需改这里。',
        contactGroups: '把多个联系渠道归为一组，供侧边栏复用。再选一个全组无人值班时可用的渠道。',
        footerContacts: '从联系资料选择页脚渠道。需要两张二维码时，分别新增两个位置并绑定不同记录。',
        siteFooter: '先建分组，再在组内添加链接。拖动可调整显示顺序。',
        footerServices: '维护页脚的服务图标和说明，友情链接在原列表管理。',
        siteBrand: '为页头和页脚分别上传浅色与深色标识。未上传时沿用可用的原站标识。',
        siteSidebar: '从联系资料或客服组添加客服。原有浮窗图标和链接继续在下面的列表维护。',
        homePartners: '按顺序展示合作品牌，可按类型筛选。为不同主题分别准备清晰的企业标识。',
        homeAdvantages: '用图标、短文和标签说明服务优势。可为每项指定详情链接、展示终端和时间。',
        homeMap: '沿用原地图坐标和全局数字，为节点补充地区、推荐商品及负责团队，也可引用公司资质。',
        campaigns: '一次安排首页轮播、快捷入口和推广卡的活动内容。设置时间与优先级，到期自动恢复常驻内容。',
        hero: '分别维护常驻轮播与快捷入口。启用自定义后按本页列表展示，可单独隐藏任一块。',
        homeGoods: '修改首页推荐区的标题和副标题。商品和顺序在原列表管理。',
        homeCloud: '安排云市场左右两侧的应用。为每项选择分类、教程或演示，指定主要点击去向。',
        homeSolutions: '选择首页推荐行业并调整顺序、默认项。配图、摘要和卖点在对应行业页维护。',
        homeCard: '配置首页底部常驻推广卡。允许活动接管时，优先展示符合条件的首个活动。',
        company: '设置公司首屏、简介、企业数据、历程和资质。可分别替换各栏目并配置办公点与反馈入口。',
        solutionWebsite: '按建站需求说明架构、部署和准备步骤。首页推荐可单独填写摘要、配图和卖点。',
        solutionGamePlan: '按开服、扩容等场景介绍架构与资源。各场景可关联商品、教程和咨询渠道。',
        solutionMobile: '按应用阶段展示移动业务方案。用架构图和准备清单说明部署路径，也可调整首页推荐。',
        solutionFinance: '介绍金融业务的适用范围和架构，引用可公开的公司资质，并为场景选择咨询渠道。',
        solutionEcommerce: '按日常运营、活动高峰等场景配置方案。可关联主备商品、准备步骤和帮助文章。',
        guarantee: '分别设置售前、售中、售后和工单入口。按条款写明适用范围、申请条件和操作步骤。',
        productIntro: '先选已有产品介绍页，再按需替换功能、场景、评价、对比和入门步骤。各页独立设置。',
        agent: '列出开放代理的产品、合作条件与申请流程。可按产品预填合作意向并选择负责团队。',
        cps: '介绍推广方式、加入流程和规则，提供可复制的公开素材。实际结算仍由原推广系统处理。',
        cloudGuide: '按用途列出建议配置和适用地区。为不同场景关联商品与备选项，最终配置以选购页为准。',
        bt: '维护面板演示、功能和兼容系统。为各系统匹配安装说明、教程或可选商品。',
        document: '把常见操作整理为任务，按步骤关联现有文档或链接。可为不同任务指定求助渠道。',
        siteNotice: '设置官网页头预告的展示时段、维护窗口和影响范围。预告不会启用维护模式或阻止登录。',
    }

    const help = win.HX_FIELD_HELP = {
        // 展示、链接与公共字段
        enabled: '关闭后暂时停止展示，保留内容以便下次启用。',
        title: '填写访客能直接理解的名称，尽量在手机上一行读完。',
        description: '补充适用情况或下一步操作，避免重复标题。按纯文本填写。',
        intro: '首屏标题下的简短说明，先说明适用人群，再说明可以做什么。',
        subtitle: '在栏目标题下补充一句用途说明。留空时可能沿用主题原文。',
        button: '用简短动作说明点击结果，如“查看方案”。同时检查是否已有可用目标。',
        label: '告诉访客点击后将去哪里，如“查看准备清单”。',
        url: '可填以 / 开头的站内路径或完整的 https 链接，请确认访客无需后台权限即可访问。',
        image: '选择与本条内容对应的清晰图片。发布前检查小屏裁切和深色背景下的效果。',
        product: '从现有商品中选择，访客按商品入口继续选购。实际规格、售价与可售状态由商品系统决定。',
        category: '选择已有二级分类，访客可直接进入该分类浏览当前可售商品。',
        categoryParent: '随所选二级分类自动记录所属一级分类，用于打开正确的商品目录。',
        article: '选择已公开的文章，访客可从这里继续阅读。修改正文请到原文章管理页。',
        contacts: '从“联系资料”选用已核实的公开渠道。号码、二维码和班次统一在原记录维护。',
        helpUrl: '选择能解决当前问题的公开文档。请确认未登录的访客也能打开。',
        startAt: '按北京时间安排上线。留空可立即展示，仍需开启该条记录。',
        endAt: '到北京时间所选时刻自动停止展示。留空则不限定下线时间。',
        device: '决定本条内容在哪些屏幕显示。电脑和手机可分别配置不同图片或入口。',
        newTab: '开启后点击链接会新开窗口，访客可保留当前页面和浏览位置。',
        hidden: '开启后首页整块不显示，已填内容仍保留。关闭后还需原主题已开启该栏目。',
        custom: '沿用模板样式。添加清单后展示已启用的内容，清空或全部停用后隐藏。',
        items: '每行对应一个展示项。可调整顺序，暂时不用的条目可以关闭后保留。',
        banner: '替换页面顶部背景图。把主体放在文字以外的区域，并检查手机裁切效果。',
        mobileBanner: '手机窄屏优先采用这张图。留空沿用电脑首屏图片。',
        backup: '主商品不可用时尝试此商品。建议选用途、地区和规格相近的在售商品。',
        primaryLabel: '填写主操作的名称，如“申请合作”。请与目标页面的实际操作一致。',
        primaryUrl: '主按钮点击后前往的页面。填写公开地址，避免使用带登录凭证的临时链接。',
        primaryHidden: '仅收起主要操作入口，保留文字和地址，恢复时无需重填。',
        secondaryLabel: '为第二个入口说明另一种操作，如“咨询方案”或“查看文档”。',
        secondaryUrl: '填写第二个入口的去向，避免与主按钮提供相同操作。',
        secondaryHidden: '开启后仅隐藏第二个操作入口，主操作仍可独立使用。',
        advantagesTitle: '用于介绍优势的栏目标题。可直接点明客户最关心的收益。',
        advantages: '每条突出一个差异点，用具体使用场景或可核实的数据说明。',
        customFaq: '开启后展示本页问答。先添加有标题的问答再启用，空列表会收起该栏目。',
        faq: '一行对应一个问题。把最常被问到的排在前面，可关联详细文档。',
        steps: '按实际执行顺序逐条填写，每步只写一个动作，并给出对应教程或入口。',
        unit: '数值后的计量单位。若数值已含单位，此处可留空。',
        headline: '宣传区的主标题，突出一个服务或活动。不要填登录表单的字段名。',
        picture: '设置认证页宣传区配图，手机优先展示表单。请勿放入个人资料或登录二维码。',
        link: '与宣传按钮配对使用。可指向服务介绍或活动页，不能代替登录及授权入口。',
        display: '继承时沿用公共宣传。选“自定义”后填写本页内容，选“隐藏”仅保留表单和帮助。',
        helpLabel: '显示在表单下方的帮助链接名称。建议直接点明问题，如“如何找回账号”。',
        phoneHelp: '提示核对国家或地区区号、短信拦截和接收状态。不会改变重发间隔。',
        emailHelp: '建议说明如何核对邮箱、检查垃圾邮件及再次获取验证码。',
        rememberMethod: '开启后用户可主动选择记住登录方式。本机只保存成功使用的方式，不保存账号或密码。',
        qrHelp: '仅在原系统已开启微信扫码时显示。可说明扫码、确认及二维码失效后的操作。',
        passwordHelp: '在密码登录表单中提供输入或找回建议，不能在这里修改密码校验规则。',
        offers: '将宣传区设为自定义后生效。时间重叠时取排在前面的有效项，活动结束后恢复常驻宣传。',
        fieldHelp: '按原注册字段的完整名称匹配，添加用途或示例。不会新增字段或改变必填规则。',
        example: '写一个虚构的合规示例或说明资料用途，不要填真实客户信息。',
        missingCodeHelp: '在“收不到验证码”中先展示通用建议，再按当前手机或邮箱展示对应说明。',
        appealUrl: '为无法继续使用原手机或邮箱的用户提供官方申诉页面，建议选无须登录的入口。',
        providerHelp: '关联失败时显示。可说明如何允许弹窗、返回登录页并重新发起授权。',
        defaultSuffix: '访客首次打开查询框时预选的可售后缀。手动选择后以访客的决定为准。',
        recommendTitle: '域名查询框下方的推荐区标题，可以按品牌、用途或地区引导选择。',
        recommendDescription: '解释如何选后缀、查询价格。注册费与续费以实际查询为准。',
        uses: '为访客提供按用途直达分类的按钮。每个用途选择一个现有二级分类。',
        specs: '按展示顺序选择要比较的参数。留空时采用商品说明中已有的结构化参数。',
        register: '解释首次注册的时限、要求或优惠条件。实际价格由查询结果提供。',
        renew: '提醒访客核对续费年限及费用，尤其是首年有促销的后缀。',
        identity: '选择域名实名认证准备材料和办理步骤的公开说明。',
        template: '选择介绍域名持有人信息模板的文章，说明如何新建、审核和使用。',
        use: '说明适合的业务和域名类型，如“仅一个网站域名”。最终覆盖范围以签发规则为准。',
        parameters: '解释配置项的用途和参考值。这里只显示建议，不会替访客修改规格或价格。',
        alternative: '失效商品下展示“查看替代商品”。只跳转到所选分类，不自动换货或复制原配置。',
        alternativeParent: '随替代分类自动记录一级分类，确保访客进入正确的商品目录。',
        preparation: '说明开通前需要谁完成哪些准备，例如实名或域名解析。请勿要求用户在这里填写密码。',
        department: '填写负责团队，如“企业业务部”，便于访客选对联系人。',
        extension: '仅电话渠道使用。填写纯数字分机号，支持分机的设备会随主号码一起拨出。',
        avatar: '用于识别渠道或客服人员的小图，建议使用方形图。二维码请上传到独立二维码字段。',
        notes: '补充受理范围或联系前要准备的资料。工作时间请在下方设置班次。',
        hours: '午休前后分别添加班次。指定日期优先于常规排班，结束早于开始表示跨午夜。',
        days: '选择重复值班的星期范围。节假日或临时加班请选“指定日期”。',
        closed: '为节假日选择指定日期后开启，可标记当天休息，无需填写起止时间。',
        from: '按本渠道时区填写开始接待的时间。一天有多段服务时，每段单列。',
        to: '下班早于上班时间时自动跨到次日。起止相同的班次不会生效。',
        members: '从联系资料中勾选多个渠道。有排班时优先展示正在服务的渠道。',
        caption: '简要说明品牌或服务范围。常变的电话、微信号请通过下方渠道引用。',
        placements: '按页脚显示顺序逐条选渠道。两张独立的二维码需添加两个位置，各选一条资料。',
        contact: '绑定一条已开启的公开资料。以后换号码或二维码只需改原资料。',
        fallback: '所选渠道停用或过期时尝试此渠道。正常休息时的转接请在联系资料里设置。',
        head: '跟随所选头部链接的目标，修改头部后自动同步。需要独立地址时请先清除此选择。',
        customFriends: '开启后只展示下面已启用且未到期的友链，服务优势单独控制。',
        friends: '按合作方逐条添加公开网站。结束合作时关闭该条或设置截止时间。',
        hot: '给这个菜单项加推荐标记，显示方式随主题变化，排序仍按列表顺序。',
        categories: '将同一菜单里的链接按用途分组。没有有效三级链接的分组不会显示。',
        style: '选择该分组的子菜单排版，链接较多时可切换样式并检查电脑端预览。',
        tips: '用一行话说明点击后的用途，帮助访客区分名称相近的入口。',
        header: '页头常规标识。建议使用透明底横向图片，留空沿用原站点标识。',
        headerDark: '深色模式优先采用这张标识，建议用浅色字样。留空尝试常规页头标识。',
        footer: '单独为页脚背景选用清晰的品牌图。留空时继续使用原页脚标识。',
        footerDark: '深色页脚优先使用。未设置则尝试常规页脚图，注意与底色保持对比。',
        legacyId: '仅“保留原浮窗内容”使用。填原记录编号，资料仍在原浮窗维护。',
        path: '可以选择单页，也可用“所有产品介绍”一次匹配多张产品详情介绍页。',
        filters: '至少录入两种不同的合作类型后，访客可在首页按类型切换。',
        showNames: '开启后在标识下显示企业名，适合只有图形或英文缩写的标识。',
        darkImage: '深色主题优先采用这张图。可换用浅色文字或图标，避免与深色背景混在一起。',
        hideSubtitle: '开启可完全隐藏副标题，适合不希望留空后恢复主题默认文字的情况。',
        tags: '一条标签写一个特点，如“多可用区”。建议只保留能帮助访客选择的重点。',
        buttonLabel: '地图介绍旁的按钮文字，建议说明下一步，如“查看可用地区”。',
        buttonUrl: '设置地图总体介绍按钮的目标。各地区商品入口请在相应节点配置。',
        buttonHidden: '关闭介绍区的跳转入口，节点详情和地区筛选仍可独立展示。',
        customNodes: '开启后按下方记录关联已有地图点位，并按填写的销售地区生成筛选项。',
        nodes: '选择原地图已存在的节点，再补充展示名称、业务建议和负责团队。坐标仍在原地图维护。',
        node: '绑定已有点位，沿用其坐标。移动节点位置需回到原地图设置。',
        details: '在标题下说明适用对象和活动条件。重要限制建议在详情页完整列出。',
        priority: '数字越大越靠前。同值按列表顺序，底部推广卡只采用排在最前的有效活动。',
        small: '轮播标题前的短标签，建议用“限时”等短词，最多展示前六个字。',
        img: '电脑端展示的主画面。支持视频的区域可上传视频，并在下方准备手机替代图。',
        mobile: '手机屏幕优先显示这张图。留空沿用电脑画面，建议检查窄屏下主体是否完整。',
        poster: '视频开始播放前使用的静态封面。使用普通图片时无需填写。',
        focus: '图片被裁切时，优先保留左侧、中央或右侧的主体。建议按当前主题预览。',
        extraButton: '给次要操作设置简短名称，如“查看规则”。需同时填写次按钮链接。',
        extraUrl: '次按钮可跳到另一篇文档或页面。与主按钮分开设置，缺少文案或地址时不显示。',
        quickTitle: '用于较窄的快捷入口，建议用四到八个字。留空沿用活动标题。',
        icon: '快捷入口旁的小图。建议用简洁的方形图标，避免直接缩小整张活动海报。',
        card: '让活动参与首页底部推广卡的选择。仅首个有效活动生效，常驻卡可设置忽略活动。',
        cardTitle: '单独定制底部推广卡的标题。留空时使用本活动的主标题。',
        cardImage: '替换活动在推广卡使用的背景。留空可沿用活动主图，手机替代图优先。',
        cardButton: '单独设置底部推广卡的按钮文字。未填时优先沿用活动按钮。',
        hideBanner: '收起整个首页轮播，包括活动轮播。快捷入口仍可单独保留。',
        customBanners: '开启后常驻轮播改用下面的列表。活动仍会优先插入，关闭此项恢复原轮播。',
        banners: '按展示顺序安排常驻内容，可限制日期和终端。临时跨位置活动在“共用活动”中维护。',
        hideQuick: '收起首页全部快捷入口，包含活动入口。轮播展示不受影响。',
        customQuick: '用下方清单替换原快捷方块。共用活动启用的快捷入口仍排在前面。',
        badge: '显示在卡片角落的短标识，如“入门”。请避免填写未经核实的折扣。',
        plan: '用短句说明套餐特点，勿写会过期的手工价格。切换备用商品后此说明不再显示。',
        activity: '仅在所选活动有效且符合访客终端时展示本条推荐。清空后不再受该活动限制。',
        name: '显示在应用图标旁，建议写产品通用名或常用简称。',
        position: '右侧展示应用图标和名称，左侧用于重点推荐。各区域内按列表顺序排列。',
        environment: '写明适用环境，如系统版本或运行依赖，避免访客选错。',
        tutorial: '填写该应用的公开安装或使用指南，可作为应用的首选点击目标。',
        demo: '填写访客可打开的演示环境地址，不要嵌入管理密码或临时令牌。',
        primary: '点击应用名称时优先去此处。其余有效链接保留为次要入口，主操作缺失时选可用项。',
        industry: '选择对应的行业详情页。若该行业设置了“在首页隐藏”，这里也不会显示。',
        first: '进入首页时优先展开此行业。多项开启时取第一项，未选则展开首个可见行业。',
        skipCampaign: '开启后推广卡始终使用本页常驻内容，即使有活动也不替换。其他活动位置不受影响。',
        showTips: '开启后在推广卡标题下显示说明，活动说明及原模板已有说明也受此项控制。',
        align: '调整推广卡文字和按钮的位置。背景图主体在左侧时可将内容放到右侧。',
        titleMode: '可沿用原站点标题、读取公司基本信息，或使用下方自填标题。只影响公司介绍首屏。',
        profile: '介绍公司的主营业务、服务对象和覆盖范围。留空继续使用公司基本信息里的简介。',
        customStats: '启用后按下方项目展示企业数字。可同时使用手动指标和全局实时维护的统计。',
        stats: '一项对应一个数字和名称。为容易变化的数据注明统计口径或更新时间。',
        note: '说明统计范围或截至日期，如“截至 2026 年 6 月”，避免不同口径混用。',
        customCulture: '用下方内容替换原企业文化卡片。清空后启用可收起这组卡片。',
        cultureTitle: '为企业文化板块命名，建议点明体现的团队价值或服务理念。',
        cultureIntro: '补充本组文化卡片的共同主题，可用一句真实的服务理念。',
        culture: '每张卡写一种做法或价值观，可配图并链接到相关案例。',
        customTimeline: '开启后采用自定义大事记。原发展历程仍保留，关闭此项即可恢复。',
        timeline: '按希望展示的先后顺序录入重要事件，每项可关联一篇公开报道。',
        issuer: '按证书原文填写颁发单位，便于访客核验资质来源。',
        hideFeedback: '开启后隐藏公司介绍中的反馈表单。联系渠道和办公点仍可展示。',
        feedbackTitle: '用于反馈表单上方。原系统需已配置可用的反馈类型，表单才会出现。',
        feedbackIntro: '在联系区域说明受理范围、工作时间或建议联系渠道，避免承诺无法保证的响应时长。',
        feedbackLabel: '填写提交动作，如“发送反馈”。仅改变按钮文字，不改变反馈提交方式。',
        offices: '按访客需要安排办公点顺序。可分别填写地址、地图及当地联系人。',
        stat1: '为第一项全局统计改显示名称，通常是覆盖国家和地区。数值在原全局统计维护。',
        stat2: '为第二项全局统计改显示名称，通常是区域数量。这里不录入数字。',
        stat3: '为第三项全局统计改显示名称，通常是 CDN 节点。留空沿用原名称。',
        stat4: '为第四项全局统计改显示名称，通常是可用区数量。数值跟随全局设置。',
        advantagesSubtitle: '简要说明这组优势如何回应行业需求，具体能力分别写入下方条目。',
        customAdvantages: '开启后以本页优势列表替换当前行业的原有内容，其他行业不受影响。',
        architectureTitle: '架构介绍板块的一级标题，可点明部署方式或业务目标。',
        architectureSubtitle: '用一句话说明下方架构适合什么业务规模或运行环境。',
        diagram: '上传能看清模块和连接关系的架构图。请先移除内部地址、密钥和客户信息。',
        architectureDescTitle: '显示在架构图旁，引导访客从关键模块开始读图。',
        architectureDesc: '按请求经过的顺序说明各模块职责，标明哪些组件按需选配。',
        customPoints: '开启后只使用下方架构亮点，架构图和旁边的说明仍独立保留。',
        points: '每行写一个架构特点，如“多可用区部署”，按重要程度排列。',
        painPointsTitle: '问题与解决方式板块的标题，可用客户经常提出的问题来命名。',
        painPointsSubtitle: '交代问题发生的业务背景，具体处理办法写在下方各条说明中。',
        customPain: '开启后用下方问题清单替换当前行业的原内容。关闭可恢复原方案。',
        pain: '每行用标题写一个实际问题，说明里给出对应方法，可链接处理文档。',
        scenarioTitle: '为场景选择区命名，如“按业务阶段选择方案”。',
        scenarios: '每条场景分别设置适用条件、商品、联系人及准备清单，便于访客按需切换。',
        region: '标明方案适用的地区、业务规模或发展阶段，帮助访客先判断是否适合。',
        certs: '引用公司介绍中已公开的证书。请核对证书与本行业场景的适用范围。',
        homeHidden: '只从首页行业推荐中移除此行业，已有行业详情页仍可访问。',
        homeTitle: '用作首页行业详情标题。首页未另填导航短标题时，切换按钮也会沿用。',
        homeText: '显示在首页行业推荐中的精简摘要。留空优先使用行业页首屏介绍。',
        homeImage: '替换首页行业推荐的配图。建议使用横向画面，主体置于中间便于屏幕框裁切。',
        homeButton: '调整首页进入本行业详情页的按钮文字。访问目标仍为该行业页面。',
        homePoints: '每项由名称和数值或短语组成。未设置有效项目时沿用主题原有卖点。',
        preContacts: '选择负责产品咨询、报价和选型的渠道。选中渠道后优先展示联系方式。',
        preUrl: '未选售前渠道时使用，可指向选型指南或公开的售前咨询入口。',
        duringContacts: '选择处理下单、交付和开通进度的团队，方便用户在购买过程中求助。',
        duringUrl: '未选售中渠道时使用，建议链接到开通、交付或订单相关说明。',
        afterContacts: '选择负责故障排查、技术支持和售后问题的渠道。',
        afterUrl: '未选售后渠道时使用，可跳到服务支持页或故障处理指南。',
        ticketContacts: '需要协助用户提交工单时选择负责渠道，具体工单仍由原系统处理。',
        ticketUrl: '未选工单渠道时使用，可指向原工单入口或提交说明。',
        customTerms: '用下方条款替换原备案、赔偿和退款说明。不会改变原系统受理或支付规则。',
        terms: '每条保障单独填写适用范围、条件及办理方式，并附上可核对的完整条款。',
        procedure: '按办理顺序写明要准备的材料、提交入口和后续查询方式。',
        file: '选中已存在的介绍页标识后，以下内容只作用于该页。这里不会创建商品或新网址。',
        secondaryConsult: '开启后点击副按钮打开原咨询表单，并带入当前产品名，副按钮地址不再使用。',
        customFeatures: '用下方功能组替换本页原有功能展示，不改变实际商品配置。',
        item: '每条对应组内一项功能。填写名称、功能说明，按需上传图标。',
        customScenes: '让本页采用独立的应用场景列表，不会影响其他产品介绍页。',
        scenes: '按用户用途介绍场景，可同时给出关联商品及帮助文章。',
        customReviews: '开启后仅展示下面已启用且在展示期内的公开评价。',
        reviews: '只录入已获展示许可的评价，去除个人信息。授权有期限时可设置自动下线。',
        customComparison: '用自填对比项目替换原对比区。展示值仅作说明，不参与商品报价。',
        comparison: '每行对比一项指标。两侧使用相同单位和口径，缺少可靠依据时请勿填写。',
        other: '填写对比方案在同一条件下的取值。应与右侧本产品使用同一单位。',
        my: '填写当前产品对应指标的真实取值，标明适用套餐或限制条件。',
        customSteps: '用下方入门步骤替换原引导。先按实际操作顺序排列，再逐步核对链接。',
        customproducts: '用自选的合作产品替换原列表，只调整介绍内容，不会开放代理权限。',
        productsTitle: '在可合作的产品清单上方显示，建议注明适合的合作对象。',
        intent: '用户点击咨询时预填此内容。留空使用产品标题，提交前仍由用户确认。',
        customadvantages: '开启后按下方清单介绍合作优势，关闭可恢复原有优势内容。',
        customsteps: '采用下方步骤替换原流程，前台按列表顺序编号。实际申请与审核仍走原流程。',
        stepsTitle: '用标题说明下面的步骤将完成哪项操作，如“如何加入推广”。',
        customsupport: '用自定义支持内容替换默认列表，可为不同服务分别指定联系渠道。',
        supportTitle: '概括合作期间能获得的帮助，如“代理培训与技术支持”。',
        support: '每项写明可以获得的服务、使用条件或申请方式，并按需绑定负责人。',
        customconditions: '开启后使用自定义申请条件，具体合作资格仍以原审核规则为准。',
        conditionsTitle: '提示申请前需要核对的要求，如“谁可以申请代理”。',
        custommethods: '使用下面填写的推广渠道和操作说明，原推广链接生成规则保持不变。',
        methodsTitle: '给推广渠道列表命名，可说明这些方式适合的合作人群。',
        methods: '按渠道分别说明适用场合和合规要求，可链接到对应使用教程。',
        customsale: '以本页自填的代销优势替换原有展示，不改变佣金或结算规则。',
        saleTitle: '用于代销优势栏目，可点明服务范围或支持内容。',
        sale: '每项介绍合作方可获得的一项实际支持，可附上具体条件和说明链接。',
        customrules: '开启后按自定义规则清单展示公开说明。佣金计算和资格判断仍由原业务系统执行。',
        rulesTitle: '为规则区命名，建议说明涉及推广资格、奖励还是结算。',
        rules: '每条规则可设置展示时段并关联正式说明。变更规则时请同步核对原业务设置。',
        customColumns: '开启后按下方场景生成配置对照。这里只提供建议，不会锁定访客的选购参数。',
        columns: '每项对应一种业务用途，分别填写建议规格，可关联在售商品和备选商品。',
        cpu: '填写建议的处理器规格并带单位，如“2 核”。注明是否要求特定处理器类型。',
        memory: '注明容量和单位，如“4 GB”，有并发要求时可在配置建议中补充条件。',
        disk: '区分系统盘和数据盘，标明容量、单位及必要的存储类型。',
        bandwidth: '写明带宽大小、单位和计费前提，区分固定带宽和流量计费。',
        advice: '说明选用该规格的前提、何时需要扩容及哪些项目可按需调整。',
        customregions: '用下面的地区建议替换原地区说明。实际可购买地区由商品配置决定。',
        regionsTitle: '用于地区建议区及对应的页面导航，可按业务覆盖范围命名。',
        regions: '每项说明目标用户所在地区、线路或适用情况，并可关联对应商品。',
        demoLabel: '写明将打开演示环境，避免与安装或购买入口混淆。',
        demoUrl: '使用可公开访问的演示地址。请勿填写生产管理面板、密码或带令牌的登录地址。',
        demoHidden: '暂时关闭演示入口，适合演示环境维护期间使用，原地址可保留。',
        customfeatures: '使用下方清单介绍面板功能。关闭后恢复主题原有功能内容。',
        featuresTitle: '面板功能区显示的标题，可概括主要的运维任务。',
        customsystems: '开启后只展示所选系统。按原安装说明匹配系统，避免推荐不支持的版本。',
        systemsTitle: '该标题显示在操作系统列表上方，建议提醒访客先核对兼容版本。',
        systems: '每条设置一个系统、支持版本和对应安装说明。没有匹配说明时可只提供教程。',
        version: '填写已确认支持的系统版本或范围，避免只写“最新版”。',
        tab: '选择对应的现有安装说明。选“其他”时只提供教程，请另行关联文档。',
        archivePinned: '只在当前列表页已加载的文章中调整优先顺序。不会跨页调入其他文章。',
        hideSharing: '整体隐藏文章分享区。若只想关闭某个渠道，请保留此区并使用单独开关。',
        helpTitle: '用于正文后的服务入口，可点明访客可以咨询哪些问题。',
        hideWechat: '仅收起微信分享入口，其他分享方式仍按各自设置展示。',
        hideQQ: '仅收起 QQ 分享入口。整体分享区已隐藏时，此项不会单独显示。',
        listTitle: '显示在文档清单上方，只改栏目名称，不调整原目录分类或文章顺序。',
        tasks: '把常见问题整理成可依次完成的任务，关联已有教程，再按需指定答疑渠道。',
        maintenanceStart: '这里是访客看到的实际维护开始时间，请按所选公开时区填写。',
        maintenanceEnd: '填写预计恢复服务的当地时间。若计划延期，请同时检查预告下线时间。',
        impact: '说明涉及的地区、服务和用户，也可注明哪些业务不受影响。',
        statusUrl: '填写展示实时服务状态或恢复进度的公开页面，方便访客自行核对。',
        persistent: '开启后访客不能收起这条预告。默认可关闭，本次浏览不再提示，内容更新后重新展示。',
        value: '填写与左侧名称对应的数值或短语，建议标明必要单位并保持简短。',
        purpose: '写清使用目的与适用人群，帮助访客判断是否需要进一步了解。',
        placeholder: '输入框为空时显示的示例文字，实际查询仍由访客输入。',
        empty: '数据为空时给出可继续操作的建议，例如换一个关键词或查看帮助。',
        sample: '填写一个可直接参照的示例，不要使用真实客户资料。',
        suffix: '选择域名系统当前提供的后缀。停售的后缀不会继续作为可用推荐。',
        group: '绑定已有分组，按组统一管理。新建分组后再选择对应条目。',
        reason: '举出一个适用场景，帮助访客理解推荐原因。',
        tag: '用于卡片角落的短标签，建议两到四个字。',
        materials: '列出可公开的材料或说明，不要填写个人凭据和客户隐私。',
        emptyLabel: '没有可展示内容时，告诉访客还可以去哪里。',
        emptyUrl: '空状态引导按钮的目标，建议选择仍有可用内容的页面。',
        kind: '先选择操作类型，再填写与该类型对应的资料。',
        zone: '选择这些时间使用的时区，避免不同地区的访客误解时间。',
        date: '按这里的日期显示或安排事项，填写时请先核对年份和月份。',
        heading: '显示在本组内容上方，建议使用能概括本组用途的短标题。',
        groups: '先创建分组，再将链接加入对应分组。没有可用子项的分组会收起。',
        links: '每条链接填写一个目标，按常用程度安排顺序并核对可访问性。',
        parent: '选择此项所属的上级栏目，调整归属前请先检查上级是否启用。',
        scope: '说明本项适用的范围，避免访客在不相关的场景中看到或误用。',
        pages: '按页面逐条选择适用对象，请避免重复选择同一页面。',
        limit: '限制一次显示的文章数量。实际文章较少时按可用数量展示。',
        customCertificates: '切换证书展示来源。请先确认所选资质处于可公开展示的有效期。',
        certificates: '只选择可以公开的有效证书，过期或撤销时请同步调整展示。',
        quick: '设置访客可直达的常用页面。分配好跳转目标后再检查不同终端的显示。',
        source: '选择内容或数值的来源。使用已有数据时，请在原管理入口维护。',
        conditions: '列出需要满足的条件及例外情形，避免访客重复咨询。',
        features: '将功能拆成简短条目，优先说明访客能完成的实际操作。',
        products: '从当前提供的产品中选择适用项目，前台购买信息仍以真实商品为准。',

        // 登录与注册
        'authCommon.display': '决定四个认证页共同使用的宣传内容。保留原设置、自定义或全部隐藏，各页可单独覆盖。',
        'authRegist.intro': '在注册表单上方说明注册后需完成的步骤，如邮箱验证或补充企业资料。',
        'authOauth.intro': '说明为何需要绑定已有账号、会使用哪些信息，避免承诺一定创建新账号。',
        'authForget.phoneHelp': '仅在选择手机找回时显示。说明号码停用、换号或收不到短信时的替代办法。',
        'authForget.emailHelp': '仅在选择邮箱找回时显示。说明邮箱停用、失去访问权限时如何求助。',
        'authRegist.fieldHelp': '给注册页已有字段补充填写提示，按字段名称匹配。留空沿用系统原说明。',
        'authRegist.fieldHelp.title': '照抄原注册资料的字段名，包括空格和标点。名称不一致时不会出现示例。',
        'authOauth.fieldHelp.title': '填写授权渠道实际要求的补充资料名称，只有渠道返回同名字段时才会显示。',
        'authLogin.helpUrl': '选择未登录访客可访问的登录帮助。留空时使用默认帮助文章。',
        'authRegist.helpUrl': '建议选择注册常见问题。留空时使用默认帮助文章。',
        'authForget.helpUrl': '可关联找回密码的操作说明。人工申诉入口在下方单独设置。',
        'authOauth.helpUrl': '可关联授权和解绑规则。请使用公开文档，不要填写临时授权回调地址。',
        'authLogin.offers.headline': '活动有效期间临时替换登录页宣传标题。不要填写密码输入要求或服务协议。',
        'authRegist.offers.headline': '活动有效期间临时替换注册页宣传标题。优惠条件请在活动说明中写清楚。',

        // 域名介绍与选购
        'domainIntro.placeholder': '给出不含后缀的名称示例，如 example。后缀在右侧单独选择。',
        'domainIntro.items': '推荐卡只显示实际可售的后缀。停用一张卡不会移除查询下拉框中的后缀。',
        'domainIntro.items.suffix': '点击推荐卡时自动选中该后缀。已填写名称则直接查询，否则聚焦输入框。',
        'domainIntro.items.reason': '用一句话说明适合哪类网站，如“适合面向海外的品牌站”。',
        'domainIntro.items.tag': '卡片角标空间有限，建议填写“热门”等两三个字的短标签。',
        'domainIntro.empty': '当前没有可查询的后缀时显示，可说明何时恢复或建议查看帮助。',
        'domainIntro.helpUrl': '无后缀可选时显示的求助链接，宜选域名购买或服务状态说明。',
        'domainCatalog.sample': '在批量查询处展示纯文本样例，每行一个带后缀的完整域名，避免使用客户域名。',
        'domainCatalog.items': '为各后缀指定专属说明和帮助文章，也可把多个现售后缀编成一组。',
        'domainCatalog.items.suffix': '只在查询框选中此后缀时展示对应说明。应选择当前目录可查询的后缀。',
        'domainCatalog.items.group': '同名后缀合并为一个批量操作按钮。点击后将输入的名称与组内后缀组合。',

        // 网站管理
        'contacts.items': '每条记录维护一个公开渠道。导入旧资料后先核对号码、链接和二维码，再逐条开启。',
        'contacts.items.title': '说明此渠道的用途，如“售前微信”或“技术支持”。页脚可单独修改显示名。',
        'contacts.items.kind': '电话和邮箱可直接联系，微信和服务群适合配二维码，在线客服和服务链接请填地址。',
        'contacts.items.value': '按类型填写可复制的号码、账号或邮箱。电话建议带区号，分机在下一项单独填写。',
        'contacts.items.image': '上传该渠道专用的可扫码图片。为两个账号各建一条记录，避免把两张码拼在一起。',
        'contacts.items.url': '在线客服或服务链接应指向访客可直接打开的页面，避免使用后台管理地址。',
        'contacts.items.endAt': '适合有期限的群二维码。过期后不再公开展示，换码时请同步调整时间。',
        'contacts.items.zone': '按客服所在地计算值班状态。未设置班次时，不展示值班状态。',
        'contacts.items.hours.date': '仅“指定日期”生效。当日按这里设置的班次执行，不再套用常规班次。',
        'contacts.items.backup': '休息时优先显示备用渠道。建议选不同班次的人员或留言入口，避免互相转接。',
        'contactGroups.items': '按服务场景建立客服组，如“售前咨询”。同一联系资料可被多组复用。',
        'contactGroups.items.title': '便于侧边栏选用的组名，建议写清业务范围或服务地区。',
        'contactGroups.items.backup': '组内无人值班时使用该联系渠道，建议选择全天可用的留言页或工单入口。',
        'footerContacts.heading': '显示在页脚联系方式上方，可用“联系我们”或“扫码咨询”。',
        'footerContacts.placements.title': '只改变这个位置的名称，不修改原联系人。留空可沿用渠道名称。',
        'siteFooter.groups': '一个分组对应页脚一栏，手机端可展开。没有可用链接的分组自动收起。',
        'siteFooter.links': '先选所属分组，再指定头部链接或独立地址。可为手机和电脑分别安排顺序。',
        'siteFooter.links.group': '选择链接出现的页脚栏目。分组关闭或终端不匹配时，组内链接也不显示。',
        'siteFooter.links.url': '未绑定头部链接时使用。只改这里不会影响头部导航。',
        'footerServices.custom': '开启后用下方服务优势替换主题原内容，不影响友情链接。',
        'footerServices.items': '每项用图标和一句话说明一项服务，可链接到保障范围或申请步骤。',
        'footerServices.items.url': '建议直接跳转对应的服务条款，让访客能核对使用条件。',
        'siteSidebar.items': '每行追加一个客服图标。关闭只隐藏这条客服，原有浮窗保持不变。',
        'siteSidebar.items.kind': '直接选联系方式，或选择已维护好成员与排班的客服组。',
        'siteSidebar.items.group': '选择一个已启用的客服组。组员或备用渠道变化时，此入口会跟随更新。',
        'siteNotice.enabled': '开启后仅在官网页头展示预告。不会启动系统维护、阻止登录或影响会员中心。',
        'siteNotice.title': '建议把地区和变更事项写在一起，例如“华东节点网络维护”。留空使用默认标题。',
        'siteNotice.startAt': '按北京时间设置预告开始展示的时刻，建议早于实际维护开始。留空立即展示。',
        'siteNotice.endAt': '按北京时间自动撤下预告，建议覆盖预计恢复时刻。不会改变实际维护计划。',
        'siteNotice.zone': '公开维护时间按所选时区原样显示，不自动换算。预告上下线仍以北京时间为准。',
        'siteNotice.description': '告诉访客维护前后该做什么，如提前保存操作、何时重试或如何求助。',
        'siteNotice.url': '访客点击后可查看完整维护公告。建议关联无需登录即可阅读的公开页面。',

        // 首页运营
        'homePartners.items': '每个合作方单独一行。根据授权时间设置展示期限，标识变化只需替换该条图片。',
        'homePartners.items.title': '填写对外使用的企业名称。开启“标识下显示企业名称”后会随图展示。',
        'homePartners.items.category': '填写统一的合作类型。同一类型请保持写法一致，避免出现重复筛选项。',
        'homeAdvantages.items': '每张卡突出一项服务能力。可用短标签标注服务范围，并关联可核实的详细说明。',
        'homeAdvantages.items.tags.title': '使用简短词组，避免重复优势标题或放入整句宣传语。',
        'homeMap.heading': '地图旁介绍内容的标题，与整个基础设施板块标题分开设置。',
        'homeMap.intro': '说明节点覆盖和选区建议。具体地区的业务说明请填到各节点。',
        'homeMap.nodes.title': '只改访客看到的名称。留空沿用原点位名称，不影响经纬度。',
        'homeMap.nodes.region': '相同地区名称归到一个筛选项，多个节点可共用同一地区。',
        'homeMap.customCertificates': '开启后地图下方改用公司介绍中选定的公开资质，原认证图标仍保留。',
        'homeMap.certificates': '从公司介绍的公开证书中选用。证书图片或有效期变更时统一修改原记录。',
        'campaigns.items': '同一活动可同时用于轮播、快捷入口和底部推广卡。先选投放位置，再设置起止时间和优先级。',
        'campaigns.items.title': '作为活动主标题。快捷入口或推广卡未单独命名时也会沿用此标题。',
        'campaigns.items.product': '选择后活动主按钮、快捷入口和推广卡优先进入该商品配置页。',
        'campaigns.items.url': '未关联商品时使用的活动去向。快捷入口和推广卡需要有效的商品或链接。',
        'campaigns.items.banner': '同时选中轮播展示并提供电脑或手机适用的图片，活动才会插入轮播前面。',
        'campaigns.items.quick': '将活动插到常驻快捷入口之前。需提供目标链接或商品，第二种样式最多展示五个入口。',
        'hero.banners.product': '指定后主按钮进入该商品配置页，优先于下方主链接。次按钮仍可跳到其他页面。',
        'hero.quick': '每条设置一个常用入口。第二种样式只显示当前终端前五项，活动优先占位。',
        'hero.quick.img': '为入口选简洁图标。手机端显示较小，不建议在图里放说明文字。',
        'hero.quick.product': '选择后点击入口直接去商品配置页。若要去教程或其他页面，请清空商品并填写地址。',
        'hero.quick.button': '用于带按钮的快捷方块样式。其他样式仍可点击整个方块。',
        'homeGoods.items': '可混排在售商品和纯介绍卡。无可用主备商品时隐藏该推荐，购买价格以目录为准。',
        'homeGoods.items.kind': '“关联在售商品”读取公开商品和报价。“只展示介绍”使用自填标题与链接，不显示交易价格。',
        'homeGoods.items.product': '从公开目录选商品。停售、隐藏或未查到时尝试备用商品，不会展示手写售价。',
        'homeGoods.items.backup': '主商品不可用时展示备用商品名称和实际报价，不沿用原套餐说明、推荐语或角标。',
        'homeGoods.items.title': '商品卡留空时使用商品名称。纯介绍卡须有标题才展示。',
        'homeGoods.items.reason': '写明这款方案解决的具体问题，帮助访客判断是否适合自己。',
        'homeGoods.items.url': '仅纯介绍卡使用。关联在售商品时，按钮自动采用原商品选购入口。',
        'homeCloud.intro': '显示在云市场左侧的总说明，可概括应用用途或部署前提。',
        'homeCloud.items': '每条对应一个应用。可同时提供购买分类、教程和演示，再选最常用的主操作。',
        'homeCloud.items.img': '应用入口使用的小图标。建议选方形、背景干净且有使用授权的标识。',
        'homeCloud.items.purpose': '简述它能完成什么任务，如“搭建企业博客”。',
        'homeSolutions.items': '按列表顺序排列行业入口。详细介绍和配图来自行业页，重复的行业只保留第一项。',
        'homeSolutions.items.title': '只改首页切换按钮的文字。留空沿用行业页的首页名称或原行业名。',
        'homeCard.title': '没有活动接管时展示的主文案。用一句话说明点击后能获得什么服务。',
        'homeCard.product': '常驻推广卡优先跳到所选商品。需要指向活动专题时，清空此项并填写链接。',
        'homeMap.nodes.category': '关联该节点对应的在售分类，让访客按所选地区继续浏览商品。',
        'homeCloud.items.category': '选择后增加购买入口，点击直接进入对应分类。演示和教程仍可单独设置。',
        'homeAdvantages.items.title': '建议用一句能核实的能力描述，如“多地区部署”，具体限制写在说明中。',

        // 官网内容
        'company.title': '仅标题来源为“使用本页标题”时生效。填写公司名称或希望访客看到的介绍标题。',
        'company.stats.source': '选全局指标可自动沿用原站数字，选手动填写才使用本行数值。',
        'company.stats.value': '手动来源时填写数值。若单位另有填写，这里只写数字。',
        'company.timeline.date': '填写对外显示的年份或年月，如“2026 年 3 月”。调整先后顺序请移动列表条目。',
        'company.timeline.url': '可跳到外部报道。与关联文章同时填写时，独立链接优先。',
        'company.customCertificates': '开启后使用下方公开证书清单。其他页面可引用这些证书，统一维护图片和期限。',
        'company.certificates': '每张证书单独录入，上传公开版图片并核对有效期。可供首页地图和行业方案引用。',
        'company.certificates.url': '建议填写颁发机构的公开核验入口，避免使用仅本人可访问的查询结果。',
        'company.offices.url': '填写该办公地点的公开地图分享链接，发布前在手机上核对定位。',
        'company.offices.description': '填写可公开的详细地址、来访要求或交通指引，避免填写私人住址。',
        'guarantee.terms.scope': '列出覆盖的产品、地区、购买渠道或业务类型，同时写清不适用情况。',
        'guarantee.terms.conditions': '写清申请门槛、适用期限和例外情况，确保与正式服务条款一致。',
        'productIntro.pages': '一条记录对应一张现有介绍页。同一页面仅采用首条匹配的记录，避免重复绑定。',
        'productIntro.pages.title': '用于后台快速识别记录。访客看到的主标题在“首屏标题”中填写。',
        'productIntro.pages.headline': '覆盖对应产品介绍页的首屏标题。留空时沿用原产品标题。',
        'productIntro.pages.product': '主按钮优先打开可用商品的配置页。分类和独立地址可作为后续选择。',
        'productIntro.pages.category': '未找到可用关联商品时，主按钮可带访客浏览该分类的其他商品。',
        'productIntro.pages.primaryUrl': '商品及分类都未提供可用入口时，主按钮才使用此地址。',
        'productIntro.pages.features': '先建功能组，再在每组内添加图文功能项，例如“网络能力”下列带宽和线路。',
        'productIntro.pages.steps.url': '填写该步骤的直达链接。若希望打开所选教程，请将独立链接留空。',
        'agent.products': '逐项说明允许合作的产品和方式，可关联具体商品、咨询意向和负责团队。',
        'agent.conditions': '逐条填写资质、材料或业务要求，可关联详细申请说明。',
        'cps.materials': '每项提供一段可复制的公开文案或一个素材链接，不要加入个人推广码或客户信息。',
        'cps.materials.description': '填写允许合作方直接复制的宣传文案，发布前核对有效期和使用授权。',
        'cloudGuide.columns.purpose': '说明面向的访问量、应用类型或业务阶段，帮助访客判断是否匹配。',
        'cloudGuide.columns.url': '手填地址将优先作为选型入口。若需自动选择主备商品，请留空。',
        'bt.features': '每项介绍一种面板能力，如站点管理或备份，可附操作教程。',
        'document.placeholder': '显示在搜索框内，可给出一个常见检索词。不会限制访客实际能搜索的内容。',
        'document.tasks.steps': '按实际操作顺序添加步骤，每步可指向一篇现有文档或独立链接。',
        'company.stats.title': '显示在数字旁的指标名称，需与所选数据来源对应，如“可用区”。',
        'company.timeline.title': '概括这一时间点发生的事件，如“首次开通海外节点”。完整经过写在下方说明。',
    }

    // 原列表编辑弹窗保留旧记录的标题、主图和排序。
    help['hero.bannerRules'] = '为当前轮播补充手机图、按钮及显示时间。轮播的主图和排列顺序仍在原列表编辑。'
    help['hero.quickRules'] = '单独调整当前快捷方块的按钮、商品指向和投放时间，原有名称和图标保持不变。'
    help['homeCloud.appRules'] = '为现有应用设置购买分类、教程和演示入口。应用名称、图标及位置仍在原列表维护。'
    help['homePartners.partnerRules'] = '为当前合作伙伴补充展示说明、类型和深色标识。仅对原列表中已启用的记录生效。'
    help['hero.bannerRules.product'] = '选中后此轮播的主按钮优先打开对应商品。取消选择即可恢复原链接。'
    help['hero.quickRules.product'] = '选中后点击快捷方块直达该商品。取消选择后沿用原快捷链接。'
    help['hero.quickRules.button'] = '只调整带按钮样式的文字。留空保留原文案，不改变快捷入口的名称。'
    help['homePartners.partnerRules.category'] = help['homePartners.items.category']
    help['homeCloud.appRules.category'] = help['homeCloud.items.category']
    help['homeCloud.appRules.purpose'] = help['homeCloud.items.purpose']
    for (const key of ['hero.bannerRules', 'hero.quickRules', 'homeCloud.appRules', 'homePartners.partnerRules']) {
        help[key + '.hidden'] = '只暂停这一条原有记录的前台展示，其他项目和原排序不受影响。'
    }

    // 行业页共用一份字段定义，页面标识各自独立。
    const industries = ['solutionWebsite', 'solutionGamePlan', 'solutionMobile', 'solutionFinance', 'solutionEcommerce']
    for (const key of industries) {
        help[key + '.scenarios.steps'] = '按上线前的准备顺序添加清单。每步可关联对应教程、链接或商品。'
        help[key + '.scenarios.steps.title'] = '用动作描述准备事项，如“完成域名备案”，方便访客逐项核对。'
        help[key + '.scenarios.steps.url'] = '填写后优先打开该地址。需要跳转到所选文章或商品时请留空。'
        help[key + '.scenarios.contacts'] = '选择熟悉这一场景的团队。有多个场景时可以分别指定联系人。'
        help[key + '.homePoints.title'] = '用于首页行业推荐中的卖点名称，如“部署方式”。'
        help[key + '.homePoints.value'] = '为当前卖点填写数值或短语，如“多可用区”。只有可核实的指标才填写数字。'
        help[key + '.secondaryUrl'] = '架构说明旁的操作入口，可链接到部署文档、选购页或咨询页面。'
    }

    for (const key of [...industries, 'agent', 'cloudGuide', 'bt', 'company']) {
        help[key + '.faq.title'] = '用访客常问的原话填写问题。这里会作为展开答案的标题。'
        help[key + '.faq.description'] = '先直接回答问题，再写必要的操作或适用条件。较长流程可以另选帮助文章。'
        help[key + '.faq.article'] = '用户展开本条回答后可继续阅读这篇文章。只选与问题直接相关的公开内容。'
    }

    for (const key of ['authLogin', 'authRegist', 'authForget', 'authOauth']) {
        help[key + '.contacts'] = '这里选用的渠道仅用于当前认证页。未选择时沿用默认渠道，需确保未登录访客也能使用。'
        help[key + '.helpLabel'] = '调整本页帮助链接的名称，未填写时使用默认名称。请同时核对对应文章可访问。'
    }
})(window)

;(function(){
  const targets={
    footerContacts:'footer_nav_new.htm?area=footerContacts',
    siteSidebar:'lateral_new.htm?area=siteSidebar',
  };
  const isChannel=row=>row.kind==='contacts'||row.kind==='group';
  const expired=row=>row.endAt && Date.parse(row.endAt+(row.endAt.length===16?':00':'')+'+08:00')<=Date.now();
  function unavailable(row,isGroup){
    if(row.enabled===false)return '已停用';
    if(isGroup)return row.members?.length||row.backup?'':'未选择成员';
    if(expired(row))return '已过期';
    if(!row.value&&!row.url&&!row.image)return '待补资料';
    return '';
  }
  window.HXDisplay={
    data(){return {locations:{},selection:null};},
    computed:{
      directory(){return this.selected==='contacts'||this.selected==='contactGroups';},
      showHere(){return this.selected==='footerContacts'?'页脚':'侧边浮窗';},
      placementKey(){return this.selected==='footerContacts'?'placements':'items';},
      existingPlace(){
        if(!this.selection)return null;
        const {id,isGroup}=this.selection;
        return (this.model[this.placementKey]||[]).find(item=>{
          if(this.selected==='footerContacts')return item.contact===id;
          return isGroup ? item.kind==='group' && item.group===id
            : item.kind==='contacts' && item.members?.includes(id);
        });
      },
    },
    methods:{
      sidebarDraft(value){
        if(this.selected!=='siteSidebar'||!Array.isArray(value.items))return value;
        const items=value.items.filter(isChannel);
        return {...value,items:value.custom?items:items.map(row=>({...row,enabled:false}))};
      },
      sidebarPayload(value){
        if(this.selected!=='siteSidebar')return value;
        // Keep older imported copies in storage without putting them back in the editor.
        const old=this.records.siteSidebar?.content?.items?.filter(row=>!isChannel(row))||[];
        return {...value,custom:true,items:[...(value.items||[]),...old]};
      },
      placeStatus(row){
        const group=this.selected==='contactGroups';
        const problem=unavailable(row,group);
        if(problem)return problem;
        const locations=this.locations[row.id]||[];
        if(locations.length)return locations.join('、');
        const refs=this.usages(row.id);
        const other=refs.filter(label=>!/^(客服组|联系资料|侧边服务入口|页脚联系与二维码) \//.test(label));
        if(other.length)return [...new Set(other.map(name=>name.split(' / ')[0]))].join('、');
        return refs.some(label=>label.startsWith('客服组 / '))?'仅加入客服组，未设置入口':'未设置展示位置';
      },
      visitPlace(area,row){
        this.dispatch(()=>{
          const dest=new URL(targets[area],location.href);
          dest.searchParams.set('language',this.lang);
          if(row && this.record.content.items?.some(item=>item.id===row.id)){
            dest.searchParams.set('source',this.selected);
            dest.searchParams.set('entry',row.id);
          }
          location.assign(dest.href);
        });
      },
      readPlace(){
        const query=new URLSearchParams(location.search);
        this.selection=null;
        if(!targets[this.selected] || query.get('area')!==this.selected || !query.get('entry'))return;
        if(this.lang!==(query.get('language')||'zh-cn'))return;
        const source=query.get('source');
        const isGroup=source==='contactGroups';
        if(source!=='contacts' && !(isGroup && this.selected==='siteSidebar'))return;
        const row=this.records[source]?.content?.items?.find(item=>item.id===query.get('entry'));
        if(!row){this.error='未找到这条已保存的资料，请返回列表刷新后再试。';return;}
        this.selection={id:row.id,title:row.title,isGroup,issue:row.issue||''};
        this.tab=this.placementKey;
      },
      async addPlacement(){
        const pick=this.selection;
        if(!pick||pick.issue||!this.canEdit)return;
        const existing=this.existingPlace;
        const footer=this.selected==='footerContacts';
        if(footer&&!this.model.custom){
          const message='保存后，页脚联系区将改用这里的清单。请把需要保留的号码和二维码一并选入。';
          if(!await this.ask('启用页脚联系清单？',message,'加入草稿'))return;
        }
        this.model.custom=true;
        const list=this.model[this.placementKey]||(this.model[this.placementKey]=[]);
        if(existing)existing.enabled=true;
        else{
          const item={id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,10),enabled:true,device:'all'};
          if(footer)item.contact=pick.id;
          else Object.assign(item,{title:pick.title,scope:'all'},pick.isGroup
              ?{kind:'group',group:pick.id}:{kind:'contacts',members:[pick.id]});
          list.push(item);
        }
        this.tab=this.placementKey;
        this.$message.success('已加入草稿，核对后点“保存设置”生效。');
      },
    }
  };
})();

(function () {
  'use strict';
  var api = '/huixin/siteContent';
  var pages = {
    '官网首页':'/', '公司介绍':'/company.html', '荣誉资质':'/company.html#certificates',
    '服务保障':'/guarantee.html', '代理合作':'/agent.html', '推广合作':'/cpsExtension.html',
    '选型指南':'/cloudGuide.html', '商品目录':'/goodsList.html', '域名注册':'/domain.html',
    '网站建设':'/website.html', '游戏云':'/gamePlan.html', '移动云':'/mobile.html',
    '电商云':'/ecommerce.html', '金融云':'/finance.html', '宝塔面板':'/bt.html',
    '新闻与公告':'/new_Smell.html', '帮助文档':'/document.html', '登录':'/clientarea.html?view=login',
    '注册':'/clientarea.html?view=regist', '找回密码':'/clientarea.html?view=forget'
  };
  var preview = {company:'company',productIntro:'',agent:'agent',cps:'cpsExtension',
    bt:'bt',cloudGuide:'cloudGuide',document:'document',guarantee:'guarantee',domain:'domain',
    solutionWebsite:'website',solutionGamePlan:'gamePlan',solutionFinance:'finance',solutionMobile:'mobile',solutionEcommerce:'ecommerce'};
  var copy = function(v) { return JSON.parse(JSON.stringify(v)); };
  var uid = function() { return 'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,10); };
  var rowName = function(row) { return row.title || row.name || row.heading || row.label || row.value || row.url || row.file || row.text || row.suffix || row.date || row.from || row.question || row.industry || row.product || row.path || row.contact || row.id; };
  var choices = Object.keys(pages).map(k => ({label:k,value:pages[k]}));
  function canShow(f,obj) { return !f.hidden && (!f.when || Object.keys(f.when).every(k => f.when[k].includes(obj[k]))); }
  function validUrl(v,image) {
    if (!v) return true;
    return !/[\x00-\x1f\x7f<>\\]/.test(v) && (/^(?:https?:\/\/[^/\s]+|\/(?!\/)|[\w.-]+\.html?(?:[?#]|$))/i.test(v) || !image && /^(?:mailto:|tel:|[?#])/i.test(v));
  }
  function validate(fields, obj) {
    for (const f of fields) {
      const value=obj[f.key];
      if (!canShow(f,obj)) continue;
      if (f.required && (value == null || String(value).trim()==='')) throw Error('请填写'+f.label);
      if (f.type==='list') (value||[]).forEach((item,i)=>{
        try { validate(f.fields,item); } catch(e) { throw Error(f.label+'第 '+(i+1)+' 条 · '+e.message); }
      });
      if (['url','image','article'].includes(f.type) && !validUrl(value,f.type==='image')) throw Error(f.label+'请填写有效的站内路径或网页地址');
    }
    if (obj.maintenanceStart && obj.maintenanceEnd && obj.maintenanceStart >= obj.maintenanceEnd) throw Error('预计恢复时间应晚于维护开始时间');
    if (obj.startAt && obj.endAt && obj.startAt >= obj.endAt) throw Error('结束时间需晚于开始时间');
  }
  function prepare(fields,obj,renew) {
    for (const f of fields) {
      if (f.type!=='list' || !Array.isArray(obj[f.key])) continue;
      obj[f.key].forEach(item => {
        if (!item.id || renew) item.id=uid();
        else item.id=String(item.id);
        if (item.enabled == null) item.enabled=true;
        prepare(f.fields,item,renew);
      });
    }
    return obj;
  }
  const publicRows = async path => {
    const res=await fetch('/console/v1/'+path,{credentials:'same-origin'});
    if(!res.ok) throw Error('公开资料暂不可用');
    const p=await res.json();
    if(p.status && Number(p.status)!==200) throw Error('无法读取公开资料');
    const rows=p.data?.list || p.data;
    if(!Array.isArray(rows)) throw Error('未找到可用资料');
    return rows;
  };
  const asOption=(v,l)=>({value:String(v),label:String(l || v).replace(/<[^>]+>/g,'')});
  async function queryRows(type,term) {
    if(type==='mapNode'){
      const r=await Axios.get('/huixin/getMap',{params:{sort:'desc'}});
      return (r.data?.data?.list||[]).map(x=>asOption(x.id,x.title));
    }
    if(type==='introduction') {
      const r=await Axios.get('/huixin/getIntroduction',{params:{limit:500,page:1}});
      return (r.data?.data?.list||[]).map(x=>asOption(x.file,x.title+' · '+x.file));
    }
    if(type==='suffix') return (await publicRows('idcsmart_domain/domain_suffix')).map(x=>asOption(x.suffix,x.suffix));
    if(type==='article') {
      const sets=await Promise.all(['news','announcement','help'].map(async (source,i)=>{
        const rows=await publicRows(source+'?limit=50&page=1&keywords='+encodeURIComponent(term)).catch(()=>[]);
        const articles=source==='help'?rows.flatMap(x=>Array.isArray(x.helps)?x.helps:[x]):rows;
        return articles.filter(x=>x.id).map(x=>asOption('/'+source+'/'+x.id+'.html',['新闻','公告','帮助'][i]+' · '+(x.title||x.name)));
      }));
      return sets.flat();
    }
    if(type==='product') return (await publicRows('product?limit=100&page=1&keywords='+encodeURIComponent(term))).map(x=>asOption(x.id,x.name+' · '+x.id));
    if(type==='category') {
      const groups=await publicRows('product/group/first');
      const entries=[];
      for(const first of groups) {
        const second=await publicRows('product/group/second?id='+encodeURIComponent(first.id));
        for(const x of second)entries.push({...asOption(x.id,first.name+' / '+x.name),parent:String(first.id)});
      }
      return entries;
    }
    return [];
  }

  const ContentFields = {
    name:'ContentFields',
    props:['fields','model','editor','level','path'],
    directives:{hxHelp:window.HXHelp.directive},
    data(){return {filter:{},modal:false,editing:null,draft:null,working:null,problem:'',sources:{},loadState:{},lookup:{},choices,
      columns:[{colKey:'drag',title:'排序',width:55},{colKey:'name',title:'内容',minWidth:155},{colKey:'enabled',title:'状态',width:128},{colKey:'actions',title:'操作',width:219}],
      uploadUrl:'/'+location.pathname.split('/').filter(Boolean)[0]+'/v1/huixin/upload',
      headers:{ Authorization:'Bearer '+(localStorage.getItem('backJwt')||'') }}},
    computed:{
      tableColumns(){
        if(this.level||!this.editor.directory)return this.columns;
        const result=this.columns.slice();
        result.splice(2,0,{colKey:'place',title:'显示位置',minWidth:212});
        return result;
      }
    },
    methods:{
      canShow, rowName, validUrl,
      info(f){
        const help=window.HX_FIELD_HELP||{};
        const key=this.path+'.'+f.key;
        const type={switch:'开启后在对应位置生效。关闭可临时撤下，已填资料保留。',list:'添加后可以编辑、排序或临时停用。修改完成后保存。',image:'上传图片或填写可访问的图片地址，保存后在对应位置显示。',url:'选站内页面或填写完整链接，建议先检查跳转。',product:'查询商品名称并选择在售商品，售价以商品系统为准。',category:'从目录选择二级分类，系统会同时记录所属一级分类。',ref:'从已保存的资料中选用一条，原资料修改后会同步。',refs:'可以选择多条现有资料，停用的记录不会显示。',datetime:'以北京时间为准。留空表示不限制该时间。'};
        return {label:f.label,text:help[key]||f.hint||help[f.key]||type[f.type]||('在当前页面显示'+f.label+'，编辑后请保存。')};
      },
      rows(f){const q=(this.filter[f.key]||'').trim().toLowerCase();return (this.model[f.key]||[]).filter(x=>!q || JSON.stringify(x).toLowerCase().includes(q));},
      async loadOptions(f,reload) {
        if(this.loadState[f.key]==='读取中…'||!reload&&this.sources[f.key])return;
        this.loadState[f.key]='读取中…';
        try {
          const list=await queryRows(f.type,this.lookup[f.key]||'');
          this.sources[f.key]=list;
          this.loadState[f.key]=list.length?'':'未匹配到资料，可在原管理入口核对后填写。';
        }catch(e){this.loadState[f.key]='未能读取列表，请重试或填写已核实的值。';}
      },
      pick(f,value) {
        this.model[f.key]=value;
        if(f.type==='category'){
          const chosen=this.options(f).find(row=>row.value===String(value));
          this.model[f.key+'Parent']=chosen?.parent||'';
        }
      },
      options(f) {
        if(f.type==='select')return f.options;
        if(!f.source)return this.sources[f.key]||[];
        const [section,list]=f.source.split('.');
        const rows=section===this.editor.selected?this.editor.model[list]:this.editor.records[section]?.content?.[list];
        return (rows||[]).filter(x=>x.id!==this.model.id).map(x=>asOption(x.id,rowName(x)+(x.issue?'（'+x.issue+'）':x.enabled===false?'（已停用）':'')));
      },
      async toggle(f,row,value) {
        if(!this.editor.canEdit)return;
        const was=row.enabled;
        const auto=!this.level && !this.editor.dirty;
        const used=this.editor.usages(row.id);
        if(!value && used.length && !await this.editor.ask('停用“'+rowName(row)+'”？','以下位置将不再使用这条资料。'+used.join('、'),'确认停用'))return;
        row.enabled=!!value;
        if(auto && !(await this.editor.save()))row.enabled=was;
      },
      edit(f,row,duplicate) {
        this.working=f;
        this.editing=duplicate?null:row;
        this.draft=row?copy(row):{id:uid(),enabled:true};
        if(duplicate){this.draft.id=uid();this.draft.enabled=false;prepare(f.fields,this.draft,true);}
        this.problem='';this.modal=true;
      },
      commit(){
        const f=this.working;
        try{validate(f.fields,this.draft);}catch(e){this.problem=e.message;return;}
        if(this.path==='siteSidebar' && f.key==='items'){
          if(this.draft.kind==='group'&&!this.draft.group){this.problem='请选择客服组。';return;}
          if(this.draft.kind==='contacts'&&!this.draft.members?.length){this.problem='请选择联系方式。';return;}
          if(this.draft.kind==='group')delete this.draft.members;
          else delete this.draft.group;
        }
        if(this.path==='contacts' && f.key==='items'){
          for(const field of f.fields)if(field.when&&!canShow(field,this.draft))delete this.draft[field.key];
          if(this.draft.enabled!==false&&!this.draft.value&&!this.draft.image&&!this.draft.url){
            this.problem='请填写可用号码、账号、二维码或联系地址。';return;
          }
        }
        const list=this.model[f.key]||(this.model[f.key]=[]);
        if(this.editing)list.splice(list.indexOf(this.editing),1,this.draft);
        else list.push(this.draft);
        this.modal=false;
      },
      async remove(f,row){
        const used=this.editor.usages(row.id);
        if(used.length){this.$message.warning('请先在以下位置替换引用：'+used.join('、'));return;}
        if(!await this.editor.ask('删除“'+rowName(row)+'”？','保存设置后生效。若只想暂时撤下，可关闭该条目的开关。','确认删除',true))return;
        this.model[f.key]=this.model[f.key].filter(x=>x.id!==row.id);
      },
      move(f,row,offset){
        const arr=this.model[f.key],i=arr.indexOf(row),to=i+offset;
        if(i>=0&&to>=0&&to<arr.length)arr.splice(to,0,arr.splice(i,1)[0]);
      },
      uploaded(f,e){
        const response=e?.file?.response||e?.response;
        const url=response?.data?.url||response?.url;
        if(url&&validUrl(url,true))this.model[f.key]=url;
        else this.$message.error('上传没有返回可用的图片地址');
      }
    },
    template: `<div class="hx-fieldset">
  <template v-for="f in fields" :key="f.key">
    <div v-if="canShow(f,model)" class="hx-field" :class="{'hx-full':['list','textarea','image','url','article','product'].includes(f.type)}">
      <label v-hx-help="info(f)" :for="'hx-'+level+'-'+f.key">{{f.label}} <b v-if="f.required">*</b></label>
      <template v-if="f.type==='list'">
        <p v-if="path==='authRegist' && f.key==='fieldHelp'" class="hx-note">例如，给已有的“公司名称”加一句“请填写营业执照上的全称”。提示显示在输入框下方，不会新增字段或改变必填规则。</p>
        <div class="hx-line hx-tools">
          <ha-input v-model="filter[f.key]" placeholder="搜索列表" clearable style="width:180px"></ha-input>
          <span class="hx-note">{{ (model[f.key] || []).filter(x=>x.enabled!==false).length }} 条启用，共 {{(model[f.key]||[]).length}} 条</span>
          <span class="hx-grow"></span>
          <ha-button theme="primary" variant="outline" @click="edit(f,null,false)">添加{{f.label}}</ha-button>
        </div>
        <div class="hx-list">
          <ha-table :columns="tableColumns" :data="rows(f)" :drag-sort="filter[f.key] ? '' : 'row-handler'" @drag-sort="model[f.key]=$event.newData">
            <template #name="{row}"><div class="hx-cell">
              <img class="hx-mini" v-if="row.image && validUrl(row.image,true)" :src="row.image" alt="">
              <div><strong>{{f.key==='placements'&&!row.title ? (editor.records.contacts?.content?.items?.find(x=>x.id===row.contact)?.title||'请选择联系方式') : rowName(row)}}</strong><small class="hx-note">{{row.department||row.description||row.notes||row.url||row.summary||row.value||row.endAt}}</small>
                <small v-if="editor.usages(row.id).length" class="hx-note">使用位置 · {{editor.usages(row.id).join('、')}}</small>
              </div>
            </div></template>
            <template #place="{row}">
              <div class="hx-places">
                <span>{{editor.placeStatus(row)}}</span>
                <div>
                  <ha-button v-if="editor.selected==='contacts'" theme="primary" variant="text" size="small" @click="editor.visitPlace('footerContacts',row)">设置页脚</ha-button>
                  <ha-button theme="primary" variant="text" size="small" @click="editor.visitPlace('siteSidebar',row)">设置浮窗</ha-button>
                </div>
              </div>
            </template>
            <template #enabled="{row}"><div class="hx-meta hx-row-state">
              <ha-switch :aria-label="rowName(row)+'显示状态'" :value="row.enabled!==false" @change="toggle(f,row,$event)"></ha-switch><small>{{row.enabled!==false?'启用':'关闭'}}</small>
            </div></template>
            <template #actions="{row}">
              <ha-button theme="primary" variant="text" @click="edit(f,row,false)">编辑</ha-button>
              <ha-button theme="primary" variant="text" @click="edit(f,row,true)">复制</ha-button>
              <ha-button theme="default" variant="text" @click="move(f,row,-1)" :disabled="model[f.key][0]===row" aria-label="上移">↑</ha-button>
              <ha-button theme="default" variant="text" @click="move(f,row,1)" :disabled="model[f.key][model[f.key].length-1]===row" aria-label="下移">↓</ha-button>
              <ha-button theme="danger" variant="text" @click="remove(f,row)">删除</ha-button>
            </template>
          </ha-table>
        </div>
      </template>
      <div v-else-if="f.type==='switch'" class="hx-meta">
        <ha-switch :value="!!model[f.key]" @change="model[f.key]=$event"></ha-switch>{{model[f.key]?'已开启':'已关闭'}}
      </div>
      <ha-select v-else-if="['select','ref','refs'].includes(f.type)" :model-value="model[f.key]" :multiple="f.type==='refs'" :allow-clear="true" filterable placeholder="请选择" @change="model[f.key]=$event">
        <ha-option v-for="opt in options(f)" :key="opt.value" :value="opt.value" :label="opt.label">{{opt.label}}</ha-option>
      </ha-select>
      <ha-textarea v-else-if="f.type==='textarea'" v-model="model[f.key]" :autosize="{minRows:3,maxRows:10}"></ha-textarea>
      <input v-else-if="['date','time','datetime','number'].includes(f.type)" class="hx-time" :id="'hx-'+level+'-'+f.key" :type="f.type==='datetime'?'datetime-local':f.type" v-model="model[f.key]" :min="f.min" :max="f.max">
      <div v-else-if="f.type==='image'" class="hx-inline">
        <a v-if="model[f.key]&&validUrl(model[f.key],true)" :href="model[f.key]" target="_blank" rel="noopener"><img :src="model[f.key]" :alt="f.label"></a>
        <ha-input v-model="model[f.key]" placeholder="上传或填写图片地址" clearable></ha-input>
        <ha-upload name="file" theme="custom" :action="uploadUrl" :headers="headers" :accept="f.key==='img' && ['hero','campaigns','homeCard'].includes(editor.selected)?'image/*,video/*':'image/*'" @success="uploaded(f,$event)" @fail="$message.error('上传失败，请重试')">
          <ha-button variant="outline" theme="primary">上传图片</ha-button>
        </ha-upload>
      </div>
      <div v-else-if="f.type==='url'" class="hx-inline">
        <ha-select filterable :model-value="choices.some(x=>x.value===model[f.key])?model[f.key]:undefined" placeholder="选择站内页面" @change="model[f.key]=$event">
          <ha-option v-for="opt in choices" :key="opt.value" :value="opt.value" :label="opt.label">{{opt.label}}</ha-option>
        </ha-select>
        <ha-input v-model="model[f.key]" placeholder="或填写指定地址" clearable></ha-input>
        <a v-if="model[f.key]&&validUrl(model[f.key])" :href="model[f.key]" rel="noopener" target="_blank">检查链接 ↗</a>
      </div>
      <template v-else-if="['product','category','article','introduction','suffix','mapNode'].includes(f.type)">
        <div class="hx-inline">
          <ha-input v-if="['product','article'].includes(f.type)" v-model="lookup[f.key]" placeholder="输入名称后查询" @keyup.enter="loadOptions(f,true)"></ha-input>
          <ha-button theme="default" @click="loadOptions(f,true)">查询</ha-button>
          <ha-select filterable allow-clear allow-create :model-value="model[f.key]" placeholder="从现有资料选择" @popup-visible-change="$event&&loadOptions(f,false)" @change="pick(f,$event)">
            <ha-option v-for="opt in options(f)" :key="opt.value" :value="opt.value" :label="opt.label">{{opt.label}}</ha-option>
          </ha-select>
        </div>
        <small v-if="loadState[f.key]" class="hx-note">{{loadState[f.key]}}</small>
      </template>
      <ha-input v-else :id="'hx-'+level+'-'+f.key" v-model="model[f.key]" clearable :placeholder="f.placeholder||'请输入'+f.label"></ha-input>
      <small v-if="f.source&&!options(f).length" class="hx-note">请先保存{{editor.definition(f.source.split('.')[0])?.label}}资料</small>
    </div>
  </template>
  <ha-dialog v-if="modal" v-model:visible="modal" :header="(editing?'编辑':'添加')+working.label" width="min(850px,94vw)" :footer="false" :close-on-overlay-click="false">
    <div class="hx-record">
      <content-fields :fields="working.fields" :model="draft" :editor="editor" :level="level+1" :path="path+'.'+working.key"></content-fields>
    </div>
    <div v-if="problem" class="hx-error" role="alert">{{problem}}</div>
    <div class="hx-actions"><ha-button theme="default" @click="modal=false">取消</ha-button><ha-button theme="primary" @click="commit">确认</ha-button></div>
  </ha-dialog>
</div>`
  };

  window.HXConfig={
      name:'HxConfig', mixins:[window.HXDisplay], components:{ContentFields},directives:{hxHelp:window.HXHelp.directive},
      props:{section:{type:String,required:true},page:String,label:String,only:String,mode:{type:String,default:'standalone'}},
      template:`<div class="hx-editor">
  <div v-if="mode==='standalone'" class="hx-toolbar">
    <ha-home-back></ha-home-back>
    <div class="hx-grow"><h1><span v-hx-help="pageInfo">{{caption}}</span></h1></div>
    <a v-if="siteUrl" :href="siteUrl" target="_blank" rel="noopener">查看前台 ↗</a>
  </div>
  <div v-if="mode==='modal' && !rowOnly" class="hx-local-button">
    <ha-button theme="default" variant="outline" @click="openForm">{{caption}}</ha-button><span v-hx-help="pageInfo"></span>
  </div>
  <component :is="mode==='modal'?'ha-dialog':'div'" v-if="mode!=='modal'||opened"
    v-bind="mode==='modal'?{visible:true,header:caption,width:'min(1000px,95vw)',footer:false,closeOnOverlayClick:false}:{}" @close="closeForm">
    <div class="hx-editor" :class="{'hx-popup':mode==='modal'}">
      <ha-tabs v-if="areas.length" class="hx-section-tabs" :value="selected" @change="chooseArea">
        <ha-tab-panel v-for="item in areas" :key="item.key" :title="item.label"></ha-tab-panel>
      </ha-tabs>
      <div v-if="error" class="hx-error" role="alert">{{error}} <ha-button theme="default" @click="reload">重新加载</ha-button></div>
      <ha-loading :loading="loading" text="读取当前页面…">
        <section v-if="active" :key="selected+'-'+lang" class="hx-panel">
          <div class="hx-line">
            <h2 v-if="mode==='inline'" class="hx-grow"><span v-hx-help="pageInfo">{{caption}}</span></h2>
            <ha-select :model-value="lang" @change="chooseLanguage" :disabled="loading || saving" style="width:124px">
              <ha-option value="zh-cn" label="简体中文"></ha-option><ha-option value="en-us" label="English"></ha-option><ha-option value="zh-tw" label="繁體中文"></ha-option>
            </ha-select>
            <span v-if="areas.length && mode==='modal'" v-hx-help="pageInfo"></span>
            <span class="hx-grow hx-note" :class="{'hx-pending':dirty}">{{dirty?'有未保存的修改':stamp}}</span>
            <ha-button v-if="lang!=='zh-cn'" :disabled="!canEdit" @click="useChinese">复制简体版到草稿</ha-button>
            <ha-button v-if="canImport" :disabled="!canEdit" theme="default" variant="outline" :loading="importing" @click="importOld">读取原有资料</ha-button>
            <a v-if="siteUrl && mode!=='standalone'" :href="siteUrl" target="_blank" rel="noopener">查看前台 ↗</a>
          </div>
          <div v-if="directory" class="hx-placement-guide">
            <div class="hx-grow"><strong>官网显示位置</strong>
              <p>{{selected==='contacts'?'启用后，在列表中选择页脚或侧边浮窗。只填写可公开的资料。':'客服组需绑定到侧边浮窗。先选择成员，再点组内的“设置浮窗”。'}}</p>
            </div>
            <ha-button v-if="selected==='contacts'" theme="primary" variant="outline" @click="visitPlace('footerContacts')">页脚与二维码</ha-button>
            <ha-button theme="primary" variant="outline" @click="visitPlace('siteSidebar')">侧边浮窗</ha-button>
          </div>
          <div v-if="selection" class="hx-placement-guide">
            <div class="hx-grow"><strong>{{selection.title}} · {{showHere}}</strong>
              <p v-if="selection.issue">{{selection.issue}}，请先返回资料列表调整后再使用。</p>
              <p v-else-if="existingPlace && existingPlace.enabled!==false && model.custom">{{dirty?'已加入草稿，保存设置后生效。':'已关联，可在下方编辑展示终端和顺序。'}}</p>
              <p v-else>检查下方已有内容，确认后保存设置。</p>
            </div>
            <ha-button v-if="!selection.issue && (!existingPlace || existingPlace.enabled===false || !model.custom)" theme="primary" :disabled="!canEdit" @click="addPlacement">
              {{existingPlace?'启用此位置':'加入'+showHere}}
            </ha-button>
          </div>
          <p v-if="!editable" class="hx-help">当前账号仅可查看</p>
          <p v-if="lang!=='zh-cn'&&!record.revision" class="hx-help">尚未翻译，使用该语言的模板默认内容。</p>
          <p v-for="summary in campaignSummary" :key="summary" class="hx-help">{{summary}}</p>
          <ha-tabs v-if="tabs.length>1" :value="tab" @change="tab=$event">
            <ha-tab-panel v-for="t in tabs" :key="t.id" :title="t.title"></ha-tab-panel>
          </ha-tabs>
          <fieldset class="hx-fields" :disabled="!canEdit" :inert="!canEdit || null">
            <content-fields :key="tab+'-'+renderId" :fields="currentFields" :model="model" :editor="editor()" :level="0" :path="selected"></content-fields>
          </fieldset>
          <div class="hx-actions">
            <ha-button theme="default" variant="text" @click="restoreDefaults" :disabled="!canEdit">恢复默认</ha-button>
            <div class="hx-grow"></div>
            <ha-button v-if="mode==='modal'" theme="default" @click="closeForm">关闭</ha-button>
            <ha-button theme="default" :disabled="!dirty || !canEdit" @click="revert">撤销修改</ha-button>
            <ha-button theme="primary" :disabled="!dirty || !canEdit" :loading="saving" @click="save()">保存设置</ha-button>
          </div>
        </section>
      </ha-loading>
    </div>
  </component>
  <ha-dialog v-if="ruleDraft" :visible="true" :header="ruleName" width="min(780px,94vw)" :footer="false" :close-on-overlay-click="false" @close="ruleDraft=null">
    <div class="hx-editor hx-record">
      <content-fields :fields="rules.fields" :model="ruleDraft" :editor="editor()" :level="1" :path="selected+'.'+ruleNameKey"></content-fields>
      <div v-if="error" class="hx-error" role="alert">{{error}}</div>
    </div>
    <div class="hx-actions">
      <ha-button theme="default" @click="ruleDraft=null">取消</ha-button>
      <ha-button theme="primary" :loading="saving" @click="saveRule(ruleDraft)">保存展示设置</ha-button>
    </div>
  </ha-dialog>
  <ha-dialog v-if="question" :visible="true" :header="question.title" width="min(430px,92vw)"
    theme="warning" :confirm-btn="question.action" cancel-btn="取消" :close-on-overlay-click="false"
    :ok-button-props="{status:question.danger?'danger':'normal'}" @confirm="answer(true)" @close="answer(false)">
    <div class="hx-confirm-message">{{question.message}}</div>
  </ha-dialog>
  <ha-dialog :visible="!!pending" header="有未保存的修改" :footer="false" @close="pending=null">
    <div class="hx-actions"><ha-button theme="default" @click="pending=null">继续编辑</ha-button>
      <ha-button theme="default" @click="revert();completeChange()">放弃修改</ha-button>
      <ha-button theme="primary" :loading="saving" @click="save(true)">保存并继续</ha-button></div>
  </ha-dialog>
</div>`,
      data(){return {
        sections:[],records:{},otherUsages:{},selected:this.section,opened:false,ruleDraft:null,ruleName:'',
        tab:'base',model:{},lang:'zh-cn',pending:null,question:null,loading:false,saving:false,editable:false,
        error:'',importing:false,renderId:0
      }},
      computed:{
        areas(){return window.HX_AREAS?.[this.section]||[];},
        rowOnly(){return this.page==='banner'||this.page==='block';},
        active(){return this.definition(this.selected);},
        caption(){return this.label||this.active?.label||'页面设置';},
        pageInfo(){
          const local={
            banner:'在原列表开关单张轮播。点行内「展示设置」可加手机图、按钮和展示时间。',
            block:'控制整块快捷入口的显示。每行可以单独启停，第二种风格最多显示前五项。',
            cloud_app:'修改栏目标题和副标题。每个应用的教程和演示在原列表维护。',
            cooperate:'在原列表切换合作状态。每行可设置合作类型、深色标识和展示期限。'
          };
          return {label:this.areas.find(item=>item.key===this.selected)?.label||this.caption,text:local[this.page]||window.HX_PAGE_HELP?.[this.selected]||this.active?.hint||'保存后在前台查看本页效果。'};
        },
        fields(){
          const limited={footerServices:'custom,items',authCommon:'helpLabel,helpUrl,contacts,phoneHelp,emailHelp'};
          const keys=(limited[this.selected]||this.only||'').split(',').filter(Boolean);
          const visible=(this.active?.fields||[]).filter(f=>!f.hidden && (!keys.length||keys.includes(f.key)));
          if(this.selected!=='siteSidebar')return visible;
          return visible.map(list=>list.key!=='items'?list:{...list,fields:list.fields
            .filter(f=>['title','image','kind','members','group','device'].includes(f.key))
            .map(f=>f.key==='kind'?{...f,label:'客服来源',options:f.options.filter(o=>['contacts','group'].includes(o.value))}:f)});

        },
        ruleNameKey(){return ({banner:'bannerRules',block:'quickRules',cloud_app:'appRules',cooperate:'partnerRules'})[this.page];},
        rules(){return this.active?.fields.find(f=>f.key===this.ruleNameKey);},
        canEdit(){return this.editable&&!this.loading&&!this.saving&&!this.importing;},
        canImport(){return !this.ruleNameKey && !!window.HX_IMPORTERS?.[this.active?.importFrom];},
        record(){
          const saved=this.records[this.selected]||{content:{},revision:0};
          return {...saved,content:this.sidebarDraft(saved.content)};
        },
        dirty(){return !!this.active && JSON.stringify(this.model)!==JSON.stringify(this.record.content);},
        stamp(){return this.record.updated?'上次保存 '+new Date(this.record.updated*1000).toLocaleString():'使用模板默认';},
        compactFields(){return ['siteFooter','footerContacts','footerServices'].includes(this.selected);},
        tabs(){
          const fields=this.fields;
          const result=fields.filter(f=>f.type==='list').map(f=>({id:f.key,title:f.label}));
          if(!this.compactFields&&fields.some(f=>f.type!=='list'))result.unshift({id:'base',title:'基本设置'});
          return result;
        },
        currentFields(){
          return this.fields.filter(f=>f.type==='list'?f.key===this.tab:this.compactFields||this.tab==='base');
        },
        siteUrl(){
          if(this.selected==='authOauth')return '';
          if(this.selected.startsWith('auth'))return '/clientarea.html?view='+({authRegist:'regist',authForget:'forget'}[this.selected]||'login');
          if(this.selected==='productIntro')return '';
          if(this.selected==='domainCatalog')return '/goodsList.html';
          if(this.selected==='domainIntro')return '/domain.html';
          return preview[this.selected]?'/'+preview[this.selected]+'.html':'/';
        },
        campaignSummary(){
          if(this.selected!=='campaigns')return [];
          const now=Date.now();
          const visible=(this.model.items||[]).filter(x=>x.enabled!==false &&
            (!x.startAt||Date.parse(x.startAt+':00+08:00')<=now) &&
            (!x.endAt||Date.parse(x.endAt+':00+08:00')>now))
            .sort((a,b)=>(+b.priority||0)-(+a.priority||0));
          return ['desktop','mobile'].map(device=>{
            const items=visible.filter(x=>!x.device||x.device==='all'||x.device===device);
            const banners=items.filter(x=>x.banner&&(x.img||device==='mobile'&&x.mobile));
            const quick=items.filter(x=>x.quick&&(x.url||x.product));
            const card=items.find(x=>x.card&&(x.url||x.product));
            return (device==='mobile'?'手机':'电脑')+' · 轮播 '+(banners.map(rowName).join('、')||'无')+
              ' · 快捷 '+quick.length+' 项 · 推广卡 '+(card?rowName(card):'常驻内容');
          });
        },
        references(){
          const found=new Map(Object.entries(this.otherUsages).map(([id,names])=>[id,new Set(names)]));
          const visit=(fields,obj,section)=>{
            for(const f of fields){
              if(f.type==='list')for(const row of obj[f.key]||[])visit(f.fields,row,section);
              if(f.type==='ref'||f.type==='refs')for(const id of [].concat(obj[f.key]||[])){
                if(!found.has(id))found.set(id,new Set());
                found.get(id).add(section.label+' / '+f.label);
              }
            }
          };
          for(const s of this.sections)visit(s.fields,s.key===this.selected?this.model:this.records[s.key]?.content||{},s);
          return found;
        }
      },
      methods:{
        editor(){return this;},
        ask(title,message,action,danger=false){
          if(this.question)return Promise.resolve(false);
          window.HXHelp.close();
          return new Promise(resolve=>{this.question={title,message,action,danger,resolve};});
        },
        answer(accepted){
          const question=this.question;
          this.question=null;
          question?.resolve(accepted);
        },
        definition(key){return this.sections.find(item=>item.key===key);},
        usages(id){return Array.from(this.references.get(id)||[]);},
        openForm(){this.opened=true;if(!this.dirty&&!this.loading)this.load(this.lang);},
        closeForm(){this.dispatch(()=>{this.opened=false;});},
        mergeVisible(source) {
          const copyModel=copy(this.model);
          for(const f of this.fields){
            if(source[f.key]===undefined)delete copyModel[f.key];
            else copyModel[f.key]=copy(source[f.key]);
          }
          this.model=copyModel;
          this.renderId++;
        },
        ruleFor(row){
          const id=String(row.id);
          return (this.model[this.ruleNameKey]||[]).find(x=>x.id===id)||{id,enabled:true};
        },
        editRule(row){
          if(!this.canEdit||this.dirty)return;
          // 轮播标题可包含整段 HTML 和 CSS，弹窗沿用样式预览的轮播编号。
          const label=this.page==='banner'?'轮播图 #'+row.id:row.title||row.name||'第 '+row.id+' 项';
          this.ruleName=label+' · 展示设置';
          this.ruleDraft=copy(this.ruleFor(row));this.error='';
        },
        async saveRule(row){
          if(!this.canEdit||this.dirty)return;
          const key=this.ruleNameKey;
          const before=copy(this.model);
          const list=this.model[key]||(this.model[key]=[]);
          const i=list.findIndex(x=>x.id===row.id);
          if(i<0)list.push(copy(row));else list.splice(i,1,copy(row));
          if(!this.dirty || await this.save())this.ruleDraft=null;
          else this.model=before;
        },
        revert(){this.model=copy(this.record.content);this.error='';this.renderId++;},
        async restoreDefaults(){
          const inUse=this.fields.filter(f=>f.type==='list').flatMap(f=>this.model[f.key]||[]).flatMap(row=>this.usages(row.id));
          if(inUse.length)return this.$message.warning('先移除引用：'+[...new Set(inUse)].join('、'));
          if(await this.ask('恢复本栏目的默认设置？','仅清空当前语言下本栏目的自定义内容，保存后生效。原有资料会保留。','恢复默认',true))this.mergeVisible({});
        },
        async useChinese(){
          if(!this.canEdit || this.lang==='zh-cn')return;
          if(Object.keys(this.model).length && !await this.ask('复制简体版到草稿？','当前编辑内容将被简体版替换，保存前可以撤销。','复制到草稿'))return;
          this.importing=true;
          try{
            const result=(await Axios.get(api,{params:{lang:'zh-cn',section:this.selected}})).data;
            const saved=result.data?.records?.[this.selected]?.content;
            if(!saved || !Object.keys(saved).length)throw Error('请先保存本栏目的简体中文内容。');
            this.mergeVisible(this.sidebarDraft(saved));
            this.$message.success('已复制到草稿。请翻译文案并核对本语言的联系资料和引用。');
          }catch(e){this.$message.error(e.message||'无法读取原版本');}
          finally{this.importing=false;}
        },
        async importOld(){
          if(!this.canEdit)return;
          if(Object.keys(this.model).length&&!await this.ask('读取原有资料？','将用原有资料替换当前草稿，保存前可以撤销。','读取资料'))return;
          this.importing=true;
          try{
            const data=await window.HX_IMPORTERS[this.active.importFrom]();
            if(!data||!Object.keys(data).length)throw Error('未读取到可用资料');
            this.mergeVisible(prepare(this.fields,data,false));
            this.$message.success('已读取到编辑区，请核对公开范围并保存');
          }catch(e){this.$message.error(e.message || '读取失败，请重试');}
          finally{this.importing=false;}
        },
        dispatch(fn){if(this.saving||this.importing)return;if(this.dirty)this.pending=fn;else fn();},
        chooseArea(key){
          if(key===this.selected||this.loading||!this.areas.some(item=>item.key===key))return;
          this.dispatch(()=>{
            const url=new URL(location.href);
            url.searchParams.set('area',key);
            url.searchParams.delete('entry');url.searchParams.delete('source');
            history.replaceState(history.state,'',url);
            this.selection=null;
            this.sections=[];this.records={};this.model={};
            this.selected=key;
            this.load(this.lang);
          });
        },
        chooseLanguage(lang){if(lang!==this.lang&&!this.loading)this.dispatch(()=>this.load(lang));},
        completeChange(){const fn=this.pending;this.pending=null;if(fn)fn();},
        reload(){this.dispatch(()=>this.load(this.lang));},
        async load(lang){
          this.loading=true;this.error='';
          try{
            const result=(await Axios.get(api,{params:{lang,section:this.selected}})).data;
            if(Number(result?.status)!==200||!result.data?.sections?.length)throw Error(result?.msg||'未获得官网栏目信息');
            this.lang=lang;this.sections=result.data.sections;this.records=result.data.records||{};this.otherUsages=result.data.usages||{};this.locations=result.data.locations||{};
            this.editable=!!result.data.editable;
            if(!this.active)throw Error('请核对页面与控制器版本');
            this.tab=this.tabs[0]?.id||'base';this.revert();this.readPlace();
          }catch(e){this.error=e?.response?.data?.msg||e.message||'读取失败，请重新加载';}
          finally{this.loading=false;}
        },
        async save(andContinue=false){
          if(!this.canEdit||!this.dirty)return false;
          this.error='';
          try{
            validate(this.active.fields,this.model);
            this.saving=true;
            const content=this.sidebarPayload(copy(this.model));
            const result=(await Axios.post(api,{section:this.selected,lang:this.lang,revision:this.record.revision,content})).data;
            if(Number(result?.status)!==200||!result.data?.revision)throw Error(result?.msg||'保存未成功，请重试');
            this.records[this.selected]=result.data;this.model=copy(this.record.content);
            this.$message.success('设置已保存');
            if(andContinue)this.completeChange();
            return true;
          }catch(e){
            this.pending=null;this.error=e?.response?.data?.msg||e.message||'保存失败，已保留输入';this.$message.error(this.error);
            return false;
          }finally{this.saving=false;}
        },
        leaving(e){if(this.dirty){e.preventDefault();e.returnValue='';}}
      },
      mounted(){
        window.addEventListener('beforeunload',this.leaving);
        const params=new URLSearchParams(location.search);
        const language=params.get('language');
        if(['zh-cn','zh-tw','en-us'].includes(language))this.lang=language;
        const area=params.get('area');
        if(this.areas.some(item=>item.key===area))this.selected=area;
        if(this.mode!=='modal'||this.ruleNameKey)this.load(this.lang);
        else if(area===this.selected)this.openForm();
      },
      beforeUnmount(){this.answer(false);window.removeEventListener('beforeunload',this.leaving);}
  };
  window.HXOriginal={
    mixin(page){
      return {
        data(){return {hxController:null};},
        mounted(){this.hxController=this.$refs.hxPage;},
        computed:{hxBusy(){return !this.hxController?.canEdit||this.hxController?.dirty;}},
        methods:{
          hxVisible(row){return !this.hxController?.ruleFor(row)?.hidden;},
          hxEdit(row){this.hxController?.editRule(row);},
          hxToggle(row,value){
            const editor=this.hxController;
            if(editor && !this.hxBusy)return editor.saveRule({...editor.ruleFor(row),hidden:!value});
          },
        }
      };
    }
  };
  function mount(){
    const node=document.querySelector('[data-hx-standalone]');
    if(node)window.HuixinAdmin.mount(node,{components:{HxConfig:window.HXConfig}});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
