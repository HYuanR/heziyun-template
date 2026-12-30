<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;
use think\facade\Db;
use addon\idcsmart_huixinyun\model\StatisticsSetModel;

class StatisticsModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_statistics';

    // 设置字段信息
    protected $schema = [
        'id'         => 'int',
        'page'       => 'string',
        'ip'         => 'string',
        'address'    => 'string',
        'iso'        => 'string',
        'page_name'  => 'string',
        'user'       => 'int',
        'browser'    => 'string',
        'system'     => 'string',
        'ua'         => 'string',
        'create_time' => 'string',
    ];

    protected $chinaProvinces = [
        '北京', '天津', '上海', '重庆',
        '河北', '山西', '辽宁', '吉林', '黑龙江',
        '江苏', '浙江', '安徽', '福建', '江西', '山东',
        '河南', '湖北', '湖南', '广东', '海南',
        '四川', '贵州', '云南', '陕西', '甘肃', '青海',
        '台湾',
        '内蒙古', '广西', '西藏', '宁夏', '新疆',
        '香港', '澳门',
    ];

    public function getStatisticsList($param)
    {
        $set_info = (new StatisticsSetModel())->getStatisticsSet();

        $param['title']   = $param['title'] ?? '';
        $param['limit']   = $param['limit'] ?? 10;
        $param['page']    = $param['page'] ?? 1;
        $param['orderby'] = $param['orderby'] ?? 'create_time';
        $param['sort']    = $param['sort'] ?? 'desc';

        /**
         * 0 使用 Cache
         */
        if ((int)$set_info['storage_set'] === 0) {

            $list = Cache::get('huixinyun_statistics', []);

            if (!is_array($list)) {
                $list = [];
            }

            // 搜索过滤
            if (!empty($param['title'])) {

                $list = array_filter($list, function ($item) use ($param) {
                    return (
                        stripos($item['page_name'] ?? '', $param['title']) !== false ||
                        stripos($item['ip'] ?? '', $param['title']) !== false ||
                        stripos($item['address'] ?? '', $param['title']) !== false
                    );
                });

            }

            // 排序：缓存数据按时间从最新到最旧
            usort($list, function ($a, $b) use ($param) {

                $field = $param['orderby'] ?: 'create_time';
                $sort  = strtolower($param['sort'] ?? 'desc');

                $valA = $a[$field] ?? '';
                $valB = $b[$field] ?? '';

                // 时间字段转时间戳，避免字符串排序混乱
                if ($field === 'create_time') {
                    $valA = strtotime((string)$valA) ?: 0;
                    $valB = strtotime((string)$valB) ?: 0;
                } elseif (is_numeric($valA) && is_numeric($valB)) {
                    $valA = (float)$valA;
                    $valB = (float)$valB;
                }

                return $sort === 'asc'
                    ? $valA <=> $valB
                    : $valB <=> $valA;
            });

            $count = count($list);

            $provinceIpCount = $this->buildProvinceIpCountByList($list);

            $offset = ((int)$param['page'] - 1) * (int)$param['limit'];

            $list = array_slice($list, $offset, (int)$param['limit']);

            return [
                'list'  => array_values($list),
                'count' => $count,
                'province_ip_count' => $provinceIpCount,
            ];

        }

        /**
         * 1 使用数据库
         */
        $count = $this->alias('aih')
            ->field('aih.id')
            ->where(function ($query) use ($param) {

                if (!empty($param['title'])) {

                    $query->whereLike('aih.page_name', "%{$param['title']}%")
                        ->whereOr('aih.ip', 'like', "%{$param['title']}%")
                        ->whereOr('aih.address', 'like', "%{$param['title']}%");

                }

            })
            ->count();

        $list = $this->alias('aih')
            ->field('aih.id,aih.page,aih.ip,aih.address,aih.page_name,aih.user,aih.iso,aih.browser,aih.system,aih.ua,aih.create_time')
            ->where(function ($query) use ($param) {

                if (!empty($param['title'])) {

                    $query->whereLike('aih.page_name', "%{$param['title']}%")
                        ->whereOr('aih.ip', 'like', "%{$param['title']}%")
                        ->whereOr('aih.address', 'like', "%{$param['title']}%");

                }

            })
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();

        $addressList = $this->alias('aih')
            ->field('aih.address,aih.iso')
            ->where(function ($query) use ($param) {

                if (!empty($param['title'])) {

                    $query->whereLike('aih.page_name', "%{$param['title']}%")
                        ->whereOr('aih.ip', 'like', "%{$param['title']}%")
                        ->whereOr('aih.address', 'like', "%{$param['title']}%");

                }

            })
            ->select()
            ->toArray();

        return [
            'list'  => $list,
            'count' => $count,
            'province_ip_count' => $this->buildProvinceIpCountByList($addressList),
        ];
    }

    protected function buildProvinceIpCountByList(array $list): array
    {
        $map = [];
        foreach ($this->chinaProvinces as $province) {
            $map[$province] = 0;
        }

        foreach ($list as $item) {
            $iso = strtoupper((string)($item['iso'] ?? ''));
            if ($iso !== 'CN') {
                continue;
            }

            $address = $item['address'] ?? '';
            if (!is_string($address) || $address === '') {
                continue;
            }

            $province = $this->extractChinaProvinceFromAddress($address);
            if ($province === null) {
                continue;
            }

            $map[$province]++;
        }

        return $map;
    }

    protected function extractChinaProvinceFromAddress(string $address): ?string
    {
        $address = preg_replace('/\s+/u', '', $address);
        $address = str_replace('中国', '', $address);

        foreach ($this->chinaProvinces as $province) {
            if (mb_strpos($address, $province) !== false) {
                return $province;
            }
        }

        return null;
    }

    public function createStatistics($param)
    {
        foreach($this->schema as $key => $item) {
            if(empty($param[$key])){
                // return false;
            }
        }
        $this->create([
            'page' => $param['page'],
            'ip' => $param['ip'],
            'address' => $param['address'],
            'iso' => $param['iso'],
            'page_name' => $param['page_name'],
            'user' => $param['user'],
            'browser' => $param['browser'],
            'system' => $param['system'],
            'ua' => $param['ua'],
            'create_time' => date('Y-m-d H:i:s')
        ]);

        return true;
    }

    public function delHead($param)
    {
        try {
            if (empty($param['id'])) {
                return '缺少必要的参数';
            }

            $result = $this->destroy($param['id']);

            if ($result) {
                return '删除成功';
            } else {
                return '删除失败，未找到对应数据';
            }
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }
}
