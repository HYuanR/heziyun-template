-- 盒子云控制器全新安装专用。需智简魔方及原插件文件，覆盖插件目录的 divcloud.sql 后由插件安装器执行。

-- 保留原厂基础表和预置数据。系统权限由插件 auth.php 注册。已安装的站点请用 huixin-site-content.sql。

SET NAMES utf8mb4;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_banner');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_banner` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `img` varchar(255) NOT NULL COMMENT '轮播图链接',
  `title` text NOT NULL COMMENT '轮播图标题或 HTML/CSS',
  `details` text NOT NULL COMMENT '轮播图详情或 HTML/CSS',
  `url` varchar(255) NOT NULL COMMENT '跳转链接',
  `time` varchar(255) NOT NULL COMMENT '添加时间',
  `small` text DEFAULT NULL COMMENT '轮播图小标签或 HTML/CSS',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_banner` (`id`, `img`, `title`, `details`, `url`, `time`, `small`)
SELECT 13, '/storage/uploads/6962580baa525.webp', '购买（blue-v10）（hot-模板）请联系qq：213881649', '（blueLabel-新年新气象，2025 开年钜惠来袭！）购买（blue-v10模板）模板请联系qq：213881649', '/cart/goodsList.htm', '1768052748', '（blueGradient-软硬件高阶优化,极致性能,性价之王（orange-重磅出击））' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 14, '/storage/uploads/69625831ad7c9.mp4', '2025开年大促', '2025开年云钜惠，限时助力企业数字化转型！超值云计算套餐，涵盖存储、算力与安全，一站式解决方案加速您的业务升级。', '/elasticCloud.html', '1768052786', NULL FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_block');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_block` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `title` varchar(255) NOT NULL COMMENT '标题',
  `tips` varchar(255) NOT NULL COMMENT '小标题',
  `img` varchar(255) NOT NULL COMMENT '图标',
  `url` varchar(255) NOT NULL COMMENT '跳转地址',
  `time` varchar(255) NOT NULL COMMENT '发布时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_block` (`id`, `title`, `tips`, `img`, `url`, `time`)
SELECT 1, '了解盒子云计算', '专业的云计算服务提供 商', '/upload/b8f5810c7d31899b18ed2716985a55671768053215.png', '/company.html', '1739179292' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 2, '专业在线客服', '专业的售后技术工程师', '/upload/b6af793d384f2f2ec1d0b845c95706c31768053221.png', '/cart/goodsList.htm', '1739280457' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 3, '2025 开年钜惠', '十项高防云服务终身七 折优惠', '/upload/2f169f5a8ee6138172260a1e0bf962c71768053224.png', '/cart/goodsList.htm', '1739280497' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 4, '注册尊享好礼', '注册送 10 元门店代金 券', '/upload/1bcac607bf6606f403204322e801ca781768053227.png', '/regist.htm', '1743853720' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, '甄选优品，云上特惠', '香港服务器低至 9.9  元/月', '/upload/81d88ad8dd0de4dfd97bca01d55ef84e1768053231.png', '/cart/goodsList.htm', '1743853781' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 6, '前往购物车', '购物车列表', '/upload/b6d499a20835d430a7472f6311eeaad61768053270.png', '/cart/goodsList.htm', '1768053270' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_check');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_check` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `a` varchar(255) DEFAULT NULL,
  `b` text,
  `c` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_check` (`id`, `a`, `b`, `c`)
SELECT 1, 'wMyLo6lE7nTYazkpUJqTYH8SEmlMIrbj', 'RurV8b8UT9f2dlj2HSpzt7mV8JPD69OfPsLOW39yH5LUogGzzcFoKShEdOERH9kKQUheOcs6UHFt9H3H7nD32Jvv+zY+D7GRGkXLJSe+lxLnWNw1uUI8nNvdxzL0Fo+u0laJERrG99oT+NDnqNYCFujC8FQqvrtDncl9ENIOwzEQW34zO+V+hRtuo2vnCuhLtT5Fa+4+MRVet9l8z/y4eULFP0qYdmj6yZX8AuobQhfn3NG+hLwtYZTA52/ov34d0dEu+bvtXoSEQYwKZ4I56OWvnn5IQ0oDA1vT+Q8Lp/Os0DUHtGRFl+eX0JfDrbuB', '135c4e57c7a9017e5bba925392b2d874ea81544476bbcf1ca696e533f58aa1fa' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_company_base');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_company_base` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `tips` text NOT NULL,
  `param_tit1` varchar(255) NOT NULL,
  `param_tips1` varchar(255) NOT NULL,
  `param_tit2` varchar(255) NOT NULL,
  `param_tips2` varchar(255) NOT NULL,
  `param_tit3` varchar(255) NOT NULL,
  `param_tips3` varchar(255) NOT NULL,
  `param_tit4` varchar(255) NOT NULL,
  `param_tips4` varchar(255) NOT NULL,
  `img` varchar(64) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_company_base` (`id`, `title`, `tips`, `param_tit1`, `param_tips1`, `param_tit2`, `param_tips2`, `param_tit3`, `param_tips3`, `param_tit4`, `param_tips4`, `img`)
SELECT 1, '盒子云网络科技有限公司', '盒子云网络科技有限公司盒子云网络科技有限公司盒子云网络科技有限公司盒子云网络科技有限公司', '10年', '系统开发经验', '36年', '软件著作权', '88家', '合作企业', '6666+', '服务客户', '/storage/uploads/6962635046501.png' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_company_cert');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_company_cert` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `tips` text NOT NULL,
  `img` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_company_cert` (`id`, `title`, `tips`, `img`)
SELECT 1, '追逐梦想，扬帆起航', '心向远方，不负韶华', '/storage/uploads/6962636d6bdd1.png' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_company_time');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_company_time` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` int(11) NOT NULL,
  `title` text NOT NULL,
  `tips` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_company_time` (`id`, `date`, `title`, `tips`)
SELECT 1, 2024, '追逐梦想，扬帆起航', '心向远方，不负韶华' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_cooperate');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_cooperate` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `name` varchar(255) NOT NULL COMMENT '名称',
  `url` varchar(255) NOT NULL COMMENT '跳转地址',
  `img` varchar(255) NOT NULL COMMENT '图片',
  `status` int(11) NOT NULL COMMENT '状态',
  `createTime` varchar(255) NOT NULL COMMENT '添加时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_cooperate` (`id`, `name`, `url`, `img`, `status`, `createTime`)
