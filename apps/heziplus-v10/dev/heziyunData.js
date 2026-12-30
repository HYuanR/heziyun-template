// Shared mock data injected only by the Vite development server.
var cart_url = '0'
var client_url = '1' /* 会员中心和商品列表共用，0 = 主题 1，1 = 主题 2 */
var headTypeNew = [
    /**/
    { id: '1', title: '产品中心', isJump: '1', url: '', recommend: '0' },
    /**/
    { id: '2', title: '服务保障', isJump: '0', url: '/guarantee.html', recommend: '0' },
    /**/
    { id: '3', title: '解决方案', isJump: '1', url: '', recommend: '0' },
    /**/
    { id: '4', title: '合作伙伴', isJump: '1', url: '', recommend: '0' },
    /**/
    { id: '5', title: '关于我们', isJump: '0', url: '/company.html', recommend: '0' },
    /**/
    { id: '8', title: '产品介绍', isJump: '0', url: '/server/index.html', recommend: '1' },
    /**/
    { id: '9', title: '测试', isJump: '0', url: '/server/index.html', recommend: '1' },
  ]
  var headType = [
    /**/
    { id: '3', title: '网络', types: '1', recommend: '0', style: '1' },
    /**/
    { id: '4', title: '云服务', types: '1', recommend: '0', style: '1' },
    /**/
    { id: '5', title: '计算', types: '1', recommend: '0', style: '1' },
    /**/
    { id: '61', title: '推荐', types: '1', recommend: '0', style: '1' },
    /**/
    { id: '71', title: '测试1', types: '1', recommend: '0', style: '1' },
    /**/
    { id: '81', title: '测试2', types: '1', recommend: '0', style: '1' },
    /**/
    { id: '91', title: '测试3', types: '1', recommend: '0', style: '1' },
    /**/
    { id: '7', title: '解决方案', types: '3', recommend: '1', style: '2' },
    /**/
    { id: '8', title: 'cps推广', types: '4', recommend: '1', style: '1' },
    /**/
    { id: '9', title: '合作伙伴', types: '4', recommend: '1', style: '2' },
    /**/
  ]
  var head = [
    /**/
    { id: '1', title: '云服务器', typeid: '1', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '2', title: '物理裸机', typeid: '1', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '3', title: '域名注册', typeid: '1', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '6', title: '网站云解决方案', typeid: '7', url: '/website.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '7', title: '金融云解决方案', typeid: '7', url: '/finance.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '8', title: '电商云解决方案', typeid: '7', url: '/ecommerce.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '9', title: '移动云解决方案', typeid: '7', url: '/mobile.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '10', title: '游戏云解决方案', typeid: '7', url: '/gamePlan.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '11', title: '服务保障', typeid: '3', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '1', style: '1' },
    /**/
    { id: '14', title: '负载均衡', typeid: '3', url: '/new_Smell.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '151', title: '测试1', typeid: '3', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '1', style: '1' },
    /**/
    { id: '161', title: '测试2', typeid: '3', url: '/new_Smell.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '171', title: '测试3', typeid: '3', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '1', style: '1' },
    /**/
    { id: '181', title: '测试4', typeid: '3', url: '/new_Smell.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '191', title: '测试5', typeid: '3', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '1', style: '1' },
    /**/
    { id: '201', title: '测试7', typeid: '3', url: '/new_Smell.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '192', title: '测试8', typeid: '3', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '1', style: '1' },
    /**/
    { id: '202', title: '测试9', typeid: '3', url: '/new_Smell.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '193', title: '测试10', typeid: '3', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '1', style: '1' },
    /**/
    { id: '203', title: '测试11', typeid: '3', url: '/new_Smell.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '194', title: '测试12', typeid: '3', url: '/goodsList.html', tips: '连接你我共生未来', recommend: '1', style: '1' },
    /**/
    { id: '204', title: '测试13', typeid: '3', url: '/new_Smell.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '15', title: '高性能计算集群', typeid: '4', url: '/cpsExtension.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '16', title: 'GPU 云服务器', typeid: '4', url: '/agent.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '18', title: '轻量对象存储（Lighthouse版）', typeid: '5', url: '/elasticCloud.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '19', title: 'FPGA 云服务器', typeid: '5', url: '/company.html', tips: '连接你我共生未来', recommend: '0', style: '1' },
    /**/
    { id: '20', title: '物理服务器', typeid: '6', url: '/goodsList.html', tips: '企业级物理机', recommend: '0', style: '1' },
    /**/
    { id: '21', title: '轻量应用服务器', typeid: '6', url: '/goodsList.html', tips: '企业级云服务器', recommend: '0', style: '1' },
    /**/
    { id: '22', title: 'cps推广', typeid: '8', url: '/cpsExtension.html', tips: '快速建立合作伙伴生态，提升品牌在云游戏领域的影响力，驱动用户增长。', recommend: '1', style: '1' },
    /**/
    { id: '22', title: 'cps推广', typeid: '8', url: '/cpsExtension.html', tips: '快速建立合作伙伴生态，提升品牌在云游戏领域的影响力，驱动用户增长。', recommend: '1', style: '1' },
    /**/
    { id: '23', title: '代理合作', typeid: '9', url: '/agent.html', tips: '我们提供弹性、稳定、高性能的云服务器资源，是您各类业务上云的可靠基石。', recommend: '1', style: '1' },
    /**/
  ]
  var banner = [
    /**/
    { id: '13', img: '/storage/uploads/69d385852c10b.webp', title: '购买（blue-v10）（hot-模板）请联系qq：213881649', details: '（blueLabel-新年新气象，2025 开年钜惠来袭！）购买（blue-v10模板）模板请联系qq：213881649', url: '/goodsList.html', time: '1768052748', small: '（blueGradient-软硬件高阶优化,极致性能,性价之王（orange-重磅出击））' },
    /**/
    { id: '14', img: '/storage/uploads/69d3858b92a67.mp4', title: '2025开年大促', details: '2025开年云钜惠，限时助力企业数字化转型！超值云计算套餐，涵盖存储、算力与安全，一站式解决方案加速您的业务升级。', url: '/elasticCloud.html', time: '1768052786', small: '' },
    /**/
    {id: '15', img: '/storage/uploads/69ecac118fe38.mp4', title: '1', details: '1', url: '1', time: '1777118226', small: '1'},
    /**/
  ]
  var block = [
    /**/
    { id: '1', title: '了解盒子云计算', tips: '专业的云计算服务提供 商', img: '/upload/f3f175d40491b9abbb6fdbb3244eefbc1775470288.png', url: '/company.html' },
    /**/
    { id: '2', title: '专业在线客服', tips: '专业的售后技术工程师', img: '/upload/65e104e6ff2910abf39e84d647b1f82c1775470292.png', url: '/goodsList.html' },
    /**/
    { id: '3', title: '2025 开年钜惠', tips: '十项高防云服务终身七 折优惠', img: '/upload/20315fc45ed9535f7b7cd7ee52090c691775470296.png', url: '/goodsList.html' },
    /**/
    { id: '4', title: '注册尊享好礼', tips: '注册送 10 元门店代金 券', img: '/upload/02d0b8126bd0c7324b1c3b42bb4ecebf1775470300.png', url: '/clientarea.html?view=regist' },
    /**/
    { id: '5', title: '甄选优品，云上特惠', tips: '香港服务器低至 9.9  元/月', img: '/upload/e3f695ce011dcbaf1dd1f95221ced9c61775470304.png', url: '/goodsList.html' },
    /**/
    { id: '6', title: '前往购物车', tips: '购物车列表', img: '/upload/b6d499a20835d430a7472f6311eeaad61768053270.png', url: '/goodsList.html' },
    /**/
  ]
  var shopType = [
    /**/
    { id: '1', title: '香港云服务器', img: '' },
    /**/
    { id: '8', title: '北京云服务器', img: '' },
    /**/
  ]
  var shop = [
    /**/
    { id: '1', title: '香港大埔 BGP-S1 型', tips: '香港BGP优化线路', cpu: '1', ram: '1' },
    /**/
  ]
  var cloud_app = [
    /**/
    {id: '10', name: '精选优质服务商', img: '/storage/uploads/69f35ca7920b4.svg', position: '0'},
    /**/
    {id: '11', name: '官方检测保质', img: '/storage/uploads/69f35cb8eab6e.svg', position: '0'},
    /**/
    {id: '12', name: '客服全程服务', img: '/storage/uploads/69f35cc899bb4.svg', position: '0'},
    /**/
    {id: '13', name: '退款售后无忧', img: '/storage/uploads/69f35cd32b9e3.svg', position: '0'},
    /**/
    {id: '16', name: '商标注册', img: '/storage/uploads/69f35e050810d.svg', position: '1'},
    /**/
    {id: '17', name: '服务器运维', img: '/storage/uploads/69f35e0de3ccb.svg', position: '1'},
    /**/
    {id: '18', name: '数据处理', img: '/storage/uploads/69f35e196de93.svg', position: '1'},
    /**/
    {id: '19', name: '企业官网搭建', img: '/storage/uploads/69f35e2503e66.svg', position: '1'},
    /**/
    {id: '20', name: '企业资质办理', img: '/storage/uploads/69f35e2f577ea.svg', position: '1'},
    /**/
    {id: '21', name: '400 电话办理', img: '/storage/uploads/69f35e37e0961.svg', position: '1'},
    /**/
  ]
  var cooperate = [
    /**/
    { id: '6', name: '盒子云', url: 'https://cloud.divcloud.cn/', img: '/storage/uploads/69d4a86ee7135.png', status: '1' },
    /**/
  ]
  var map = [
    /**/
    { id: '11', title: '中国北京', tips: '优质idc服务器', position: '1', x: '40.8342', y: '27.8162' },
    /**/
    { id: '12', title: '美国纽约', tips: '美国高防idc服务器', position: '3', x: '87.4363', y: '27.3600' },
    /**/
  ]
  var friend = [
    /**/
    { id: '3', title: '宝塔面板', url: 'http://bt.cn', sort: '1' },
    /**/
    { id: '4', title: '智简魔方', url: 'http://www.idcsmart.com', sort: '1' },
    /**/
    { id: '5', title: '盒子云', url: 'https://cloud.divcloud.cn/', sort: '1' },
    /**/
  ]
  var theme = {
    /**/
    'head': '1',
    /**/
    'banner': '1',
    /**/
    'block': '3',
    /**/
    'shop': '2',
    /**/
    'cloudshop': '1',
    /**/
    'scheme': '1',
    /**/
    'selectMy': '2',
    /**/
    'foundation': '2',
    /**/
    'news': '1',
    /**/
    'footerCart': '1',
    /**/
    'footer': '2',
    /**/
    'cooperation': '2',
    /**/
    'side': '1',
    /**/
  }

  var global = {
    /**/
    'id': '1',
    /**/
    'webname': '盒子云',
    /**/
    'groupname': 'xx市盒子云网络科技有限责任公司',
    /**/
    'qq': '213881649',
    /**/
    'phone': '199****1234',
    /**/
    'icp': '皖ICP备19035140号',
    /**/
    'police': '皖公网安备19035140号',
    /**/
    'copyright': 'Copyright &copy; 2020-2026 divcloud.cn. All Rights Reserved. 盒子云 版权所有 DivCloud',
    /**/
    'telecommunication': '粤B1 - B295983111',
    /**/
    'logo': '/upload/2b382453869a65cbdef76f4af28275911768053677.png',
    /**/
    'logo1': '/upload/e445f64f7f8734ca3e8ff75eb7b8c5fb1768053677.png',
    /**/
    'wx': '/upload/dc9214cdacb9440a3c74dc93848ab2521768053677.jpeg',
    /**/
    'login_tit': '会员中心测试账号密码：18888888888',
    /**/
    'login_tips': '👉购买v10模板请联系qq：213881649',
    /**/
    'login_url': '/goodsList.html',
    /**/
    'login_urlname': '🎉立即选购',
    /**/
    'cooperate': '0',
    /**/
    'card_title': '加入我们，立即开启您的云服务之旅！',
    /**/
    'card_tips': '加入我们，立即开启您的云服务之旅！',
    /**/
    'card_btnname': '立即咨询',
    /**/
    'card_btnurl': '/goodsList.html',
    /**/
    'card_img': '/storage/uploads/69625b8341757.gif',
    /**/
    'card_align': '3',
    /**/
    'is_client': '0',
    /**/
    'map_param1': '170+',
    /**/
    'map_param2': '34个',
    /**/
    'map_param3': '2,800+',
    /**/
    'map_param4': '101个',
    /**/
    'single': '1',
    /**/
    'animation_status': '1',
    /**/
    'cloud_app_tips': '盒子云千帆携手众多优秀伙伴，覆盖广泛行业与品类产品，全面满足企业上云及多样化的业务应用需求。通过打造丰富的场景化解决方案、提供海量优质产品与服务、成功助力大量客户，与伙伴共同构建繁荣的云上生态，持续推动客户实现产业革新。',
    /**/
  }
  var lateral = [
    /**/
    { id: '11', title: 'qq', small_img: '/storage/uploads/69625dfc0bb59.svg', url: 'qq', img: '', contact: '1', html: '[{&quot;columns&quot;:[],&quot;online_service&quot;:[{&quot;img_headPortrait&quot;:&quot;https://q1.qlogo.cn/g?b=qq&amp;nk=213881649&amp;s=100&quot;,&quot;customer_name&quot;:&quot;来杯优乐美&quot;,&quot;online_time&quot;:&quot;上班时间 09:00 AM - 18:00 PM&quot;,&quot;online_time_number&quot;:&quot;9:00 - 18:00&quot;,&quot;rest_time&quot;:&quot;12:00 - 14:00&quot;,&quot;link&quot;:&quot;http://wpa.qq.com/msgrd?v=3&amp;uin=213881649&amp;site=qq&amp;menu=yes&quot;,&quot;is_new_page&quot;:1,&quot;online_status_color&quot;:&quot;#00c0ff&quot;,&quot;rest_status_color&quot;:&quot;#fff&quot;,&quot;online_status&quot;:&quot;#fff&quot;},{&quot;img_headPortrait&quot;:&quot;https://cloud.divcloud.cn/favicon.ico&quot;,&quot;customer_name&quot;:&quot;盒子云&quot;,&quot;online_time&quot;:&quot;上班时间 09:00 AM - 18:00 PM&quot;,&quot;online_time_number&quot;:&quot;9:00 - 18:00&quot;,&quot;rest_time&quot;:&quot;12:00 - 14:00&quot;,&quot;link&quot;:&quot;http://wpa.qq.com/msgrd?v=3&amp;uin=3078497579&amp;site=qq&amp;menu=yes&quot;,&quot;is_new_page&quot;:1}]}]', switch: '0' },
    /**/
    { id: '13', title: 'qq', small_img: '/storage/uploads/69626ea03fe0e.svg', url: 'qq', img: '/storage/uploads/69626e81d1952.jpg', contact: '', html: '[]', switch: '0' },
    /**/
  ]
  
  var globalcode = {
    /**/
    'id': '1',
    /**/
    'global_animation': ` <div class="loader"></div>
        <div class="letter-wrapper">
            <span class="loader-letter">正</span>
            <span class="loader-letter">在</span>
            <span class="loader-letter">加</span>
            <span class="loader-letter">载</span>
            <span class="loader-letter">中</span>
            <span class="loader-letter">.</span>
            <span class="loader-letter">.</span>
            <span class="loader-letter">.</span>
        </div>`,
    /**/
    'statistics_code': '11111',
    /**/
  }
