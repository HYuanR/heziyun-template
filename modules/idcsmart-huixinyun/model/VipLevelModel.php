<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;

class VipLevelModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_vip_level';

    // 设置字段信息
    protected $schema = [
        'id'            => 'int',
        'leve'          => 'int',
        'money'         => 'float',
        'Instructions'  => 'string',
    ];

    public function getIntroduction($param)
    {
        $param['limit'] = $param['limit'] ?? 10;
        $param['page'] = $param['page'] ?? 1;
        $param['orderby'] = $param['orderby'] ?? 'id';
        $param['sort'] = $param['sort'] ?? 'desc';
        $count = $this->alias('aih')
            ->field('aih.id')
            ->where(function ($query) use($param) {
                if (!empty($param['leve'])) {
                    $query->where('aih.leve', 'like', "%{$param['leve']}%");
                }
            })
            ->count();

        $list = $this->alias('aih')
            ->field('aih.id,aih.leve,aih.money,aih.Instructions')
            ->where(function ($query) use($param) {
                if (!empty($param['leve'])) {
                    $query->where('aih.leve', 'like', "%{$param['leve']}%");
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
                    $banner->leve = $param['leve'] ?? null;
                    $banner->money = $param['money'] ?? null;
                    $banner->Instructions = $param['Instructions'] ?? null;
                    $banner->save();
                } else {
                    return '找不到指定数据';
                }
            } else {
                $this->create([
                    'leve' => $param['leve'] ?? null,
                    'money' => $param['money'] ?? null,
                    'Instructions' => $param['Instructions'] ?? null,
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
            ->field('aih.id,aih.leve,aih.money,aih.Instructions')
            ->where('id',$param['id'])
            ->find();
    }
}