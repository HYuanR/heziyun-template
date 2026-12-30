<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;

class IntroductionModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_introduction';

    // 设置字段信息
    protected $schema = [
        'id'           => 'int',
        'file'         => 'string',
        'title'        => 'string',
        'keywords'     => 'string',
        'description'  => 'string',
        'tips'         => 'string',
        'btn_name'     => 'string',
        'btn_url'      => 'string',
        'banner'       => 'string',
        'region'       => 'string',
        'recommend'    => 'int',
        'advantage'    => 'int',
        'functios'     => 'int',
        'scene'        => 'int',
        'compare'      => 'int',
        'sound'        => 'int',
        'myCustomer'   => 'int',
        'Introduction' => 'int',
        'code'         => 'string'
    ];

    public function getIntroduction($param)
    {
        $param['title'] = $param['title'] ?? '';
        $param['limit'] = $param['limit'] ?? 5;
        $param['page'] = $param['page'] ?? 1;
        $param['orderby'] = $param['orderby'] ?? 'id';
        $param['sort'] = $param['sort'] ?? 'desc';
        $count = $this->alias('aih')
            ->field('aih.id')
            ->where(function ($query) use($param) {
                if (!empty($param['file'])) {
                    $query->where('aih.file', 'like', "%{$param['file']}%");
                }
            })
            ->count();

        $list = $this->alias('aih')
            ->field('aih.id,aih.file,aih.title,aih.keywords,aih.description,aih.tips,aih.btn_name,aih.btn_url,aih.banner,aih.region,aih.recommend,aih.advantage,aih.functios,aih.scene,aih.compare,aih.sound,aih.myCustomer,aih.Introduction')
            ->where(function ($query) use($param) {
                if (!empty($param['file'])) {
                    $query->where('aih.file', 'like', "%{$param['file']}%");
                }
            })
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

    public function addIntroduction($param)
    {
        // if (empty($param['title'])) {
        //     return '请输入标题';
        // }

        // if (empty($param['file'])) {
        //     return '请输入标题';
        // }

        try {
            if (!empty($param['id'])) {

                $banner = $this->find($param['id']);
                if ($banner) {
                    $banner->file = $param['file'];
                    $banner->title = $param['title'];
                    $banner->keywords = $param['keywords'] ?? null;
                    $banner->description = $param['description'] ?? null;
                    $banner->tips = $param['tips'] ?? null;
                    $banner->btn_name = $param['btn_name'] ?? null;
                    $banner->btn_url = $param['btn_url'] ?? null;
                    $banner->banner = $param['banner'] ?? null;
                    $banner->region = $param['region'] ?? null;
                    $banner->recommend = $param['recommend'] ?? null;
                    $banner->advantage = $param['advantage'] ?? null;
                    $banner->functios = $param['functios'] ?? null;
                    $banner->scene = $param['scene'] ?? null;
                    $banner->compare = $param['compare'] ?? null;
                    $banner->sound = $param['sound'] ?? null;
                    $banner->myCustomer = $param['myCustomer'] ?? null;
                    $banner->Introduction = $param['Introduction'] ?? null;
                    $banner->code = $param['code'] ?? null;
                    $banner->save();
                } else {
                    return '找不到指定数据';
                }
            } else {
                $this->create([
                    'file' => $param['file'],
                    'title' => $param['title'],
                    'keywords' => $param['keywords'] ?? null,
                    'description' => $param['description'] ?? null,
                    'tips' => $param['tips'] ?? null,
                    'btn_name' => $param['btn_name'] ?? null,
                    'btn_url' => $param['btn_url'] ?? null,
                    'banner' => $param['banner'] ?? null,
                    'region' => $param['region'] ?? null,
                    'recommend' => $param['recommend'] ?? null,
                    'advantage' => $param['advantage'] ?? null,
                    'functios' => $param['functios'] ?? null,
                    'scene' => $param['scene'] ?? null,
                    'compare' => $param['compare'] ?? null,
                    'sound' => $param['sound'] ?? null,
                    'myCustomer' => $param['myCustomer'] ?? null,
                    'Introduction' => $param['Introduction'] ?? null,
                    'code' => $param['code'] ?? null,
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
            ->field('aih.id,aih.file,aih.title,aih.keywords,aih.description,aih.tips,aih.btn_name,aih.btn_url,aih.banner,aih.region,aih.recommend,aih.advantage,aih.functios,aih.scene,aih.compare,aih.sound,aih.myCustomer,aih.Introduction,aih.code')
            ->where('id',$param['id'])
            ->find();
    }

    public function updateCodeContent($param)
    {
        $banner = $this->find($param['id']);
        $banner->code = $param['code'] ?? null;
        $banner->save();
    }
}