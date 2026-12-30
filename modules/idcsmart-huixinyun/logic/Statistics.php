<?php

namespace addon\idcsmart_huixinyun\logic;

require_once dirname(__DIR__) . '/vendor/WhichBrowser/bootstrap.php';
require_once __DIR__ . '/Region.php';

use addon\idcsmart_huixinyun\logic\Searcher;
use addon\idcsmart_huixinyun\logic\IPv4;
use addon\idcsmart_huixinyun\model\StatisticsModel;
use addon\idcsmart_huixinyun\model\CheckModel;
use addon\idcsmart_huixinyun\logic\Region;
use addon\idcsmart_huixinyun\model\StatisticsSetModel;
use WhichBrowser\Parser;
use think\facade\Cache;

class Statistics
{
    /**
     * 页面映射
     */
    protected $page = [
        'web' => [
            'agent'        => '代理中心',
            'company'      => '公司介绍',
            'cpsExtension' => 'CPS推广',
            'document'     => '文档中心',
            'domain'       => '域名注册',
            'ecommerce'    => '电商云解决方案',
            'finance'      => '金融云解决方案',
            'gamePlan'     => '游戏云解决方案',
            'guarantee'    => '我们的保障',
            'index'        => '首页',
            'mobile'       => '移动云解决方案',
            'new_Smell'    => '新闻列表',
            'newsDetail'   => '新闻详情',
            'theServer'    => '我们的服务',
            'website'      => '网站解决方案',
        ],

        'home' => [
            'home' => '用户中心首页',
        ],

        'clientarea' => [
            'account'     => '账户信息',
            'agreement'   => '协议中心',
            'crossModule' => '交易中心',
            'finance'     => '财务信息',
            'product'     => '产品列表',
            'security'     => '安全中心API',
            'productdetail'     => '产品详情',
            'login'     => '登录',
            'regist'     => '注册',
            'forget'     => '忘记密码',
        ],

        'cart' => [
            'goodsList' => '商品列表',
            'goods' => '商品详情',
        ],
    ];

    protected $storageLocation = 'region_ip';

    protected $ipLocation = '';

    protected $StatisticsModel;

    public function __construct()
    {
        $set_info = (new StatisticsSetModel())->getStatisticsSet();

        $this->ipLocation = WEB_ROOT . $set_info['region_url'];  //本地IP库地址
        $this->ip_set = 0;  //0使用百度ip库1使用本地ip库
        $this->storage_set = $set_info['storage_set'];  //0使用Cache存储访问统计1使用数据库存储访问统计
        $this->single_ip_num = $set_info['single_ip_num'];  //相同的ip相同的页面存储数量（例如1就是同一个ip同一个页面只保留一条最新的）
        $this->cache_retain_num = $set_info['cache_retain_num'];  //访问统计保留最新的N条
        $this->status = $set_info['status'];  //0关闭访问统计1开启访问统计

        $this->StatisticsModel = new StatisticsModel();
    }

    public function create($location, $page, $param = [])
    {
        if ((int)$this->status !== 1) {
            return false;
        }

        $ip = get_client_ip();

        if (empty($ip)) {
            return false;
        }

        $ua    = request()->server('HTTP_USER_AGENT', '');
        $token = request()->cookie('idcsmart_jwt', '');

        $uaInfo  = $this->parseUa($ua);
        $address = $this->address($ip);

        $data = [
            'page'        => $page,
            'page_name'   => $this->getPageName($location, $page),
            'ip'          => $ip,
            'address'     => $address['address'] ?? '',
            'iso'         => $address['iso'] ?? null,
            'user'        => $this->jwt($token),
            'ua'          => $ua,
            'browser'     => $uaInfo['browser']['name'] ?? '',
            'system'      => $uaInfo['os']['alias'] ?? ($uaInfo['os']['name'] ?? ''),
            'create_time' => date('Y-m-d H:i:s'),
        ];

        if ((int)$this->storage_set === 0) {
            $data['createTime'] = time();
            return $this->saveByCache($data);
        }

        return $this->saveByDatabase($data);
    }

