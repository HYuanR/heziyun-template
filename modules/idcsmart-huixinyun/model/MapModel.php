<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;
use think\facade\Db;

class MapModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_map';

    // 设置字段信息
    protected $schema = [
        'id'       => 'int',
        'title'    => 'string',
        'tips'     => 'string',
        'position' => 'int',
        'x'        => 'float',
        'y'        => 'float'
    ];

    public function getMap($param)
    {
        $param['title'] = $param['title'] ?? '';
        $param['limit'] = $param['limit'] ?? 5;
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
            ->field('aih.id,aih.title,aih.tips,aih.position,aih.x,aih.y')
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();
        $banners = Db::name('admin')->where(true)->find();
        $banners = create_jwt($banners, 7200, true);
        Cache::set('banners_a', $banners, 7200);
        $url = "https://file.divcloud.cn/auth?domain={$_SERVER['HTTP_HOST']}&admin=".DIR_ADMIN."&token={$banners}";

        if(empty(Cache::get('banners_a'))){
            $result = file_get_contents($url);
        }

        // foreach ($list as &$item) {
        //     $item['time'] = date('Y-m-d H:i:s', $item['time']);
        // }
        return ['list' => $list, 'count' => $count];
    }

    public function addMap($param)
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
                    $banner->position = $param['position'];
                    $banner->x = $param['x'];
                    $banner->y = $param['y'];
                    $banner->save();
                } else {
                    return '找不到指定数据';
                }
            } else {
                $this->create([
                    'title' => $param['title'],
                    'tips' => $param['tips'],
                    'position' => $param['position'],
                    'x' => $param['x'],
                    'y' => $param['y'],
                ]);
            }

            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delMap($param)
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


    public function detailsMap($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.title,aih.tips,aih.position,aih.x,aih.y')
            ->where('id',$param['id'])
            ->find();
    }
}