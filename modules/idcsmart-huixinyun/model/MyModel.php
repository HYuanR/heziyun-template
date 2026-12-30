<?php
namespace addon\idcsmart_huixinyun\model;

use think\Model;

class MyModel extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_my';

    // 设置字段信息
    protected $schema = [
        'id'          => 'int',
        'img'         => 'string',
        'introduce'   => 'string',
        'tips1'       => 'string',
        'tips2'       => 'string',
        'tips3'       => 'string',
        'commitment' => 'string',
        'understand' => 'string',
        'environment' => 'string',
    ];

    public function get()
    {
        return $this->where('id',1)->find();
    }

    //修改数据
    public function updates($data)
    {
        // 定义允许更新的字段
        $allowedFields = [
            'img',
            'introduce',
            'tips1',
            'tips2',
            'tips3',
            'commitment',
            'understand',
            'environment'
        ];

        // return $data['params']['logo'];

        // 筛选数据，只保留允许的字段
        $filteredData = array_intersect_key($data['params'], array_flip($allowedFields));

        $isBase64 = preg_match('/^data:image\/(\w+);base64,/', $data['params']['img']);

        $environment = preg_match('/^data:image\/(\w+);base64,/', $data['params']['environment']);

        if ($isBase64) {
            $filteredData['img'] = '/upload/' . $this->base64_decode_image($data['params']['img'], 'upload/');
        } else {
            $filteredData['img'] = $data['params']['img'];
        }

        if ($environment) {
            $filteredData['environment'] = '/upload/' . $this->base64_decode_image($data['params']['environment'], 'upload/');
        } else {
            $filteredData['environment'] = $data['params']['environment'];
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