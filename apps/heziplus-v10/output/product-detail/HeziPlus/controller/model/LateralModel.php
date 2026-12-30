<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class LateralModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_lateral";
    public function getLateral()
    {
        $data = $this->select();
        return $data;
    }
}
