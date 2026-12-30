<?php

use think\facade\Db;

Db::execute(
    "SET NAMES utf8mb4;"
);

Db::execute(
    "SET @hx_columns = (SELECT CONCAT_WS(', ',
    IF(COUNT(IF(COLUMN_NAME='client_url',1,NULL))=0,'ADD COLUMN `client_url` INT NOT NULL DEFAULT 0',NULL),
    IF(COUNT(IF(COLUMN_NAME='cart_url',1,NULL))=0,'ADD COLUMN `cart_url` INT NOT NULL DEFAULT 0',NULL),
    IF(COUNT(IF(COLUMN_NAME='single',1,NULL))=0,'ADD COLUMN `single` INT NOT NULL DEFAULT 1',NULL),
    IF(COUNT(IF(COLUMN_NAME='animation_status',1,NULL))=0,'ADD COLUMN `animation_status` INT NOT NULL DEFAULT 1',NULL),
    IF(COUNT(IF(COLUMN_NAME='cloud_app_tips',1,NULL))=0,'ADD COLUMN `cloud_app_tips` TEXT NULL',NULL)
) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_group');"
);

Db::execute(
    "SET @hx_ddl = IF(@hx_columns='', 'DO 0', CONCAT('ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_group` ',@hx_columns));"
);

Db::execute(
    "PREPARE hx_group_patch FROM @hx_ddl;"
);

Db::execute(
    "EXECUTE hx_group_patch;"
);

Db::execute(
    "DEALLOCATE PREPARE hx_group_patch;"
);

Db::execute(
    "CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_theme` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `type` varchar(255) NOT NULL COMMENT '组',
  `keys` varchar(255) NOT NULL COMMENT '键',
  `value` text NOT NULL COMMENT '值',
  `remark` varchar(255) NOT NULL COMMENT '说明',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;"
);

Db::execute(
    "CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_global_code` (
  `id` int(11) NOT NULL,
  `global_animation` text,
  `statistics_code` text,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;"
);

Db::execute(
    "CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_statistics_set` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ip_set` int(11) NOT NULL COMMENT 'ip统计设定（使用baiduip库或者本地ip库）',
  `region_url` varchar(255) NOT NULL COMMENT '本地ip库地址',
  `storage_set` int(11) NOT NULL COMMENT '访问统计存储设定（cache或者database）',
  `single_ip_num` int(11) NOT NULL COMMENT '相同ip相同页面存储数量',
  `cache_retain_num` int(11) NOT NULL COMMENT '缓存存储保留条数',
  `status` int(11) NOT NULL COMMENT '访问统计开关',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;"
);

Db::execute(
    "CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_site_content` (
    `section_key` VARCHAR(64) CHARACTER SET ascii NOT NULL,
    `language` VARCHAR(12) CHARACTER SET ascii NOT NULL,
    `body` MEDIUMTEXT NOT NULL,
    `revision` INT UNSIGNED NOT NULL DEFAULT 1,
    `updated_at` INT UNSIGNED NOT NULL,
    `updated_by` INT UNSIGNED NOT NULL,
    PRIMARY KEY (`section_key`, `language`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='官网栏目与认证页内容';"
);

Db::execute(
    "CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_cloudapp` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `img` varchar(255) NOT NULL,
  `position` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 AS
SELECT '精选优质服务商' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemInquiry1.svg' AS img,0 AS position
UNION ALL
SELECT '官方检测保质' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemInquiry2.svg' AS img,0 AS position
UNION ALL
SELECT '客服全程服务' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemInquiry3.svg' AS img,0 AS position
UNION ALL
SELECT '退款售后无忧' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemInquiry4.svg' AS img,0 AS position
UNION ALL
SELECT '商标注册' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN1.svg' AS img,1 AS position
UNION ALL
SELECT '服务器运维' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN2.svg' AS img,1 AS position
UNION ALL
SELECT '数据处理' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN3.svg' AS img,1 AS position
UNION ALL
SELECT '企业官网搭建' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN4.svg' AS img,1 AS position
UNION ALL
SELECT '企业资质办理' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN5.svg' AS img,1 AS position
UNION ALL
SELECT '400 电话办理' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN6.svg' AS img,1 AS position;"
);

Db::execute(
    "START TRANSACTION;"
);

Db::execute(
    "INSERT INTO `idcsmart_addon_idcsmart_huixinyun_global_code` (id,global_animation,statistics_code)
SELECT 1,'','' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `idcsmart_addon_idcsmart_huixinyun_global_code`);"
);

Db::execute(
    "INSERT INTO `idcsmart_addon_idcsmart_huixinyun_statistics_set` (id,ip_set,region_url,storage_set,single_ip_num,cache_retain_num,status)
SELECT 1,0,'',0,1,1000,0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `idcsmart_addon_idcsmart_huixinyun_statistics_set`);"
);

