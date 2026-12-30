<?php
namespace addon\idcsmart_huixinyun\model;

use think\facade\Db;
use think\Model;

class HuixinShop extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_shop';

    protected $schema = [
        'id'            => 'int',
        'title'         => 'string',
        'tips'          => 'string',
        'money'         => 'string',
        'money_new'     => 'string',
        'activity_page' => 'int',
        'recommend'     => 'int',
        'config'        => 'string',
        'url'           => 'string',
        'btn_name'      => 'string',
        'isHead'        => 'int',
        'sku'           => 'int',
        'btn_type'      => 'int',
        'hidden'        => 'int',
    ];

    protected $productFields = [
        'title',
        'tips',
        'money',
        'money_new',
        'activity_page',
        'recommend',
        'config',
        'url',
        'btn_name',
        'isHead',
        'sku',
        'btn_type',
        'hidden',
    ];

    public function getShopList($param)
    {
        $title = trim((string)($param['title'] ?? ''));
        $limit = max(1, min(200, (int)($param['limit'] ?? 10)));
        $page = max(1, (int)($param['page'] ?? 1));
        $orderbyParam = (string)($param['orderby'] ?? 'id');
        $orderby = in_array($orderbyParam, array_merge(['id'], $this->productFields), true)
            ? $orderbyParam
            : 'id';
        $sort = strtolower((string)($param['sort'] ?? 'desc')) === 'asc' ? 'asc' : 'desc';

        $query = $this->where(function ($query) use ($title) {
            if ($title !== '') {
                $query->where('title', 'like', "%{$title}%");
            }
        });

        $count = (clone $query)->count();
        $list = $query
            ->field(array_merge(['id'], $this->productFields))
            ->limit($limit)
            ->page($page)
            ->order($orderby, $sort)
            ->select()
            ->toArray();

        foreach ($list as &$item) {
            $item['config'] = $this->decodeConfig($item['config'] ?? []);
        }
        unset($item);

        return ['list' => $list, 'count' => $count];
    }

    public function addShop($param)
    {
        if (isset($param[0]) && is_array($param[0])) {
            $param = $param[0];
        }

        $data = $this->normalizeProductData($param);

        if ($data['title'] === '') {
            return '请输入标题';
        }

        if ($data['money'] === '') {
            return '请输入产品价格';
        }

        if (empty($this->decodeConfig($data['config']))) {
            return '请至少添加一项配置信息';
        }

        try {
            $id = (int)($param['id'] ?? 0);

            if ($id > 0) {
                $shop = $this->find($id);
                if (!$shop) {
                    return '找不到指定的数据';
                }

                $shop->save($data);
            } else {
                $this->create($data);
            }

            return '操作成功';
        } catch (\Throwable $e) {
            return $e->getMessage();
        }
    }

    public function delShop($param)
    {
        try {
            if (empty($param['id'])) {
                return '缺少必要的参数';
            }

            return $this->destroy($param['id'])
                ? '删除成功'
                : '删除失败，未找到对应数据';
        } catch (\Throwable $e) {
            return $e->getMessage();
        }
    }

    public function detailsShop($param)
    {
        if (empty($param['id'])) {
            return null;
        }

        $shop = $this->where('id', (int)$param['id'])->find();
        if (!$shop) {
            return null;
        }

        $data = $shop->toArray();
        $data['config'] = $this->decodeConfig($data['config'] ?? []);

        return $data;
    }

    public function updateSortOrder($param)
    {
        $newData = $this->normalizeSortRows($param['newData'] ?? []);
        $oldData = $this->normalizeSortRows($param['oldData'] ?? []);

        if (count($newData) !== count($oldData)) {
            return '排序数据不完整';
        }

        Db::startTrans();
        try {
            foreach ($oldData as $index => $oldItem) {
                $id = (int)($oldItem['id'] ?? 0);
                if ($id <= 0 || !isset($newData[$index])) {
                    continue;
                }

                $updateData = $this->normalizeProductData($newData[$index]);
                $result = $this->where('id', $id)->update($updateData);

                if ($result === false) {
                    throw new \RuntimeException("更新失败，ID：{$id}");
                }
            }

            Db::commit();
            return '更新成功';
        } catch (\Throwable $e) {
            Db::rollback();
            return '更新失败：' . $e->getMessage();
        }
    }

    protected function normalizeProductData($param)
    {
        $config = $this->normalizeConfig($param['config'] ?? []);

        return [
            'title' => trim((string)($param['title'] ?? '')),
            'tips' => trim((string)($param['tips'] ?? '')),
            'money' => trim((string)($param['money'] ?? '')),
            'money_new' => trim((string)($param['money_new'] ?? '')),
            'activity_page' => (int)($param['activity_page'] ?? 0) === 1 ? 1 : 0,
            'recommend' => (int)($param['recommend'] ?? 0) === 1 ? 1 : 0,
            'config' => json_encode($config, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'url' => trim((string)($param['url'] ?? '')),
            'btn_name' => trim((string)($param['btn_name'] ?? '')),
            'isHead' => (int)($param['isHead'] ?? 0) === 1 ? 1 : 0,
            'sku' => max(0, (int)($param['sku'] ?? 0)),
            'btn_type' => (int)($param['btn_type'] ?? 0) === 1 ? 1 : 0,
            'hidden' => (int)($param['hidden'] ?? 0) === 1 ? 1 : 0,
        ];
    }

    protected function normalizeConfig($config)
    {
        $config = $this->decodeConfig($config);
        $result = [];

        foreach ($config as $item) {
            if (is_object($item)) {
                $item = (array)$item;
            }

            if (!is_array($item)) {
                continue;
            }

            $name = trim((string)($item['name'] ?? ''));
            $value = trim((string)($item['value'] ?? ''));

            if ($name === '' || $value === '') {
                continue;
            }

            $result[] = [
                'name' => $name,
                'value' => $value,
                'recommend' => (int)($item['recommend'] ?? 0) === 1 ? 1 : 0,
            ];
        }

        return $result;
    }

    protected function decodeConfig($config)
    {
        if (is_string($config)) {
            $decoded = json_decode($config, true);
            return is_array($decoded) ? $decoded : [];
        }

        return is_array($config) ? $config : [];
    }

    protected function normalizeSortRows($rows)
    {
        if (!is_array($rows)) {
            return [];
        }

        return array_map(function ($row) {
            if (is_string($row)) {
                $decoded = json_decode($row, true);
                return is_array($decoded) ? $decoded : [];
            }

            if (is_object($row)) {
                return (array)$row;
            }

            return is_array($row) ? $row : [];
        }, $rows);
    }
}
