CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_banner` (
  `id` int(11) NOT NULL,
  `img` varchar(255) NOT NULL,
  `title` text NOT NULL,
  `details` text NOT NULL,
  `url` varchar(255) NOT NULL,
  `time` varchar(255) NOT NULL,
  `small` text
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_banner` (`id`, `img`, `title`, `details`, `url`, `time`, `small`) VALUES
(13, '/storage/uploads/6962580baa525.webp', '购买（blue-v10）（hot-模板）请联系qq：213881649', '（blueLabel-新年新气象，2025 开年钜惠来袭！）购买（blue-v10模板）模板请联系qq：213881649', '/cart/goodsList.htm', '1768052748', '（blueGradient-软硬件高阶优化,极致性能,性价之王（orange-重磅出击））'),
(14, '/storage/uploads/69625831ad7c9.mp4', '2025开年大促', '2025开年云钜惠，限时助力企业数字化转型！超值云计算套餐，涵盖存储、算力与安全，一站式解决方案加速您的业务升级。', '/elasticCloud.html', '1768052786', NULL);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_block` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `tips` varchar(255) NOT NULL,
  `img` varchar(255) NOT NULL,
  `url` varchar(255) NOT NULL,
  `time` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_block` (`id`, `title`, `tips`, `img`, `url`, `time`) VALUES
(1, '了解盒子云计算', '专业的云计算服务提供 商', '/upload/b8f5810c7d31899b18ed2716985a55671768053215.png', '/company.html', '1739179292'),
(2, '专业在线客服', '专业的售后技术工程师', '/upload/b6af793d384f2f2ec1d0b845c95706c31768053221.png', '/cart/goodsList.htm', '1739280457'),
(3, '2025 开年钜惠', '十项高防云服务终身七 折优惠', '/upload/2f169f5a8ee6138172260a1e0bf962c71768053224.png', '/cart/goodsList.htm', '1739280497'),
(4, '注册尊享好礼', '注册送 10 元门店代金 券', '/upload/1bcac607bf6606f403204322e801ca781768053227.png', '/regist.htm', '1743853720'),
(5, '甄选优品，云上特惠', '香港服务器低至 9.9  元/月', '/upload/81d88ad8dd0de4dfd97bca01d55ef84e1768053231.png', '/cart/goodsList.htm', '1743853781'),
(6, '前往购物车', '购物车列表', '/upload/b6d499a20835d430a7472f6311eeaad61768053270.png', '/cart/goodsList.htm', '1768053270');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_check` (
  `id` int(11) NOT NULL,
  `a` varchar(255) DEFAULT NULL,
  `b` text,
  `c` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_check` (`id`, `a`, `b`, `c`) VALUES
(1, 'wMyLo6lE7nTYazkpUJqTYH8SEmlMIrbj', 'RurV8b8UT9f2dlj2HSpzt7mV8JPD69OfPsLOW39yH5LUogGzzcFoKShEdOERH9kKQUheOcs6UHFt9H3H7nD32Jvv+zY+D7GRGkXLJSe+lxLnWNw1uUI8nNvdxzL0Fo+u0laJERrG99oT+NDnqNYCFujC8FQqvrtDncl9ENIOwzEQW34zO+V+hRtuo2vnCuhLtT5Fa+4+MRVet9l8z/y4eULFP0qYdmj6yZX8AuobQhfn3NG+hLwtYZTA52/ov34d0dEu+bvtXoSEQYwKZ4I56OWvnn5IQ0oDA1vT+Q8Lp/Os0DUHtGRFl+eX0JfDrbuB', '135c4e57c7a9017e5bba925392b2d874ea81544476bbcf1ca696e533f58aa1fa');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_cloudapp` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `img` varchar(255) NOT NULL,
  `position` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_cloudapp` (`id`, `name`, `img`, `position`) VALUES
