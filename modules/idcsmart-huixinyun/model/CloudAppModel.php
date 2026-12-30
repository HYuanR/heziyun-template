<?php

namespace addon\idcsmart_huixinyun\model;

use think\Model;

class CloudAppModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_cloudapp';

    protected $schema = [
        'id'     => 'int',
        'name'   => 'string',
        'img'    => 'string',
        'position' => 'int',
    ];

    public function getCloudAppList($param)
    {
        $param['title'] = $param['title'] ?? '';
        $param['limit'] = $param['limit'] ?? 5;
        $param['page'] = $param['page'] ?? 1;
        $param['orderby'] = $param['orderby'] ?? 'id';
        $param['sort'] = $param['sort'] ?? 'desc';
        $count = $this->alias('aih')
            ->field('aih.id')
            ->where(function ($query) use($param) {
                if (!empty($param['name'])) {
                    $query->where('aih.name', 'like', "%{$param['name']}%");
                }
            })
            ->count();

        $list = $this->alias('aih')
            ->field('aih.id,aih.img,aih.name,aih.position')
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();

        return ['list' => $list, 'count' => $count];
    }

    public function detailsCloudApp($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.img,aih.name,aih.position')
            ->where('id',$param['id'])
            ->find();
    }

    public function delCloudApp($param)
    {
        try {
            if (empty($param['id'])) {
                return '缺少必要的参数';
            }

            $result = $this->destroy($param['id']);

            if ($result) {
                return '删除成功';
            } else {
                return '删除失败，未找到对应数据';
            }
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function addCloudApp($param)
    {
        if (empty($param['name'])) {
            return '请输入标题';
        }

        try {
            if (!empty($param['id'])) {

                $this->where('id', $param['id'])->update([
                    'name' => $param['name'],
                    'img' => $param['img'],
                    'position' => $param['position'],
                ]);
            } else {
                $this->create([
                    'name'      => $param['name'],
                    'img'  => $param['img'],
                    'position' => $param['position'],
                ]);
            }

            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }
}