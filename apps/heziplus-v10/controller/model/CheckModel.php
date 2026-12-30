<?php

namespace template\HeziPlus\controller\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;
class CheckModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_check";
    protected $schema = ["id" => "int", "a" => "string", "b" => "string", "c" => "string"];
    public function getAuth()
    {
        return $this->where('id', 1)->find();
    }
    public function updateSign($param)
    {
        $tmp_3 = array();
        $tmp_3['b'] = $param['data'];
        $tmp_3['c'] = $param['sign'];
        $tmp_5 = $this->where('id', 1)->update($tmp_3);
    }
    public function updateAuth($param)
    {
        $tmp_3 = array();
        $tmp_3['a'] = $param['data'];
        $res = $this->where('id', 1)->update($tmp_3);
        $tmp_7 = $res == 1;
        $tmp_8 = 6876;
        if ($tmp_7) {
            $tmp_8 = 133;
        } else {
            $tmp_8 = 304;
        }
        $tmp_9 = 42;
        if ($tmp_8 == 133) {
            $tmp_12 = true;
        } else {
            $tmp_13 = 288;
            if ($tmp_8 == 304) {
                $tmp_12 = false;
            }
        }
        return $tmp_12;
    }
}