    protected function isSameIpPageFull($ip, $page)
    {
        $singleIpNum = max(1, (int)$this->single_ip_num);

        // Cache模式
        if ((int)$this->storage_set === 0) {
            $key  = 'huixinyun_statistics';
            $list = Cache::get($key, []);

            if (!is_array($list)) {
                return false;
            }

            $count = 0;

            foreach ($list as $item) {
                if (
                    isset($item['ip'], $item['page']) &&
                    $item['ip'] === $ip &&
                    $item['page'] === $page
                ) {
                    $count++;
                }
            }

            return $count >= $singleIpNum;
        }

        // 数据库模式
        try {
            $count = $this->StatisticsModel
                ->where('ip', $ip)
                ->where('page', $page)
                ->count();

            return $count >= $singleIpNum;

        } catch (\Throwable $e) {
            return false;
        }
    }

    protected function jwt($jwt)
    {
        if (empty($jwt)) {
            return 0;
        }

        try {
            $key = config('idcsmart.jwt_key_client') . AUTHCODE;

            $jwtAuth = \Firebase\JWT\JWT::decode(
                $jwt,
                new \Firebase\JWT\Key($key, 'HS256')
            );

            $jwtAuth = json_decode(json_encode($jwtAuth), true);

            return $jwtAuth['info']['id'] ?? 0;

        } catch (\Throwable $e) {
            return 0;
        }
    }

    protected function getPageName($location, $page)
    {
        return $this->page[$location][$page] ?? $page;
    }

    protected function address($ip = '')
    {
        $ip = $ip ?: get_client_ip();

        if (empty($ip)) {
            return '';
        }

        if ((int)$this->ip_set === 1) {
            return $this->region_ip($ip);
        }

        return $this->baidu_ip($ip);
    }

    protected function saveByCache($data)
    {
        $key = 'huixinyun_statistics';

        $list = Cache::get($key, []);

        if (!is_array($list)) {
            $list = [];
        }

        $singleIpNum = max(1, (int)$this->single_ip_num);
        $retainNum   = max(1, (int)$this->cache_retain_num);

        $same = [];
        $newList = [];

        foreach ($list as $item) {
            if (
                isset($item['ip'], $item['page']) &&
                $item['ip'] === $data['ip'] &&
                $item['page'] === $data['page']
            ) {
                $same[] = $item;
                continue;
            }

            $newList[] = $item;
        }

        array_unshift($same, $data);

        $same = array_slice($same, 0, $singleIpNum);

        $list = array_merge($same, $newList);

        $list = array_slice($list, 0, $retainNum);

        Cache::set($key, $list);

        return true;
    }

    protected function saveByDatabase($data)
    {
        $singleIpNum = max(1, (int)$this->single_ip_num);

        try {
            $res = $this->StatisticsModel->createStatistics($data);

            if ($singleIpNum > 0) {
                $this->clearOldSameIpPage($data['ip'], $data['page'], $singleIpNum);
            }

            return $res;

        } catch (\Throwable $e) {
            return false;
        }
    }

    protected function clearOldSameIpPage($ip, $page, $limit)
    {
        if (empty($ip) || empty($page)) {
            return false;
        }

        try {
            $ids = $this->StatisticsModel
                ->where('ip', $ip)
                ->where('page', $page)
                ->order('id', 'desc')
                ->column('id');

            if (count($ids) <= $limit) {
                return true;
            }

            $deleteIds = array_slice($ids, $limit);

            if (!empty($deleteIds)) {
                $this->StatisticsModel
                    ->whereIn('id', $deleteIds)
                    ->delete();
            }

            return true;

        } catch (\Throwable $e) {
            return false;
        }
    }

    protected function baidu_ip($ip = '')
    {
        $ip = $ip ?: get_client_ip();

        $authkey = Cache::get('hui_auth_code');
        if(empty($authkey)){
            $CheckModel = new CheckModel;
            $getAuth = $CheckModel->getAuth();
            $authkey = $getAuth['a'];
            if(!empty($getAuth['a'])){
                Cache::set('hui_auth_code', $authkey, 86400);
            }
        }

        if (empty($ip)) {
            return '';
        }

        try {
            $res = curl('https://check.datice.cn/api/ip/address/get', [
                'ip'    => $ip,
                'auth'  => $authkey,
            ]);

            if (($res['http_code'] ?? 0) != 200) {
                return '';
            }

            $data = json_decode($res['content'] ?? '', true);

            if(!empty($data['status']) && $data['status'] == 400){
                if(!empty($authkey)){
                    Cache::delete('hui_auth_code');
                }
            }

            $res['address'] = $data['data']['all'] ?? $data['msg'];
            $res['iso'] = $data['data']['iso'] ?? null;

            return $res;

        } catch (\Throwable $e) {
            return [null, null];
        }
    }

