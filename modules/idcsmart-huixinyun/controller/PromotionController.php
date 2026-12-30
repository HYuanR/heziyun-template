<?php
namespace addon\idcsmart_huixinyun\controller;
use app\event\controller\PluginAdminBaseController;
use think\facade\Request;

class PromotionController extends PluginAdminBaseController
{
    public function __construct()
    {
        //
    }

    public function getPromotionInfo()
    {
        return $this->success(null);
    }

    #响应成功
    public function success($msg, $data = [])
    {
        return json([
            'code' => 200, 
            'message' => $msg, 
            'data' => $data
        ]);
    }
}