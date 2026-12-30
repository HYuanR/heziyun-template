<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class BannerModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_banner";
    protected $schema = ["id" => "int", "img" => "string", "title" => "string", "details" => "string", "url" => "string", "time" => "string", "small" => "string"];
    public function getBanner($param)
    {
        $data = $this->select();
        return $data;
    }
}
