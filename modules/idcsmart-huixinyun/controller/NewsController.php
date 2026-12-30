<?php
namespace addon\idcsmart_huixinyun\controller;

use think\facade\Request;
use think\facade\View;
use think\facade\Db;
use addon\idcsmart_huixinyun\model\ThemeModel;
use addon\idcsmart_huixinyun\model\GroupModel;
use addon\idcsmart_huixinyun\model\FriendModel;
use addon\idcsmart_huixinyun\model\GlobalCodeModel;
use addon\idcsmart_huixinyun\model\HuixinBanner;
use addon\idcsmart_huixinyun\model\HuixinBlock;
use addon\idcsmart_huixinyun\model\HuixinShopType;
use addon\idcsmart_huixinyun\model\HuixinShop;
use addon\idcsmart_huixinyun\model\CloudAppModel;
use addon\idcsmart_huixinyun\model\CooperateModel;
use addon\idcsmart_huixinyun\model\MapModel;
use addon\idcsmart_huixinyun\model\HuixinHeadTypeNew;
use addon\idcsmart_huixinyun\model\HuixinHeadType;
use addon\idcsmart_huixinyun\model\HuixinHead;
use addon\idcsmart_huixinyun\model\LateralModel;
use app\event\controller\PluginAdminBaseController;

class NewsController extends PluginAdminBaseController
{
    public function __construct()
    {
        $this->ThemeModel = new ThemeModel();
        $this->GroupModel = new GroupModel();
        $this->FriendModel = new FriendModel();
    }

    /**
     * 新闻详情
     */
    public function newsView($id)
    {
        return $this->detailView($id, 'news');
    }

    /**
     * 帮助详情
     */
    public function helpView($id)
    {
        return $this->detailView($id, 'help');
    }

    /**
     * 公告详情
     */
    public function noticeView($id)
    {
        return $this->detailView($id, 'notice');
    }

    /**
     * 通用详情视图
     */
    protected function detailView($id, string $type = 'news')
    {
        $tableMap = [
            'news'   => 'addon_idcsmart_news',
            'help'   => 'addon_idcsmart_help',
            'notice' => 'addon_idcsmart_announcement',
        ];

        if (!isset($tableMap[$type])) {
            return json(['code' => 400, 'message' => '未知的类型']);
        }

        // 模板公共参数
        View::assign([
            'header_path' => app()->getRootPath() . 'public/web/HeziPlus/header.html',
            'footer_path' => app()->getRootPath() . 'public/web/HeziPlus/footer2.html'
        ]);

        // 调用公共方法
        $res = $this->newTitle($id, $tableMap[$type]);
        $footer = $this->getFooter();
        if (isset($res['code']) && $res['code'] >= 400) {
            return json($res);
        }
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

        $data = [
            'id'   => $id,
            'data' => [
                'title'       => $res['title'] ?? '',
                'keywords'    => $res['keywords'] ?? '',
                'description' => $res['keywords'] ?? '',
                'indexTheme'  => $footer['theme'],
                'footer'      => $footer['footer'],
                'friend'      => $footer['friend']['list'],
                'domain'      => request()->domain(),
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

        return View::fetch("web/HeziPlus/newsDetail.html", $data);
    }

    /**
     * 获取标题和基础信息
     */
    protected function newTitle($id, $table_name)
    {
        try {
            // 检查表是否存在
            $tableExists = Db::query("SHOW TABLES LIKE 'idcsmart_" . $table_name . "'");
            if (empty($tableExists)) {
                return ['code' => 400, 'message' => "数据表 {$table_name} 不存在"];
            }
        } catch (\Exception $e) {
            return ['code' => 400, 'message' => '检查数据表时发生错误: ' . $e->getMessage()];
        }

        $res = Db::name($table_name)
            ->where('id', $id)
            ->find();

        return $res ?: ['code' => 404, 'message' => '未找到数据'];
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
}
