<?php
namespace addon\idcsmart_huixinyun\model;

use think\Model;

class VersionModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_version';

    // 设置字段信息
    protected $schema = [
        'id'         => 'int',
        'version'    => 'string'
    ];

    public function get()
    {
        return $this->where('id', 1)->find();
    }

}