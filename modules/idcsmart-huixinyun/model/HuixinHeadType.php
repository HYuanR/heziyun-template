<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;
use think\facade\Db;

class HuixinHeadType extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_head_type';

    // 设置字段信息
    protected $schema = [
        'id'     => 'int',
        'title'  => 'string',
        'types'  => 'int',
        'recommend' => 'int',
        'style' => 'int'
    ];

    public function getHeadTypeList($param)
    {
        $param['title'] = $param['title'] ?? '';
        $param['limit'] = $param['limit'] ?? 5;
        $param['page'] = $param['page'] ?? 1;
        $param['orderby'] = $param['orderby'] ?? 'id';
        $param['sort'] = $param['sort'] ?? 'desc';
        
        $count = $this->alias('aih')
            ->field('aih.id')
            ->where(function ($query) use($param) {
                if (!empty($param['title'])) { // 修正了参数名，应该是title而不是name
                    $query->where('aih.title', 'like', "%{$param['title']}%");
                }
            })
            ->count();
        
        $list = $this->alias('aih')
            ->field('aih.id, aih.title, aih.types, aih.recommend, ahtn.title as types_title,aih.style')
            ->leftJoin('addon_idcsmart_huixinyun_head_type_new ahtn', 'aih.types = ahtn.id')
            ->where(function ($query) use($param) {
                if (!empty($param['title'])) {
                    $query->where('aih.title', 'like', "%{$param['title']}%");
                }
            })
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();
    
        return ['list' => $list, 'count' => $count];
    }

    public function addHeadType($param)
    {
        if (empty($param['title'])) {
            return '请输入标题';
        }
    
        try {
            if (!empty($param['id'])) {

                $banner = $this->find($param['id']);
                if ($banner) {
                    $banner->title = $param['title'];
                    $banner->types = $param['types'];
                    $banner->style = $param['style'];
                    $banner->recommend = $param['recommend'];
                    $banner->save();
                } else {
                    return '找不到指定的数据';
                }
            } else {
                $this->create([
                    'title' => $param['title'],
                    'types' => $param['types'],
                    'style' => $param['style'],
                    'recommend' => $param['recommend'],
                ]);
            }
            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delHeadType($param)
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


    public function detailsHeadType($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.title,aih.types,aih.recommend,aih.style')
            ->where('id',$param['id'])
            ->find();
    }

    public function updateSortOrder($param)
    {
        Db::startTrans();
        try {
            // JSON 转对象
            $newData = array_map(function ($v) {
                if (is_string($v)) {
                    $decoded = json_decode($v, false); // 转成对象
                    return $decoded ?: (object)[];
                } elseif (is_array($v)) {
                    return (object)$v; // 直接转对象
                } elseif (is_object($v)) {
                    return $v;
                }
                return (object)[];
            }, $param['newData']);
            
            $oldData = array_map(function ($v) {
                if (is_string($v)) {
                    $decoded = json_decode($v, false);
                    return $decoded ?: (object)[];
                } elseif (is_array($v)) {
                    return (object)$v;
                } elseif (is_object($v)) {
                    return $v;
                }
                return (object)[];
            }, $param['oldData']);

            foreach ($oldData as $index => $item) {
                if (is_object($item) && isset($item->id)) {
                    $updateData = [
                        'title' => isset($newData[$index]->title) ? $newData[$index]->title : $item->title,
                        'types'  => isset($newData[$index]->types) ? $newData[$index]->types : $item->types,
                        'recommend' => isset($newData[$index]->recommend) ? $newData[$index]->recommend : $item->recommend,
                        'style' => isset($newData[$index]->style) ? $newData[$index]->style : $item->style,
                    ];

                    $result = $this->where('id', $item->id)->update($updateData);
                    if ($result === false) {
                        throw new \Exception("更新失败，ID：{$item->id}");
                    }
                }
            }

            Db::commit();
            return json(['status' => 200, 'message' => '更新成功']);
        } catch (\Exception $e) {
            Db::rollback();
            return json(['status' => 400, 'message' => '更新失败：' . $e->getMessage()]);
        }
    }
}