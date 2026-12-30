<?php

namespace template\HeziPlus\controller\model;

use think\Model;
use think\facade\Cache;
class HeadModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_head";
    protected $schema = ["id" => "int", "title" => "string", "typeid" => "int", "url" => "string", "tips" => "string", "recommend" => "int", "style" => "int"];
    public function getHead()
    {
        $data = Cache::get('huixin-headdata');
        $tmp_2 = 4929;
        if (empty($data)) {
            $tmp_2 = 36;
        }
        $tmp_3 = 320;
        if ($tmp_2 == 36) {
            $data = $this->select();
            Cache::set('huixin-headdata', $data, 86400);
            return $data;
        } else {
            return $data;
        }
    }
}