Db::execute(
    "INSERT INTO `idcsmart_addon_idcsmart_huixinyun_theme` (`type`,`keys`,`value`,`remark`)
SELECT d.t,d.k,d.v,d.note FROM (
    SELECT 'index' AS t, 'head' AS k, '1' AS v, '头部样式切换' AS note
    UNION ALL
    SELECT 'index', 'banner', '1', 'banner样式切换'
    UNION ALL
    SELECT 'index', 'block', '3', '快捷方块样式切换'
    UNION ALL
    SELECT 'index', 'shop', '1', '推荐商品样式切换'
    UNION ALL
    SELECT 'index', 'cloudshop', '1', '云市场样式切换'
    UNION ALL
    SELECT 'index', 'scheme', '1', '解决方案样式切换'
    UNION ALL
    SELECT 'index', 'selectMy', '2', '选择我们样式切换'
    UNION ALL
    SELECT 'index', 'foundation', '1', '基础设施样式切换'
    UNION ALL
    SELECT 'index', 'news', '1', '新闻样式切换'
    UNION ALL
    SELECT 'index', 'footerCart', '1', '底部卡片样式切换'
    UNION ALL
    SELECT 'index', 'footer', '2', '网站底部样式切换'
    UNION ALL
    SELECT 'index', 'cooperation', '2', '合作伙伴区域'
    UNION ALL
    SELECT 'index', 'side', '1', '侧边'
) AS d WHERE NOT EXISTS (SELECT 1 FROM `idcsmart_addon_idcsmart_huixinyun_theme` AS old
    WHERE old.`type`=d.t AND old.`keys`=d.k);"
);

