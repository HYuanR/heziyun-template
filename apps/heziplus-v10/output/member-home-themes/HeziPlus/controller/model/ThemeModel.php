<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class ThemeModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_theme";
    protected $schema = ["id" => "int", "type" => "string", "keys" => "string", "value" => "string", "remark" => "string"];
    public static function getTheme($param)
    {
        $data = self::where('type', $param['type'])->select()->toArray();
        $tmp_2 = 5845;
        if (empty($data)) {
            $tmp_2 = 108;
        }
        $tmp_3 = 80;
        if ($tmp_2 == 108) {
            return [];
        } else {
            return array_column($data, 'value', 'keys');
        }
    }
    public static function getThemeArr($param)
    {
        $data = $this->select();
        return $data;
    }
}
