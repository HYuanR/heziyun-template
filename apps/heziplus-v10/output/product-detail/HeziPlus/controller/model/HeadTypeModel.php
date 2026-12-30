<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class HeadTypeModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_head_type";
    protected $schema = ["id" => "int", "title" => "string", "types" => "int", "recommend" => "int", "style" => "int"];
    public function getHeadType()
    {
        $data = $this->select();
        return $data;
    }
}
