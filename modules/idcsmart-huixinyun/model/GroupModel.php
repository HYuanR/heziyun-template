<?php

namespace addon\idcsmart_huixinyun\model;

use think\Model;

class GroupModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_group';

    protected $schema = [
        'id'        => 'int',
        'webname'   => 'string',
        'groupname' => 'string',
        'qq'        => 'string',
        'phone'     => 'string',
        'icp'       => 'string',
        'police'    => 'string',
        'copyright' => 'string',
        'telecommunication' => 'string',
        'logo'      => 'string',
        'logo1'     => 'string',
        'wx'        => 'string',
        'login_tit' => 'string',
        'login_tips' => 'string',
        'login_url' => 'string',
        'login_urlname' => 'string',
        'card_title' => 'string',
        'card_tips' => 'string',
        'card_btnname' => 'string',
        'card_btnurl' => 'string',
        'card_img' => 'string',
        'card_align' => 'int',
        'is_client' => 'int',
        'map_param1' => 'string',
        'map_param2' => 'string',
        'map_param3' => 'string',
        'map_param4' => 'string',
        'single' => 'int',
        'animation_status' => 'int',
        'cloud_app_tips' => 'string',
    ];

    public function get()
    {
        $data = $this->where('id', 1)->find();

        if (!empty($data['qq'])) {
            $data['qq'] = explode(',', $data['qq']);
            // $data['phone'] = explode(',', $data['phone']);
        } else {
            $data['qq'] = []; // 确保是数组类型
        }

        return $data;
    }


    public function updates($data)
    {
        // 定义允许更新的字段
        $allowedFields = [
            'webname',
            'groupname',
            'qq',
            'phone',
            'icp',
            'police',
            'copyright',
            'telecommunication',
            'logo',
            'logo1',
            'wx',
            'login_tit',
            'login_tips',
            'login_url',
            'login_urlname',
            'card_title',
            'card_tips',
            'card_btnname',
            'card_btnurl',
            'card_img',
            'card_align',
            'is_client',
            'map_param1',
            'map_param2',
            'map_param3',
            'map_param4',
            'single',
            'animation_status',
            'cloud_app_tips'
        ];

        // return $data['params']['logo'];

        // 筛选数据，只保留允许的字段
        $filteredData = array_intersect_key($data['params'], array_flip($allowedFields));

        $isBase64 = preg_match('/^data:image\/(\w+);base64,/', $data['params']['logo']);
        $isBase64s = preg_match('/^data:image\/(\w+);base64,/', $data['params']['logo1']);
        $isBase64ss = preg_match('/^data:image\/(\w+);base64,/', $data['params']['wx']);

        if ($isBase64) {
            $filteredData['logo'] = '/upload/' . $this->base64_decode_image($data['params']['logo'], 'upload/');
        } else {
            $filteredData['logo'] = $data['params']['logo'];
        }

        if ($isBase64s) {
            $filteredData['logo1'] = '/upload/' . $this->base64_decode_image($data['params']['logo1'], 'upload/');
        } else {
            $filteredData['logo1'] = $data['params']['logo1'];
        }

        if ($isBase64ss) {
            $filteredData['wx'] = '/upload/' . $this->base64_decode_image($data['params']['wx'], 'upload/');
        } else {
            $filteredData['wx'] = $data['params']['wx'];
        }

        // 执行更新
        $this->where('id', 1)->update($filteredData);
    }

    #图片上传
    public function base64_decode_image($base64_image_content, $path)
    {
        if (preg_match('/^(data:\s*image\/(\w+);base64,)/', $base64_image_content, $result)) {
            $type = $result[2];
            $new_file = $path;
            if (!file_exists($new_file)) {
                mkdir($new_file, 0700);
            }
            $image = md5(uniqid()) . time() . ".{$type}";
            $new_file = $new_file . $image;
            if (file_put_contents($new_file, base64_decode(str_replace($result[1], '', $base64_image_content)))) {
                return $image;
            } else {
                return false;
            }
        } else {
            return false;
        }
    }

}