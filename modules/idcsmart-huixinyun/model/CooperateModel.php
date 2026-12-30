<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;

class CooperateModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_cooperate';

    // 设置字段信息
    protected $schema = [
        'id'          => 'int',
        'name'        => 'string',
        'url'         => 'string',
        'img'         => 'string',
        'status'      => 'int',
        'createTime'  => 'string',
    ];

    public function getCooperate($param)
    {
        $param['name'] = $param['name'] ?? '';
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
            ->field('aih.id,aih.name,aih.url,aih.img,aih.img,aih.status,aih.createTime')
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();

        foreach ($list as &$item) {
            $item['createTime'] = date('Y-m-d H:i:s', $item['createTime']);
        }
        return ['list' => $list, 'count' => $count];
    }

    public function addCooperate($param)
    {
        // return $param;
        if (empty($param['name'])) {
            return '请输入标题';
        }
        if (empty($param['url'])) {
            return '请输入地址';
        }

        try {
            if (!empty($param['id'])) {

                $this->where('id', $param['id'])->update([
                    'name' => $param['name'],
                    'url' => $param['url'],
                    'img' => $param['img'],
                    'status' => $param['status'],
                ]);

                // $banner = $this->find($param['id']);
                // if ($banner) {
                //     $banner->name = $param['name'];
                //     $banner->url = $param['url'];
                //     $banner->img = $param['img'];
                //     $banner->status = $param['status'];
                //     $banner->save();
                // } else {
                //     return '找不到指定数据';
                // }
            } else {
                $this->create([
                    'name' => $param['name'],
                    'url' => $param['url'],
                    'img' => $param['img'],
                    'status' => $param['status'],
                    'createTime' => time()
                ]);
            }

            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delCooperate($param)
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


    public function detailsCooperate($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.name,aih.url,aih.img,aih.status,aih.createTime')
            ->where('id',$param['id'])
            ->find();
    }

    public function getIndexCooperate()
    {
        $res = $this->where('status', 1)->select();

        return $res;
    }
}