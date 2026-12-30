<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class CooperateModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_cooperate";
    public function getCooperate()
    {
        $data = $this->select();
        return $data;
    }
}