SELECT 6, '盒子云', 'https://cloud.divcloud.cn/', '/storage/uploads/69625a7a68354.png', 1, '1768053371' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_friendship');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_friendship` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `titile` varchar(255) NOT NULL,
  `url` varchar(255) NOT NULL,
  `sort` int(11) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_friendship` (`id`, `titile`, `url`, `sort`)
SELECT 3, '宝塔面板', 'http://bt.cn', 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 4, '智简魔方', 'http://www.idcsmart.com', 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, '盒子云', 'https://cloud.divcloud.cn/', 1 FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_group');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_group` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `webname` varchar(255) NOT NULL,
  `groupname` varchar(255) NOT NULL,
  `qq` varchar(255) NOT NULL,
  `phone` varchar(255) NOT NULL,
  `icp` varchar(255) NOT NULL,
  `police` varchar(255) NOT NULL,
  `copyright` varchar(255) NOT NULL,
  `telecommunication` varchar(255) NOT NULL COMMENT '电信许可',
  `logo` varchar(255) NOT NULL,
  `logo1` varchar(255) NOT NULL,
  `wx` varchar(255) NOT NULL,
  `login_tit` varchar(255) DEFAULT NULL,
  `login_tips` varchar(255) DEFAULT NULL,
  `login_url` varchar(255) DEFAULT NULL,
  `login_urlname` varchar(255) DEFAULT NULL,
  `cooperate` int(11) NOT NULL DEFAULT '1',
  `card_title` varchar(255) NOT NULL DEFAULT '加入我们，立即开启您的云服务之旅！',
  `card_tips` varchar(255) NOT NULL DEFAULT '加入我们，立即开启您的云服务之旅！',
  `card_btnname` varchar(255) NOT NULL DEFAULT '立即咨询',
  `card_btnurl` varchar(255) NOT NULL DEFAULT '/',
  `card_img` varchar(255) NOT NULL DEFAULT 'https://cloud.divcloud.cn/storage/uploads/68da80bd768dd.gif',
  `card_align` int(11) NOT NULL DEFAULT '1',
  `is_client` int(11) NOT NULL DEFAULT '0',
  `map_param1` varchar(255) NOT NULL DEFAULT '170+',
  `map_param2` varchar(255) NOT NULL DEFAULT '34个',
  `map_param3` varchar(255) NOT NULL DEFAULT '2,800+',
  `map_param4` varchar(255) NOT NULL DEFAULT '101个',
  `client_url` INT NOT NULL DEFAULT 0,
  `cart_url` INT NOT NULL DEFAULT 0,
  `single` INT NOT NULL DEFAULT 1,
  `animation_status` INT NOT NULL DEFAULT 1,
  `cloud_app_tips` TEXT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_group` (`id`, `webname`, `groupname`, `qq`, `phone`, `icp`, `police`, `copyright`, `telecommunication`, `logo`, `logo1`, `wx`, `login_tit`, `login_tips`, `login_url`, `login_urlname`, `cooperate`, `card_title`, `card_tips`, `card_btnname`, `card_btnurl`, `card_img`, `card_align`, `is_client`, `map_param1`, `map_param2`, `map_param3`, `map_param4`, `cloud_app_tips`)
SELECT 1, '盒子云', 'xx市盒子云网络科技有限责任公司', '213881649', '199****1234', '皖ICP备19035140号', '皖公网安备19035140号', 'Copyright © 2020-2026 divcloud.cn. All Rights Reserved. 盒子云 版权所有 DivCloud', '粤B1 - B295983111', '/upload/2b382453869a65cbdef76f4af28275911768053677.png', '/upload/e445f64f7f8734ca3e8ff75eb7b8c5fb1768053677.png', '/upload/dc9214cdacb9440a3c74dc93848ab2521768053677.jpeg', '会员中心测试账号密码：18888888888', '👉购买v10模板请联系qq：213881649', '/cart/goodsList.htm', '🎉立即选购', 0, '加入我们，立即开启您的云服务之旅！', '加入我们，立即开启您的云服务之旅！', '立即咨询', '/cart/goodsList.htm', '/storage/uploads/69625b8341757.gif', 3, 0, '170+', '34个', '2,800+', '101个', '千帆携手众多优秀伙伴，覆盖广泛行业与品类产品，全面满足企业上云及多样化的业务应用需求。通过打造丰富的场景化解决方案、提供海量优质产品与服务、成功助力大量客户，与伙伴共同构建繁荣的云上生态，持续推动客户实现产业革新。' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_head');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_head` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `typeid` int(11) NOT NULL,
  `url` varchar(255) NOT NULL,
  `tips` varchar(255) NOT NULL,
  `recommend` int(11) NOT NULL DEFAULT '0' COMMENT '是否推荐',
  `style` int(11) NOT NULL DEFAULT '1' COMMENT '选择样式',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_head` (`id`, `title`, `typeid`, `url`, `tips`, `recommend`, `style`)
SELECT 1, '云服务器', 1, '/cart/goodsList.htm', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 2, '物理裸机', 1, '/cart/goodsList.htm', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 3, '域名注册', 1, '/cart/goodsList.htm', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 6, '网站云解决方案', 7, '/website.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 7, '金融云解决方案', 7, '/finance.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 8, '电商云解决方案', 7, '/ecommerce.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 9, '移动云解决方案', 7, '/mobile.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 10, '游戏云解决方案', 7, '/gamePlan.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 11, '服务保障', 3, '/cart/goodsList.htm', '连接你我共生未来', 1, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 14, '负载均衡', 3, '/new_Smell.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 15, '高性能计算集群', 4, '/cpsExtension.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 16, 'GPU 云服务器', 4, '/agent.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 18, '轻量对象存储（Lighthouse版）', 5, '/elasticCloud.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 19, 'FPGA 云服务器', 5, '/company.html', '连接你我共生未来', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 20, '物理服务器', 6, '/cart/goodsList.htm', '企业级物理机', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 21, '轻量应用服务器', 6, '/cart/goodsList.htm', '企业级云服务器', 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 22, 'cps推广', 8, '/cpsExtension.html', '快速建立合作伙伴生态，提升品牌在云游戏领域的影响力，驱动用户增长。', 1, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 23, '代理合作', 9, '/agent.html', '我们提供弹性、稳定、高性能的云服务器资源，是您各类业务上云的可靠基石。', 1, 1 FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_head_type');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_head_type` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `types` int(11) NOT NULL DEFAULT '1' COMMENT '所属一级分类',
  `recommend` int(11) NOT NULL DEFAULT '0' COMMENT '是否推荐',
  `style` int(11) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_head_type` (`id`, `title`, `types`, `recommend`, `style`)
SELECT 3, '网络', 1, 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 4, '云服务', 1, 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, '计算', 1, 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 6, '推荐', 1, 0, 1 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 7, '解决方案', 3, 1, 2 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 8, 'cps推广', 4, 1, 2 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 9, '合作伙伴', 4, 1, 2 FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_head_type_new');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_head_type_new` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `title` varchar(255) NOT NULL COMMENT '标题',
  `isJump` int(11) NOT NULL DEFAULT '0' COMMENT '(1下拉0跳转)',
  `url` varchar(255) DEFAULT NULL COMMENT '跳抓地址',
  `recommend` int(11) NOT NULL DEFAULT '0' COMMENT '1推荐0不推荐',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_head_type_new` (`id`, `title`, `isJump`, `url`, `recommend`)
SELECT 1, '产品中心', 1, '', 0 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 2, '服务保障', 0, '/guarantee.html', 0 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 3, '解决方案', 1, '', 0 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 4, '合作伙伴', 1, '', 0 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, '关于我们', 0, '/company.html', 0 FROM DUAL WHERE @hx_new
UNION ALL
SELECT 8, '产品介绍', 0, '/server/index.html', 1 FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_introduction');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_introduction` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `file` varchar(32) NOT NULL COMMENT '页面地址',
  `title` varchar(255) DEFAULT NULL COMMENT '页面标题',
  `keywords` text COMMENT '关键词',
  `description` text COMMENT '描述',
  `tips` text COMMENT '提示区域',
  `btn_name` varchar(32) DEFAULT NULL COMMENT '按钮名称',
  `btn_url` varchar(255) DEFAULT NULL COMMENT '按钮跳转地址',
  `banner` varchar(255) DEFAULT NULL COMMENT 'banner图',
  `region` varchar(255) DEFAULT NULL COMMENT '可选区域',
  `recommend` int(11) NOT NULL DEFAULT '1' COMMENT '产品推荐',
  `advantage` int(11) NOT NULL DEFAULT '1' COMMENT '产品优势',
  `functios` int(11) NOT NULL DEFAULT '1' COMMENT '产品功能',
  `scene` int(11) NOT NULL DEFAULT '1' COMMENT '应用场景',
  `compare` int(11) NOT NULL DEFAULT '1' COMMENT '产品对比',
  `sound` int(11) NOT NULL DEFAULT '1' COMMENT '客户之声',
  `myCustomer` int(11) NOT NULL DEFAULT '1' COMMENT '我们的客户',
  `Introduction` int(11) NOT NULL DEFAULT '1' COMMENT '快速入门',
  `code` text COMMENT '代码正文',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction` (`id`, `file`, `title`, `keywords`, `description`, `tips`, `btn_name`, `btn_url`, `banner`, `region`, `recommend`, `advantage`, `functios`, `scene`, `compare`, `sound`, `myCustomer`, `Introduction`, `code`)
SELECT 1, 'index', '云服务器（ECS）', '云服务器（ECS）', '云服务器（ECS）', '云服务器（ECS）是一种简单高效、安全可靠、弹性可伸缩的计算服务， 帮助您快速构建更稳定、安全的应用，提升运维效率，降低IT成本，使您更专注于核心业务创新', '立即订购', '/cart/goodsList.htm', '/storage/uploads/6962641f5c927.png', '华北一、华北二、华北三、华北四', 1, 1, 2, 1, 1, 1, 1, 1, '我是自定义页面' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_introduction_advantage');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_introduction_advantage` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ico` varchar(255) DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  `content` text,
  `main` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_advantage` (`id`, `ico`, `title`, `content`, `main`)
SELECT 4, '/storage/uploads/6962647155309.svg', '方便易用', '支持菜单界面和图形界面操作，通过 web 控制台快速创建与管理资源，可随时查看资源使用情况、操作日志及消费记录。 提供完善的 API 体系，便捷的将云服务器与您的内部监控、运营系统相结合。', 'index' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, '/storage/uploads/6962646a7c0a7.svg', '急速', '极速网络质量：优质的 BGP 公网，覆盖几乎所有网络运营商。无论您的客户使用哪家 ISP，均可享受相同的极速带宽体验。浪潮云同地域机房内网互通，底层均为万兆或千兆网络，保证内网通信质量。', 'index' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 6, '/storage/uploads/6962646355e63.svg', '安全保障', '用户之间100%的完全网络隔离，确保数据安全。 提供网络防火墙功能，对公网连接进行严格访问控制。 和VPC功能配合，可建立单个账号下的私有子网，支持您的内部安全管理需求。', 'index' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 7, '/storage/uploads/6962645e99972.svg', '稳定可靠', '按需灵活调整 单实例可用性达99.95%，多可用区多实例可用性达 99.99%，数据可靠性不低于99.9999%。宿主机故障时，云服务器实例可热迁移并快速恢复。云服务器本地磁盘采用RAID进行数据保护，防止数据丢失。', 'index' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 9, '/storage/uploads/6962645a50f51.svg', '灵活弹性', '按需灵活调整 CPU、内存。通过相关规则设置，可以按需自动扩展和缩减主机规模。支持按需、包周期两种计费方式，可以根据使用场景择优选择。', 'index' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 10, '/storage/uploads/6962645363b82.svg', '节约', 'ECS 实例及其网络部署均支持包年包月或按需计费购买，满足不同应用场景需求。您可按需购买，合理消费，无需预先采购、准备硬件资源，助您有效降低基础设施建设投入。', 'index' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_introduction_comment');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_introduction_comment` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `main` varchar(255) NOT NULL COMMENT '所属页面',
  `message` text NOT NULL COMMENT '客户评论',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_comment` (`id`, `main`, `message`)
SELECT 11, 'index', '加速高质量人才队伍的搭建' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 12, 'index', '系统帮我们减轻太多太多工作量了，设置也很方便，点赞' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 13, 'index', '实现了校招效率的大幅提升' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 14, 'index', '加速企业级应用场景的搭建' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 15, 'index', '实现了校招效率的大幅提升' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 16, 'index', '简历量相比同期实现了成倍增长' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 17, 'index', '人才库的功能很强大' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 18, 'index', '加速高质量人才队伍的搭建' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 19, 'index', '系统帮我们减轻太多太多工作量了，设置也很方便，点赞' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 20, 'index', '实现了校招效率的大幅提升' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 21, 'index', '加速企业级应用场景的搭建' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 22, 'index', '实现了校招效率的大幅提升' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 23, 'index', '简历量相比同期实现了成倍增长' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 24, 'index', '人才库的功能很强大' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 25, 'index', '加速高质量人才队伍的搭建' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 26, 'index', '系统帮我们减轻太多太多工作量了，设置也很方便，点赞' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 27, 'index', '实现了校招效率的大幅提升' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 28, 'index', '加速企业级应用场景的搭建' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 29, 'index', '实现了校招效率的大幅提升' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 30, 'index', '简历量相比同期实现了成倍增长' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 31, 'index', '人才库的功能很强大' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_introduction_compare');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_introduction_compare` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `main` varchar(255) NOT NULL,
  `item` text NOT NULL,
  `other` text NOT NULL,
  `my` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_compare` (`id`, `main`, `item`, `other`, `my`)
SELECT 8, 'index', '返佣额度', '15%左右（不含税，结算时需加除高额税费）', '纯18%收益' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 10, 'index', '结算周期', '每月下旬结算上月佣金', '订单确认5天后即可提现' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 11, 'index', '推广范围', '仅限个人用户推广', '个人、企业、团队皆可参与' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 12, 'index', '订单有效性', '优惠订单不计佣金', '折扣订单同样计算返佣' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 13, 'index', '技术支持', '需排队等待客服响应', '专属技术顾问1对1支持' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 14, 'index', '佣金阶梯', '固定比例，无增长机制', '推广量越大，佣金比例越高' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 15, 'index', '结算方式', '仅支持对公账户结算', '支持支付宝、微信、对公账户' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 16, 'index', '推广物料', '基础素材，需自行设计', '提供全套营销素材和文案' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 17, 'index', '数据报表', '每月1次数据同步', '	实时数据看板，随时查看' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 18, 'index', '客户归属', '客户流失后佣金终止', '客户长期绑定，持续收益' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_introduction_function_block');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_introduction_function_block` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `main` varchar(255) NOT NULL,
  `title` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_function_block` (`id`, `main`, `title`)
SELECT 9, 'index', '敏捷高效，轻松实现云端部署' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 10, 'index', '全方位防护，数据安全无忧\n' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 11, 'index', '卓越性能，赋能多样化业务' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_introduction_function_item');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_introduction_function_item` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ico` varchar(255) NOT NULL,
  `title` text NOT NULL,
  `main` varchar(255) NOT NULL,
  `content` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_function_item` (`id`, `ico`, `title`, `main`, `content`)
