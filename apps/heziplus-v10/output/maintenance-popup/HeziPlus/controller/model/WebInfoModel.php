<?php

namespace template\HeziPlus\controller\model;

use think\Model;
class WebInfoModel extends Model
{
    protected $name = "addon_idcsmart_huixinyun_group";
    public function getGroup($types = false)
    {
        $tmp_1 = 4111;
        if (!$types) {
            $tmp_1 = 225;
        } else {
            $tmp_1 = 256;
        }
        $tmp_2 = 32;
        if ($tmp_1 == 225) {
            $data = $this->where('id', 1)->find();
            return $data;
        } else {
            $tmp_2 = 171;
            if ($tmp_1 == 256) {
                $data = $this->where('id', 1)->field('id,single,animation_status,cloud_app_tips')->find();
                return $data;
            }
        }
    }
    public function updates(array $data) : bool
    {
        $updateData = [];
        $tmp_9 = 3379;
        $tmp_2 = (bool) array_key_exists('single', $data);
        if ($tmp_2) {
            $tmp_2 = (bool) array_key_exists('animation_status', $data);
        }
        if ($tmp_2) {
            $tmp_9 = 16;
        }
        $tmp_2 = 60;
        if ($tmp_9 == 16) {
            $updateData['single'] = $data['single'];
            $updateData['animation_status'] = $data['animation_status'];
        }
        $tmp_10 = 3391;
        if (array_key_exists('cloud_app_tips', $data)) {
            $tmp_10 = 60;
        }
        $tmp_2 = 156;
        if ($tmp_10 == 60) {
            $updateData['cloud_app_tips'] = $data['cloud_app_tips'];
        }
        $tmp_11 = 3394;
        if (empty($updateData)) {
            $tmp_11 = 12;
        }
        $tmp_2 = 228;
        if ($tmp_11 == 12) {
            return false;
        } else {
            $result = $this->where('id', 1)->update($updateData);
            return $result === 1;
        }
    }
}
