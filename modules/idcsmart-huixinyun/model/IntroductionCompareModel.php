<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;

class IntroductionCompareModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_introduction_compare';

    // 设置字段信息
    protected $schema = [
        'id'    => 'int',
        'main'  => 'string',
        'item'  => 'string',
        'other' => 'string',
        'my'    => 'string',
    ];

    public function getIntroduction($param)
    {
        $param['main'] = $param['main'] ?? '';
        $param['limit'] = $param['limit'] ?? 5;
        $param['page'] = $param['page'] ?? 1;
        $param['orderby'] = $param['orderby'] ?? 'id';
        $param['sort'] = $param['sort'] ?? 'desc';
        $count = $this->alias('aih')
            ->field('aih.id')
            ->where(function ($query) use($param) {
                if (!empty($param['main'])) {
                    $query->where('aih.main', 'like', "%{$param['main']}%");
                }
            })
            ->count();

        $list = $this->alias('aih')
            ->field('aih.id,aih.main,aih.item,aih.other,aih.my')
            ->where(function ($query) use($param) {
                if (!empty($param['main'])) {
                    $query->where('aih.main', 'like', "%{$param['main']}%");
                }
            })
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();

        return ['list' => $list, 'count' => $count];
    }

    public function addIntroduction($param)
    {
        try {
            if (!empty($param['id'])) {

                $banner = $this->find($param['id']);
                if ($banner) {
                    $banner->main = $param['main'] ?? null;
                    $banner->item = $param['item'] ?? null;
                    $banner->other = $param['other'] ?? null;
                    $banner->my = $param['my'] ?? null;
                    $banner->save();
                } else {
                    return '找不到指定数据';
                }
            } else {
                $this->create([
                    'main' => $param['main'] ?? null,
                    'item' => $param['item'] ?? null,
                    'other' => $param['other'] ?? null,
                    'my' => $param['my'] ?? null,
                ]);
            }

            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delIntroduction($param)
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


    public function detailsIntroduction($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.main,aih.item,aih.other,aih.my')
            ->where('id',$param['id'])
            ->find();
    }
}