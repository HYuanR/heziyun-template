<?php

namespace template\HeziPlus\controller\controller;

use think\Request;
use template\HeziPlus\controller\model\WebInfoModel;
use template\HeziPlus\controller\model\FriendModel;
use template\HeziPlus\controller\model\SeoModel;
use template\HeziPlus\controller\model\ThemeModel;
class DivController
{
    public function __construct()
    {
        $this->WebInfoModel = new WebInfoModel();
        $this->FriendModel = new FriendModel();
        $this->SeoModel = new SeoModel();
        $this->ThemeModel = new ThemeModel();
    }
    public function footer()
    {
        return $this->WebInfoModel->getGroup();
    }
    public function friend()
    {
        return $this->FriendModel->getGroup();
    }
    public function seo()
    {
        return $this->SeoModel->getSeo();
    }
    public function getIndexTheme()
    {
        $tmp_3 = array();
        $tmp_3['type'] = 'index';
        return $this->ThemeModel->getTheme($tmp_3);
    }
}
