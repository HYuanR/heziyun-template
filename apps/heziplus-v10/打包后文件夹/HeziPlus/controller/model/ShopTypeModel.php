<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class ShopTypeModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_shop_type";
    protected $schema = ["id" => "int", "img" => "string", "title" => "string"];
    public function getShopType($param)
    {
        $data = $this->select();
        return $data;
    }
}