SELECT 4, '/storage/uploads/696264b1a6404.png', '即时资源调配', '9', '无需硬件采购周期，即时获取计算资源，按需付费，避免前期投入和运维负担' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, '/storage/uploads/696264adc371f.png', '毫秒级资源调配', '9', '支持灵活计费模式，资源调配响应时间毫秒级，批量服务器创建仅需数十秒' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 6, '/storage/uploads/696264a92403c.png', '智能弹性扩展', '9', '业务负载智能感知，自动调整计算资源与网络带宽，存储空间实时扩容' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 7, '/storage/uploads/696264a40f442.png', '智能攻击防御', '10', '多层分布式防御体系，实时检测和拦截DDoS攻击，TB级攻击流量清洗能力' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 9, '/storage/uploads/6962649d36a99.png', '智能容灾恢复', '10', '基于智能调度算法，硬件故障自动迁移，业务连续性99.99%保障' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 10, '/storage/uploads/6962649886ccb.png', '智能数据保护', '10', '自动数据备份与快照，多重冗余存储，数据可靠性高达99.99999999%' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 11, '/storage/uploads/69626493d0ddb.png', '极致计算性能', '11', '采用最新一代处理器架构，提供卓越的计算能力，轻松应对高并发复杂业务场景' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 12, '/storage/uploads/6962648f3b507.png', '智能管理平台', '11', '可视化控制台支持万级实例管理，多维度监控告警，API全功能开放' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 13, '/storage/uploads/6962648ac029a.png', '全场景适配方案', '11', '针对不同行业特性，提供定制化计算解决方案，性能与成本完美平衡' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_introduction_process');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_introduction_process` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `main` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `url` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_process` (`id`, `title`, `main`, `content`, `url`)
SELECT 8, '登录云服务器控制台', 'index', '登录控制台。如果没有账号，请参考“注册认证”。', '/home.htm' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 9, '购买云服务器', 'index', '在云服务器控制台，创建并购买云服务器。', '' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 10, '连接云服务器', 'index', '可通过控制台、SSH或远程连接，登录到云服务器。', '' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 11, '调整配置', 'index', '创建云服务器后，用户可以根据业务需求调整云服务器配置。', '' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_introduction_scene');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_introduction_scene` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `main` varchar(255) NOT NULL,
  `title` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `ico` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_scene` (`id`, `main`, `title`, `content`, `ico`)
SELECT 11, 'index', '为爱奇艺提供弹性灵活云服务', '盒子云为爱奇艺提供弹性云服务器、对象存储及非对称带宽等云基础设施服务，助力爱奇艺打破硬件资源池的限制，将新业务响应速度缩短至小时级。', '/storage/uploads/696264e5773c8.png' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 12, 'index', '中金在线高效完成云化转型', '盒子云助力中金在线进行了云上架构设计、技术选型、上云方案设计并为其实施快速、平稳的数据库迁移，大大降低迁移和部署成本，缩短业务云化周期。', '/storage/uploads/696264e0b5fbf.png' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 13, 'index', '助力掌上互动业务快速上云', '盒子云服务通过快速敏捷部署，大大缩短了整体的项目迁移周期和运维部署时间，大大降低了业务云上基础设施和运维成本。', '/storage/uploads/696264dc5bb6c.png' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 14, 'index', '助力盒子业务快速上云', '盒子云服务通过快速敏捷部署，大大缩短了整体的项目迁移周期和运维部署时间，大大降低了业务云上基础设施和运维成本。', '/storage/uploads/696264d25687b.png' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_lateral');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_lateral` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `title` varchar(255) NOT NULL COMMENT '侧边栏标题',
  `small_img` varchar(255) NOT NULL COMMENT '侧边栏小图标',
  `url` varchar(255) DEFAULT NULL COMMENT '侧边栏跳转地址',
  `img` varchar(255) DEFAULT NULL COMMENT '侧边栏显示图片',
  `contact` varchar(255) DEFAULT NULL COMMENT '联系方式列表',
  `html` text COMMENT '自定义内容',
  `switch` int(11) NOT NULL DEFAULT '0' COMMENT '是否出现弹窗开关',
  `createTime` varchar(255) NOT NULL COMMENT '添加时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_lateral` (`id`, `title`, `small_img`, `url`, `img`, `contact`, `html`, `switch`, `createTime`)
SELECT 11, 'qq', '/storage/uploads/69625dfc0bb59.svg', 'qq', '', '1', '[{\"columns\":[],\"online_service\":[{\"img_headPortrait\":\"https://q1.qlogo.cn/g?b=qq&nk=213881649&s=100\",\"customer_name\":\"来杯优乐美\",\"online_time\":\"上班时间 09:00 AM - 18:00 PM\",\"online_time_number\":\"9:00 - 18:00\",\"rest_time\":\"12:00 - 14:00\",\"link\":\"http://wpa.qq.com/msgrd?v=3&uin=213881649&site=qq&menu=yes\",\"is_new_page\":1,\"online_status_color\":\"#00c0ff\",\"rest_status_color\":\"#fff\",\"online_status\":\"#fff\"},{\"img_headPortrait\":\"https://cloud.divcloud.cn/favicon.ico\",\"customer_name\":\"盒子云\",\"online_time\":\"上班时间 09:00 AM - 18:00 PM\",\"online_time_number\":\"9:00 - 18:00\",\"rest_time\":\"12:00 - 14:00\",\"link\":\"http://wpa.qq.com/msgrd?v=3&uin=3078497579&site=qq&menu=yes\",\"is_new_page\":1}]}]', 0, '1768054280' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 13, 'qq', '/storage/uploads/69626ea03fe0e.svg', 'qq', '/storage/uploads/69626e81d1952.jpg', '', '[]', 0, '1768058477' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_map');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_map` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `title` varchar(255) NOT NULL COMMENT '标题',
  `tips` text NOT NULL COMMENT '介绍',
  `position` int(11) NOT NULL COMMENT '位置',
  `x` decimal(10,2) NOT NULL COMMENT 'X轴',
  `y` decimal(10,2) NOT NULL COMMENT 'Y轴',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_map` (`id`, `title`, `tips`, `position`, `x`, `y`)
SELECT 11, '中国北京', '优质idc服务器', 1, '40.35', '28.07' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 12, '美国纽约', '美国高防idc服务器', 1, '85.83', '24.74' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_my');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_my` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `img` varchar(255) NOT NULL COMMENT '图片地址',
  `introduce` varchar(255) NOT NULL COMMENT '介绍',
  `tips1` varchar(255) NOT NULL COMMENT '提示1',
  `tips2` varchar(255) NOT NULL COMMENT '提示2',
  `tips3` varchar(255) NOT NULL COMMENT '提示3',
  `commitment` text NOT NULL COMMENT '服务承诺',
  `understand` text,
  `environment` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_my` (`id`, `img`, `introduce`, `tips1`, `tips2`, `tips3`, `commitment`, `understand`, `environment`)
SELECT 1, '/upload/e36002c8d5396f756dacf658f93844a41768054150.jpeg', 'QQ二维码', '全天候为您提供专业的技术支持和服务咨询', '扫描二维码，即刻获得专业的售后服务支持', '快速响应您的需求，提供高效的解决方案', '我们致力于为您提供最优质的服务体验，确保1每一个问题都能得到及时、专业的解决。', NULL, NULL FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_news');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_news` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `title` varchar(255) NOT NULL COMMENT '新闻标题',
  `keyword` varchar(255) NOT NULL COMMENT '新闻描述',
  `sketch` varchar(255) NOT NULL COMMENT '新闻关键词',
  `content` text NOT NULL COMMENT '新闻正文',
  `type` int(11) NOT NULL COMMENT '所属分类',
  `label` int(11) NOT NULL COMMENT '所属标签',
  `createTime` varchar(255) NOT NULL COMMENT '添加时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_news` (`id`, `title`, `keyword`, `sketch`, `content`, `type`, `label`, `createTime`)
