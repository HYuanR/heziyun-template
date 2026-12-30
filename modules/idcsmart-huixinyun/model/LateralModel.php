<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;
use think\facade\Db;

class LateralModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_lateral';

    // 设置字段信息
    protected $schema = [
        'id'         => 'int',
        'title'      => 'string',
        'small_img'  => 'string',
        'url'        => 'string',
        'img'        => 'string',
        'contact'    => 'string',
        'html'       => 'string',
        'switch'     => 'int',
        'createTime' => 'string'
    ];

    public function getLateral($param)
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
            ->field('aih.id,aih.title,aih.small_img,aih.url,aih.img,aih.contact,aih.html,aih.switch,aih.createTime')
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

    public function addLateral($param)
    {
        if (empty($param['title'])) { 
            return '请输入标题'; 
        }
        if (empty($param['small_img'])) { 
            return '请上传缩略图'; 
        }
    
        try {
            if (!empty($param['id'])) {

                $banner = $this->find($param['id']);
                if ($banner) {
                    $banner->title = $param['title'];
                    $banner->small_img = $param['small_img'];
                    $banner->url = $param['url'];
                    $banner->img = $param['img'];
                    $banner->contact = $param['contact'];
                    $banner->html = $param['html'];
                    $banner->switch = $param['switch'];
                    $banner->save();
                } else {
                    return '找不到指定数据';
                }
            } else {
                $this->create([
                    'title'      => $param['title'],
                    'small_img'  => $param['small_img'],
                    'url'        => $param['url'],
                    'img'        => $param['img'],
                    'contact'    => $param['contact'],
                    'html'       => $param['html'],
                    'switch'     => $param['switch'],
                    'createTime' => time()
                ]);
            }
    
            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delLateral($param)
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

    public function detailsLateral($param)
    {
        return $this->alias('aih')
            ->field('aih.id,aih.title,aih.small_img,aih.url,aih.img,aih.contact,aih.html,aih.switch,aih.createTime')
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
                        'small_img'  => isset($newData[$index]->small_img) ? $newData[$index]->small_img : $item->small_img,
                        'url'        => isset($newData[$index]->url) ? $newData[$index]->url : $item->url,
                        'img'        => isset($newData[$index]->img) ? $newData[$index]->img : $item->img,
                        'contact'    => isset($newData[$index]->contact) ? $newData[$index]->contact : $item->contact,
                        'html'       => isset($newData[$index]->html) ? $newData[$index]->html : $item->html,
                        'switch'     => isset($newData[$index]->switch) ? $newData[$index]->switch : $item->switch,
                        'createTime' => time(),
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