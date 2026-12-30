<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;

class CompanyCertModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_company_cert';

    // 设置字段信息
    protected $schema = [
        'id'     => 'int',
        'img'   => 'string',
        'title'  => 'string',
        'tips'   => 'string'
    ];

    public function getCompanyCert($param)
    {
        $param['title'] = $param['title'] ?? '';
        $param['limit'] = $param['limit'] ?? 10;
        $param['page'] = $param['page'] ?? 1;
        $param['orderby'] = $param['orderby'] ?? 'id';
        $param['sort'] = $param['sort'] ?? 'desc';
        $count = $this->alias('aih')
            ->field('aih.id')
            ->where(function ($query) use($param) {
                if (!empty($param['title'])) {
                    $query->where('aih.title', 'like', "%{$param['title']}%");
                }
            })
            ->count();

        $list = $this->alias('aih')
            ->field('aih.id,aih.title,aih.tips,aih.img')
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();

        // foreach ($list as &$item) {
        //     $item['time'] = date('Y-m-d H:i:s', $item['time']);
        // }
        return ['list' => $list, 'count' => $count];
    }

    public function addCompanyCert($param)
    {
        if (empty($param['title'])) {
            return '请输入标题';
        }

        try {
            if (!empty($param['id'])) {

                $banner = $this->find($param['id']);
                if ($banner) {
                    $banner->title = $param['title'];
                    $banner->tips = $param['tips'];
                    $banner->img = $param['img'];
                    $banner->save();
                } else {
                    return '找不到指定数据';
                }
            } else {
                $this->create([
                    'title' => $param['title'],
                    'tips' => $param['tips'],
                    'img' => $param['img'],
                ]);
            }

            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delCompanyCert($param)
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

    public function detailsCompanyCert($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.title,aih.tips,aih.img')
            ->where('id',$param['id'])
            ->find();
    }
}