SELECT 1, '盒子云 · 新闻示例2', '新闻示例2', '新闻示例2', '新闻示例2', 3, 8, '1747228041' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 2, '盒子云 · 新闻示例1', '新闻示例1', '新闻示例1', '新闻示例1', 3, 8, '1748875522' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_news_label');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_news_label` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `title` varchar(255) NOT NULL COMMENT '标签名',
  `bgColor` varchar(255) NOT NULL COMMENT '背景颜色',
  `fontColor` varchar(255) NOT NULL COMMENT '字体颜色',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_news_label` (`id`, `title`, `bgColor`, `fontColor`)
SELECT 8, '普通', '#3875F6', '#fff' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_news_type');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_news_type` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `time` varchar(255) NOT NULL COMMENT '添加时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_news_type` (`id`, `title`, `time`)
SELECT 3, '模板功能设置1', '1746618004' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_seo');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_seo` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `name` varchar(255) NOT NULL COMMENT '名称',
  `page` varchar(255) NOT NULL COMMENT '所属页面',
  `title` varchar(255) NOT NULL COMMENT '标题',
  `describes` varchar(255) NOT NULL COMMENT '描述',
  `keyword` varchar(255) NOT NULL COMMENT '关键词',
  `createTime` varchar(255) NOT NULL COMMENT '添加时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_seo` (`id`, `name`, `page`, `title`, `describes`, `keyword`, `createTime`)