Db::execute(
    "INSERT INTO `idcsmart_addon_idcsmart_huixinyun_site_content` (section_key,language,body,revision,updated_at,updated_by)
SELECT d.section_key,d.language,d.body,1,0,0 FROM (
    SELECT 'authCommon' AS section_key, 'zh-cn' AS language, '{\"display\":\"inherit\"}' AS body
    UNION ALL
    SELECT 'authLogin', 'zh-cn', '{\"rememberMethod\":false,\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authRegist', 'zh-cn', '{\"collapseExtras\":false,\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authForget', 'zh-cn', '{\"showSteps\":false,\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authOauth', 'zh-cn', '{\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'domainIntro', 'zh-cn', '{\"title\":\"域名注册与管理一站服务\",\"description\":\"百余款域名后缀随心选，新用户注册COM域名仅需33元！\",\"placeholder\":\"请输入您要注册的域名\",\"recommendTitle\":\"域名注册价格\",\"recommendDescription\":\"多规格实例组合，轻松应对不同应用场景的个性化算力诉求\"}'
    UNION ALL
    SELECT 'domainCatalog', 'zh-cn', '{\"items\":[]}'
    UNION ALL
    SELECT 'contacts', 'zh-cn', '{\"items\":[]}'
    UNION ALL
    SELECT 'contactGroups', 'zh-cn', '{\"items\":[]}'
    UNION ALL
    SELECT 'footerContacts', 'zh-cn', '{\"custom\":false}'
    UNION ALL
    SELECT 'siteFooter', 'zh-cn', '{\"custom\":false}'
    UNION ALL
    SELECT 'footerServices', 'zh-cn', '{\"custom\":false,\"customFriends\":false}'
    UNION ALL
    SELECT 'siteNavigation', 'zh-cn', '{\"custom\":false}'
    UNION ALL
    SELECT 'siteBrand', 'zh-cn', '{\"header\":\"\",\"headerDark\":\"\",\"footer\":\"\",\"footerDark\":\"\"}'
    UNION ALL
    SELECT 'siteSidebar', 'zh-cn', '{\"custom\":false}'
    UNION ALL
    SELECT 'homePartners', 'zh-cn', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false,\"filters\":false,\"showNames\":false}'
    UNION ALL
    SELECT 'homeAdvantages', 'zh-cn', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false}'
    UNION ALL
    SELECT 'homeMap', 'zh-cn', '{\"hidden\":false,\"buttonHidden\":false,\"customNodes\":false,\"customCertificates\":false,\"title\":\"安全合规、高速稳定的基础设施建设\",\"subtitle\":\"遍布全球的基础设施节点为用户提供快速稳定、智能可靠的服务\",\"heading\":\"全球基础设施\",\"intro\":\"布局全球多个地理区域，提供高速稳定的云联接网络\",\"buttonLabel\":\"了解详情\"}'
    UNION ALL
    SELECT 'campaigns', 'zh-cn', '{\"items\":[]}'
    UNION ALL
    SELECT 'hero', 'zh-cn', '{\"hideBanner\":false,\"customBanners\":false,\"hideQuick\":false,\"customQuick\":false}'
    UNION ALL
    SELECT 'homeGoods', 'zh-cn', '{\"hidden\":false,\"custom\":false}'
    UNION ALL
    SELECT 'homeCloud', 'zh-cn', '{\"hidden\":false,\"custom\":false,\"title\":\"一站式助力企业业务发展的云市场\",\"subtitle\":\"满足多样化的需求服务、打造为客户赋能的全过程生态体系\"}'
    UNION ALL
    SELECT 'homeSolutions', 'zh-cn', '{\"hidden\":false,\"custom\":false,\"title\":\"行业解决方案\",\"subtitle\":\"为您的企业提供全方位的数字化转型服务\"}'
    UNION ALL
    SELECT 'homeCard', 'zh-cn', '{\"hidden\":false,\"skipCampaign\":false,\"showTips\":false}'
    UNION ALL
    SELECT 'company', 'zh-cn', '{\"customStats\":false,\"customCulture\":false,\"customTimeline\":false,\"customCertificates\":false,\"hideFeedback\":false,\"customFaq\":false,\"titleMode\":\"site\",\"intro\":\"爱心、责任、诚信、双赢、合作、创新\",\"cultureTitle\":\"企业文化\",\"cultureIntro\":\"corporateCulture\",\"feedbackTitle\":\"意见反馈信息\",\"feedbackLabel\":\"立即提交\"}'
    UNION ALL
    SELECT 'solutionWebsite', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"网站解决方案\",\"intro\":\"采用WAF防火墙、DDoS防护、入侵检测系统(IDS)及定期渗透测试，构建企业级安全屏障\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"我们的解决方案采用多层架构设计，通过合理的系统组件配置，实现高可用、高性能的网站服务：\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}'
    UNION ALL
    SELECT 'solutionGamePlan', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"游戏云解决方案\",\"intro\":\"我们不仅提供工具，更提供一套强大的综合解决方案，旨在赋能游戏开发者，攻克从核心技术优化到玩家沉浸感打造的全方位挑战。我们的目标是让您能更专注于创意本身，而将性能、稳定与体验的难题交给我们解决。\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"游戏云解决方案采用最新的微服务架构，实现高可用、高性能、高扩展的游戏服务平台。支持容器化部署，自动扩缩容，智能负载均衡等特性。\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}'
    UNION ALL
    SELECT 'solutionMobile', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"移动云解决方案\",\"intro\":\"面对移动业务的高速发展和数字化转型需求，我们提供端到端的移动云整体解决方案。通过创新的资源调度、智能的安全管控和可靠的运维保障，我们不仅致力于实现计算、存储、网络资源的最优配置与最高效利用，更构建了全链路的数据安全和业务连续性保障体系，确保您的移动应用、移动办公、物联网等业务在安全、可靠、高效的云环境中稳定运行和持续创新。\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"我们的移动云解决方案采用分布式架构设计，通过多层级的服务节点部署，实现全球化的业务覆盖。系统包含：\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}'
    UNION ALL
    SELECT 'solutionFinance', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"金融云解决方案\",\"intro\":\"面对金融行业数字化转型与严格监管的双重挑战，我们提供安全合规、智能敏捷的金融云解决方案，为银行、证券、保险、互联网金融等机构构建坚实可靠的数字底座，赋能业务创新、提升运营效率、实现价值最大化，在合规框架下加速金融服务的智能化升级。\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"我们的金融解决方案采用分布式架构设计，通过多层级的服务节点部署，实现全渠道的金融业务运营。系统包含：\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}'
    UNION ALL
    SELECT 'solutionEcommerce', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"电商云解决方案\",\"intro\":\"面对电商业务的指数级增长与复杂多变的商业环境，我们推出全栈式电商云解决方案，专为应对海量交易、突发流量与快速业务迭代而深度优化。我们不止提供基础设施，更构建从底层弹性资源到顶层智能应用的完整技术生态，助您在瞬息万变的市场中始终保持敏捷、稳定与竞争力。\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"我们的电商解决方案采用分布式架构设计，通过多层级的服务节点部署，实现全渠道的商业运营。系统包含：\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}'
    UNION ALL
    SELECT 'guarantee', 'zh-cn', '{\"customTerms\":false,\"title\":\"百分服务，助您上云无忧\",\"intro\":\"匠心打造完整的VIP会员服务体系，为国内国际用户提供多种服务支持和服务保障让用户尊享售后服务，让云端部署更轻松、更高效\"}'
    UNION ALL
    SELECT 'productIntro', 'zh-cn', '{\"pages\":[]}'
    UNION ALL
    SELECT 'agent', 'zh-cn', '{\"primaryHidden\":false,\"customproducts\":false,\"customadvantages\":false,\"customsteps\":false,\"customsupport\":false,\"customconditions\":false,\"customFaq\":false,\"title\":\"代理商招募计划全面启动\",\"intro\":\"海量资源 · 轻松部署 · 代理无忧 · 合作共赢\",\"primaryLabel\":\"立即加入\",\"productsTitle\":\"开放产品能力\",\"advantagesTitle\":\"合作优势\",\"stepsTitle\":\"合作流程\",\"supportTitle\":\"合作支持\",\"conditionsTitle\":\"合作条件\"}'
    UNION ALL
    SELECT 'cps', 'zh-cn', '{\"primaryHidden\":false,\"secondaryHidden\":false,\"customadvantages\":false,\"customsteps\":false,\"custommethods\":false,\"customsale\":false,\"customrules\":false,\"title\":\"邀好友上云，赢35%返现奖励\",\"intro\":\"个人用户可通过实名认证成为推广大使，在社交平台或个人站点发布专属推广链接获得关联客户，关联客户下单即可获得返现奖励。\",\"primaryLabel\":\"立即加入\",\"secondaryLabel\":\"立即开始推广\",\"advantagesTitle\":\"推广优势\",\"stepsTitle\":\"加入云推官\",\"methodsTitle\":\"推广方式\",\"saleTitle\":\"代销优势\",\"rulesTitle\":\"代销规则\"}'
    UNION ALL
    SELECT 'cloudGuide', 'zh-cn', '{\"customColumns\":false,\"customregions\":false,\"customFaq\":false,\"title\":\"云服务器选购指南\",\"intro\":\"云服务器提供灵活、可调整的计算资源。不同的业务场景在 CPU、内存、硬盘和带宽等方面有不同的需求。本文将帮助您了解配置差异，选择更合适的方案。\"}'
    UNION ALL
    SELECT 'bt', 'zh-cn', '{\"demoHidden\":false,\"customfeatures\":false,\"customsystems\":false,\"customFaq\":false,\"demoLabel\":\"查看演示\",\"featuresTitle\":\"核心能力\",\"systemsTitle\":\"系统支持\"}'
    UNION ALL
    SELECT 'document', 'zh-cn', '{\"title\":\"文档中心\",\"intro\":\"整合全系列产品的常见使用问题与开发文档，为您提供方便快捷的自助式指导服务，帮助您快速玩转云端。\",\"placeholder\":\"请输入关键词搜索文档...\",\"listTitle\":\"文档内容\"}'
    UNION ALL
    SELECT 'siteNotice', 'zh-cn', '{\"enabled\":false,\"persistent\":false,\"zone\":\"Asia/Shanghai\"}'
    UNION ALL
    SELECT 'authCommon', 'zh-tw', '{\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authLogin', 'zh-tw', '{\"rememberMethod\":false,\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authRegist', 'zh-tw', '{\"collapseExtras\":false,\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authForget', 'zh-tw', '{\"showSteps\":false,\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authOauth', 'zh-tw', '{\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'domainIntro', 'zh-tw', '{\"title\":\"域名注冊與管理一站服務\",\"description\":\"百余款域名后綴隨心選，新用戶注冊COM域名僅需33元！\",\"placeholder\":\"請輸入您要注冊的域名\",\"recommendTitle\":\"域名注冊價格\",\"recommendDescription\":\"多規格實例組合，輕松應對不同應用場景的個性化算力訴求\"}'
    UNION ALL
    SELECT 'domainCatalog', 'zh-tw', '{\"items\":[]}'
    UNION ALL
    SELECT 'contacts', 'zh-tw', '{\"items\":[]}'
    UNION ALL
    SELECT 'contactGroups', 'zh-tw', '{\"items\":[]}'
    UNION ALL
    SELECT 'footerContacts', 'zh-tw', '{\"custom\":false}'
    UNION ALL
    SELECT 'siteFooter', 'zh-tw', '{\"custom\":false}'
    UNION ALL
    SELECT 'footerServices', 'zh-tw', '{\"custom\":false,\"customFriends\":false}'
    UNION ALL
    SELECT 'siteNavigation', 'zh-tw', '{\"custom\":false}'
    UNION ALL
    SELECT 'siteBrand', 'zh-tw', '{\"header\":\"\",\"headerDark\":\"\",\"footer\":\"\",\"footerDark\":\"\"}'
    UNION ALL
    SELECT 'siteSidebar', 'zh-tw', '{\"custom\":false}'
    UNION ALL
    SELECT 'homePartners', 'zh-tw', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false,\"filters\":false,\"showNames\":false}'
    UNION ALL
    SELECT 'homeAdvantages', 'zh-tw', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false}'
    UNION ALL
    SELECT 'homeMap', 'zh-tw', '{\"hidden\":false,\"buttonHidden\":false,\"customNodes\":false,\"customCertificates\":false,\"title\":\"安全合規、高速穩定的基礎設施建設\",\"subtitle\":\"遍布全球的基礎設施節點為用戶提供快速穩定、智能可靠的服務\",\"heading\":\"全球基礎設施\",\"intro\":\"布局全球多個地理區域，提供高速穩定的云聯接網絡\",\"buttonLabel\":\"了解詳情\"}'
    UNION ALL
    SELECT 'campaigns', 'zh-tw', '{\"items\":[]}'
    UNION ALL
    SELECT 'hero', 'zh-tw', '{\"hideBanner\":false,\"customBanners\":false,\"hideQuick\":false,\"customQuick\":false}'
    UNION ALL
    SELECT 'homeGoods', 'zh-tw', '{\"hidden\":false,\"custom\":false}'
    UNION ALL
    SELECT 'homeCloud', 'zh-tw', '{\"hidden\":false,\"custom\":false,\"title\":\"一站式助力企業業務發展的云市場\",\"subtitle\":\"滿足多樣化的需求服務、打造為客戶賦能的全過程生態體系\"}'
    UNION ALL
    SELECT 'homeSolutions', 'zh-tw', '{\"hidden\":false,\"custom\":false,\"title\":\"行業解決方案\",\"subtitle\":\"為您的企業提供全方位的數字化轉型服務\"}'
    UNION ALL
    SELECT 'homeCard', 'zh-tw', '{\"hidden\":false,\"skipCampaign\":false,\"showTips\":false}'
    UNION ALL
    SELECT 'company', 'zh-tw', '{\"customStats\":false,\"customCulture\":false,\"customTimeline\":false,\"customCertificates\":false,\"hideFeedback\":false,\"customFaq\":false,\"titleMode\":\"site\",\"intro\":\"愛心、責任、誠信、雙贏、合作、創新\",\"cultureTitle\":\"企業文化\",\"cultureIntro\":\"corporateCulture\",\"feedbackTitle\":\"意見反饋信息\",\"feedbackLabel\":\"立即提交\"}'
    UNION ALL
    SELECT 'solutionWebsite', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"網站解決方案\",\"intro\":\"采用WAF防火墻、DDoS防護、入侵檢測系統(IDS)及定期滲透測試，構建企業級安全屏障\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"我們的解決方案采用多層架構設計，通過合理的系統組件配置，實現高可用、高性能的網站服務：\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}'
    UNION ALL
    SELECT 'solutionGamePlan', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"游戲云解決方案\",\"intro\":\"我們不僅提供工具，更提供一套強大的綜合解決方案，旨在賦能游戲開發者，攻克從核心技術優化到玩家沉浸感打造的全方位挑戰。我們的目標是讓您能更專注于創意本身，而將性能、穩定與體驗的難題交給我們解決。\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"游戲云解決方案采用最新的微服務架構，實現高可用、高性能、高擴展的游戲服務平臺。支持容器化部署，自動擴縮容，智能負載均衡等特性。\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}'
    UNION ALL
    SELECT 'solutionMobile', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"移動云解決方案\",\"intro\":\"面對移動業務的高速發展和數字化轉型需求，我們提供端到端的移動云整體解決方案。通過創新的資源調度、智能的安全管控和可靠的運維保障，我們不僅致力于實現計算、存儲、網絡資源的最優配置與最高效利用，更構建了全鏈路的數據安全和業務連續性保障體系，確保您的移動應用、移動辦公、物聯網等業務在安全、可靠、高效的云環境中穩定運行和持續創新。\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"我們的移動云解決方案采用分布式架構設計，通過多層級的服務節點部署，實現全球化的業務覆蓋。系統包含：\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}'
    UNION ALL
    SELECT 'solutionFinance', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"金融云解決方案\",\"intro\":\"面對金融行業數字化轉型與嚴格監管的雙重挑戰，我們提供安全合規、智能敏捷的金融云解決方案，為銀行、證券、保險、互聯網金融等機構構建堅實可靠的數字底座，賦能業務創新、提升運營效率、實現價值最大化，在合規框架下加速金融服務的智能化升級。\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"我們的金融解決方案采用分布式架構設計，通過多層級的服務節點部署，實現全渠道的金融業務運營。系統包含：\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}'
    UNION ALL
    SELECT 'solutionEcommerce', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"電商云解決方案\",\"intro\":\"面對電商業務的指數級增長與復雜多變的商業環境，我們推出全棧式電商云解決方案，專為應對海量交易、突發流量與快速業務迭代而深度優化。我們不止提供基礎設施，更構建從底層彈性資源到頂層智能應用的完整技術生態，助您在瞬息萬變的市場中始終保持敏捷、穩定與競爭力。\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"我們的電商解決方案采用分布式架構設計，通過多層級的服務節點部署，實現全渠道的商業運營。系統包含：\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}'
    UNION ALL
    SELECT 'guarantee', 'zh-tw', '{\"customTerms\":false,\"title\":\"百分服務，助您上云無憂\",\"intro\":\"匠心打造完整的VIP會員服務體系，為國內國際用戶提供多種服務支持和服務保障讓用戶尊享售后服務，讓雲端部署更輕松、更高效\"}'
    UNION ALL
    SELECT 'productIntro', 'zh-tw', '{\"pages\":[]}'
    UNION ALL
    SELECT 'agent', 'zh-tw', '{\"primaryHidden\":false,\"customproducts\":false,\"customadvantages\":false,\"customsteps\":false,\"customsupport\":false,\"customconditions\":false,\"customFaq\":false,\"title\":\"代理商招募計劃全面啟動\",\"intro\":\"海量資源 · 輕松部署 · 代理無憂 · 合作共贏\",\"primaryLabel\":\"立即加入\",\"productsTitle\":\"開放產品能力\",\"advantagesTitle\":\"合作優勢\",\"stepsTitle\":\"合作流程\",\"supportTitle\":\"合作支持\",\"conditionsTitle\":\"合作條件\"}'
    UNION ALL
    SELECT 'cps', 'zh-tw', '{\"primaryHidden\":false,\"secondaryHidden\":false,\"customadvantages\":false,\"customsteps\":false,\"custommethods\":false,\"customsale\":false,\"customrules\":false,\"title\":\"邀好友上云，贏35%返現獎勵\",\"intro\":\"個人用戶可通過實名認證成為推廣大使，在社交平臺或個人站點發布專屬推廣鏈接獲得關聯客戶，關聯客戶下單即可獲得返現獎勵。\",\"primaryLabel\":\"立即加入\",\"secondaryLabel\":\"立即開始推廣\",\"advantagesTitle\":\"推廣優勢\",\"stepsTitle\":\"加入云推官\",\"methodsTitle\":\"推廣方式\",\"saleTitle\":\"代銷優勢\",\"rulesTitle\":\"代銷規則\"}'
    UNION ALL
    SELECT 'cloudGuide', 'zh-tw', '{\"customColumns\":false,\"customregions\":false,\"customFaq\":false,\"title\":\"雲服務器選購指南\",\"intro\":\"雲服務器提供靈活、可調整的計算資源。不同的業務場景在 CPU、內存、硬盤和帶寬等方面有不同的需求。本文將幫助您了解配置差異，選擇更合適的方案。\"}'
    UNION ALL
    SELECT 'bt', 'zh-tw', '{\"demoHidden\":false,\"customfeatures\":false,\"customsystems\":false,\"customFaq\":false,\"demoLabel\":\"查看演示\",\"featuresTitle\":\"核心能力\",\"systemsTitle\":\"系統支持\"}'
    UNION ALL
    SELECT 'document', 'zh-tw', '{\"title\":\"文檔中心\",\"intro\":\"整合全系列產品的常見使用問題與開發文檔，為您提供方便快捷的自助式指導服務，幫助您快速玩轉雲端。\",\"placeholder\":\"請輸入關鍵詞搜索文檔...\",\"listTitle\":\"文檔內容\"}'
    UNION ALL
    SELECT 'siteNotice', 'zh-tw', '{\"enabled\":false,\"persistent\":false,\"zone\":\"Asia/Shanghai\"}'
    UNION ALL
    SELECT 'authCommon', 'en-us', '{\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authLogin', 'en-us', '{\"rememberMethod\":false,\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authRegist', 'en-us', '{\"collapseExtras\":false,\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authForget', 'en-us', '{\"showSteps\":false,\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'authOauth', 'en-us', '{\"display\":\"inherit\"}'
    UNION ALL
    SELECT 'domainIntro', 'en-us', '{\"title\":\"One-stop domain registration and management\",\"description\":\"Choose from over a hundred domain extensions. New users can register a COM domain for just CNY 33!\",\"placeholder\":\"Enter the domain name you want to register\",\"recommendTitle\":\"Domain registration prices\",\"recommendDescription\":\"Flexible combinations of instance specifications to meet your computing needs across different application scenarios\"}'
    UNION ALL
    SELECT 'domainCatalog', 'en-us', '{\"items\":[]}'
    UNION ALL
    SELECT 'contacts', 'en-us', '{\"items\":[]}'
    UNION ALL
    SELECT 'contactGroups', 'en-us', '{\"items\":[]}'
    UNION ALL
    SELECT 'footerContacts', 'en-us', '{\"custom\":false}'
    UNION ALL
    SELECT 'siteFooter', 'en-us', '{\"custom\":false}'
    UNION ALL
    SELECT 'footerServices', 'en-us', '{\"custom\":false,\"customFriends\":false}'
    UNION ALL
    SELECT 'siteNavigation', 'en-us', '{\"custom\":false}'
    UNION ALL
    SELECT 'siteBrand', 'en-us', '{\"header\":\"\",\"headerDark\":\"\",\"footer\":\"\",\"footerDark\":\"\"}'
    UNION ALL
    SELECT 'siteSidebar', 'en-us', '{\"custom\":false}'
    UNION ALL
    SELECT 'homePartners', 'en-us', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false,\"filters\":false,\"showNames\":false}'
    UNION ALL
    SELECT 'homeAdvantages', 'en-us', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false}'
    UNION ALL
    SELECT 'homeMap', 'en-us', '{\"hidden\":false,\"buttonHidden\":false,\"customNodes\":false,\"customCertificates\":false,\"title\":\"Infrastructure construction\",\"subtitle\":\"Global infrastructure nodes provide users with fast, stable, intelligent, and reliable services\",\"heading\":\"Global infrastructure\",\"intro\":\"Layout in multiple geographical regions around the world, providing high-speed and stable cloud connectivity networks\",\"buttonLabel\":\"Learn more\"}'
    UNION ALL
    SELECT 'campaigns', 'en-us', '{\"items\":[]}'
    UNION ALL
    SELECT 'hero', 'en-us', '{\"hideBanner\":false,\"customBanners\":false,\"hideQuick\":false,\"customQuick\":false}'
    UNION ALL
    SELECT 'homeGoods', 'en-us', '{\"hidden\":false,\"custom\":false}'
    UNION ALL
    SELECT 'homeCloud', 'en-us', '{\"hidden\":false,\"custom\":false,\"title\":\"A one-stop cloud marketplace that empowers enterprise business development\",\"subtitle\":\"Meet diverse demand services and build a whole-process ecosystem that empowers customers\"}'
    UNION ALL
    SELECT 'homeSolutions', 'en-us', '{\"hidden\":false,\"custom\":false,\"title\":\"Industry Solutions\",\"subtitle\":\"Provide comprehensive digital transformation services for your enterprise\"}'
    UNION ALL
    SELECT 'homeCard', 'en-us', '{\"hidden\":false,\"skipCampaign\":false,\"showTips\":false}'
    UNION ALL
    SELECT 'company', 'en-us', '{\"customStats\":false,\"customCulture\":false,\"customTimeline\":false,\"customCertificates\":false,\"hideFeedback\":false,\"customFaq\":false,\"titleMode\":\"site\",\"intro\":\"Love, Responsibility, Integrity, Win-Win, Cooperation, Innovation\",\"cultureTitle\":\"Corporate Culture\",\"cultureIntro\":\"Corporate culture\",\"feedbackTitle\":\"Feedback Information\",\"feedbackLabel\":\"Submit Now\"}'
    UNION ALL
    SELECT 'solutionWebsite', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"Website Solution\",\"intro\":\"Enterprise-grade security with WAF, DDoS protection, IDS, and penetration testing\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Providing comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Advanced technical architecture for reliable website services\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Multi-layer architecture for highly available, high-performance website services:\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Traditional architectures limit innovation and growth in competitive market\"}'
    UNION ALL
    SELECT 'solutionGamePlan', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"Game Cloud Solution\",\"intro\":\"Empowering game developers with comprehensive cloud solutions for better performance and player experience.\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Providing comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Advanced technical architecture for reliable website services\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Microservices architecture for high-availability, high-performance gaming services\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Traditional architectures limit innovation and growth in competitive gaming industry\"}'
    UNION ALL
    SELECT 'solutionMobile', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"Mobile Cloud Solution\",\"intro\":\"End-to-end mobile cloud solutions for fast-growing mobile business and digital transformation needs.\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Providing comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Advanced technical architecture for reliable website services\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Distributed architecture with multi-level service nodes for global business coverage\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Traditional architectures limit innovation and growth in competitive mobile industry\"}'
    UNION ALL
    SELECT 'solutionFinance', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"Financial Cloud Solution\",\"intro\":\"Providing secure, compliant financial cloud solutions for digital transformation in banking, securities, insurance, and internet finance industries.\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Providing comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Advanced technical architecture for reliable website services\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Our financial solution uses distributed architecture with multi-level service deployment\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Traditional architectures limit innovation and growth in competitive financial sector\"}'
    UNION ALL
    SELECT 'solutionEcommerce', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"E-commerce Cloud Solution\",\"intro\":\"We have launched a full stack e-commerce cloud solution, which is deeply optimized to cope with massive transactions, sudden traffic, and rapid business iteration.\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Provide comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Adopting advanced technical architecture to provide reliable website services for you\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Our e-commerce solution adopts a distributed architecture design, achieving omnichannel business operations through multi-level service node deployment. The system includes:\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Facing rapid industry iteration and fierce competition, traditional technical architectures and operation models have become invisible ceilings restricting product innovation and growth.\"}'
    UNION ALL
    SELECT 'guarantee', 'en-us', '{\"customTerms\":false,\"title\":\"Premium Service, Cloud with Confidence\",\"intro\":\"Complete VIP service system providing comprehensive support for domestic and international users\"}'
    UNION ALL
    SELECT 'productIntro', 'en-us', '{\"pages\":[]}'
    UNION ALL
    SELECT 'agent', 'en-us', '{\"primaryHidden\":false,\"customproducts\":false,\"customadvantages\":false,\"customsteps\":false,\"customsupport\":false,\"customconditions\":false,\"customFaq\":false,\"title\":\"Agent Recruitment Program Fully Launched\",\"intro\":\"Massive Resources · Easy Deployment · Worry-Free Agency · Win-Win Cooperation\",\"primaryLabel\":\"Join Now\",\"productsTitle\":\"Open Product Capabilities\",\"advantagesTitle\":\"Cooperation Advantages\",\"stepsTitle\":\"Cooperation Process\",\"supportTitle\":\"Cooperation Support\",\"conditionsTitle\":\"Cooperation Conditions\"}'
    UNION ALL
    SELECT 'cps', 'en-us', '{\"primaryHidden\":false,\"secondaryHidden\":false,\"customadvantages\":false,\"customsteps\":false,\"custommethods\":false,\"customsale\":false,\"customrules\":false,\"title\":\"Invite Friends to the Cloud, Win 35% Cashback Rewards\",\"intro\":\"Individual users can become promotion ambassadors through real-name authentication, publish exclusive promotion links on social platforms or personal sites to acquire associated customers, and receive cashback rewards when associated customers place orders.\",\"primaryLabel\":\"Join Now\",\"secondaryLabel\":\"Start Promoting Now\",\"advantagesTitle\":\"Promotion Advantages\",\"stepsTitle\":\"Join Cloud Promotion Officer\",\"methodsTitle\":\"Promotion Methods\",\"saleTitle\":\"Distributor Advantages\",\"rulesTitle\":\"Distributor Rules\"}'
    UNION ALL
    SELECT 'cloudGuide', 'en-us', '{\"customColumns\":false,\"customregions\":false,\"customFaq\":false,\"title\":\"Cloud Server Buying Guide\",\"intro\":\"Cloud servers provide flexible computing resources. Different workloads have different CPU, memory, storage, and bandwidth needs. Use this guide to understand the options and find a suitable setup.\"}'
    UNION ALL
    SELECT 'bt', 'en-us', '{\"demoHidden\":false,\"customfeatures\":false,\"customsystems\":false,\"customFaq\":false,\"demoLabel\":\"View demo\",\"featuresTitle\":\"Core features\",\"systemsTitle\":\"Supported systems\"}'
    UNION ALL
    SELECT 'document', 'en-us', '{\"title\":\"Documentation Center\",\"intro\":\"Integrate common usage questions and development documentation for the full range of products, providing you with convenient and fast self-service guidance to help you quickly master the cloud.\",\"placeholder\":\"Please enter keywords to search documents...\",\"listTitle\":\"Document Content\"}'
    UNION ALL
    SELECT 'siteNotice', 'en-us', '{\"enabled\":false,\"persistent\":false,\"zone\":\"Asia/Shanghai\"}'
) AS d
WHERE NOT EXISTS (SELECT 1 FROM `idcsmart_addon_idcsmart_huixinyun_site_content` AS old
    WHERE old.section_key=CONVERT(d.section_key USING ascii) AND old.language=CONVERT(d.language USING ascii));"
);

