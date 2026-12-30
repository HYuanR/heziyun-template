<?php
namespace addon\idcsmart_huixinyun\controller;

use addon\idcsmart_huixinyun\model\CloudAppModel;
use addon\idcsmart_huixinyun\model\CooperateModel;
use addon\idcsmart_huixinyun\model\GlobalCodeModel;
use addon\idcsmart_huixinyun\model\HuixinBanner;
use addon\idcsmart_huixinyun\model\HuixinBlock;
use addon\idcsmart_huixinyun\model\HuixinHead;
use addon\idcsmart_huixinyun\model\HuixinHeadType;
use addon\idcsmart_huixinyun\model\HuixinHeadTypeNew;
use addon\idcsmart_huixinyun\model\HuixinShop;
use addon\idcsmart_huixinyun\model\HuixinShopType;
use addon\idcsmart_huixinyun\model\LateralModel;
use addon\idcsmart_huixinyun\model\MapModel;
use think\facade\Request;
use think\facade\View;
use think\facade\Db;
use addon\idcsmart_huixinyun\model\ThemeModel;
use addon\idcsmart_huixinyun\model\GroupModel;
use addon\idcsmart_huixinyun\model\FriendModel;
use addon\idcsmart_huixinyun\model\IntroductionModel;
use app\event\controller\PluginAdminBaseController;

class ProductController extends PluginAdminBaseController
{
    public function __construct()
    {
        $this->ThemeModel = new ThemeModel();
        $this->GroupModel = new GroupModel();
        $this->FriendModel = new FriendModel();
        $this->IntroductionModel = new IntroductionModel();
    }

    /**
     * 介绍详情
     */
    public function products(String $pages)
    {
        // 模板公共参数
        View::assign([
            'header_path' => app()->getRootPath() . 'public/web/HeziPlus/header2.html',
            'footer_path' => app()->getRootPath() . 'public/web/HeziPlus/footer2.html'
        ]);

        // 调用公共方法
        $footer = $this->getFooter();

        $introduction = $this->getIntroduction($pages);

        $GlobalCodeModel = new GlobalCodeModel();
        $HuixinBanner = new HuixinBanner();
        $HuixinBlock = new HuixinBlock();
        $HuixinShopType = new HuixinShopType();
        $HuixinShop = new HuixinShop();
        $CloudAppModel = new CloudAppModel();
        $CooperateModel = new CooperateModel();
        $MapModel = new MapModel();
        $HuixinHeadTypeNew = new HuixinHeadTypeNew();
        $HuixinHeadType = new HuixinHeadType();
        $HuixinHead = new HuixinHead([]);
        $LateralModel = new LateralModel();
        $GroupModel = new GroupModel();

        if(!$introduction){
            return '404找不到文件';
        }

        $data = [
            'pages'   => $pages,
            'data' => [
                'title'       => $res['title'] ?? '',
                'keywords'    => $res['keywords'] ?? '',
                'description' => $res['description'] ?? '',
                'indexTheme'  => $footer['theme'],
                'footer'      => $footer['footer'],
                'friend'      => $footer['friend']['list'],
                'domain'      => request()->domain(),
                'introduction' => $introduction,

                'globalcode'  => $GlobalCodeModel->getGlobalCode(),
                'banner'      => $HuixinBanner->getBannerList([]),
                'block'       => $HuixinBlock->getBlockList([]),
                'shopType'    => $HuixinShopType->getShopTypeList([]),
                'shop'        => $HuixinShop->getShopList([]),
                'cloudapp'    => $CloudAppModel->getCloudAppList([]),
                'cooperate'   => $CooperateModel->getCooperate([]),
                'map'         => $MapModel->getMap([]),
                'headTypeNew' => $HuixinHeadTypeNew->getHeadTypeNewList(['sort' => 'asc']),
                'headType'    => $HuixinHeadType->getHeadTypeList(['limit' => 500]),
                'head'        => $HuixinHead->getHeadList(['limit' => 500]),
                'lateral'     => $LateralModel->getLateral([]),
                'group'       => $GroupModel->get([]),
            ]
        ];

        return View::fetch("web/HeziPlus/theServer.html", $data);
    }

    /**
     * 获取底部基本信息
     */
    public function getFooter()
    {
        $theme = $this->ThemeModel->getTheme(['type' => 'index']);
        $friend = $this->FriendModel->getFriend(['limit' => 100]);
        $footer = $this->GroupModel->get();

        return ['theme' => $theme, 'footer' => $footer, 'friend' => $friend];
    }

    /**
     * 获取介绍基本信息
     */
    public function getIntroduction($pages)
    {
        $introduction = $this->IntroductionModel->where('file', $pages)->find();

        if(empty($introduction)){
            return false;
        }
        return $introduction;
    }
}