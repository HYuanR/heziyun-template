<?php
namespace addon\idcsmart_huixinyun\controller;
use think\facade\Request;
use app\event\controller\PluginAdminBaseController;
use addon\idcsmart_huixinyun\model\ClientModel;

class LoginController extends PluginAdminBaseController
{
    public function __construct()
    {
        $this->client = new ClientModel();
    }

    public function login()
    {
        $param = Request::param();
        $data = $this->client->login($param);
        return json($data);
    }
}