Db::execute(
    "SET @hui_content_plugin = 'IdcsmartHuixinyun';"
);

Db::execute(
    "SET @hui_content_title = '官网栏目与认证页管理';"
);

Db::execute(
    "SET @hui_content_parent = (SELECT MIN(`id`) FROM `idcsmart_auth`
    WHERE `module`='addon' AND `plugin`=@hui_content_plugin AND `title`='盒子云模板控制器');"
);

Db::execute(
    "SET @hui_content_order = (SELECT COALESCE(MAX(`order`),0) + 1 FROM `idcsmart_auth`);"
);

Db::execute(
    "INSERT INTO `idcsmart_auth` (`title`,`url`,`order`,`parent_id`,`module`,`plugin`,`description`)
SELECT @hui_content_title,'plugin/idcsmart_huixinyun/site_content_new.htm',@hui_content_order,
    COALESCE(@hui_content_parent,0),'addon',@hui_content_plugin,'管理官网公开栏目、联系资料和登录注册页展示' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `idcsmart_auth`
    WHERE `module`='addon' AND `plugin`=@hui_content_plugin AND `title`=@hui_content_title);"
);

Db::execute(
    "SET @hui_content_auth = (SELECT MIN(`id`) FROM `idcsmart_auth`
    WHERE `module`='addon' AND `plugin`=@hui_content_plugin AND `title`=@hui_content_title);"
);

