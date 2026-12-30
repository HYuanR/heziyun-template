<?php

namespace addon\idcsmart_huixinyun\model;

use think\Model;

class ThemeModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_theme';

    protected $schema = [
        'id'      => 'int',
        'type'    => 'string',
        'keys'    => 'string',
        'value'   => 'string',
        'remark'  => 'string',
    ];

    /**
     *  卢伟超5月29日增加读取网站配置信息
     */
    public static function getTheme($param)
    {
        $data = self::where('type', $param['type'])->select()->toArray();

        if (empty($data)) {
            return [];
        }

        return array_column($data, 'value', 'keys');
    }

    /**
     *  王紫妍5月30日增加修改网站配置信息 卢伟超7月11修改
     */
    public function updateTheme($data)
    {
        if (empty($data['types'])) {
            return '缺少配置类型';
        }

        $existKeys = self::where('type', $data['types'])->column('id', 'keys');

        $configData = json_decode($data['data'], true);
        if (!is_array($configData)) {
            return '配置数据格式错误';
        }

        $param = array_map(function($key, $value) {
            return ['key' => $key, 'value' => $value];
        }, array_keys($configData), $configData);

        foreach ($param as $item) {

            if (!isset($item['key']) || !isset($item['value'])) {
                return '配置项缺少 key 或 value';
            }

            if (isset($existKeys[$item['key']])) {
                self::where('id', $existKeys[$item['key']])
                    ->update(['value' => $item['value']]);
            }
        }

        return '数据更新成功';
    }
}