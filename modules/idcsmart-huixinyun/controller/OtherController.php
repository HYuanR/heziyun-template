<?php

namespace addon\idcsmart_huixinyun\controller;

use app\event\controller\PluginAdminBaseController;
use addon\idcsmart_huixinyun\model\GlobalCodeModel;
use addon\idcsmart_huixinyun\model\CloudAppModel;
use addon\idcsmart_huixinyun\model\StatisticsModel;
use addon\idcsmart_huixinyun\model\StatisticsSetModel;
use addon\idcsmart_huixinyun\logic\Statistics;
use addon\idcsmart_huixinyun\model\CheckModel;
use think\facade\Cache;
use think\facade\Request;

class OtherController extends PluginAdminBaseController
{
    public function uaAnalysis()
    {
        $param = Request::param();

        if(empty($param['ua'])){
            return $this->error('缺少必要参数');
        }
        $Statistics = new Statistics();

        $result = $Statistics->parseUa($param['ua']);

        return $this->success($result);
    }

    public function getQuota()
    {
        $authkey = Cache::get('hui_auth_code');
        if(empty($authkey)){
            $CheckModel = new CheckModel;
            $getAuth = $CheckModel->getAuth();
            $authkey = $getAuth['a'];
            if(!empty($getAuth['a'])){
                Cache::set('hui_auth_code', $authkey, 86400);
            }
        }

        $data = curl('https://cloud.qq.com/api/ip/address/quota', [
            'auth' => $authkey,
        ]);

        if (($data['http_code'] ?? 0) != 200) {
            return '';
        }

        $data = json_decode($data['content'] ?? '', true);
        if(!empty($data['status']) && $data['status'] == 400){
            if(!empty($authkey)){
                Cache::delete('hui_auth_code');
            }
        }

        return $this->success($data['data']);
    }

    public function getStatisticsSet()
    {
        $param = Request::param();

        $StatisticsSetModel = new StatisticsSetModel();

        $result = $StatisticsSetModel->getStatisticsSet($param);

        return $this->success($result);
    }

    public function updateStatisticsSet()
    {
        $param = Request::param();

        $StatisticsSetModel = new StatisticsSetModel();

        $result = $StatisticsSetModel->updateStatisticsSet($param);

        return $this->success($result);
    }

    public function getStatisticsList()
    {
        $param = Request::param();

        $StatisticsModel = new StatisticsModel();

        $result = $StatisticsModel->getStatisticsList($param);

        return $this->success($result);
    }

    public function getGlobalCode()
    {
        $param = Request::param();

        $GlobalCodeModel = new GlobalCodeModel();

        $result = $GlobalCodeModel->getGlobalCode($param);

        return $this->success($result);
    }

    public function updateGlobalCode()
    {
        $param = Request::param();

        $GlobalCodeModel = new GlobalCodeModel();

        $result = $GlobalCodeModel->updateGlobalCode($param);

        return $this->success($result);
    }

    public function getCloudAppList()
    {
        $param = Request::param();

        $CloudAppModel = new CloudAppModel();

        $result = $CloudAppModel->getCloudAppList($param);

        return $this->success($result);
    }

    public function detailsCloudApp()
    {
        $param = Request::param();

        $CloudAppModel = new CloudAppModel();

        $result = $CloudAppModel->detailsCloudApp($param);

        return $this->success($result);
    }

    public function addCloudApp()
    {
        $param = Request::param();

        $CloudAppModel = new CloudAppModel();

        $result = $CloudAppModel->addCloudApp($param);

        return $this->success($result);
    }

    public function delCloudApp()
    {
        $param = Request::param();

        $CloudAppModel = new CloudAppModel();

        $result = $CloudAppModel->delCloudApp($param);

        return $this->success($result);
    }

    #响应成功
    public function success($data)
    {
        return json(['code' => 200, 'message' => '操作成功', 'data' => $data]);
    }

    #响应失败
    public function error($msg)
    {
        return json(['code' => 400, 'message' => $msg]);
    }
}