SELECT 1, '首页', 'index', '盒子云 | 专业云计算IDC服务商 - 企业级云服务器/私有云/高防CDN解决方案', '盒子云专注为企业提供安全稳定的云计算与IDC基础设施服务，包括弹性云服务器、BGP高防数据中心、混合云部署、全球CDN加速等，7x24小时技术支持，助力企业数字化转型。', '云计算服务,IDC数据中心,云服务器租用,高防BGP服务器,企业私有云,CDN加速,云安全解决方案,香港美国服务器,云主机,网站托管', '1753606373' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 2, '服务保障', 'guarantee', '盒子云服务保障承诺 - 99.99% SLA可用性 | 7x24小时运维 | 数据灾备与全额赔偿', '盒子云提供行业领先的服务保障：99.99%网络可用性SLA、7x24小时工程师驻场运维、数据三重实时备份、故障10分钟响应，签订法律效力的服务协议，承诺因我方故障导致损失全额赔偿。', '云服务SLA,IDC服务保障,数据中心可用性,服务器赔偿协议,7x24运维,数据灾备方案,故障响应时间,云计算服务承诺,企业级服务保障,网络安全保障', '1754456466' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 3, '游戏解决方案', 'gamePlan', '游戏云服务器解决方案 - 全球节点/抗DDoS/智能加速 | 盒子云', '盒子云为游戏厂商提供专业级解决方案：全球BGP节点降低延迟至30ms，单机300G+ DDoS防护，智能动态加速技术，游戏服务器一键部署，7x24小时运维护航，已服务《XX》《XX》等100+款游戏。', '游戏服务器租用,游戏云解决方案,高防游戏节点,全球游戏加速,手游服务器架设,游戏DDOS防护,MMO游戏托管,低延迟服务器,游戏数据同步,游戏运维外包', '1754456523' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 4, '移动解决方案', 'mobile', '移动应用云解决方案 - App加速/弹性扩容/API安全 | 盒子云', '盒子云为移动开发者提供全栈式解决方案：全球200+边缘节点加速App访问，智能弹性扩容应对流量高峰，API网关防护恶意请求，移动端到端链路优化降低崩溃率30%，已服务5000万+日活应用', '移动应用托管,App后端云服务,小程序服务器,API接口加速,移动CDN,弹性伸缩架构,移动数据安全,全球APP分发,低代码移动云,移动运维监控', '1754456609' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, '金融解决方案', 'finance', '金融级云解决方案 - 等保合规/数据加密/同城双活 | 盒子云', '盒子云提供符合金融监管要求的全栈解决方案：通过等保三级+ISO27001认证，金融级数据加密与同城双活架构保障业务0中断，支持分布式账本与实时风控计算，已服务20+银行/保险/证券客户。', '金融云服务,银行系统上云,证券交易系统托管,保险数据安全,互联网金融架构,等保三级云平台,金融数据加密,分布式账本,同城灾备,金融运维合规', '1754456642' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 6, '网站解决方案', 'website', '企业网站托管解决方案 - 高可用架构/全球加速/智能防护 | 盒子云', '盒子云提供一站式网站托管服务：99.99%可用性保障，全球CDN加速使加载速度提升300%，WAF防火墙拦截99%网络攻击，支持WordPress/Drupal等主流CMS一键部署，已为10万+网站提供稳定服务。', '网站服务器托管,企业建站云服务,电商网站架构,全球网站加速,高防网站空间,WAF防护,CDN静态加速,网站运维外包,CMS云主机,HTTPS证书管理', '1754456666' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 7, '电商解决方案', 'ecommerce', '电商云解决方案 - 大促秒杀/全球支付/智能风控 | 盒子云', '盒子云为电商企业提供全链路解决方案：百万级并发架构应对秒杀场景，全球20+支付接口一键接入，智能风控系统拦截99%薅羊毛行为，通过PCI-DSS认证保障交易安全，已服务唯品会/Shein等300+电商平台。', '电商云服务器,跨境电商托管,618大促架构,直播电商解决方案,全球支付接口,防薅羊毛系统,商品秒杀技术,电商CDN加速,订单风控引擎,ERP云集成', '1754456695' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 8, '代理合作', 'agent', '盒子云代理加盟 - 最高40%分成/区域保护/全程扶持 | 官方渠道合作', '盒子云渠道合作伙伴计划开放招募：享受最高40%销售分成，专属区域客户保护，免费技术培训与营销物料支持，7×24小时商务对接，已有500+代理商年收入超百万，立即申请获取专属代理政策。', '云计算代理加盟,IDC渠道合作,云服务分销商,服务器代理政策,区域IT合作伙伴,云产品佣金比例,科技创业扶持,企业级产品代理,云服务市场支持,代理商后台系统', '1754456721' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 9, 'CPS推广', 'cpsExtension', '盒子云CPS推广联盟 - 最高20%佣金/7天结算 | 站长/自媒体赚钱平台', '盒子云CPS联盟为推广者提供长期收益：推广云计算产品享最高20%销售分成，7天快速结算，专属推广链接永久有效，提供API接口/精美素材/数据看板，已有推广者月入5万+，立即注册领取专属推广码。', '云计算CPS联盟,IDC推广赚钱,云服务器佣金,网站挂广告赚钱,自媒体推广项目,高佣金网赚,站长变现渠道,API推广接口,云产品分成,流量变现平台', '1754456747' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 10, '关于我们', 'company', '盒子云-全球领先的云计算服务商 | 10年专注企业级云服务', '盒子云成立于2013年，拥有工信部颁发的IDC/ISP/CDN全牌照，在全球运营20+数据中心，为10万+企业提供安全稳定的云计算服务，核心技术团队来自阿里云/华为云，获评\"中国云计算企业十强\"。', '盒子云品牌,云计算公司介绍,IDC服务商资质,云服务团队,数据中心分布,企业荣誉奖项,技术合作伙伴,公司发展历程', '1754456771' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 14, '文档中心', 'document', '文档中心', '这里是[您的产品/品牌名]官方文档中心，提供完整的产品使用指南、API接口文档、常见问题解答和最佳实践。帮助开发者快速上手、排查问题并掌握高级功能，助您构建更强大的应用。', '这里是[您的产品/品牌名]官方文档中心，提供完整的产品使用指南、API接口文档、常见问题解答和最佳实践。帮助开发者快速上手、排查问题并掌握高级功能，助您构建更强大的应用。', '1768054128' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_shop');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_shop` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `title` varchar(255) NOT NULL COMMENT '商品标题',
  `tips` varchar(255) NOT NULL COMMENT '副标题',
  `cpu` int(11) NOT NULL COMMENT 'CPU',
  `ram` int(11) NOT NULL COMMENT '内存',
  `rom` int(11) NOT NULL COMMENT '系统盘',
  `data_rom` int(11) NOT NULL COMMENT '数据盘',
  `internet` int(11) NOT NULL COMMENT '带宽',
  `defense` int(11) NOT NULL COMMENT '防御',
  `money` varchar(255) NOT NULL COMMENT '金额',
  `url` varchar(255) NOT NULL COMMENT '跳转地址',
  `typeid` int(11) NOT NULL COMMENT '商品分类id',
  `isActivity` int(11) NOT NULL DEFAULT '1',
  `isRecommend` int(11) NOT NULL DEFAULT '0',
  `discount` varchar(255) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_shop` (`id`, `title`, `tips`, `cpu`, `ram`, `rom`, `data_rom`, `internet`, `defense`, `money`, `url`, `typeid`, `isActivity`, `isRecommend`, `discount`)
SELECT 1, '香港大埔 BGP-S1 型', '香港BGP优化线路', 1, 1, 20, 50, 6, 100, '30.00', '/cart/goodsList.htm', 1, 1, 0, '0' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 3, '北京云服务器', '连接你我共生未来', 8, 8, 100, 100, 8, 100, '188', '/cart/goodsList.htm', 8, 1, 0, '0' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 4, '示例', '描述文案这里！', 8, 2, 1024, 1024, 1000, 2, '10.9', '/cart/goodsList.htm', 8, 1, 0, '0' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, '示例2', '示例2', 1, 2, 5, 6, 3, 4, '7', '1', 5, 1, 0, '0' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_shop_type');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_shop_type` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '编号',
  `title` varchar(255) NOT NULL COMMENT '标题',
  `time` varchar(255) NOT NULL COMMENT '发布时间',
  `img` varchar(255) DEFAULT NULL COMMENT '图片',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_shop_type` (`id`, `title`, `time`, `img`)
SELECT 1, '香港云服务器', '1739280497', NULL FROM DUAL WHERE @hx_new
UNION ALL
SELECT 8, '北京云服务器', '1739280497', NULL FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_theme');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_theme` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT '唯一编号',
  `type` varchar(255) NOT NULL COMMENT '组',
  `keys` varchar(255) NOT NULL COMMENT '键',
  `value` text NOT NULL COMMENT '值',
  `remark` varchar(255) NOT NULL COMMENT '说明',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_theme` (`id`, `type`, `keys`, `value`, `remark`)
SELECT 1, 'index', 'head', '1', '头部样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 2, 'index', 'banner', '1', 'banner样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 3, 'index', 'block', '3', '快捷方块样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 4, 'index', 'shop', '1', '推荐商品样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, 'index', 'cloudshop', '1', '云市场样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 6, 'index', 'scheme', '1', '解决方案样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 7, 'index', 'selectMy', '2', '选择我们样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 8, 'index', 'foundation', '1', '基础设施样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 9, 'index', 'news', '1', '新闻样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 10, 'index', 'footerCart', '1', '底部卡片样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 11, 'index', 'footer', '2', '网站底部样式切换' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 12, 'index', 'cooperation', '2', '合作伙伴区域' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 13, 'index', 'side', '1', '侧边' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_version');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_version` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `version` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_version` (`id`, `version`)
SELECT 1, '2.3.7' FROM DUAL WHERE @hx_new;

SET @hx_new = NOT EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='idcsmart_addon_idcsmart_huixinyun_vip_level');
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_vip_level` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `leve` int(11) NOT NULL,
  `money` decimal(10,2) NOT NULL,
  `Instructions` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_vip_level` (`id`, `leve`, `money`, `Instructions`)
SELECT 1, 1, '100.00', '奖励100元代金券' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 2, 2, '200.00', '奖励200元代金券' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 3, 3, '300.00', '奖励300元代金券' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 4, 4, '400.00', '奖励400元代金券' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 5, 5, '500.00', '奖励500元代金券' FROM DUAL WHERE @hx_new
UNION ALL
SELECT 6, 6, '1561.00', '奖励600元代金券' FROM DUAL WHERE @hx_new;

CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_global_code` (
  `id` int(11) NOT NULL,
  `global_animation` text,
  `statistics_code` text,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_statistics_set` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ip_set` int(11) NOT NULL COMMENT 'ip统计设定（使用baiduip库或者本地ip库）',
  `region_url` varchar(255) NOT NULL COMMENT '本地ip库地址',
  `storage_set` int(11) NOT NULL COMMENT '访问统计存储设定（cache或者database）',
  `single_ip_num` int(11) NOT NULL COMMENT '相同ip相同页面存储数量',
  `cache_retain_num` int(11) NOT NULL COMMENT '缓存存储保留条数',
  `status` int(11) NOT NULL COMMENT '访问统计开关',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_site_content` (
    `section_key` VARCHAR(64) CHARACTER SET ascii NOT NULL,
    `language` VARCHAR(12) CHARACTER SET ascii NOT NULL,
    `body` MEDIUMTEXT NOT NULL,
    `revision` INT UNSIGNED NOT NULL DEFAULT 1,
    `updated_at` INT UNSIGNED NOT NULL,
    `updated_by` INT UNSIGNED NOT NULL,
    PRIMARY KEY (`section_key`, `language`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='官网栏目与认证页内容';

-- 仅在首次建云市场表时预置，已有表即使已清空也保持不变。
CREATE TABLE IF NOT EXISTS `idcsmart_addon_idcsmart_huixinyun_cloudapp` (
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
SELECT '400 电话办理' AS name,'/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN6.svg' AS img,1 AS position;

START TRANSACTION;

-- 全局代码留空，访问统计默认关闭。已有配置不改动。
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_global_code` (id,global_animation,statistics_code)
SELECT 1,'','' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `idcsmart_addon_idcsmart_huixinyun_global_code`);
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_statistics_set` (id,ip_set,region_url,storage_set,single_ip_num,cache_retain_num,status)
SELECT 1,0,'',0,1,1000,0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `idcsmart_addon_idcsmart_huixinyun_statistics_set`);

-- 38 个栏目 × 简体中文、繁体中文、英文。仅缺失的栏目和语言使用出厂值。
-- 保留已保存的整行、版本、保存人、时间、空对象和空列表。未配置的清单继续走模板和旧表。
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_site_content` (section_key,language,body,revision,updated_at,updated_by)
SELECT d.section_key,d.language,d.body,1,0,0 FROM (
    SELECT 'authCommon' AS section_key, 'zh-cn' AS language, '{"display":"inherit"}' AS body
    UNION ALL
    SELECT 'authLogin', 'zh-cn', '{"rememberMethod":false,"display":"inherit"}'
    UNION ALL
    SELECT 'authRegist', 'zh-cn', '{"collapseExtras":false,"display":"inherit"}'
    UNION ALL
    SELECT 'authForget', 'zh-cn', '{"showSteps":false,"display":"inherit"}'
    UNION ALL
    SELECT 'authOauth', 'zh-cn', '{"display":"inherit"}'
    UNION ALL
    SELECT 'domainIntro', 'zh-cn', '{"title":"域名注册与管理一站服务","description":"百余款域名后缀随心选，新用户注册COM域名仅需33元！","placeholder":"请输入您要注册的域名","recommendTitle":"域名注册价格","recommendDescription":"多规格实例组合，轻松应对不同应用场景的个性化算力诉求"}'
    UNION ALL
    SELECT 'domainCatalog', 'zh-cn', '{"items":[]}'
    UNION ALL
    SELECT 'contacts', 'zh-cn', '{"items":[]}'
    UNION ALL
    SELECT 'contactGroups', 'zh-cn', '{"items":[]}'
    UNION ALL
    SELECT 'footerContacts', 'zh-cn', '{"custom":false}'
    UNION ALL
    SELECT 'siteFooter', 'zh-cn', '{"custom":false}'
    UNION ALL
    SELECT 'footerServices', 'zh-cn', '{"custom":false,"customFriends":false}'
    UNION ALL
    SELECT 'siteNavigation', 'zh-cn', '{"custom":false}'
    UNION ALL
    SELECT 'siteBrand', 'zh-cn', '{"header":"","headerDark":"","footer":"","footerDark":""}'
    UNION ALL
    SELECT 'siteSidebar', 'zh-cn', '{"custom":false}'
    UNION ALL
    SELECT 'homePartners', 'zh-cn', '{"hidden":false,"hideSubtitle":false,"custom":false,"filters":false,"showNames":false}'
    UNION ALL
    SELECT 'homeAdvantages', 'zh-cn', '{"hidden":false,"hideSubtitle":false,"custom":false}'
    UNION ALL
    SELECT 'homeMap', 'zh-cn', '{"hidden":false,"buttonHidden":false,"customNodes":false,"customCertificates":false,"title":"安全合规、高速稳定的基础设施建设","subtitle":"遍布全球的基础设施节点为用户提供快速稳定、智能可靠的服务","heading":"全球基础设施","intro":"布局全球多个地理区域，提供高速稳定的云联接网络","buttonLabel":"了解详情"}'
    UNION ALL
    SELECT 'campaigns', 'zh-cn', '{"items":[]}'
    UNION ALL
    SELECT 'hero', 'zh-cn', '{"hideBanner":false,"customBanners":false,"hideQuick":false,"customQuick":false}'
    UNION ALL
    SELECT 'homeGoods', 'zh-cn', '{"hidden":false,"custom":false}'
    UNION ALL
    SELECT 'homeCloud', 'zh-cn', '{"hidden":false,"custom":false,"title":"一站式助力企业业务发展的云市场","subtitle":"满足多样化的需求服务、打造为客户赋能的全过程生态体系"}'
    UNION ALL
    SELECT 'homeSolutions', 'zh-cn', '{"hidden":false,"custom":false,"title":"行业解决方案","subtitle":"为您的企业提供全方位的数字化转型服务"}'
    UNION ALL
    SELECT 'homeCard', 'zh-cn', '{"hidden":false,"skipCampaign":false,"showTips":false}'
    UNION ALL
    SELECT 'company', 'zh-cn', '{"customStats":false,"customCulture":false,"customTimeline":false,"customCertificates":false,"hideFeedback":false,"customFaq":false,"titleMode":"site","intro":"爱心、责任、诚信、双赢、合作、创新","cultureTitle":"企业文化","cultureIntro":"corporateCulture","feedbackTitle":"意见反馈信息","feedbackLabel":"立即提交"}'
    UNION ALL
    SELECT 'solutionWebsite', 'zh-cn', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"网站解决方案","intro":"采用WAF防火墙、DDoS防护、入侵检测系统(IDS)及定期渗透测试，构建企业级安全屏障","primaryLabel":"免费咨询","secondaryLabel":"了解更多","advantagesTitle":"方案优势","advantagesSubtitle":"为您的企业提供全方位的网站解决方案","architectureTitle":"解决方案架构","architectureSubtitle":"采用先进的技术架构，为您提供可靠的网站服务","architectureDescTitle":"架构说明","architectureDesc":"我们的解决方案采用多层架构设计，通过合理的系统组件配置，实现高可用、高性能的网站服务：","painPointsTitle":"行业痛点","painPointsSubtitle":"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。"}'
    UNION ALL
    SELECT 'solutionGamePlan', 'zh-cn', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"游戏云解决方案","intro":"我们不仅提供工具，更提供一套强大的综合解决方案，旨在赋能游戏开发者，攻克从核心技术优化到玩家沉浸感打造的全方位挑战。我们的目标是让您能更专注于创意本身，而将性能、稳定与体验的难题交给我们解决。","primaryLabel":"免费咨询","secondaryLabel":"了解更多","advantagesTitle":"方案优势","advantagesSubtitle":"为您的企业提供全方位的网站解决方案","architectureTitle":"解决方案架构","architectureSubtitle":"采用先进的技术架构，为您提供可靠的网站服务","architectureDescTitle":"架构说明","architectureDesc":"游戏云解决方案采用最新的微服务架构，实现高可用、高性能、高扩展的游戏服务平台。支持容器化部署，自动扩缩容，智能负载均衡等特性。","painPointsTitle":"行业痛点","painPointsSubtitle":"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。"}'
    UNION ALL
    SELECT 'solutionMobile', 'zh-cn', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"移动云解决方案","intro":"面对移动业务的高速发展和数字化转型需求，我们提供端到端的移动云整体解决方案。通过创新的资源调度、智能的安全管控和可靠的运维保障，我们不仅致力于实现计算、存储、网络资源的最优配置与最高效利用，更构建了全链路的数据安全和业务连续性保障体系，确保您的移动应用、移动办公、物联网等业务在安全、可靠、高效的云环境中稳定运行和持续创新。","primaryLabel":"免费咨询","secondaryLabel":"了解更多","advantagesTitle":"方案优势","advantagesSubtitle":"为您的企业提供全方位的网站解决方案","architectureTitle":"解决方案架构","architectureSubtitle":"采用先进的技术架构，为您提供可靠的网站服务","architectureDescTitle":"架构说明","architectureDesc":"我们的移动云解决方案采用分布式架构设计，通过多层级的服务节点部署，实现全球化的业务覆盖。系统包含：","painPointsTitle":"行业痛点","painPointsSubtitle":"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。"}'
    UNION ALL
    SELECT 'solutionFinance', 'zh-cn', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"金融云解决方案","intro":"面对金融行业数字化转型与严格监管的双重挑战，我们提供安全合规、智能敏捷的金融云解决方案，为银行、证券、保险、互联网金融等机构构建坚实可靠的数字底座，赋能业务创新、提升运营效率、实现价值最大化，在合规框架下加速金融服务的智能化升级。","primaryLabel":"免费咨询","secondaryLabel":"了解更多","advantagesTitle":"方案优势","advantagesSubtitle":"为您的企业提供全方位的网站解决方案","architectureTitle":"解决方案架构","architectureSubtitle":"采用先进的技术架构，为您提供可靠的网站服务","architectureDescTitle":"架构说明","architectureDesc":"我们的金融解决方案采用分布式架构设计，通过多层级的服务节点部署，实现全渠道的金融业务运营。系统包含：","painPointsTitle":"行业痛点","painPointsSubtitle":"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。"}'
    UNION ALL
    SELECT 'solutionEcommerce', 'zh-cn', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"电商云解决方案","intro":"面对电商业务的指数级增长与复杂多变的商业环境，我们推出全栈式电商云解决方案，专为应对海量交易、突发流量与快速业务迭代而深度优化。我们不止提供基础设施，更构建从底层弹性资源到顶层智能应用的完整技术生态，助您在瞬息万变的市场中始终保持敏捷、稳定与竞争力。","primaryLabel":"免费咨询","secondaryLabel":"了解更多","advantagesTitle":"方案优势","advantagesSubtitle":"为您的企业提供全方位的网站解决方案","architectureTitle":"解决方案架构","architectureSubtitle":"采用先进的技术架构，为您提供可靠的网站服务","architectureDescTitle":"架构说明","architectureDesc":"我们的电商解决方案采用分布式架构设计，通过多层级的服务节点部署，实现全渠道的商业运营。系统包含：","painPointsTitle":"行业痛点","painPointsSubtitle":"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。"}'
    UNION ALL
    SELECT 'guarantee', 'zh-cn', '{"customTerms":false,"title":"百分服务，助您上云无忧","intro":"匠心打造完整的VIP会员服务体系，为国内国际用户提供多种服务支持和服务保障让用户尊享售后服务，让云端部署更轻松、更高效"}'
    UNION ALL
    SELECT 'productIntro', 'zh-cn', '{"pages":[]}'
    UNION ALL
    SELECT 'agent', 'zh-cn', '{"primaryHidden":false,"customproducts":false,"customadvantages":false,"customsteps":false,"customsupport":false,"customconditions":false,"customFaq":false,"title":"代理商招募计划全面启动","intro":"海量资源 · 轻松部署 · 代理无忧 · 合作共赢","primaryLabel":"立即加入","productsTitle":"开放产品能力","advantagesTitle":"合作优势","stepsTitle":"合作流程","supportTitle":"合作支持","conditionsTitle":"合作条件"}'
    UNION ALL
    SELECT 'cps', 'zh-cn', '{"primaryHidden":false,"secondaryHidden":false,"customadvantages":false,"customsteps":false,"custommethods":false,"customsale":false,"customrules":false,"title":"邀好友上云，赢35%返现奖励","intro":"个人用户可通过实名认证成为推广大使，在社交平台或个人站点发布专属推广链接获得关联客户，关联客户下单即可获得返现奖励。","primaryLabel":"立即加入","secondaryLabel":"立即开始推广","advantagesTitle":"推广优势","stepsTitle":"加入云推官","methodsTitle":"推广方式","saleTitle":"代销优势","rulesTitle":"代销规则"}'
    UNION ALL
    SELECT 'cloudGuide', 'zh-cn', '{"customColumns":false,"customregions":false,"customFaq":false,"title":"云服务器选购指南","intro":"云服务器提供灵活、可调整的计算资源。不同的业务场景在 CPU、内存、硬盘和带宽等方面有不同的需求。本文将帮助您了解配置差异，选择更合适的方案。"}'
    UNION ALL
    SELECT 'bt', 'zh-cn', '{"demoHidden":false,"customfeatures":false,"customsystems":false,"customFaq":false,"demoLabel":"查看演示","featuresTitle":"核心能力","systemsTitle":"系统支持"}'
    UNION ALL
    SELECT 'document', 'zh-cn', '{"title":"文档中心","intro":"整合全系列产品的常见使用问题与开发文档，为您提供方便快捷的自助式指导服务，帮助您快速玩转云端。","placeholder":"请输入关键词搜索文档...","listTitle":"文档内容"}'
    UNION ALL
    SELECT 'siteNotice', 'zh-cn', '{"enabled":false,"persistent":false,"zone":"Asia/Shanghai"}'
    UNION ALL
    SELECT 'authCommon', 'zh-tw', '{"display":"inherit"}'
    UNION ALL
    SELECT 'authLogin', 'zh-tw', '{"rememberMethod":false,"display":"inherit"}'
    UNION ALL
    SELECT 'authRegist', 'zh-tw', '{"collapseExtras":false,"display":"inherit"}'
    UNION ALL
    SELECT 'authForget', 'zh-tw', '{"showSteps":false,"display":"inherit"}'
    UNION ALL
    SELECT 'authOauth', 'zh-tw', '{"display":"inherit"}'
    UNION ALL
    SELECT 'domainIntro', 'zh-tw', '{"title":"域名注冊與管理一站服務","description":"百余款域名后綴隨心選，新用戶注冊COM域名僅需33元！","placeholder":"請輸入您要注冊的域名","recommendTitle":"域名注冊價格","recommendDescription":"多規格實例組合，輕松應對不同應用場景的個性化算力訴求"}'
    UNION ALL
    SELECT 'domainCatalog', 'zh-tw', '{"items":[]}'
    UNION ALL
    SELECT 'contacts', 'zh-tw', '{"items":[]}'
    UNION ALL
    SELECT 'contactGroups', 'zh-tw', '{"items":[]}'
    UNION ALL
    SELECT 'footerContacts', 'zh-tw', '{"custom":false}'
    UNION ALL
    SELECT 'siteFooter', 'zh-tw', '{"custom":false}'
    UNION ALL
    SELECT 'footerServices', 'zh-tw', '{"custom":false,"customFriends":false}'
    UNION ALL
    SELECT 'siteNavigation', 'zh-tw', '{"custom":false}'
    UNION ALL
    SELECT 'siteBrand', 'zh-tw', '{"header":"","headerDark":"","footer":"","footerDark":""}'
    UNION ALL
    SELECT 'siteSidebar', 'zh-tw', '{"custom":false}'
    UNION ALL
    SELECT 'homePartners', 'zh-tw', '{"hidden":false,"hideSubtitle":false,"custom":false,"filters":false,"showNames":false}'
    UNION ALL
    SELECT 'homeAdvantages', 'zh-tw', '{"hidden":false,"hideSubtitle":false,"custom":false}'
    UNION ALL
    SELECT 'homeMap', 'zh-tw', '{"hidden":false,"buttonHidden":false,"customNodes":false,"customCertificates":false,"title":"安全合規、高速穩定的基礎設施建設","subtitle":"遍布全球的基礎設施節點為用戶提供快速穩定、智能可靠的服務","heading":"全球基礎設施","intro":"布局全球多個地理區域，提供高速穩定的云聯接網絡","buttonLabel":"了解詳情"}'
    UNION ALL
    SELECT 'campaigns', 'zh-tw', '{"items":[]}'
    UNION ALL
    SELECT 'hero', 'zh-tw', '{"hideBanner":false,"customBanners":false,"hideQuick":false,"customQuick":false}'
    UNION ALL
    SELECT 'homeGoods', 'zh-tw', '{"hidden":false,"custom":false}'
    UNION ALL
    SELECT 'homeCloud', 'zh-tw', '{"hidden":false,"custom":false,"title":"一站式助力企業業務發展的云市場","subtitle":"滿足多樣化的需求服務、打造為客戶賦能的全過程生態體系"}'
    UNION ALL
    SELECT 'homeSolutions', 'zh-tw', '{"hidden":false,"custom":false,"title":"行業解決方案","subtitle":"為您的企業提供全方位的數字化轉型服務"}'
    UNION ALL
    SELECT 'homeCard', 'zh-tw', '{"hidden":false,"skipCampaign":false,"showTips":false}'
    UNION ALL
    SELECT 'company', 'zh-tw', '{"customStats":false,"customCulture":false,"customTimeline":false,"customCertificates":false,"hideFeedback":false,"customFaq":false,"titleMode":"site","intro":"愛心、責任、誠信、雙贏、合作、創新","cultureTitle":"企業文化","cultureIntro":"corporateCulture","feedbackTitle":"意見反饋信息","feedbackLabel":"立即提交"}'
    UNION ALL
    SELECT 'solutionWebsite', 'zh-tw', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"網站解決方案","intro":"采用WAF防火墻、DDoS防護、入侵檢測系統(IDS)及定期滲透測試，構建企業級安全屏障","primaryLabel":"免費咨詢","secondaryLabel":"了解更多","advantagesTitle":"方案優勢","advantagesSubtitle":"為您的企業提供全方位的網站解決方案","architectureTitle":"解決方案架構","architectureSubtitle":"采用先進的技術架構，為您提供可靠的網站服務","architectureDescTitle":"架構說明","architectureDesc":"我們的解決方案采用多層架構設計，通過合理的系統組件配置，實現高可用、高性能的網站服務：","painPointsTitle":"行業痛點","painPointsSubtitle":"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。"}'
    UNION ALL
    SELECT 'solutionGamePlan', 'zh-tw', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"游戲云解決方案","intro":"我們不僅提供工具，更提供一套強大的綜合解決方案，旨在賦能游戲開發者，攻克從核心技術優化到玩家沉浸感打造的全方位挑戰。我們的目標是讓您能更專注于創意本身，而將性能、穩定與體驗的難題交給我們解決。","primaryLabel":"免費咨詢","secondaryLabel":"了解更多","advantagesTitle":"方案優勢","advantagesSubtitle":"為您的企業提供全方位的網站解決方案","architectureTitle":"解決方案架構","architectureSubtitle":"采用先進的技術架構，為您提供可靠的網站服務","architectureDescTitle":"架構說明","architectureDesc":"游戲云解決方案采用最新的微服務架構，實現高可用、高性能、高擴展的游戲服務平臺。支持容器化部署，自動擴縮容，智能負載均衡等特性。","painPointsTitle":"行業痛點","painPointsSubtitle":"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。"}'
    UNION ALL
    SELECT 'solutionMobile', 'zh-tw', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"移動云解決方案","intro":"面對移動業務的高速發展和數字化轉型需求，我們提供端到端的移動云整體解決方案。通過創新的資源調度、智能的安全管控和可靠的運維保障，我們不僅致力于實現計算、存儲、網絡資源的最優配置與最高效利用，更構建了全鏈路的數據安全和業務連續性保障體系，確保您的移動應用、移動辦公、物聯網等業務在安全、可靠、高效的云環境中穩定運行和持續創新。","primaryLabel":"免費咨詢","secondaryLabel":"了解更多","advantagesTitle":"方案優勢","advantagesSubtitle":"為您的企業提供全方位的網站解決方案","architectureTitle":"解決方案架構","architectureSubtitle":"采用先進的技術架構，為您提供可靠的網站服務","architectureDescTitle":"架構說明","architectureDesc":"我們的移動云解決方案采用分布式架構設計，通過多層級的服務節點部署，實現全球化的業務覆蓋。系統包含：","painPointsTitle":"行業痛點","painPointsSubtitle":"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。"}'
    UNION ALL
    SELECT 'solutionFinance', 'zh-tw', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"金融云解決方案","intro":"面對金融行業數字化轉型與嚴格監管的雙重挑戰，我們提供安全合規、智能敏捷的金融云解決方案，為銀行、證券、保險、互聯網金融等機構構建堅實可靠的數字底座，賦能業務創新、提升運營效率、實現價值最大化，在合規框架下加速金融服務的智能化升級。","primaryLabel":"免費咨詢","secondaryLabel":"了解更多","advantagesTitle":"方案優勢","advantagesSubtitle":"為您的企業提供全方位的網站解決方案","architectureTitle":"解決方案架構","architectureSubtitle":"采用先進的技術架構，為您提供可靠的網站服務","architectureDescTitle":"架構說明","architectureDesc":"我們的金融解決方案采用分布式架構設計，通過多層級的服務節點部署，實現全渠道的金融業務運營。系統包含：","painPointsTitle":"行業痛點","painPointsSubtitle":"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。"}'
    UNION ALL
    SELECT 'solutionEcommerce', 'zh-tw', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"電商云解決方案","intro":"面對電商業務的指數級增長與復雜多變的商業環境，我們推出全棧式電商云解決方案，專為應對海量交易、突發流量與快速業務迭代而深度優化。我們不止提供基礎設施，更構建從底層彈性資源到頂層智能應用的完整技術生態，助您在瞬息萬變的市場中始終保持敏捷、穩定與競爭力。","primaryLabel":"免費咨詢","secondaryLabel":"了解更多","advantagesTitle":"方案優勢","advantagesSubtitle":"為您的企業提供全方位的網站解決方案","architectureTitle":"解決方案架構","architectureSubtitle":"采用先進的技術架構，為您提供可靠的網站服務","architectureDescTitle":"架構說明","architectureDesc":"我們的電商解決方案采用分布式架構設計，通過多層級的服務節點部署，實現全渠道的商業運營。系統包含：","painPointsTitle":"行業痛點","painPointsSubtitle":"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。"}'
    UNION ALL
    SELECT 'guarantee', 'zh-tw', '{"customTerms":false,"title":"百分服務，助您上云無憂","intro":"匠心打造完整的VIP會員服務體系，為國內國際用戶提供多種服務支持和服務保障讓用戶尊享售后服務，讓雲端部署更輕松、更高效"}'
    UNION ALL
    SELECT 'productIntro', 'zh-tw', '{"pages":[]}'
    UNION ALL
    SELECT 'agent', 'zh-tw', '{"primaryHidden":false,"customproducts":false,"customadvantages":false,"customsteps":false,"customsupport":false,"customconditions":false,"customFaq":false,"title":"代理商招募計劃全面啟動","intro":"海量資源 · 輕松部署 · 代理無憂 · 合作共贏","primaryLabel":"立即加入","productsTitle":"開放產品能力","advantagesTitle":"合作優勢","stepsTitle":"合作流程","supportTitle":"合作支持","conditionsTitle":"合作條件"}'
    UNION ALL
    SELECT 'cps', 'zh-tw', '{"primaryHidden":false,"secondaryHidden":false,"customadvantages":false,"customsteps":false,"custommethods":false,"customsale":false,"customrules":false,"title":"邀好友上云，贏35%返現獎勵","intro":"個人用戶可通過實名認證成為推廣大使，在社交平臺或個人站點發布專屬推廣鏈接獲得關聯客戶，關聯客戶下單即可獲得返現獎勵。","primaryLabel":"立即加入","secondaryLabel":"立即開始推廣","advantagesTitle":"推廣優勢","stepsTitle":"加入云推官","methodsTitle":"推廣方式","saleTitle":"代銷優勢","rulesTitle":"代銷規則"}'
    UNION ALL
    SELECT 'cloudGuide', 'zh-tw', '{"customColumns":false,"customregions":false,"customFaq":false,"title":"雲服務器選購指南","intro":"雲服務器提供靈活、可調整的計算資源。不同的業務場景在 CPU、內存、硬盤和帶寬等方面有不同的需求。本文將幫助您了解配置差異，選擇更合適的方案。"}'
    UNION ALL
    SELECT 'bt', 'zh-tw', '{"demoHidden":false,"customfeatures":false,"customsystems":false,"customFaq":false,"demoLabel":"查看演示","featuresTitle":"核心能力","systemsTitle":"系統支持"}'
    UNION ALL
    SELECT 'document', 'zh-tw', '{"title":"文檔中心","intro":"整合全系列產品的常見使用問題與開發文檔，為您提供方便快捷的自助式指導服務，幫助您快速玩轉雲端。","placeholder":"請輸入關鍵詞搜索文檔...","listTitle":"文檔內容"}'
    UNION ALL
    SELECT 'siteNotice', 'zh-tw', '{"enabled":false,"persistent":false,"zone":"Asia/Shanghai"}'
    UNION ALL
    SELECT 'authCommon', 'en-us', '{"display":"inherit"}'
    UNION ALL
    SELECT 'authLogin', 'en-us', '{"rememberMethod":false,"display":"inherit"}'
    UNION ALL
    SELECT 'authRegist', 'en-us', '{"collapseExtras":false,"display":"inherit"}'
    UNION ALL
    SELECT 'authForget', 'en-us', '{"showSteps":false,"display":"inherit"}'
    UNION ALL
    SELECT 'authOauth', 'en-us', '{"display":"inherit"}'
    UNION ALL
    SELECT 'domainIntro', 'en-us', '{"title":"One-stop domain registration and management","description":"Choose from over a hundred domain extensions. New users can register a COM domain for just CNY 33!","placeholder":"Enter the domain name you want to register","recommendTitle":"Domain registration prices","recommendDescription":"Flexible combinations of instance specifications to meet your computing needs across different application scenarios"}'
    UNION ALL
    SELECT 'domainCatalog', 'en-us', '{"items":[]}'
    UNION ALL
    SELECT 'contacts', 'en-us', '{"items":[]}'
    UNION ALL
    SELECT 'contactGroups', 'en-us', '{"items":[]}'
    UNION ALL
    SELECT 'footerContacts', 'en-us', '{"custom":false}'
    UNION ALL
    SELECT 'siteFooter', 'en-us', '{"custom":false}'
    UNION ALL
    SELECT 'footerServices', 'en-us', '{"custom":false,"customFriends":false}'
    UNION ALL
    SELECT 'siteNavigation', 'en-us', '{"custom":false}'
    UNION ALL
    SELECT 'siteBrand', 'en-us', '{"header":"","headerDark":"","footer":"","footerDark":""}'
    UNION ALL
    SELECT 'siteSidebar', 'en-us', '{"custom":false}'
    UNION ALL
    SELECT 'homePartners', 'en-us', '{"hidden":false,"hideSubtitle":false,"custom":false,"filters":false,"showNames":false}'
    UNION ALL
    SELECT 'homeAdvantages', 'en-us', '{"hidden":false,"hideSubtitle":false,"custom":false}'
    UNION ALL
    SELECT 'homeMap', 'en-us', '{"hidden":false,"buttonHidden":false,"customNodes":false,"customCertificates":false,"title":"Infrastructure construction","subtitle":"Global infrastructure nodes provide users with fast, stable, intelligent, and reliable services","heading":"Global infrastructure","intro":"Layout in multiple geographical regions around the world, providing high-speed and stable cloud connectivity networks","buttonLabel":"Learn more"}'
    UNION ALL
    SELECT 'campaigns', 'en-us', '{"items":[]}'
    UNION ALL
    SELECT 'hero', 'en-us', '{"hideBanner":false,"customBanners":false,"hideQuick":false,"customQuick":false}'
    UNION ALL
    SELECT 'homeGoods', 'en-us', '{"hidden":false,"custom":false}'
    UNION ALL
    SELECT 'homeCloud', 'en-us', '{"hidden":false,"custom":false,"title":"A one-stop cloud marketplace that empowers enterprise business development","subtitle":"Meet diverse demand services and build a whole-process ecosystem that empowers customers"}'
    UNION ALL
    SELECT 'homeSolutions', 'en-us', '{"hidden":false,"custom":false,"title":"Industry Solutions","subtitle":"Provide comprehensive digital transformation services for your enterprise"}'
    UNION ALL
    SELECT 'homeCard', 'en-us', '{"hidden":false,"skipCampaign":false,"showTips":false}'
    UNION ALL
    SELECT 'company', 'en-us', '{"customStats":false,"customCulture":false,"customTimeline":false,"customCertificates":false,"hideFeedback":false,"customFaq":false,"titleMode":"site","intro":"Love, Responsibility, Integrity, Win-Win, Cooperation, Innovation","cultureTitle":"Corporate Culture","cultureIntro":"Corporate culture","feedbackTitle":"Feedback Information","feedbackLabel":"Submit Now"}'
    UNION ALL
    SELECT 'solutionWebsite', 'en-us', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"Website Solution","intro":"Enterprise-grade security with WAF, DDoS protection, IDS, and penetration testing","primaryLabel":"Free Consultation","secondaryLabel":"Learn More","advantagesTitle":"Solution Advantages","advantagesSubtitle":"Providing comprehensive website solutions for your enterprise","architectureTitle":"Solution Architecture","architectureSubtitle":"Advanced technical architecture for reliable website services","architectureDescTitle":"Architecture Description","architectureDesc":"Multi-layer architecture for highly available, high-performance website services:","painPointsTitle":"Industry Pain Points","painPointsSubtitle":"Traditional architectures limit innovation and growth in competitive market"}'
    UNION ALL
    SELECT 'solutionGamePlan', 'en-us', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"Game Cloud Solution","intro":"Empowering game developers with comprehensive cloud solutions for better performance and player experience.","primaryLabel":"Free Consultation","secondaryLabel":"Learn More","advantagesTitle":"Solution Advantages","advantagesSubtitle":"Providing comprehensive website solutions for your enterprise","architectureTitle":"Solution Architecture","architectureSubtitle":"Advanced technical architecture for reliable website services","architectureDescTitle":"Architecture Description","architectureDesc":"Microservices architecture for high-availability, high-performance gaming services","painPointsTitle":"Industry Pain Points","painPointsSubtitle":"Traditional architectures limit innovation and growth in competitive gaming industry"}'
    UNION ALL
    SELECT 'solutionMobile', 'en-us', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"Mobile Cloud Solution","intro":"End-to-end mobile cloud solutions for fast-growing mobile business and digital transformation needs.","primaryLabel":"Free Consultation","secondaryLabel":"Learn More","advantagesTitle":"Solution Advantages","advantagesSubtitle":"Providing comprehensive website solutions for your enterprise","architectureTitle":"Solution Architecture","architectureSubtitle":"Advanced technical architecture for reliable website services","architectureDescTitle":"Architecture Description","architectureDesc":"Distributed architecture with multi-level service nodes for global business coverage","painPointsTitle":"Industry Pain Points","painPointsSubtitle":"Traditional architectures limit innovation and growth in competitive mobile industry"}'
    UNION ALL
    SELECT 'solutionFinance', 'en-us', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"Financial Cloud Solution","intro":"Providing secure, compliant financial cloud solutions for digital transformation in banking, securities, insurance, and internet finance industries.","primaryLabel":"Free Consultation","secondaryLabel":"Learn More","advantagesTitle":"Solution Advantages","advantagesSubtitle":"Providing comprehensive website solutions for your enterprise","architectureTitle":"Solution Architecture","architectureSubtitle":"Advanced technical architecture for reliable website services","architectureDescTitle":"Architecture Description","architectureDesc":"Our financial solution uses distributed architecture with multi-level service deployment","painPointsTitle":"Industry Pain Points","painPointsSubtitle":"Traditional architectures limit innovation and growth in competitive financial sector"}'
    UNION ALL
    SELECT 'solutionEcommerce', 'en-us', '{"primaryHidden":false,"customAdvantages":false,"customPoints":false,"secondaryHidden":false,"customPain":false,"customFaq":false,"homeHidden":false,"title":"E-commerce Cloud Solution","intro":"We have launched a full stack e-commerce cloud solution, which is deeply optimized to cope with massive transactions, sudden traffic, and rapid business iteration.","primaryLabel":"Free Consultation","secondaryLabel":"Learn More","advantagesTitle":"Solution Advantages","advantagesSubtitle":"Provide comprehensive website solutions for your enterprise","architectureTitle":"Solution Architecture","architectureSubtitle":"Adopting advanced technical architecture to provide reliable website services for you","architectureDescTitle":"Architecture Description","architectureDesc":"Our e-commerce solution adopts a distributed architecture design, achieving omnichannel business operations through multi-level service node deployment. The system includes:","painPointsTitle":"Industry Pain Points","painPointsSubtitle":"Facing rapid industry iteration and fierce competition, traditional technical architectures and operation models have become invisible ceilings restricting product innovation and growth."}'
    UNION ALL
    SELECT 'guarantee', 'en-us', '{"customTerms":false,"title":"Premium Service, Cloud with Confidence","intro":"Complete VIP service system providing comprehensive support for domestic and international users"}'
    UNION ALL
    SELECT 'productIntro', 'en-us', '{"pages":[]}'
    UNION ALL
    SELECT 'agent', 'en-us', '{"primaryHidden":false,"customproducts":false,"customadvantages":false,"customsteps":false,"customsupport":false,"customconditions":false,"customFaq":false,"title":"Agent Recruitment Program Fully Launched","intro":"Massive Resources · Easy Deployment · Worry-Free Agency · Win-Win Cooperation","primaryLabel":"Join Now","productsTitle":"Open Product Capabilities","advantagesTitle":"Cooperation Advantages","stepsTitle":"Cooperation Process","supportTitle":"Cooperation Support","conditionsTitle":"Cooperation Conditions"}'
    UNION ALL
    SELECT 'cps', 'en-us', '{"primaryHidden":false,"secondaryHidden":false,"customadvantages":false,"customsteps":false,"custommethods":false,"customsale":false,"customrules":false,"title":"Invite Friends to the Cloud, Win 35% Cashback Rewards","intro":"Individual users can become promotion ambassadors through real-name authentication, publish exclusive promotion links on social platforms or personal sites to acquire associated customers, and receive cashback rewards when associated customers place orders.","primaryLabel":"Join Now","secondaryLabel":"Start Promoting Now","advantagesTitle":"Promotion Advantages","stepsTitle":"Join Cloud Promotion Officer","methodsTitle":"Promotion Methods","saleTitle":"Distributor Advantages","rulesTitle":"Distributor Rules"}'
    UNION ALL
    SELECT 'cloudGuide', 'en-us', '{"customColumns":false,"customregions":false,"customFaq":false,"title":"Cloud Server Buying Guide","intro":"Cloud servers provide flexible computing resources. Different workloads have different CPU, memory, storage, and bandwidth needs. Use this guide to understand the options and find a suitable setup."}'
    UNION ALL
    SELECT 'bt', 'en-us', '{"demoHidden":false,"customfeatures":false,"customsystems":false,"customFaq":false,"demoLabel":"View demo","featuresTitle":"Core features","systemsTitle":"Supported systems"}'
    UNION ALL
    SELECT 'document', 'en-us', '{"title":"Documentation Center","intro":"Integrate common usage questions and development documentation for the full range of products, providing you with convenient and fast self-service guidance to help you quickly master the cloud.","placeholder":"Please enter keywords to search documents...","listTitle":"Document Content"}'
    UNION ALL
    SELECT 'siteNotice', 'en-us', '{"enabled":false,"persistent":false,"zone":"Asia/Shanghai"}'
) AS d
WHERE NOT EXISTS (SELECT 1 FROM `idcsmart_addon_idcsmart_huixinyun_site_content` AS old
    WHERE old.section_key=CONVERT(d.section_key USING ascii) AND old.language=CONVERT(d.language USING ascii));

COMMIT;