(1, '精选优质服务商', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemInquiry1.svg', 0),
(2, '官方检测保质', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemInquiry2.svg', 0),
(3, '客服全程服务', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemInquiry3.svg', 0),
(4, '退款售后无忧', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemInquiry4.svg', 0),
(5, '商标注册', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN1.svg', 1),
(6, '服务器运维', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN2.svg', 1),
(7, '数据处理', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN3.svg', 1),
(8, '企业官网搭建', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN4.svg', 1),
(9, '企业资质办理', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN5.svg', 1),
(10, '400 电话办理', '/plugins/addon/idcsmart_huixinyun/template/admin/assets/img/market/itemN6.svg', 1);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_company_base` (
  `id` int(11) NOT NULL,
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
  `img` varchar(64) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_company_base` (`id`, `title`, `tips`, `param_tit1`, `param_tips1`, `param_tit2`, `param_tips2`, `param_tit3`, `param_tips3`, `param_tit4`, `param_tips4`, `img`) VALUES
(1, '盒子云网络科技有限公司', '盒子云网络科技有限公司盒子云网络科技有限公司盒子云网络科技有限公司盒子云网络科技有限公司', '10年', '系统开发经验', '36年', '软件著作权', '88家', '合作企业', '6666+', '服务客户', '/storage/uploads/6962635046501.png');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_company_cert` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `tips` text NOT NULL,
  `img` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_company_cert` (`id`, `title`, `tips`, `img`) VALUES
(1, '追逐梦想，扬帆起航', '心向远方，不负韶华', '/storage/uploads/6962636d6bdd1.png');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_company_time` (
  `id` int(11) NOT NULL,
  `date` int(11) NOT NULL,
  `title` text NOT NULL,
  `tips` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_company_time` (`id`, `date`, `title`, `tips`) VALUES
(1, 2024, '追逐梦想，扬帆起航', '心向远方，不负韶华');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_cooperate` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `url` varchar(255) NOT NULL,
  `img` varchar(255) NOT NULL,
  `status` int(11) NOT NULL,
  `createTime` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_cooperate` (`id`, `name`, `url`, `img`, `status`, `createTime`) VALUES
(6, '盒子云', 'https://cloud.divcloud.cn/', '/storage/uploads/69625a7a68354.png', 1, '1768053371');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_friendship` (
  `id` int(11) NOT NULL,
  `titile` varchar(255) NOT NULL,
  `url` varchar(255) NOT NULL,
  `sort` int(11) NOT NULL DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_friendship` (`id`, `titile`, `url`, `sort`) VALUES
(3, '宝塔面板', 'http://bt.cn', 1),
(4, '智简魔方', 'http://www.idcsmart.com', 1),
(5, '盒子云', 'https://cloud.divcloud.cn/', 1);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_global_code` (
  `id` int(11) NOT NULL,
  `global_animation` text,
  `statistics_code` text
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_global_code` (`id`, `global_animation`, `statistics_code`) VALUES
(1, '', '');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_group` (
  `id` int(11) NOT NULL,
  `client_url` int(11) NOT NULL DEFAULT '0',
  `cart_url` int(11) NOT NULL DEFAULT '0',
  `webname` varchar(255) NOT NULL,
  `groupname` varchar(255) NOT NULL,
  `qq` varchar(255) NOT NULL,
  `phone` varchar(255) NOT NULL,
  `icp` varchar(255) NOT NULL,
  `police` varchar(255) NOT NULL,
  `copyright` varchar(255) NOT NULL,
  `telecommunication` varchar(255) NOT NULL,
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
  `single` int(11) NOT NULL DEFAULT '1',
  `animation_status` int(11) NOT NULL DEFAULT '1',
  `cloud_app_tips` text
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_group` (`id`, `client_url`, `cart_url`, `webname`, `groupname`, `qq`, `phone`, `icp`, `police`, `copyright`, `telecommunication`, `logo`, `logo1`, `wx`, `login_tit`, `login_tips`, `login_url`, `login_urlname`, `cooperate`, `card_title`, `card_tips`, `card_btnname`, `card_btnurl`, `card_img`, `card_align`, `is_client`, `map_param1`, `map_param2`, `map_param3`, `map_param4`, `single`, `animation_status`, `cloud_app_tips`) VALUES
(1, 0, 0, '盒子云', 'xx市盒子云网络科技有限责任公司', '213881649', '199****1234', '皖ICP备19035140号', '皖公网安备19035140号', 'Copyright © 2020-2026 divcloud.cn. All Rights Reserved. 盒子云 版权所有 DivCloud', '粤B1 - B295983111', '/upload/2b382453869a65cbdef76f4af28275911768053677.png', '/upload/e445f64f7f8734ca3e8ff75eb7b8c5fb1768053677.png', '/upload/dc9214cdacb9440a3c74dc93848ab2521768053677.jpeg', '会员中心测试账号密码：18888888888', '👉购买v10模板请联系qq：213881649', '/cart/goodsList.htm', '🎉立即选购', 0, '加入我们，立即开启您的云服务之旅！', '加入我们，立即开启您的云服务之旅！', '立即咨询', '/cart/goodsList.htm', '/storage/uploads/69625b8341757.gif', 3, 0, '170+', '34个', '2,800+', '101个', 1, 1, NULL);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_head` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `typeid` int(11) NOT NULL,
  `url` varchar(255) NOT NULL,
  `tips` varchar(255) NOT NULL,
  `recommend` int(11) NOT NULL DEFAULT '0',
  `style` int(11) NOT NULL DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_head` (`id`, `title`, `typeid`, `url`, `tips`, `recommend`, `style`) VALUES
(1, '云服务器', 1, '/cart/goodsList.htm', '连接你我共生未来', 0, 1),
(2, '物理裸机', 1, '/cart/goodsList.htm', '连接你我共生未来', 0, 1),
(3, '域名注册', 1, '/cart/goodsList.htm', '连接你我共生未来', 0, 1),
(6, '网站云解决方案', 7, '/website.html', '连接你我共生未来', 0, 1),
(7, '金融云解决方案', 7, '/finance.html', '连接你我共生未来', 0, 1),
(8, '电商云解决方案', 7, '/ecommerce.html', '连接你我共生未来', 0, 1),
(9, '移动云解决方案', 7, '/mobile.html', '连接你我共生未来', 0, 1),
(10, '游戏云解决方案', 7, '/gamePlan.html', '连接你我共生未来', 0, 1),
(11, '服务保障', 3, '/cart/goodsList.htm', '连接你我共生未来', 1, 1),
(14, '负载均衡', 3, '/new_Smell.html', '连接你我共生未来', 0, 1),
(15, '高性能计算集群', 4, '/cpsExtension.html', '连接你我共生未来', 0, 1),
(16, 'GPU 云服务器', 4, '/agent.html', '连接你我共生未来', 0, 1),
(18, '轻量对象存储（Lighthouse版）', 5, '/elasticCloud.html', '连接你我共生未来', 0, 1),
(19, 'FPGA 云服务器', 5, '/company.html', '连接你我共生未来', 0, 1),
(20, '物理服务器', 6, '/cart/goodsList.htm', '企业级物理机', 0, 1),
(21, '轻量应用服务器', 6, '/cart/goodsList.htm', '企业级云服务器', 0, 1),
(22, 'cps推广', 8, '/cpsExtension.html', '快速建立合作伙伴生态，提升品牌在云游戏领域的影响力，驱动用户增长。', 1, 1),
(23, '代理合作', 9, '/agent.html', '我们提供弹性、稳定、高性能的云服务器资源，是您各类业务上云的可靠基石。', 1, 1);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_head_type` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `types` int(11) NOT NULL DEFAULT '1',
  `recommend` int(11) NOT NULL DEFAULT '0',
  `style` int(11) NOT NULL DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_head_type` (`id`, `title`, `types`, `recommend`, `style`) VALUES
(3, '网络', 1, 0, 1),
(4, '云服务', 1, 0, 1),
(5, '计算', 1, 0, 1),
(6, '推荐', 1, 0, 1),
(7, '解决方案', 3, 1, 2),
(8, 'cps推广', 4, 1, 2),
(9, '合作伙伴', 4, 1, 2);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_head_type_new` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `isJump` int(11) NOT NULL DEFAULT '0',
  `url` varchar(255) DEFAULT NULL,
  `recommend` int(11) NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_head_type_new` (`id`, `title`, `isJump`, `url`, `recommend`) VALUES
(1, '产品中心', 1, '', 0),
(2, '服务保障', 0, '/guarantee.html', 0),
(3, '解决方案', 1, '', 0),
(4, '合作伙伴', 1, '', 0),
(5, '关于我们', 0, '/company.html', 0),
(8, '产品介绍', 0, '/server/index.html', 1);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_introduction` (
  `id` int(11) NOT NULL,
  `file` varchar(32) NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `keywords` text,
  `description` text,
  `tips` text,
  `btn_name` varchar(32) DEFAULT NULL,
  `btn_url` varchar(255) DEFAULT NULL,
  `banner` varchar(255) DEFAULT NULL,
  `region` varchar(255) DEFAULT NULL,
  `recommend` int(11) NOT NULL DEFAULT '1',
  `advantage` int(11) NOT NULL DEFAULT '1',
  `functios` int(11) NOT NULL DEFAULT '1',
  `scene` int(11) NOT NULL DEFAULT '1',
  `compare` int(11) NOT NULL DEFAULT '1',
  `sound` int(11) NOT NULL DEFAULT '1',
  `myCustomer` int(11) NOT NULL DEFAULT '1',
  `Introduction` int(11) NOT NULL DEFAULT '1',
  `code` text
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction` (`id`, `file`, `title`, `keywords`, `description`, `tips`, `btn_name`, `btn_url`, `banner`, `region`, `recommend`, `advantage`, `functios`, `scene`, `compare`, `sound`, `myCustomer`, `Introduction`, `code`) VALUES
(1, 'index', '云服务器（ECS）', '云服务器（ECS）', '云服务器（ECS）', '云服务器（ECS）是一种简单高效、安全可靠、弹性可伸缩的计算服务， 帮助您快速构建更稳定、安全的应用，提升运维效率，降低IT成本，使您更专注于核心业务创新', '立即订购', '/cart/goodsList.htm', '/storage/uploads/6962641f5c927.png', '华北一、华北二、华北三、华北四', 1, 1, 2, 1, 1, 1, 1, 1, '我是自定义页面');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_advantage` (
  `id` int(11) NOT NULL,
  `ico` varchar(255) DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  `content` text,
  `main` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_advantage` (`id`, `ico`, `title`, `content`, `main`) VALUES
(4, '/storage/uploads/6962647155309.svg', '方便易用', '支持菜单界面和图形界面操作，通过 web 控制台快速创建与管理资源，可随时查看资源使用情况、操作日志及消费记录。 提供完善的 API 体系，便捷的将云服务器与您的内部监控、运营系统相结合。', 'index'),
(5, '/storage/uploads/6962646a7c0a7.svg', '急速', '极速网络质量：优质的 BGP 公网，覆盖几乎所有网络运营商。无论您的客户使用哪家 ISP，均可享受相同的极速带宽体验。浪潮云同地域机房内网互通，底层均为万兆或千兆网络，保证内网通信质量。', 'index'),
(6, '/storage/uploads/6962646355e63.svg', '安全保障', '用户之间100%的完全网络隔离，确保数据安全。 提供网络防火墙功能，对公网连接进行严格访问控制。 和VPC功能配合，可建立单个账号下的私有子网，支持您的内部安全管理需求。', 'index'),
(7, '/storage/uploads/6962645e99972.svg', '稳定可靠', '按需灵活调整 单实例可用性达99.95%，多可用区多实例可用性达 99.99%，数据可靠性不低于99.9999%。宿主机故障时，云服务器实例可热迁移并快速恢复。云服务器本地磁盘采用RAID进行数据保护，防止数据丢失。', 'index'),
(9, '/storage/uploads/6962645a50f51.svg', '灵活弹性', '按需灵活调整 CPU、内存。通过相关规则设置，可以按需自动扩展和缩减主机规模。支持按需、包周期两种计费方式，可以根据使用场景择优选择。', 'index'),
(10, '/storage/uploads/6962645363b82.svg', '节约', 'ECS 实例及其网络部署均支持包年包月或按需计费购买，满足不同应用场景需求。您可按需购买，合理消费，无需预先采购、准备硬件资源，助您有效降低基础设施建设投入。', 'index');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_comment` (
  `id` int(11) NOT NULL,
  `main` varchar(255) NOT NULL,
  `message` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_comment` (`id`, `main`, `message`) VALUES
(11, 'index', '加速高质量人才队伍的搭建'),
(12, 'index', '系统帮我们减轻太多太多工作量了，设置也很方便，点赞'),
(13, 'index', '实现了校招效率的大幅提升'),
(14, 'index', '加速企业级应用场景的搭建'),
(15, 'index', '实现了校招效率的大幅提升'),
(16, 'index', '简历量相比同期实现了成倍增长'),
(17, 'index', '人才库的功能很强大'),
(18, 'index', '加速高质量人才队伍的搭建'),
(19, 'index', '系统帮我们减轻太多太多工作量了，设置也很方便，点赞'),
(20, 'index', '实现了校招效率的大幅提升'),
(21, 'index', '加速企业级应用场景的搭建'),
(22, 'index', '实现了校招效率的大幅提升'),
(23, 'index', '简历量相比同期实现了成倍增长'),
(24, 'index', '人才库的功能很强大'),
(25, 'index', '加速高质量人才队伍的搭建'),
(26, 'index', '系统帮我们减轻太多太多工作量了，设置也很方便，点赞'),
(27, 'index', '实现了校招效率的大幅提升'),
(28, 'index', '加速企业级应用场景的搭建'),
(29, 'index', '实现了校招效率的大幅提升'),
(30, 'index', '简历量相比同期实现了成倍增长'),
(31, 'index', '人才库的功能很强大');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_compare` (
  `id` int(11) NOT NULL,
  `main` varchar(255) NOT NULL,
  `item` text NOT NULL,
  `other` text NOT NULL,
  `my` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_compare` (`id`, `main`, `item`, `other`, `my`) VALUES
(8, 'index', '返佣额度', '15%左右（不含税，结算时需加除高额税费）', '纯18%收益'),
(10, 'index', '结算周期', '每月下旬结算上月佣金', '订单确认5天后即可提现'),
(11, 'index', '推广范围', '仅限个人用户推广', '个人、企业、团队皆可参与'),
(12, 'index', '订单有效性', '优惠订单不计佣金', '折扣订单同样计算返佣'),
(13, 'index', '技术支持', '需排队等待客服响应', '专属技术顾问1对1支持'),
(14, 'index', '佣金阶梯', '固定比例，无增长机制', '推广量越大，佣金比例越高'),
(15, 'index', '结算方式', '仅支持对公账户结算', '支持支付宝、微信、对公账户'),
(16, 'index', '推广物料', '基础素材，需自行设计', '提供全套营销素材和文案'),
(17, 'index', '数据报表', '每月1次数据同步', ' 实时数据看板，随时查看'),
(18, 'index', '客户归属', '客户流失后佣金终止', '客户长期绑定，持续收益');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_function_block` (
  `id` int(11) NOT NULL,
  `main` varchar(255) NOT NULL,
  `title` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_function_block` (`id`, `main`, `title`) VALUES
(9, 'index', '敏捷高效，轻松实现云端部署'),
(10, 'index', '全方位防护，数据安全无忧\n'),
(11, 'index', '卓越性能，赋能多样化业务');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_function_item` (
  `id` int(11) NOT NULL,
  `ico` varchar(255) NOT NULL,
  `title` text NOT NULL,
  `main` varchar(255) NOT NULL,
  `content` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_function_item` (`id`, `ico`, `title`, `main`, `content`) VALUES
(4, '/storage/uploads/696264b1a6404.png', '即时资源调配', '9', '无需硬件采购周期，即时获取计算资源，按需付费，避免前期投入和运维负担'),
(5, '/storage/uploads/696264adc371f.png', '毫秒级资源调配', '9', '支持灵活计费模式，资源调配响应时间毫秒级，批量服务器创建仅需数十秒'),
(6, '/storage/uploads/696264a92403c.png', '智能弹性扩展', '9', '业务负载智能感知，自动调整计算资源与网络带宽，存储空间实时扩容'),
(7, '/storage/uploads/696264a40f442.png', '智能攻击防御', '10', '多层分布式防御体系，实时检测和拦截DDoS攻击，TB级攻击流量清洗能力'),
(9, '/storage/uploads/6962649d36a99.png', '智能容灾恢复', '10', '基于智能调度算法，硬件故障自动迁移，业务连续性99.99%保障'),
(10, '/storage/uploads/6962649886ccb.png', '智能数据保护', '10', '自动数据备份与快照，多重冗余存储，数据可靠性高达99.99999999%'),
(11, '/storage/uploads/69626493d0ddb.png', '极致计算性能', '11', '采用最新一代处理器架构，提供卓越的计算能力，轻松应对高并发复杂业务场景'),
(12, '/storage/uploads/6962648f3b507.png', '智能管理平台', '11', '可视化控制台支持万级实例管理，多维度监控告警，API全功能开放'),
(13, '/storage/uploads/6962648ac029a.png', '全场景适配方案', '11', '针对不同行业特性，提供定制化计算解决方案，性能与成本完美平衡');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_process` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `main` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `url` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_process` (`id`, `title`, `main`, `content`, `url`) VALUES
(8, '登录云服务器控制台', 'index', '登录控制台。如果没有账号，请参考“注册认证”。', '/home.htm'),
(9, '购买云服务器', 'index', '在云服务器控制台，创建并购买云服务器。', ''),
(10, '连接云服务器', 'index', '可通过控制台、SSH或远程连接，登录到云服务器。', ''),
(11, '调整配置', 'index', '创建云服务器后，用户可以根据业务需求调整云服务器配置。', '');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_scene` (
  `id` int(11) NOT NULL,
  `main` varchar(255) NOT NULL,
  `title` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `ico` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_introduction_scene` (`id`, `main`, `title`, `content`, `ico`) VALUES
(11, 'index', '为爱奇艺提供弹性灵活云服务', '盒子云为爱奇艺提供弹性云服务器、对象存储及非对称带宽等云基础设施服务，助力爱奇艺打破硬件资源池的限制，将新业务响应速度缩短至小时级。', '/storage/uploads/696264e5773c8.png'),
(12, 'index', '中金在线高效完成云化转型', '盒子云助力中金在线进行了云上架构设计、技术选型、上云方案设计并为其实施快速、平稳的数据库迁移，大大降低迁移和部署成本，缩短业务云化周期。', '/storage/uploads/696264e0b5fbf.png'),
(13, 'index', '助力掌上互动业务快速上云', '盒子云服务通过快速敏捷部署，大大缩短了整体的项目迁移周期和运维部署时间，大大降低了业务云上基础设施和运维成本。', '/storage/uploads/696264dc5bb6c.png'),
(14, 'index', '助力盒子业务快速上云', '盒子云服务通过快速敏捷部署，大大缩短了整体的项目迁移周期和运维部署时间，大大降低了业务云上基础设施和运维成本。', '/storage/uploads/696264d25687b.png');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_lateral` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `small_img` varchar(255) NOT NULL,
  `url` varchar(255) DEFAULT NULL,
  `img` varchar(255) DEFAULT NULL,
  `contact` varchar(255) DEFAULT NULL,
  `html` text,
  `switch` int(11) NOT NULL DEFAULT '0',
  `createTime` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_lateral` (`id`, `title`, `small_img`, `url`, `img`, `contact`, `html`, `switch`, `createTime`) VALUES
(11, 'qq', '/storage/uploads/69625dfc0bb59.svg', 'qq', '', '1', '[{\"columns\":[],\"online_service\":[{\"img_headPortrait\":\"https://q1.qlogo.cn/g?b=qq&nk=213881649&s=100\",\"customer_name\":\"来杯优乐美\",\"online_time\":\"上班时间 09:00 AM - 18:00 PM\",\"online_time_number\":\"9:00 - 18:00\",\"rest_time\":\"12:00 - 14:00\",\"link\":\"http://wpa.qq.com/msgrd?v=3&uin=213881649&site=qq&menu=yes\",\"is_new_page\":1,\"online_status_color\":\"#00c0ff\",\"rest_status_color\":\"#fff\",\"online_status\":\"#fff\"},{\"img_headPortrait\":\"https://cloud.divcloud.cn/favicon.ico\",\"customer_name\":\"盒子云\",\"online_time\":\"上班时间 09:00 AM - 18:00 PM\",\"online_time_number\":\"9:00 - 18:00\",\"rest_time\":\"12:00 - 14:00\",\"link\":\"http://wpa.qq.com/msgrd?v=3&uin=3078497579&site=qq&menu=yes\",\"is_new_page\":1}]}]', 0, '1768054280'),
(13, 'qq', '/storage/uploads/69626ea03fe0e.svg', 'qq', '/storage/uploads/69626e81d1952.jpg', '', '[]', 0, '1768058477');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_map` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `tips` text NOT NULL,
  `position` int(11) NOT NULL,
  `x` decimal(10,2) NOT NULL,
  `y` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_map` (`id`, `title`, `tips`, `position`, `x`, `y`) VALUES
(11, '中国北京', '优质idc服务器', 1, '40.35', '28.07'),
(12, '美国纽约', '美国高防idc服务器', 1, '85.83', '24.74');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_my` (
  `id` int(11) NOT NULL,
  `img` varchar(255) NOT NULL,
  `introduce` varchar(255) NOT NULL,
  `tips1` varchar(255) NOT NULL,
  `tips2` varchar(255) NOT NULL,
  `tips3` varchar(255) NOT NULL,
  `commitment` text NOT NULL,
  `understand` text,
  `environment` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_my` (`id`, `img`, `introduce`, `tips1`, `tips2`, `tips3`, `commitment`, `understand`, `environment`) VALUES
(1, '/upload/e36002c8d5396f756dacf658f93844a41768054150.jpeg', 'QQ二维码', '全天候为您提供专业的技术支持和服务咨询', '扫描二维码，即刻获得专业的售后服务支持', '快速响应您的需求，提供高效的解决方案', '我们致力于为您提供最优质的服务体验，确保1每一个问题都能得到及时、专业的解决。', NULL, NULL);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_news` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `keyword` varchar(255) NOT NULL,
  `sketch` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `type` int(11) NOT NULL,
  `label` int(11) NOT NULL,
  `createTime` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_news` (`id`, `title`, `keyword`, `sketch`, `content`, `type`, `label`, `createTime`) VALUES
(1, '盒子云 · 新闻示例2', '新闻示例2', '新闻示例2', '新闻示例2', 3, 8, '1747228041'),
(2, '盒子云 · 新闻示例1', '新闻示例1', '新闻示例1', '新闻示例1', 3, 8, '1748875522');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_news_label` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `bgColor` varchar(255) NOT NULL,
  `fontColor` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_news_label` (`id`, `title`, `bgColor`, `fontColor`) VALUES
(8, '普通', '#3875F6', '#fff');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_news_type` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `time` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_news_type` (`id`, `title`, `time`) VALUES
(3, '模板功能设置1', '1746618004');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_seo` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `page` varchar(255) NOT NULL,
  `title` varchar(255) NOT NULL,
  `describes` varchar(255) NOT NULL,
  `keyword` varchar(255) NOT NULL,
  `createTime` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_seo` (`id`, `name`, `page`, `title`, `describes`, `keyword`, `createTime`) VALUES
(1, '首页', 'index', '盒子云 | 专业云计算IDC服务商 - 企业级云服务器/私有云/高防CDN解决方案', '盒子云专注为企业提供安全稳定的云计算与IDC基础设施服务，包括弹性云服务器、BGP高防数据中心、混合云部署、全球CDN加速等，7x24小时技术支持，助力企业数字化转型。', '云计算服务,IDC数据中心,云服务器租用,高防BGP服务器,企业私有云,CDN加速,云安全解决方案,香港美国服务器,云主机,网站托管', '1753606373'),
(2, '服务保障', 'guarantee', '盒子云服务保障承诺 - 99.99% SLA可用性 | 7x24小时运维 | 数据灾备与全额赔偿', '盒子云提供行业领先的服务保障：99.99%网络可用性SLA、7x24小时工程师驻场运维、数据三重实时备份、故障10分钟响应，签订法律效力的服务协议，承诺因我方故障导致损失全额赔偿。', '云服务SLA,IDC服务保障,数据中心可用性,服务器赔偿协议,7x24运维,数据灾备方案,故障响应时间,云计算服务承诺,企业级服务保障,网络安全保障', '1754456466'),
(3, '游戏解决方案', 'gamePlan', '游戏云服务器解决方案 - 全球节点/抗DDoS/智能加速 | 盒子云', '盒子云为游戏厂商提供专业级解决方案：全球BGP节点降低延迟至30ms，单机300G+ DDoS防护，智能动态加速技术，游戏服务器一键部署，7x24小时运维护航，已服务《XX》《XX》等100+款游戏。', '游戏服务器租用,游戏云解决方案,高防游戏节点,全球游戏加速,手游服务器架设,游戏DDOS防护,MMO游戏托管,低延迟服务器,游戏数据同步,游戏运维外包', '1754456523'),
(4, '移动解决方案', 'mobile', '移动应用云解决方案 - App加速/弹性扩容/API安全 | 盒子云', '盒子云为移动开发者提供全栈式解决方案：全球200+边缘节点加速App访问，智能弹性扩容应对流量高峰，API网关防护恶意请求，移动端到端链路优化降低崩溃率30%，已服务5000万+日活应用', '移动应用托管,App后端云服务,小程序服务器,API接口加速,移动CDN,弹性伸缩架构,移动数据安全,全球APP分发,低代码移动云,移动运维监控', '1754456609'),
(5, '金融解决方案', 'finance', '金融级云解决方案 - 等保合规/数据加密/同城双活 | 盒子云', '盒子云提供符合金融监管要求的全栈解决方案：通过等保三级+ISO27001认证，金融级数据加密与同城双活架构保障业务0中断，支持分布式账本与实时风控计算，已服务20+银行/保险/证券客户。', '金融云服务,银行系统上云,证券交易系统托管,保险数据安全,互联网金融架构,等保三级云平台,金融数据加密,分布式账本,同城灾备,金融运维合规', '1754456642'),
(6, '网站解决方案', 'website', '企业网站托管解决方案 - 高可用架构/全球加速/智能防护 | 盒子云', '盒子云提供一站式网站托管服务：99.99%可用性保障，全球CDN加速使加载速度提升300%，WAF防火墙拦截99%网络攻击，支持WordPress/Drupal等主流CMS一键部署，已为10万+网站提供稳定服务。', '网站服务器托管,企业建站云服务,电商网站架构,全球网站加速,高防网站空间,WAF防护,CDN静态加速,网站运维外包,CMS云主机,HTTPS证书管理', '1754456666'),
(7, '电商解决方案', 'ecommerce', '电商云解决方案 - 大促秒杀/全球支付/智能风控 | 盒子云', '盒子云为电商企业提供全链路解决方案：百万级并发架构应对秒杀场景，全球20+支付接口一键接入，智能风控系统拦截99%薅羊毛行为，通过PCI-DSS认证保障交易安全，已服务唯品会/Shein等300+电商平台。', '电商云服务器,跨境电商托管,618大促架构,直播电商解决方案,全球支付接口,防薅羊毛系统,商品秒杀技术,电商CDN加速,订单风控引擎,ERP云集成', '1754456695'),
(8, '代理合作', 'agent', '盒子云代理加盟 - 最高40%分成/区域保护/全程扶持 | 官方渠道合作', '盒子云渠道合作伙伴计划开放招募：享受最高40%销售分成，专属区域客户保护，免费技术培训与营销物料支持，7×24小时商务对接，已有500+代理商年收入超百万，立即申请获取专属代理政策。', '云计算代理加盟,IDC渠道合作,云服务分销商,服务器代理政策,区域IT合作伙伴,云产品佣金比例,科技创业扶持,企业级产品代理,云服务市场支持,代理商后台系统', '1754456721'),
(9, 'CPS推广', 'cpsExtension', '盒子云CPS推广联盟 - 最高20%佣金/7天结算 | 站长/自媒体赚钱平台', '盒子云CPS联盟为推广者提供长期收益：推广云计算产品享最高20%销售分成，7天快速结算，专属推广链接永久有效，提供API接口/精美素材/数据看板，已有推广者月入5万+，立即注册领取专属推广码。', '云计算CPS联盟,IDC推广赚钱,云服务器佣金,网站挂广告赚钱,自媒体推广项目,高佣金网赚,站长变现渠道,API推广接口,云产品分成,流量变现平台', '1754456747'),
(10, '关于我们', 'company', '盒子云-全球领先的云计算服务商 | 10年专注企业级云服务', '盒子云成立于2013年，拥有工信部颁发的IDC/ISP/CDN全牌照，在全球运营20+数据中心，为10万+企业提供安全稳定的云计算服务，核心技术团队来自阿里云/华为云，获评\"中国云计算企业十强\"。', '盒子云品牌,云计算公司介绍,IDC服务商资质,云服务团队,数据中心分布,企业荣誉奖项,技术合作伙伴,公司发展历程', '1754456771'),
(14, '文档中心', 'document', '文档中心', '这里是[您的产品/品牌名]官方文档中心，提供完整的产品使用指南、API接口文档、常见问题解答和最佳实践。帮助开发者快速上手、排查问题并掌握高级功能，助您构建更强大的应用。', '这里是[您的产品/品牌名]官方文档中心，提供完整的产品使用指南、API接口文档、常见问题解答和最佳实践。帮助开发者快速上手、排查问题并掌握高级功能，助您构建更强大的应用。', '1768054128');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_shop` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `tips` varchar(255) NOT NULL,
  `cpu` int(11) NOT NULL,
  `ram` int(11) NOT NULL,
  `rom` int(11) NOT NULL,
  `data_rom` int(11) NOT NULL,
  `internet` int(11) NOT NULL,
  `defense` int(11) NOT NULL,
  `money` varchar(255) NOT NULL,
  `url` varchar(255) NOT NULL,
  `typeid` int(11) NOT NULL,
  `isActivity` int(11) NOT NULL DEFAULT '1',
  `isRecommend` int(11) NOT NULL DEFAULT '0',
  `discount` varchar(255) NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_shop` (`id`, `title`, `tips`, `cpu`, `ram`, `rom`, `data_rom`, `internet`, `defense`, `money`, `url`, `typeid`, `isActivity`, `isRecommend`, `discount`) VALUES
(1, '香港大埔 BGP-S1 型', '香港BGP优化线路', 1, 1, 20, 50, 6, 100, '30.00', '/cart/goodsList.htm', 1, 1, 0, '0'),
(3, '北京云服务器', '连接你我共生未来', 8, 8, 100, 100, 8, 100, '188', '/cart/goodsList.htm', 8, 1, 0, '0'),
(4, '示例', '描述文案这里！', 8, 2, 1024, 1024, 1000, 2, '10.9', '/cart/goodsList.htm', 8, 1, 0, '0'),
(5, '示例2', '示例2', 1, 2, 5, 6, 3, 4, '7', '1', 5, 1, 0, '0');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_shop_type` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `time` varchar(255) NOT NULL,
  `img` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_shop_type` (`id`, `title`, `time`, `img`) VALUES
(1, '香港云服务器', '1739280497', NULL),
(8, '北京云服务器', '1739280497', NULL);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_site_content` (
  `section_key` varchar(64) CHARACTER SET ascii NOT NULL,
  `language` varchar(12) CHARACTER SET ascii NOT NULL,
  `body` mediumtext NOT NULL,
  `revision` int(10) UNSIGNED NOT NULL DEFAULT '1',
  `updated_at` int(10) UNSIGNED NOT NULL,
  `updated_by` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_site_content` (`section_key`, `language`, `body`, `revision`, `updated_at`, `updated_by`) VALUES
('agent', 'en-us', '{\"primaryHidden\":false,\"customproducts\":false,\"customadvantages\":false,\"customsteps\":false,\"customsupport\":false,\"customconditions\":false,\"customFaq\":false,\"title\":\"Agent Recruitment Program Fully Launched\",\"intro\":\"Massive Resources · Easy Deployment · Worry-Free Agency · Win-Win Cooperation\",\"primaryLabel\":\"Join Now\",\"productsTitle\":\"Open Product Capabilities\",\"advantagesTitle\":\"Cooperation Advantages\",\"stepsTitle\":\"Cooperation Process\",\"supportTitle\":\"Cooperation Support\",\"conditionsTitle\":\"Cooperation Conditions\"}', 1, 0, 0),
('agent', 'zh-cn', '{\"primaryHidden\":false,\"customproducts\":false,\"customadvantages\":false,\"customsteps\":false,\"customsupport\":false,\"customconditions\":false,\"customFaq\":false,\"title\":\"代理商招募计划全面启动\",\"intro\":\"海量资源 · 轻松部署 · 代理无忧 · 合作共赢\",\"primaryLabel\":\"立即加入\",\"productsTitle\":\"开放产品能力\",\"advantagesTitle\":\"合作优势\",\"stepsTitle\":\"合作流程\",\"supportTitle\":\"合作支持\",\"conditionsTitle\":\"合作条件\"}', 1, 0, 0),
('agent', 'zh-tw', '{\"primaryHidden\":false,\"customproducts\":false,\"customadvantages\":false,\"customsteps\":false,\"customsupport\":false,\"customconditions\":false,\"customFaq\":false,\"title\":\"代理商招募計劃全面啟動\",\"intro\":\"海量資源 · 輕松部署 · 代理無憂 · 合作共贏\",\"primaryLabel\":\"立即加入\",\"productsTitle\":\"開放產品能力\",\"advantagesTitle\":\"合作優勢\",\"stepsTitle\":\"合作流程\",\"supportTitle\":\"合作支持\",\"conditionsTitle\":\"合作條件\"}', 1, 0, 0),
('authCommon', 'en-us', '{\"display\":\"inherit\"}', 1, 0, 0),
('authCommon', 'zh-cn', '{\"display\":\"inherit\"}', 1, 0, 0),
('authCommon', 'zh-tw', '{\"display\":\"inherit\"}', 1, 0, 0),
('authForget', 'en-us', '{\"showSteps\":false,\"display\":\"inherit\"}', 1, 0, 0),
('authForget', 'zh-cn', '{\"showSteps\":false,\"display\":\"inherit\"}', 1, 0, 0),
('authForget', 'zh-tw', '{\"showSteps\":false,\"display\":\"inherit\"}', 1, 0, 0),
('authLogin', 'en-us', '{\"rememberMethod\":false,\"display\":\"inherit\"}', 1, 0, 0),
('authLogin', 'zh-cn', '{\"rememberMethod\":false,\"display\":\"inherit\"}', 1, 0, 0),
('authLogin', 'zh-tw', '{\"rememberMethod\":false,\"display\":\"inherit\"}', 1, 0, 0),
('authOauth', 'en-us', '{\"display\":\"inherit\"}', 1, 0, 0),
('authOauth', 'zh-cn', '{\"display\":\"inherit\"}', 1, 0, 0),
('authOauth', 'zh-tw', '{\"display\":\"inherit\"}', 1, 0, 0),
('authRegist', 'en-us', '{\"collapseExtras\":false,\"display\":\"inherit\"}', 1, 0, 0),
('authRegist', 'zh-cn', '{\"collapseExtras\":false,\"display\":\"inherit\"}', 1, 0, 0),
('authRegist', 'zh-tw', '{\"collapseExtras\":false,\"display\":\"inherit\"}', 1, 0, 0),
('bt', 'en-us', '{\"demoHidden\":false,\"customfeatures\":false,\"customsystems\":false,\"customFaq\":false,\"demoLabel\":\"View demo\",\"featuresTitle\":\"Core features\",\"systemsTitle\":\"Supported systems\"}', 1, 0, 0),
('bt', 'zh-cn', '{\"demoHidden\":false,\"customfeatures\":false,\"customsystems\":false,\"customFaq\":false,\"demoLabel\":\"查看演示\",\"featuresTitle\":\"核心能力\",\"systemsTitle\":\"系统支持\"}', 1, 0, 0),
('bt', 'zh-tw', '{\"demoHidden\":false,\"customfeatures\":false,\"customsystems\":false,\"customFaq\":false,\"demoLabel\":\"查看演示\",\"featuresTitle\":\"核心能力\",\"systemsTitle\":\"系統支持\"}', 1, 0, 0),
('campaigns', 'en-us', '{\"items\":[]}', 1, 0, 0),
('campaigns', 'zh-cn', '{\"items\":[]}', 1, 0, 0),
('campaigns', 'zh-tw', '{\"items\":[]}', 1, 0, 0),
('cloudGuide', 'en-us', '{\"customColumns\":false,\"customregions\":false,\"customFaq\":false,\"title\":\"Cloud Server Buying Guide\",\"intro\":\"Cloud servers provide flexible computing resources. Different workloads have different CPU, memory, storage, and bandwidth needs. Use this guide to understand the options and find a suitable setup.\"}', 1, 0, 0),
('cloudGuide', 'zh-cn', '{\"customColumns\":false,\"customregions\":false,\"customFaq\":false,\"title\":\"云服务器选购指南\",\"intro\":\"云服务器提供灵活、可调整的计算资源。不同的业务场景在 CPU、内存、硬盘和带宽等方面有不同的需求。本文将帮助您了解配置差异，选择更合适的方案。\"}', 1, 0, 0),
('cloudGuide', 'zh-tw', '{\"customColumns\":false,\"customregions\":false,\"customFaq\":false,\"title\":\"雲服務器選購指南\",\"intro\":\"雲服務器提供靈活、可調整的計算資源。不同的業務場景在 CPU、內存、硬盤和帶寬等方面有不同的需求。本文將幫助您了解配置差異，選擇更合適的方案。\"}', 1, 0, 0),
('company', 'en-us', '{\"customStats\":false,\"customCulture\":false,\"customTimeline\":false,\"customCertificates\":false,\"hideFeedback\":false,\"customFaq\":false,\"titleMode\":\"site\",\"intro\":\"Love, Responsibility, Integrity, Win-Win, Cooperation, Innovation\",\"cultureTitle\":\"Corporate Culture\",\"cultureIntro\":\"Corporate culture\",\"feedbackTitle\":\"Feedback Information\",\"feedbackLabel\":\"Submit Now\"}', 1, 0, 0),
('company', 'zh-cn', '{\"customStats\":false,\"customCulture\":false,\"customTimeline\":false,\"customCertificates\":false,\"hideFeedback\":false,\"customFaq\":false,\"titleMode\":\"site\",\"intro\":\"爱心、责任、诚信、双赢、合作、创新\",\"cultureTitle\":\"企业文化\",\"cultureIntro\":\"corporateCulture\",\"feedbackTitle\":\"意见反馈信息\",\"feedbackLabel\":\"立即提交\"}', 1, 0, 0),
('company', 'zh-tw', '{\"customStats\":false,\"customCulture\":false,\"customTimeline\":false,\"customCertificates\":false,\"hideFeedback\":false,\"customFaq\":false,\"titleMode\":\"site\",\"intro\":\"愛心、責任、誠信、雙贏、合作、創新\",\"cultureTitle\":\"企業文化\",\"cultureIntro\":\"corporateCulture\",\"feedbackTitle\":\"意見反饋信息\",\"feedbackLabel\":\"立即提交\"}', 1, 0, 0),
('contactGroups', 'en-us', '{\"items\":[]}', 1, 0, 0),
('contactGroups', 'zh-cn', '{\"items\":[]}', 1, 0, 0),
('contactGroups', 'zh-tw', '{\"items\":[]}', 1, 0, 0),
('contacts', 'en-us', '{\"items\":[]}', 1, 0, 0),
('contacts', 'zh-cn', '{\"items\":[]}', 1, 0, 0),
('contacts', 'zh-tw', '{\"items\":[]}', 1, 0, 0),
('cps', 'en-us', '{\"primaryHidden\":false,\"secondaryHidden\":false,\"customadvantages\":false,\"customsteps\":false,\"custommethods\":false,\"customsale\":false,\"customrules\":false,\"title\":\"Invite Friends to the Cloud, Win 35% Cashback Rewards\",\"intro\":\"Individual users can become promotion ambassadors through real-name authentication, publish exclusive promotion links on social platforms or personal sites to acquire associated customers, and receive cashback rewards when associated customers place orders.\",\"primaryLabel\":\"Join Now\",\"secondaryLabel\":\"Start Promoting Now\",\"advantagesTitle\":\"Promotion Advantages\",\"stepsTitle\":\"Join Cloud Promotion Officer\",\"methodsTitle\":\"Promotion Methods\",\"saleTitle\":\"Distributor Advantages\",\"rulesTitle\":\"Distributor Rules\"}', 1, 0, 0),
('cps', 'zh-cn', '{\"primaryHidden\":false,\"secondaryHidden\":false,\"customadvantages\":false,\"customsteps\":false,\"custommethods\":false,\"customsale\":false,\"customrules\":false,\"title\":\"邀好友上云，赢35%返现奖励\",\"intro\":\"个人用户可通过实名认证成为推广大使，在社交平台或个人站点发布专属推广链接获得关联客户，关联客户下单即可获得返现奖励。\",\"primaryLabel\":\"立即加入\",\"secondaryLabel\":\"立即开始推广\",\"advantagesTitle\":\"推广优势\",\"stepsTitle\":\"加入云推官\",\"methodsTitle\":\"推广方式\",\"saleTitle\":\"代销优势\",\"rulesTitle\":\"代销规则\"}', 1, 0, 0),
('cps', 'zh-tw', '{\"primaryHidden\":false,\"secondaryHidden\":false,\"customadvantages\":false,\"customsteps\":false,\"custommethods\":false,\"customsale\":false,\"customrules\":false,\"title\":\"邀好友上云，贏35%返現獎勵\",\"intro\":\"個人用戶可通過實名認證成為推廣大使，在社交平臺或個人站點發布專屬推廣鏈接獲得關聯客戶，關聯客戶下單即可獲得返現獎勵。\",\"primaryLabel\":\"立即加入\",\"secondaryLabel\":\"立即開始推廣\",\"advantagesTitle\":\"推廣優勢\",\"stepsTitle\":\"加入云推官\",\"methodsTitle\":\"推廣方式\",\"saleTitle\":\"代銷優勢\",\"rulesTitle\":\"代銷規則\"}', 1, 0, 0),
('document', 'en-us', '{\"title\":\"Documentation Center\",\"intro\":\"Integrate common usage questions and development documentation for the full range of products, providing you with convenient and fast self-service guidance to help you quickly master the cloud.\",\"placeholder\":\"Please enter keywords to search documents...\",\"listTitle\":\"Document Content\"}', 1, 0, 0),
('document', 'zh-cn', '{\"title\":\"文档中心\",\"intro\":\"整合全系列产品的常见使用问题与开发文档，为您提供方便快捷的自助式指导服务，帮助您快速玩转云端。\",\"placeholder\":\"请输入关键词搜索文档...\",\"listTitle\":\"文档内容\"}', 1, 0, 0),
('document', 'zh-tw', '{\"title\":\"文檔中心\",\"intro\":\"整合全系列產品的常見使用問題與開發文檔，為您提供方便快捷的自助式指導服務，幫助您快速玩轉雲端。\",\"placeholder\":\"請輸入關鍵詞搜索文檔...\",\"listTitle\":\"文檔內容\"}', 1, 0, 0),
('domainCatalog', 'en-us', '{\"items\":[]}', 1, 0, 0),
('domainCatalog', 'zh-cn', '{\"items\":[]}', 1, 0, 0),
('domainCatalog', 'zh-tw', '{\"items\":[]}', 1, 0, 0),
('domainIntro', 'en-us', '{\"title\":\"One-stop domain registration and management\",\"description\":\"Choose from over a hundred domain extensions. New users can register a COM domain for just CNY 33!\",\"placeholder\":\"Enter the domain name you want to register\",\"recommendTitle\":\"Domain registration prices\",\"recommendDescription\":\"Flexible combinations of instance specifications to meet your computing needs across different application scenarios\"}', 1, 0, 0),
('domainIntro', 'zh-cn', '{\"title\":\"域名注册与管理一站服务\",\"description\":\"百余款域名后缀随心选，新用户注册COM域名仅需33元！\",\"placeholder\":\"请输入您要注册的域名\",\"recommendTitle\":\"域名注册价格\",\"recommendDescription\":\"多规格实例组合，轻松应对不同应用场景的个性化算力诉求\"}', 1, 0, 0),
('domainIntro', 'zh-tw', '{\"title\":\"域名注冊與管理一站服務\",\"description\":\"百余款域名后綴隨心選，新用戶注冊COM域名僅需33元！\",\"placeholder\":\"請輸入您要注冊的域名\",\"recommendTitle\":\"域名注冊價格\",\"recommendDescription\":\"多規格實例組合，輕松應對不同應用場景的個性化算力訴求\"}', 1, 0, 0),
('footerContacts', 'en-us', '{\"custom\":false}', 1, 0, 0),
('footerContacts', 'zh-cn', '{\"custom\":false}', 1, 0, 0),
('footerContacts', 'zh-tw', '{\"custom\":false}', 1, 0, 0),
('footerServices', 'en-us', '{\"custom\":false,\"customFriends\":false}', 1, 0, 0),
('footerServices', 'zh-cn', '{\"custom\":false,\"customFriends\":false}', 1, 0, 0),
('footerServices', 'zh-tw', '{\"custom\":false,\"customFriends\":false}', 1, 0, 0),
('guarantee', 'en-us', '{\"customTerms\":false,\"title\":\"Premium Service, Cloud with Confidence\",\"intro\":\"Complete VIP service system providing comprehensive support for domestic and international users\"}', 1, 0, 0),
('guarantee', 'zh-cn', '{\"customTerms\":false,\"title\":\"百分服务，助您上云无忧\",\"intro\":\"匠心打造完整的VIP会员服务体系，为国内国际用户提供多种服务支持和服务保障让用户尊享售后服务，让云端部署更轻松、更高效\"}', 1, 0, 0),
('guarantee', 'zh-tw', '{\"customTerms\":false,\"title\":\"百分服務，助您上云無憂\",\"intro\":\"匠心打造完整的VIP會員服務體系，為國內國際用戶提供多種服務支持和服務保障讓用戶尊享售后服務，讓雲端部署更輕松、更高效\"}', 1, 0, 0),
('hero', 'en-us', '{\"hideBanner\":false,\"customBanners\":false,\"hideQuick\":false,\"customQuick\":false}', 1, 0, 0),
('hero', 'zh-cn', '{\"hideBanner\":false,\"customBanners\":false,\"hideQuick\":false,\"customQuick\":false}', 1, 0, 0),
('hero', 'zh-tw', '{\"hideBanner\":false,\"customBanners\":false,\"hideQuick\":false,\"customQuick\":false}', 1, 0, 0),
('homeAdvantages', 'en-us', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false}', 1, 0, 0),
('homeAdvantages', 'zh-cn', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false}', 1, 0, 0),
('homeAdvantages', 'zh-tw', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false}', 1, 0, 0),
('homeCard', 'en-us', '{\"hidden\":false,\"skipCampaign\":false,\"showTips\":false}', 1, 0, 0),
('homeCard', 'zh-cn', '{\"hidden\":false,\"skipCampaign\":false,\"showTips\":false}', 1, 0, 0),
('homeCard', 'zh-tw', '{\"hidden\":false,\"skipCampaign\":false,\"showTips\":false}', 1, 0, 0),
('homeCloud', 'en-us', '{\"hidden\":false,\"custom\":false,\"title\":\"A one-stop cloud marketplace that empowers enterprise business development\",\"subtitle\":\"Meet diverse demand services and build a whole-process ecosystem that empowers customers\"}', 1, 0, 0),
('homeCloud', 'zh-cn', '{\"hidden\":false,\"custom\":false,\"title\":\"一站式助力企业业务发展的云市场\",\"subtitle\":\"满足多样化的需求服务、打造为客户赋能的全过程生态体系\"}', 1, 0, 0),
('homeCloud', 'zh-tw', '{\"hidden\":false,\"custom\":false,\"title\":\"一站式助力企業業務發展的云市場\",\"subtitle\":\"滿足多樣化的需求服務、打造為客戶賦能的全過程生態體系\"}', 1, 0, 0),
('homeGoods', 'en-us', '{\"hidden\":false,\"custom\":false}', 1, 0, 0),
('homeGoods', 'zh-cn', '{\"hidden\":false,\"custom\":false}', 1, 0, 0),
('homeGoods', 'zh-tw', '{\"hidden\":false,\"custom\":false}', 1, 0, 0),
('homeMap', 'en-us', '{\"hidden\":false,\"buttonHidden\":false,\"customNodes\":false,\"customCertificates\":false,\"title\":\"Infrastructure construction\",\"subtitle\":\"Global infrastructure nodes provide users with fast, stable, intelligent, and reliable services\",\"heading\":\"Global infrastructure\",\"intro\":\"Layout in multiple geographical regions around the world, providing high-speed and stable cloud connectivity networks\",\"buttonLabel\":\"Learn more\"}', 1, 0, 0),
('homeMap', 'zh-cn', '{\"hidden\":false,\"buttonHidden\":false,\"customNodes\":false,\"customCertificates\":false,\"title\":\"安全合规、高速稳定的基础设施建设\",\"subtitle\":\"遍布全球的基础设施节点为用户提供快速稳定、智能可靠的服务\",\"heading\":\"全球基础设施\",\"intro\":\"布局全球多个地理区域，提供高速稳定的云联接网络\",\"buttonLabel\":\"了解详情\"}', 1, 0, 0),
('homeMap', 'zh-tw', '{\"hidden\":false,\"buttonHidden\":false,\"customNodes\":false,\"customCertificates\":false,\"title\":\"安全合規、高速穩定的基礎設施建設\",\"subtitle\":\"遍布全球的基礎設施節點為用戶提供快速穩定、智能可靠的服務\",\"heading\":\"全球基礎設施\",\"intro\":\"布局全球多個地理區域，提供高速穩定的云聯接網絡\",\"buttonLabel\":\"了解詳情\"}', 1, 0, 0),
('homePartners', 'en-us', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false,\"filters\":false,\"showNames\":false}', 1, 0, 0),
('homePartners', 'zh-cn', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false,\"filters\":false,\"showNames\":false}', 1, 0, 0),
('homePartners', 'zh-tw', '{\"hidden\":false,\"hideSubtitle\":false,\"custom\":false,\"filters\":false,\"showNames\":false}', 1, 0, 0),
('homeSolutions', 'en-us', '{\"hidden\":false,\"custom\":false,\"title\":\"Industry Solutions\",\"subtitle\":\"Provide comprehensive digital transformation services for your enterprise\"}', 1, 0, 0),
('homeSolutions', 'zh-cn', '{\"hidden\":false,\"custom\":false,\"title\":\"行业解决方案\",\"subtitle\":\"为您的企业提供全方位的数字化转型服务\"}', 1, 0, 0),
('homeSolutions', 'zh-tw', '{\"hidden\":false,\"custom\":false,\"title\":\"行業解決方案\",\"subtitle\":\"為您的企業提供全方位的數字化轉型服務\"}', 1, 0, 0),
('productIntro', 'en-us', '{\"pages\":[]}', 1, 0, 0),
('productIntro', 'zh-cn', '{\"pages\":[]}', 1, 0, 0),
('productIntro', 'zh-tw', '{\"pages\":[]}', 1, 0, 0),
('siteBrand', 'en-us', '{\"header\":\"\",\"headerDark\":\"\",\"footer\":\"\",\"footerDark\":\"\"}', 1, 0, 0),
('siteBrand', 'zh-cn', '{\"header\":\"\",\"headerDark\":\"\",\"footer\":\"\",\"footerDark\":\"\"}', 1, 0, 0),
('siteBrand', 'zh-tw', '{\"header\":\"\",\"headerDark\":\"\",\"footer\":\"\",\"footerDark\":\"\"}', 1, 0, 0),
('siteFooter', 'en-us', '{\"custom\":false}', 1, 0, 0),
('siteFooter', 'zh-cn', '{\"custom\":false}', 1, 0, 0),
('siteFooter', 'zh-tw', '{\"custom\":false}', 1, 0, 0),
('siteNavigation', 'en-us', '{\"custom\":false}', 1, 0, 0),
('siteNavigation', 'zh-cn', '{\"custom\":false}', 1, 0, 0),
('siteNavigation', 'zh-tw', '{\"custom\":false}', 1, 0, 0),
('siteNotice', 'en-us', '{\"enabled\":false,\"persistent\":false,\"zone\":\"Asia/Shanghai\"}', 1, 0, 0),
('siteNotice', 'zh-cn', '{\"enabled\":false,\"persistent\":false,\"zone\":\"Asia/Shanghai\"}', 1, 0, 0),
('siteNotice', 'zh-tw', '{\"enabled\":false,\"persistent\":false,\"zone\":\"Asia/Shanghai\"}', 1, 0, 0),
('siteSidebar', 'en-us', '{\"custom\":false}', 1, 0, 0),
('siteSidebar', 'zh-cn', '{\"custom\":false}', 1, 0, 0),
('siteSidebar', 'zh-tw', '{\"custom\":false}', 1, 0, 0),
('solutionEcommerce', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"E-commerce Cloud Solution\",\"intro\":\"We have launched a full stack e-commerce cloud solution, which is deeply optimized to cope with massive transactions, sudden traffic, and rapid business iteration.\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Provide comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Adopting advanced technical architecture to provide reliable website services for you\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Our e-commerce solution adopts a distributed architecture design, achieving omnichannel business operations through multi-level service node deployment. The system includes:\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Facing rapid industry iteration and fierce competition, traditional technical architectures and operation models have become invisible ceilings restricting product innovation and growth.\"}', 1, 0, 0),
('solutionEcommerce', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"电商云解决方案\",\"intro\":\"面对电商业务的指数级增长与复杂多变的商业环境，我们推出全栈式电商云解决方案，专为应对海量交易、突发流量与快速业务迭代而深度优化。我们不止提供基础设施，更构建从底层弹性资源到顶层智能应用的完整技术生态，助您在瞬息万变的市场中始终保持敏捷、稳定与竞争力。\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"我们的电商解决方案采用分布式架构设计，通过多层级的服务节点部署，实现全渠道的商业运营。系统包含：\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}', 1, 0, 0),
('solutionEcommerce', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"電商云解決方案\",\"intro\":\"面對電商業務的指數級增長與復雜多變的商業環境，我們推出全棧式電商云解決方案，專為應對海量交易、突發流量與快速業務迭代而深度優化。我們不止提供基礎設施，更構建從底層彈性資源到頂層智能應用的完整技術生態，助您在瞬息萬變的市場中始終保持敏捷、穩定與競爭力。\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"我們的電商解決方案采用分布式架構設計，通過多層級的服務節點部署，實現全渠道的商業運營。系統包含：\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}', 1, 0, 0),
('solutionFinance', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"Financial Cloud Solution\",\"intro\":\"Providing secure, compliant financial cloud solutions for digital transformation in banking, securities, insurance, and internet finance industries.\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Providing comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Advanced technical architecture for reliable website services\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Our financial solution uses distributed architecture with multi-level service deployment\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Traditional architectures limit innovation and growth in competitive financial sector\"}', 1, 0, 0),
('solutionFinance', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"金融云解决方案\",\"intro\":\"面对金融行业数字化转型与严格监管的双重挑战，我们提供安全合规、智能敏捷的金融云解决方案，为银行、证券、保险、互联网金融等机构构建坚实可靠的数字底座，赋能业务创新、提升运营效率、实现价值最大化，在合规框架下加速金融服务的智能化升级。\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"我们的金融解决方案采用分布式架构设计，通过多层级的服务节点部署，实现全渠道的金融业务运营。系统包含：\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}', 1, 0, 0),
('solutionFinance', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"金融云解決方案\",\"intro\":\"面對金融行業數字化轉型與嚴格監管的雙重挑戰，我們提供安全合規、智能敏捷的金融云解決方案，為銀行、證券、保險、互聯網金融等機構構建堅實可靠的數字底座，賦能業務創新、提升運營效率、實現價值最大化，在合規框架下加速金融服務的智能化升級。\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"我們的金融解決方案采用分布式架構設計，通過多層級的服務節點部署，實現全渠道的金融業務運營。系統包含：\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}', 1, 0, 0),
('solutionGamePlan', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"Game Cloud Solution\",\"intro\":\"Empowering game developers with comprehensive cloud solutions for better performance and player experience.\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Providing comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Advanced technical architecture for reliable website services\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Microservices architecture for high-availability, high-performance gaming services\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Traditional architectures limit innovation and growth in competitive gaming industry\"}', 1, 0, 0),
('solutionGamePlan', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"游戏云解决方案\",\"intro\":\"我们不仅提供工具，更提供一套强大的综合解决方案，旨在赋能游戏开发者，攻克从核心技术优化到玩家沉浸感打造的全方位挑战。我们的目标是让您能更专注于创意本身，而将性能、稳定与体验的难题交给我们解决。\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"游戏云解决方案采用最新的微服务架构，实现高可用、高性能、高扩展的游戏服务平台。支持容器化部署，自动扩缩容，智能负载均衡等特性。\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}', 1, 0, 0),
('solutionGamePlan', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"游戲云解決方案\",\"intro\":\"我們不僅提供工具，更提供一套強大的綜合解決方案，旨在賦能游戲開發者，攻克從核心技術優化到玩家沉浸感打造的全方位挑戰。我們的目標是讓您能更專注于創意本身，而將性能、穩定與體驗的難題交給我們解決。\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"游戲云解決方案采用最新的微服務架構，實現高可用、高性能、高擴展的游戲服務平臺。支持容器化部署，自動擴縮容，智能負載均衡等特性。\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}', 1, 0, 0),
('solutionMobile', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"Mobile Cloud Solution\",\"intro\":\"End-to-end mobile cloud solutions for fast-growing mobile business and digital transformation needs.\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Providing comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Advanced technical architecture for reliable website services\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Distributed architecture with multi-level service nodes for global business coverage\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Traditional architectures limit innovation and growth in competitive mobile industry\"}', 1, 0, 0),
('solutionMobile', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"移动云解决方案\",\"intro\":\"面对移动业务的高速发展和数字化转型需求，我们提供端到端的移动云整体解决方案。通过创新的资源调度、智能的安全管控和可靠的运维保障，我们不仅致力于实现计算、存储、网络资源的最优配置与最高效利用，更构建了全链路的数据安全和业务连续性保障体系，确保您的移动应用、移动办公、物联网等业务在安全、可靠、高效的云环境中稳定运行和持续创新。\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"我们的移动云解决方案采用分布式架构设计，通过多层级的服务节点部署，实现全球化的业务覆盖。系统包含：\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}', 1, 0, 0),
('solutionMobile', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"移動云解決方案\",\"intro\":\"面對移動業務的高速發展和數字化轉型需求，我們提供端到端的移動云整體解決方案。通過創新的資源調度、智能的安全管控和可靠的運維保障，我們不僅致力于實現計算、存儲、網絡資源的最優配置與最高效利用，更構建了全鏈路的數據安全和業務連續性保障體系，確保您的移動應用、移動辦公、物聯網等業務在安全、可靠、高效的云環境中穩定運行和持續創新。\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"我們的移動云解決方案采用分布式架構設計，通過多層級的服務節點部署，實現全球化的業務覆蓋。系統包含：\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}', 1, 0, 0),
('solutionWebsite', 'en-us', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"Website Solution\",\"intro\":\"Enterprise-grade security with WAF, DDoS protection, IDS, and penetration testing\",\"primaryLabel\":\"Free Consultation\",\"secondaryLabel\":\"Learn More\",\"advantagesTitle\":\"Solution Advantages\",\"advantagesSubtitle\":\"Providing comprehensive website solutions for your enterprise\",\"architectureTitle\":\"Solution Architecture\",\"architectureSubtitle\":\"Advanced technical architecture for reliable website services\",\"architectureDescTitle\":\"Architecture Description\",\"architectureDesc\":\"Multi-layer architecture for highly available, high-performance website services:\",\"painPointsTitle\":\"Industry Pain Points\",\"painPointsSubtitle\":\"Traditional architectures limit innovation and growth in competitive market\"}', 1, 0, 0),
('solutionWebsite', 'zh-cn', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"网站解决方案\",\"intro\":\"采用WAF防火墙、DDoS防护、入侵检测系统(IDS)及定期渗透测试，构建企业级安全屏障\",\"primaryLabel\":\"免费咨询\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案优势\",\"advantagesSubtitle\":\"为您的企业提供全方位的网站解决方案\",\"architectureTitle\":\"解决方案架构\",\"architectureSubtitle\":\"采用先进的技术架构，为您提供可靠的网站服务\",\"architectureDescTitle\":\"架构说明\",\"architectureDesc\":\"我们的解决方案采用多层架构设计，通过合理的系统组件配置，实现高可用、高性能的网站服务：\",\"painPointsTitle\":\"行业痛点\",\"painPointsSubtitle\":\"对行业高速迭代与激烈竞争，传统的技术架构与运维模式已成为制约产品创新与增长的隐形天花板。\"}', 1, 0, 0),
('solutionWebsite', 'zh-tw', '{\"primaryHidden\":false,\"customAdvantages\":false,\"customPoints\":false,\"secondaryHidden\":false,\"customPain\":false,\"customFaq\":false,\"homeHidden\":false,\"title\":\"網站解決方案\",\"intro\":\"采用WAF防火墻、DDoS防護、入侵檢測系統(IDS)及定期滲透測試，構建企業級安全屏障\",\"primaryLabel\":\"免費咨詢\",\"secondaryLabel\":\"了解更多\",\"advantagesTitle\":\"方案優勢\",\"advantagesSubtitle\":\"為您的企業提供全方位的網站解決方案\",\"architectureTitle\":\"解決方案架構\",\"architectureSubtitle\":\"采用先進的技術架構，為您提供可靠的網站服務\",\"architectureDescTitle\":\"架構說明\",\"architectureDesc\":\"我們的解決方案采用多層架構設計，通過合理的系統組件配置，實現高可用、高性能的網站服務：\",\"painPointsTitle\":\"行業痛點\",\"painPointsSubtitle\":\"對行業高速迭代與激烈競爭，傳統的技術架構與運維模式已成為制約產品創新與增長的隱形天花板。\"}', 1, 0, 0);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_statistics_set` (
  `id` int(11) NOT NULL,
  `ip_set` int(11) NOT NULL,
  `region_url` varchar(255) NOT NULL,
  `storage_set` int(11) NOT NULL,
  `single_ip_num` int(11) NOT NULL,
  `cache_retain_num` int(11) NOT NULL,
  `status` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_statistics_set` (`id`, `ip_set`, `region_url`, `storage_set`, `single_ip_num`, `cache_retain_num`, `status`) VALUES
(1, 0, '', 0, 1, 1000, 0);
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_theme` (
  `id` int(11) NOT NULL,
  `type` varchar(255) NOT NULL,
  `keys` varchar(255) NOT NULL,
  `value` text NOT NULL,
  `remark` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_theme` (`id`, `type`, `keys`, `value`, `remark`) VALUES
(1, 'index', 'head', '1', '头部样式切换'),
(2, 'index', 'banner', '1', 'banner样式切换'),
(3, 'index', 'block', '3', '快捷方块样式切换'),
(4, 'index', 'shop', '1', '推荐商品样式切换'),
(5, 'index', 'cloudshop', '1', '云市场样式切换'),
(6, 'index', 'scheme', '1', '解决方案样式切换'),
(7, 'index', 'selectMy', '2', '选择我们样式切换'),
(8, 'index', 'foundation', '1', '基础设施样式切换'),
(9, 'index', 'news', '1', '新闻样式切换'),
(10, 'index', 'footerCart', '1', '底部卡片样式切换'),
(11, 'index', 'footer', '2', '网站底部样式切换'),
(12, 'index', 'cooperation', '2', '合作伙伴区域'),
(13, 'index', 'side', '1', '侧边');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_version` (
  `id` int(11) NOT NULL,
  `version` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_version` (`id`, `version`) VALUES
(1, '2.3.7');
CREATE TABLE `idcsmart_addon_idcsmart_huixinyun_vip_level` (
  `id` int(11) NOT NULL,
  `leve` int(11) NOT NULL,
  `money` decimal(10,2) NOT NULL,
  `Instructions` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `idcsmart_addon_idcsmart_huixinyun_vip_level` (`id`, `leve`, `money`, `Instructions`) VALUES
(1, 1, '100.00', '奖励100元代金券'),
(2, 2, '200.00', '奖励200元代金券'),
(3, 3, '300.00', '奖励300元代金券'),
(4, 4, '400.00', '奖励400元代金券'),
(5, 5, '500.00', '奖励500元代金券'),
(6, 6, '1561.00', '奖励600元代金券');
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_banner`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_block`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_check`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_cloudapp`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_company_base`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_company_cert`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_company_time`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_cooperate`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_friendship`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_global_code`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_group`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_head`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_head_type`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_head_type_new`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_advantage`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_comment`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_compare`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_function_block`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_function_item`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_process`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_scene`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_lateral`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_map`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_my`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_news`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_news_label`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_news_type`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_seo`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_shop`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_shop_type`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_site_content`
  ADD PRIMARY KEY (`section_key`,`language`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_statistics_set`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_theme`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_version`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_vip_level`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_banner`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_block`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_check`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_cloudapp`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_company_base`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_company_cert`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_company_time`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_cooperate`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_friendship`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_group`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_head`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_head_type`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_head_type_new`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_advantage`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_comment`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=32;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_compare`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_function_block`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_function_item`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_process`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_introduction_scene`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_lateral`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_map`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_my`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_news`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_news_label`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_news_type`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_seo`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_shop`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_shop_type`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_statistics_set`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_theme`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_version`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;
ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_vip_level`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;