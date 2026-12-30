<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;

class SeoModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_seo';

    // 设置字段信息
    protected $schema = [
        'id'         => 'int',
        'name'       => 'string',
        'page'       => 'string',
        'title'      => 'string',
        'describes'  => 'string',
        'keyword'    => 'string',
        'createTime' => 'string',
    ];

    public function getSeo($param)
    {
        $param['titile'] = $param['titile'] ?? '';
        $param['limit'] = $param['limit'] ?? 5;
        $param['page'] = $param['page'] ?? 1;
        $param['orderby'] = $param['orderby'] ?? 'id';
        $param['sort'] = $param['sort'] ?? 'desc';
        $count = $this->alias('aih')
            ->field('aih.id')
            ->where(function ($query) use($param) {
                if (!empty($param['titile'])) {
                    $query->where('aih.titile', 'like', "%{$param['titile']}%");
                }
            })
            ->count();

        $list = $this->alias('aih')
            ->field('aih.id,aih.name,aih.page,aih.title,aih.describes,aih.keyword,aih.createTime')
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

    public function addSeo($param)
    {
        if (empty($param['title'])) {
            return '请输入标题';
        }
        if (empty($param['describes'])) {
            return '描述';
        }

        try {
            if (!empty($param['id'])) {
                $this->where('id', $param['id'])->update([
                    'name' => $param['name'],
                    'page' => $param['page'],
                    'title' => $param['title'],
                    'describes' => $param['describes'],
                    'keyword' => $param['keyword'],
                ]);
            } else {
                $this->create([
                    'name'       => $param['name'],
                    'page'       => $param['page'],
                    'title'      => $param['title'],
                    'describes'  => $param['describes'],
                    'keyword'    => $param['keyword'],
                    'createTime' => time()
                ]);
            }

            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delSeo($param)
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


    public function detailsSeo($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.name,aih.page,aih.title,aih.describes,aih.keyword,aih.createTime')
            ->where('id',$param['id'])
            ->find();
    }
}