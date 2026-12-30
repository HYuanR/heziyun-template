<?php
namespace addon\idcsmart_huixinyun\model;

use think\Model;
use addon\idcsmart_huixinyun\model\NewsModel;

class NewsTypeModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_news_type';

    // 设置字段信息
    protected $schema = [
        'id'     => 'int',
        'title'  => 'string',
        'time'   => 'string'
    ];

    public function getShopTypeList($param)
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
                    $query->where('aih.title', 'like', "%{$param['title']}%");
                }
            })
            ->count();

        $list = $this->alias('aih')
            ->field('aih.id,aih.title,aih.time')
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();

        foreach ($list as &$item) {
            $item['time'] = date('Y-m-d H:i:s', $item['time']);
        }
        return ['list' => $list, 'count' => $count];
    }

    public function addShopType($param)
    {
        if (empty($param['title'])) {
            return '请输入标题';
        }

        try {
            if (!empty($param['id'])) {

                $banner = $this->find($param['id']);
                if ($banner) {
                    $banner->title = $param['title'];
                    $banner->save();
                } else {
                    return '找不到指定的数据';
                }
            } else {
                $this->create([
                    'title' => $param['title'],
                    'time' => time()
                ]);
            }
            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delShopType($param)
    {
        try {
            if (empty($param['id'])) {
                return '缺少必要的参数';
            }

            $result = $this->where('id', $param['id'])->delete();

            if ($result) {
                return '删除成功';
            } else {
                return '删除失败，未找到对应数据';
            }
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function detailsShopType($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.title')
            ->where('id',$param['id'])
            ->find();
    }

    public function indexNewsList()
    {
        $NewsModel = new NewsModel();
        $typwData = $this->select();

        foreach ($typwData as &$item) {
            $newsData = $NewsModel->where('type', $item['id'])
                ->field('id, title, keyword, createTime')
                ->order('createTime', 'desc')
                ->limit(3)
                ->select()
                ->toArray();

            $item['list'] = $newsData;
        }

        return $typwData;
    }
}