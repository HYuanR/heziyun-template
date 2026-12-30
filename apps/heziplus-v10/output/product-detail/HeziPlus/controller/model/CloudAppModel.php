<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class CloudAppModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_cloudapp";
    protected $schema = ["id" => "int", "name" => "string", "img" => "string", "position" => "int"];
    public function getCloudApp()
    {
        $data = $this->select();
        return $data;
    }
}