Db::execute(
    "SET @hui_content_prefix = CONCAT_WS(CHAR(92),'addon','idcsmart_huixinyun','controller','SiteContentController::');"
);

Db::execute(
    "SET @hui_content_read = CONCAT(@hui_content_prefix, 'index');"
);

Db::execute(
    "SET @hui_content_write = CONCAT(@hui_content_prefix, 'update');"
);

Db::execute(
    "INSERT INTO `idcsmart_auth_rule` (`name`,`title`,`module`,`plugin`)
SELECT new_rule.rule_name,'','addon',@hui_content_plugin
FROM (SELECT @hui_content_read AS rule_name UNION ALL SELECT @hui_content_write) new_rule
WHERE NOT EXISTS (SELECT 1 FROM `idcsmart_auth_rule` r WHERE r.`name`=new_rule.rule_name);"
);

Db::execute(
    "INSERT INTO `idcsmart_auth_rule_link` (`auth_rule_id`,`auth_id`)
SELECT r.`id`, @hui_content_auth FROM `idcsmart_auth_rule` r
WHERE r.`name` IN (@hui_content_read,@hui_content_write) AND r.`module`='addon' AND r.`plugin`=@hui_content_plugin
AND NOT EXISTS (SELECT 1 FROM `idcsmart_auth_rule_link` l WHERE l.`auth_id`=@hui_content_auth AND l.`auth_rule_id`=r.`id`);"
);
