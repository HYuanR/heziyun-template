<?php
namespace addon\idcsmart_huixinyun\model;

use think\Model;
use addon\idcsmart_huixinyun\model\NewsTypeModel;
use addon\idcsmart_huixinyun\model\NewsLabelModel;

class NewsModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_news';

    // 设置字段信息
    protected $schema = [
        'id'         => 'int',
        'title'      => 'string',
        'keyword'    => 'string',
        'sketch'     => 'string',
        'content'    => 'string',
        'type'       => 'string',
        'label'      => 'string',
        'createTime' => 'string',
    ];

    public function getNewsList(array $param): array
    {
        // 初始化模型
        $newsTypeModel = new NewsTypeModel();
        $newsLabelModel = new NewsLabelModel();

        // 设置默认参数
        $defaultParams = [
            'title' => '',
            'limit' => 5,
            'page' => 1,
            'orderby' => 'id',
            'sort' => 'desc',
        ];
        $param = array_merge($defaultParams, $param);

        // 构建基础查询（用于获取列表）
        $listQuery = $this->alias('aih')
            ->field('aih.id,aih.title,aih.keyword,aih.sketch,aih.type,aih.label,aih.createTime');

        // 构建计数查询（单独构建）
        $countQuery = $this->alias('aih')
            ->field('aih.id');

        // 添加标题搜索条件（应用到两个查询）
        if (!empty($param['title'])) {
            $listQuery->where('aih.title', 'like', "%{$param['title']}%");
            $countQuery->where('aih.title', 'like', "%{$param['title']}%");
        }

        // 添加类型和标签条件（应用到两个查询）
        if (!empty($param['type']) && !empty($param['label'])) {
            $listQuery->where([
                'type' => $param['type'],
                'label' => $param['label']
            ]);
            $countQuery->where([
                'type' => $param['type'],
                'label' => $param['label']
            ]);
        } elseif (!empty($param['type'])) {
            $listQuery->where('type', $param['type']);
            $countQuery->where('type', $param['type']);
        } elseif (!empty($param['label'])) {
            $listQuery->where('label', $param['label']);
            $countQuery->where('label', $param['label']);
        }

        // 获取总数
        $count = $countQuery->count();

        // 获取分页数据
        $list = $listQuery->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();

        // 处理结果数据
        foreach ($list as &$item) {
            $item['createTime'] = date('Y-m-d H:i:s', $item['createTime']);
            $item['type'] = $newsTypeModel->detailsShopType(['id' => $item['type']])['title'] ?? '';
            $item['label'] = $newsLabelModel->detailsShopType(['id' => $item['label']])['title'] ?? '';
        }

        return [
            'list' => $list,
            'count' => $count
        ];
    }

    public function addNews($param)
    {
        if (empty($param['title'])) {
            return '请输入标题';
        }

        try {
            if (!empty($param['id'])) {

                $banner = $this->find($param['id']);
                if ($banner) {
                    $banner->title = $param['title'];
                    $banner->keyword = $param['keyword'];
                    $banner->sketch = $param['sketch'];
                    $banner->content = $param['content'];
                    $banner->type = $param['type'];
                    $banner->label = $param['label'];
                    $banner->save();
                } else {
                    return '找不到指定的数据';
                }
            } else {
                $this->create([
                    'title' => $param['title'],
                    'keyword' => $param['keyword'],
                    'sketch' => $param['sketch'],
                    'content' => $param['content'],
                    'type' => $param['type'],
                    'label' => $param['label'],
                    'createTime' => time(),
                ]);
            }
            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function detailsNews($param)
    {
        $NewsTypeModel = new NewsTypeModel();
        $NewsLabelModel = new NewsLabelModel();

        $data['list'] = $this->alias('aih')
            ->field('aih.id, aih.title, aih.keyword, aih.sketch, aih.content, aih.type, aih.label, aih.createTime')
            ->where('id', $param['id'])
            ->find();

        if (!$data['list']) {
            return ['code' => 1, 'msg' => '数据不存在'];
        }

        $type = $NewsTypeModel->where('id', $data['list']['type'])->find();
        $label = $NewsLabelModel->where('id', $data['list']['label'])->find();
        $data['list']['type'] = $type['title'] ?? '';
        $data['list']['label'] = $label['title'] ?? '';

        $data['prev'] = $this->where('id', '<', $param['id'])
            ->order('id', 'desc')
            ->limit(1)
            ->field('id, title')
            ->find();

        $data['next'] = $this->where('id', '>', $param['id'])
            ->order('id', 'asc')
            ->limit(1)
            ->field('id, title')
            ->find();

        return $data;
    }

    public function detailsNewsAdmin($param)
    {

        $data['list'] = $this->alias('aih')
            ->field('aih.id, aih.title, aih.keyword, aih.sketch, aih.content, aih.type, aih.label')
            ->where('id', $param['id'])
            ->find();


        return $data;
    }

    public function deleteNews($param)
    {
        $this->where('id', $param['id'])->delete();
    }

}