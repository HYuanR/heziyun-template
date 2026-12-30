<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;
use think\facade\Db;

class HuixinHead extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_head';

    // 设置字段信息
    protected $schema = [
        'id'        => 'int',
        'title'     => 'string',
        'tips'     => 'string',
        'typeid'      => 'int',
        'url'       => 'string',
        'recommend' => 'int',
        'style' => 'int',
    ];

    public function getHeadList($param)
    {
        $param['title'] = $param['title'] ?? '';
        $param['limit'] = $param['limit'] ?? 10;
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
            ->field('aih.id,aih.title,aih.tips,aih.typeid,aih.url,aih.recommend,aih.style')
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();

        return ['list' => $list, 'count' => $count];
    }

    public function addHead($param)
    {
        if (empty($param['title'])) { 
            return '请输入标题'; 
        }

        Cache::delete('huixin-headdata');
    
        try {
            if (!empty($param['id'])) {

                $banner = $this->find($param['id']);
                if ($banner) {
                    $banner->title = $param['title'];
                    $banner->tips = $param['tips'];
                    $banner->typeid = $param['typeid'];
                    $banner->url = $param['url'];
                    $banner->recommend = $param['recommend'];
                    $banner->style = $param['style'];
                    $banner->save();
                } else {
                    return '找不到指定的数据';
                }
            } else {
                $this->create([
                    'title' => $param['title'],
                    'tips' => $param['tips'],
                    'typeid' => $param['typeid'],
                    'url' => $param['url'],
                    'recommend' => $param['recommend'],
                    'style' => $param['style'],
                ]);
            }
            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delHead($param)
    {
        try {
            if (empty($param['id'])) {
                return '缺少必要的参数';
            }

            Cache::delete('huixin-headdata');
    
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


    public function detailsHead($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.title,aih.tips,aih.typeid,aih.url,aih.recommend,aih.style')
            ->where('id',$param['id'])
            ->find();
    }

    public function getHeadIndexList($param)
    {
        if (empty($param['typeid'])) {
            return false;
        }
        $res = $this->where('typeid', $param['typeid'])->select();

        return $res;
    }

    public function updateSortOrder($param)
    {
        // return $param;
        Db::startTrans();
        try {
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
                        'tips'     => isset($newData[$index]->tips) ? $newData[$index]->tips : $item->tips,
                        'typeid'   => isset($newData[$index]->typeid) ? $newData[$index]->typeid : $item->typeid,
                        'url'      => isset($newData[$index]->url) ? $newData[$index]->url : $item->url,
                        'recommend'=> isset($newData[$index]->recommend) ? $newData[$index]->recommend : $item->recommend,
                        'style'=> isset($newData[$index]->style) ? $newData[$index]->style : $item->style,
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