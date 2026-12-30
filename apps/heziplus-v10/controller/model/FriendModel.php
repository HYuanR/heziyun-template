<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class FriendModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_friendship";
    public function getGroup()
    {
        $data = $this->select();
        return $data;
    }
}
