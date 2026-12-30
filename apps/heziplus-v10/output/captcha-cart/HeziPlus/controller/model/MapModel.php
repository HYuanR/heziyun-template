<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class MapModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_map";
    public function getMap()
    {
        $data = $this->select();
        return $data;
    }
}
