<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;

class CheckModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_check';

    // 设置字段信息
    protected $schema = [
        'id'   => 'int',
        'a'    => 'string',
        'b'    => 'string',
        'c'    => 'string',
    ];

    public function getAuth()
    {
        return $this->where('id', 1)->find();
    }

    public function updateSign($param)
    {
        $this->where('id', 1)->update([
            'b' => $param['data'],
            'c' => $param['sign']
        ]);
    }

    public function updateAuth($param)
    {
        $res = $this->where('id', 1)->update([
            'a' => $param['data'],
        ]);

        return $res == 1 ? true : false;
    }

}