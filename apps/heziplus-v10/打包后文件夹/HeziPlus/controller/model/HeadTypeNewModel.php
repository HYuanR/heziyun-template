<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class HeadTypeNewModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_head_type_new";
    protected $schema = ["id" => "int", "title" => "string", "isJump" => "int", "url" => "string", "recommend" => "int"];
    public function getHeadTypeNew()
    {
        $data = $this->select();
        return $data;
    }
}
