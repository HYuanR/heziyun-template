<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;
use think\facade\Db;

class StatisticsSetModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_statistics_set';

    // 设置字段信息
    protected $schema = [
        'id'                 => 'int',
        'ip_set'             => 'int',
        'region_url'         => 'string',
        'storage_set'        => 'int',
        'single_ip_num'      => 'int',
        'cache_retain_num'   => 'int',
        'status'             => 'int',
    ];

    public function getStatisticsSet()
    {
        return $this->where('id', 1)->find();
    }

    public function updateStatisticsSet($param)
    {
        $res = $this->where('id', 1)->update([
            'ip_set' => $param['ip_set'],
            'region_url' => $param['region_url'],
            'storage_set' => $param['storage_set'],
            'single_ip_num' => $param['single_ip_num'],
            'cache_retain_num' => $param['cache_retain_num'],
            'status' => $param['status'],
        ]);

        return $res;
    }

}