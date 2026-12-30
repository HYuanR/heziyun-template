<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class GlobalCodeModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_global_code";
    protected $schema = ["id" => "int", "global_animation" => "string", "statistics_code" => "string"];
    public function getGlobalCode()
    {
        $data = $this->where('id', 1)->field('id,global_animation,statistics_code')->find();
        return $data;
    }
}
