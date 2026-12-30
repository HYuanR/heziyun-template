<?php
namespace addon\idcsmart_huixinyun\model;

use think\Model;

class CompanyBaseModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_company_base';

    protected $schema = [
        'id'          => 'int',
        'title'       => 'string',
        'tips'        => 'string',
        'param_tit1'  => 'string',
        'param_tips1' => 'string',
        'param_tit2'  => 'string',
        'param_tips2' => 'string',
        'param_tit3'  => 'string',
        'param_tips3' => 'string',
        'param_tit4'  => 'string',
        'param_tips4' => 'string',
        'img'         => 'string',
    ];

    public function get()
    {
        $data = $this->where('id', 1)->find();

        return $data;
    }

    public function updates($data)
    {
        // 定义允许更新的字段
        $allowedFields = [
            'id',
            'title',
            'tips',
            'param_tit1',
            'param_tips1',
            'param_tit2',
            'param_tips2',
            'param_tit3',
            'param_tips3',
            'param_tit4',
            'param_tips4',
            'img',
        ];

        // 筛选数据，只保留允许的字段
        $filteredData = array_intersect_key($data, array_flip($allowedFields));

        // 执行更新
        $this->where('id', 1)->update($filteredData);
    }

}