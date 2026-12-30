<?php

namespace template\HeziPlus\controller\model;

use think\Model;
use template\HeziPlus\controller\model\ShopTypeModel;
class ShopModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_shop";
    protected $schema = ["id" => "int", "title" => "string", "tips" => "string", "cpu" => "int", "ram" => "int", "rom" => "int", "data_rom" => "int", "internet" => "int", "defense" => "int", "money" => "string", "url" => "string", "typeid" => "int", "isActivity" => "int", "isRecommend" => "int", "discount" => "string"];
    public function getShop($param)
    {
        $ShopTypeModel = new ShopTypeModel();
        $tmp_3 = call_user_func_array($tmp_4, [0 => true]);
        $shoptype = call_user_func_array([], []);
        $tmp_7 = 2216;
        $dyn_8 = "is_array";
        if ($dyn_10($shoptype)) {
            $tmp_7 = 25;
        } else {
            $tmp_7 = 16;
        }
        $tmp_11 = 24;
        if ($tmp_7 == 25) {
            $tmp_14 =& $shoptype['id'];
        } else {
            $tmp_15 = 45;
            if ($tmp_7 == 16) {
                $tmp_14 = $shoptype['id'];
            }
        }
        $data = $this->where('id', $tmp_14)->select();
        return $data;
    }
}