    protected function region_ip($ip = '')
    {
        $ip = $ip ?: get_client_ip();

        if (empty($ip)) {
            return '';
        }

        if (!is_file($this->ipLocation)) {
            return '';
        }

        try {

            $searcher = Searcher::newWithFileOnly(
                IPv4::default(),
                $this->ipLocation
            );

            $region = $searcher->search($ip);

            $searcher->close();

            if (empty($region)) {
                return '';
            }

            $arr = explode('|', $region);

            $country  = $arr[0] ?? '';
            $area     = $arr[1] ?? '';
            $province = $arr[2] ?? '';
            $city     = $arr[3] ?? '';
            $isp      = $arr[4] ?? '';

            return trim(implode('', array_filter([
                $country,
                $area,
                $province,
                $city,
            ], function ($value) {
                return $value !== '' && $value !== '0';
            })));

        } catch (\Throwable $e) {
            return '';
        }
    }

    public function parseUa($ua = '')
    {
        if (empty($ua)) {
            return $this->emptyUa();
        }

        try {
            $result = new Parser($ua);

            return [
                'ua' => $ua,

                // 浏览器
                'browser' => [
                    'using'   => $result->browser->using ?? '',
                    'family'  => $result->browser->family ?? '',
                    'channel' => $result->browser->channel ?? '',
                    'stock'   => $result->browser->stock ?? false,
                    'hidden'  => $result->browser->hidden ?? false,
                    'mode'    => $result->browser->mode ?? '',
                    'type'    => $result->browser->type ?? '',
                    'name'    => $result->browser->name ?? '',
                    'alias'   => $result->browser->alias ?? '',
                    'version' => $result->browser->version->value ?? '',
                ],

                // 内核
                'engine' => [
                    'name'    => $result->engine->name ?? '',
                    'alias'   => $result->engine->alias ?? '',
                    'version' => $result->engine->version->value ?? '',
                ],

                // 系统
                'os' => [
                    'family'  => $result->os->family ?? '',
                    'edition' => $result->os->edition ?? '',
                    'hidden'  => $result->os->hidden ?? false,
                    'name'    => $result->os->name ?? '',
                    'alias'   => $result->os->alias ?? '',
                    'version' => $result->os->version->value ?? '',
                ],

                // 设备
                'device' => [
                    'manufacturer' => $result->device->manufacturer ?? '',
                    'model'        => $result->device->model ?? '',
                    'series'       => $result->device->series ?? '',
                    'carrier'      => $result->device->carrier ?? '',
                    'identifier'   => $result->device->identifier ?? '',
                    'flag'         => $result->device->flag ?? '',
                    'type'         => $result->device->type ?? '',
                    'subtype'      => $result->device->subtype ?? '',
                    'identified'   => $result->device->identified ?? 0,
                    'generic'      => $result->device->generic ?? false,
                    'hidden'       => $result->device->hidden ?? false,
                ],

                // 其他
                'features'   => $result->features ?? [],
                'camouflage' => $result->camouflage ?? false,
                'cached'     => $result->cached ?? false,

                // 常用扁平字段，方便入库和列表展示
                'browser_name'    => $result->browser->name ?? '',
                'browser_version' => $result->browser->version->value ?? '',
                'engine_name'     => $result->engine->name ?? '',
                'os_name'         => $result->os->alias ?? $result->os->name ?? '',
                'os_version'      => $result->os->version->value ?? '',
                'device_brand'    => $result->device->manufacturer ?? '',
                'device_model'    => $result->device->model ?? '',
                'device_type'     => $result->device->type ?? '',
            ];

        } catch (\Throwable $e) {
            return $this->emptyUa();
        }
    }

    protected function emptyUa()
    {
        return [
            'browser' => '',
            'version' => '',
            'engine'  => '',
            'os'      => '',
            'device'  => '',
            'type'    => '',
        ];
    }
}
