<?php

namespace template\HeziPlus\controller\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;
class SeoModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_seo";
    protected $schema = ["id" => "int", "name" => "string", "page" => "string", "title" => "string", "describes" => "string", "keyword" => "string", "createTime" => "string"];
    public function getSeo()
    {
        $list = $this->alias('aih')->field('aih.id,aih.name,aih.page,aih.title,aih.describes,aih.keyword')->select()->toArray();
        return $list;
    }
}
