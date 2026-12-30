<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class BlockModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_block";
    protected $schema = ["id" => "int", "title" => "string", "tips" => "string", "img" => "string", "url" => "string", "time" => "string"];
    public function getBlock()
    {
        $data = $this->select();
        return $data;
    }
}
