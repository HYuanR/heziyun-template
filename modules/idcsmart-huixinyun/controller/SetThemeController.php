<?php

namespace addon\idcsmart_huixinyun\controller;

use think\facade\Db;
use think\facade\Request;
use app\event\controller\PluginAdminBaseController;

class SetThemeController extends PluginAdminBaseController
{

    public function __construct()
    {
        //
    }

    /**
     * 获取主题地址配置
     */
    public function index($field = false)
    {
        $data = Db::name('addon_idcsmart_huixinyun_group')
            ->where('id', 1)
            ->field('client_url,cart_url')
            ->find();

        if (!$data) {
            return json([
                'status' => 400,
                'msg' => '配置记录不存在'
            ]);
        }

        if(!$field){
            return json([
                'status' => 200,
                'msg' => '获取成功',
                'data' => $data
            ]);
        }
        return $data[$field];
    }

    /**
     * 修改主题地址配置
     */
    public function save()
    {
        $param = Request::param();

        if (
            !isset($param['client_url'], $param['cart_url']) ||
            !is_string($param['client_url']) ||
            !is_string($param['cart_url'])
        ) {
            return json([
                'status' => 400,
                'msg' => '参数错误'
            ]);
        }

        $query = Db::name('addon_idcsmart_huixinyun_group')
            ->where('id', 1);

        if (!$query->find()) {
            return json([
                'status' => 400,
                'msg' => '配置记录不存在'
            ]);
        }

        Db::name('addon_idcsmart_huixinyun_group')
            ->where('id', 1)
            ->update([
                'client_url' => trim($param['client_url']),
                'cart_url' => trim($param['cart_url'])
            ]);

        return json([
            'status' => 200,
            'msg' => '保存成功'
        ]);
    }
}