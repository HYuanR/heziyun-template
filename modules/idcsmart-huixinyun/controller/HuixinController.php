<?php
namespace addon\idcsmart_huixinyun\controller;
use app\event\controller\PluginAdminBaseController;
use addon\idcsmart_huixinyun\model\HuixinBanner;
use addon\idcsmart_huixinyun\model\HuixinBlock;
use addon\idcsmart_huixinyun\model\HuixinShopType;
use addon\idcsmart_huixinyun\model\HuixinHeadType;
use addon\idcsmart_huixinyun\model\HuixinShop;
use addon\idcsmart_huixinyun\model\HuixinHead;
use addon\idcsmart_huixinyun\model\GroupModel;
use addon\idcsmart_huixinyun\model\MyModel;
use addon\idcsmart_huixinyun\model\NewsTypeModel;
use addon\idcsmart_huixinyun\model\NewsModel;
use addon\idcsmart_huixinyun\model\NewsLabelModel;
use addon\idcsmart_huixinyun\model\FriendModel;
use addon\idcsmart_huixinyun\model\CooperateModel;
use addon\idcsmart_huixinyun\model\CheckModel;
use addon\idcsmart_huixinyun\model\SeoModel;
use addon\idcsmart_huixinyun\model\ThemeModel;
use addon\idcsmart_huixinyun\model\LateralModel;
use addon\idcsmart_huixinyun\model\HuixinHeadTypeNew;
use addon\idcsmart_huixinyun\model\IntroductionModel;
use addon\idcsmart_huixinyun\model\MapModel;
use addon\idcsmart_huixinyun\model\CompanyBaseModel;
use addon\idcsmart_huixinyun\model\CompanyTimeModel;
use addon\idcsmart_huixinyun\model\CompanyCertModel;
use addon\idcsmart_huixinyun\model\IntroductionAdvantageModel;
use addon\idcsmart_huixinyun\model\IntroductionSceneModel;
use addon\idcsmart_huixinyun\model\IntroductionCommentModel;
use addon\idcsmart_huixinyun\model\IntroductionProcessModel;
use addon\idcsmart_huixinyun\model\IntroductionFunctionBlockModel;
use addon\idcsmart_huixinyun\model\IntroductionFunctionItemModel;
use addon\idcsmart_huixinyun\model\IntroductionCompareModel;
use addon\idcsmart_huixinyun\model\VipLevelModel;
use think\facade\Request;

class HuixinController extends PluginAdminBaseController
{
    public function __construct()
    {
        $this->banner = new HuixinBanner();
        $this->block = new HuixinBlock();
        $this->shoptype = new HuixinShopType();
        $this->shop = new HuixinShop();
        $this->headtype = new HuixinHeadType();
        $this->head = new HuixinHead();
        $this->GroupModel = new GroupModel();
        $this->NewsTypeModel = new NewsTypeModel();
        $this->NewsLabelModel = new NewsLabelModel();
        $this->NewsModel = new NewsModel();
        $this->MyModel = new MyModel();
        $this->FriendModel = new FriendModel();
        $this->CooperateModel = new CooperateModel();
        $this->CheckModel = new CheckModel();
        $this->SeoModel = new SeoModel();
        $this->ThemeModel = new ThemeModel();
        $this->LateralModel = new LateralModel();
        $this->HuixinHeadTypeNew = new HuixinHeadTypeNew();
        $this->IntroductionModel = new IntroductionModel();
        $this->MapModel = new MapModel();
        $this->CompanyBaseModel = new CompanyBaseModel();
        $this->CompanyTimeModel = new CompanyTimeModel();
        $this->CompanyCertModel = new CompanyCertModel();
        $this->IntroductionAdvantageModel = new IntroductionAdvantageModel();
        $this->IntroductionSceneModel = new IntroductionSceneModel();
        $this->IntroductionCommentModel = new IntroductionCommentModel();
        $this->IntroductionProcessModel = new IntroductionProcessModel();
        $this->IntroductionFunctionBlockModel = new IntroductionFunctionBlockModel();
        $this->IntroductionFunctionItemModel = new IntroductionFunctionItemModel();
        $this->IntroductionCompareModel = new IntroductionCompareModel();
        $this->VipLevelModel = new VipLevelModel();
    }

    #Banner管理
    public function getBannerList()
    {
        $param = Request::param();

        $result = $this->banner->getBannerList($param);

        return $this->success($result);
    }

    /**
     * 读取轮播图标题、标签和详情的预设样板。
     *
     * 样板只允许放在插件 sample/index/banner 下的白名单目录中，
     * 文件名支持 demo.html、demo1.html ... demoN.html。
     */
    public function getBannerSamples()
    {

        $sampleRoot = dirname(__DIR__) . DIRECTORY_SEPARATOR
            . 'sample' . DIRECTORY_SEPARATOR
            . 'index' . DIRECTORY_SEPARATOR
            . 'banner';
        $sampleTypes = ['title', 'small', 'details'];
        $result = [];

        foreach ($sampleTypes as $type) {
            $result[$type] = [];
            $sampleDirectory = $sampleRoot . DIRECTORY_SEPARATOR . $type;

            if (!is_dir($sampleDirectory) || !is_readable($sampleDirectory)) {
                continue;
            }

            $files = glob($sampleDirectory . DIRECTORY_SEPARATOR . 'demo*.html') ?: [];
            usort($files, static function ($left, $right) {
                return strnatcasecmp(basename($left), basename($right));
            });

            foreach ($files as $file) {
                $fileName = basename($file);

                if (
                    !preg_match('/^demo\d*\.html$/i', $fileName)
                    || !is_file($file)
                    || !is_readable($file)
                ) {
                    continue;
                }

                $content = file_get_contents($file);

                if ($content === false) {
                    continue;
                }

                $result[$type][] = [
                    'name' => pathinfo($fileName, PATHINFO_FILENAME),
                    'file' => $fileName,
                    'path' => '/plugins/addon/idcsmart_huixinyun/sample/index/banner/'
                        . $type . '/' . $fileName,
                    'content' => $content,
                ];
            }
        }

        return $this->success($result);
    }

    public function addBanner()
    {
        $param = Request::param();

        $result = $this->banner->addBanner($param);

        return $this->success($result);
    }

    public function detailsBanner()
    {
        $param = Request::param();

        $result = $this->banner->detailsBanner($param);

        return $this->success($result);
    }

    public function delBanner()
    {
        $param = Request::param();

        $result = $this->banner->delBanner($param);

        return $this->success($result);
    }

    public function updateSortOrderBanner()
    {
        $param = Request::param();

        $result = $this->banner->updateSortOrder($param);

        return $this->success($result);
    }

    #快捷方块
    public function getBlockList()
    {

        $param = Request::param();

        $result = $this->block->getBlockList($param);

        return $this->success($result);
    }

    public function blockSort()
    {

        $param = Request::param();

        $result = $this->block->updateSortOrder($param);

        return $this->success($result);
    }

    public function addBlock()
    {
        $param = Request::param();

        $result = $this->block->addBlock($param);

        return $this->success($result);
    }

    public function detailsBlock()
    {
        $param = Request::param();

        $result = $this->block->detailsBlock($param);

        return $this->success($result);
    }

    public function delBlock()
    {
        $param = Request::param();

        $result = $this->block->delBlock($param);

        return $this->success($result);
    }

    #产品分类
    public function getShopTypeList()
    {
        $param = Request::param();

        $result = $this->shoptype->getShopTypeList($param);

        return $this->success($result);
    }

    public function addShopType()
    {
        $param = Request::param();

        $result = $this->shoptype->addShopType($param);

        return $this->success($result);
    }

    public function detailsShopType()
    {
        $param = Request::param();

        $result = $this->shoptype->detailsShopType($param);

        return $this->success($result);
    }

    public function shopTypeSoft()
    {
        $param = Request::param();

        $result = $this->shoptype->updateSortOrder($param);

        return $this->success($result);
    }

    public function delShopType()
    {
        $param = Request::param();

        $result = $this->shoptype->delShopType($param);

        return $this->success($result);
    }

    #头部分类
    public function getHeadTypeList()
    {
        $param = Request::param();

        $result = $this->headtype->getHeadTypeList($param);

        return $this->success($result);
    }

    public function addHeadType()
    {
        $param = Request::param();

        $result = $this->headtype->addHeadType($param);

        return $this->success($result);
    }

    public function detailsHeadType()
    {
        $param = Request::param();

        $result = $this->headtype->detailsHeadType($param);

        return $this->success($result);
    }

    public function headClassSoft()
    {
        $param = Request::param();

        $result = $this->headtype->updateSortOrder($param);

        return $this->success($result);
    }

    public function headTypeSoft()
    {
        $param = Request::param();

        $result = $this->HuixinHeadTypeNew->updateSortOrder($param);

        return $this->success($result);
    }

    public function delHeadType()
    {
        $param = Request::param();

        $result = $this->headtype->delHeadType($param);

        return $this->success($result);
    }

    #产品管理
    public function getShopList()
    {

        $param = Request::param();

        $result = $this->shop->getShopList($param);

        return $this->success($result);
    }

    public function addShop()
    {
        $param = Request::param();

        $result = $this->shop->addShop($param);

        return $this->success($result);
    }

    public function detailsShop()
    {
        $param = Request::param();

        $result = $this->shop->detailsShop($param);

        return $this->success($result);
    }

    public function shopSort()
    {
        $param = Request::param();

        $result = $this->shop->updateSortOrder($param);

        return $this->success($result);
    }

    public function delShop()
    {
        $param = Request::param();

        $result = $this->shop->delShop($param);

        return $this->success($result);
    }

    #头部管理
    public function getHeadList()
    {
        $param = Request::param();

        $result = $this->head->getHeadList($param);

        return $this->success($result);
    }

    #首页头部管理
    public function getHeadIndexList()
    {
        $param = Request::param();

        $result = $this->head->getHeadIndexList($param);

        if(!$result){
            return $this->error('缺少必要参数');
        }

        return $this->success($result);
    }

    public function addHead()
    {
        $param = Request::param();

        $result = $this->head->addHead($param);

        return $this->success($result);
    }

    public function detailsHead()
    {
        $param = Request::param();

        $result = $this->head->detailsHead($param);

        return $this->success($result);
    }

    public function headSoft()
    {
        $param = Request::param();

        $result = $this->head->updateSortOrder($param);

        return $this->success($result);
    }

    public function delHead()
    {
        $param = Request::param();

        $result = $this->head->delHead($param);

        return $this->success($result);
    }

    public function getGroup()
    {
        $result = $this->GroupModel->get();

        return $this->success($result);
    }

    public function updateGroup()
    {
        $param = Request::param();

        $result = $this->GroupModel->updates($param);

        return $this->success($result);
    }

    public function getMy()
    {

        $result = $this->MyModel->get();

        return $this->success($result);
    }

    public function updateMy()
    {
        $param = Request::param();

        $result = $this->MyModel->updates($param);

        return $this->success($result);
    }

    #新闻分类
    public function getNewsTypeList()
    {
        $param = Request::param();

        $result = $this->NewsTypeModel->getShopTypeList($param);

        return $this->success($result);
    }

    public function addNewsType()
    {
        $param = Request::param();

        $result = $this->NewsTypeModel->addShopType($param);

        return $this->success($result);
    }

    public function detailsNewsType()
    {
        $param = Request::param();

        $result = $this->NewsTypeModel->detailsShopType($param);

        return $this->success($result);
    }

    public function delNewsType()
    {
        $param = Request::param();

        $result = $this->NewsTypeModel->delShopType($param);

        return $this->success($result);
    }

    #新闻标签
    public function getNewsLabelList()
    {
        $param = Request::param();

        $result = $this->NewsLabelModel->getShopTypeList($param);

        return $this->success($result);
    }

    public function addNewsLabel()
    {
        $param = Request::param();

        $result = $this->NewsLabelModel->addShopType($param);

        return $this->success($result);
    }

    public function detailsNewsLabel()
    {
        $param = Request::param();

        $result = $this->NewsLabelModel->detailsShopType($param);

        return $this->success($result);
    }

    public function delNewsLabel()
    {
        $param = Request::param();

        $result = $this->NewsLabelModel->delShopType($param);

        return $this->success($result);
    }

    #新闻管理
    public function addNews()
    {
        $param = Request::param();

        $result = $this->NewsModel->addNews($param);

        return $this->success($result);
    }

    #获取新闻列表
    public function getNewsList()
    {

        $param = Request::param();

        $result = $this->NewsModel->getNewsList($param);

        return $this->success($result);
    }

    #获取新闻详情
    public function detailsNews()
    {
        $param = Request::param();

        $result = $this->NewsModel->detailsNews($param);

        return $this->success($result);
    }

    public function detailsNewsAdmin()
    {
        $param = Request::param();

        $result = $this->NewsModel->detailsNewsAdmin($param);

        return $this->success($result);
    }

    #获取首页新闻列表
    public function indexNewsList()
    {
        $param = Request::param();

        $result = $this->NewsTypeModel->indexNewsList($param);

        return $this->success($result);
    }

    public function deleteNews()
    {
        $param = Request::param();

        $result = $this->NewsModel->deleteNews($param);

        return $this->success($result);
    }

    public function getFriend()
    {

        $param = Request::param();

        $result = $this->FriendModel->getFriend($param);

        return $this->success($result);
    }

    public function addFriend()
    {
        $param = Request::param();

        $result = $this->FriendModel->addFriend($param);

        return $this->success($result);
    }

    public function delFriend()
    {
        $param = Request::param();

        $result = $this->FriendModel->delFriend($param);

        return $this->success($result);
    }

    public function detailsFriend()
    {
        $param = Request::param();

        $result = $this->FriendModel->detailsFriend($param);

        return $this->success($result);
    }

    public function friendSoft()
    {
        $param = Request::param();

        $result = $this->FriendModel->updateSortOrder($param);

        return $this->success($result);
    }


    #合作伙伴相关
    public function getCooperate()
    {
        $param = Request::param();

        $result = $this->CooperateModel->getCooperate($param);

        return $this->success($result);
    }

    public function addCooperate()
    {
        $param = Request::param();

        $result = $this->CooperateModel->addCooperate($param);

        return $this->success($result);
    }

    public function delCooperate()
    {
        $param = Request::param();

        $result = $this->CooperateModel->delCooperate($param);

        return $this->success($result);
    }

    public function detailsCooperate()
    {
        $param = Request::param();

        $result = $this->CooperateModel->detailsCooperate($param);

        return $this->success($result);
    }

    public function getIndexCooperate()
    {

        $param = Request::param();

        $result = $this->CooperateModel->getIndexCooperate($param);

        return $this->success($result);
    }

    public function getAuthCode()
    {
        $getAuth = $this->CheckModel->getAuth();
        return $this->success($getAuth['a']);
    }

    public function updateAuth()
    {
        $param = Request::param();

        $getAuth = $this->CheckModel->updateAuth($param);

        if($getAuth){
            return $this->success('成功');
        }else{
            return json(['code' => 400, 'message' => '修改失败']);
        }
    }

    #SEO相关
    public function getSeo()
    {

        $param = Request::param();

        $result = $this->SeoModel->getSeo($param);

        return $this->success($result);
    }

    public function addSeo()
    {
        $param = Request::param();

        $result = $this->SeoModel->addSeo($param);

        return $this->success($result);
    }

    public function delSeo()
    {
        $param = Request::param();

        $result = $this->SeoModel->delSeo($param);

        return $this->success($result);
    }

    public function detailsSeo()
    {
        $param = Request::param();

        $result = $this->SeoModel->detailsSeo($param);

        return $this->success($result);
    }

    public function getTheme()
    {

        $param = Request::param();

        $result = ThemeModel::getTheme($param);

        return $this->success($result);
    }

    public function updateTheme()
    {
        $param = Request::param();

        $result = $this->ThemeModel->updateTheme($param);

        return $this->success($result);
    }

    public function getHeadTypeNewList()
    {
        $param = Request::param();

        $result = $this->HuixinHeadTypeNew->getHeadTypeNewList($param);

        return $this->success($result);
    }

    public function addHeadNewType()
    {
        $param = Request::param();

        $result = $this->HuixinHeadTypeNew->addHeadNewType($param);

        return $this->success($result);
    }

    public function delHeadTypeNew()
    {
        $param = Request::param();

        $result = $this->HuixinHeadTypeNew->delHeadTypeNew($param);

        return $this->success($result);
    }

    public function getLateral()
    {

        $param = Request::param();

        $result = $this->LateralModel->getLateral($param);

        return $this->success($result);
    }

    public function addLateral()
    {
        $param = Request::param();

        $result = $this->LateralModel->addLateral($param);

        return $this->success($result);
    }

    public function delLateral()
    {
        $param = Request::param();

        $result = $this->LateralModel->delLateral($param);

        return $this->success($result);
    }

    public function detailsLateral()
    {
        $param = Request::param();

        $result = $this->LateralModel->detailsLateral($param);

        return $this->success($result);
    }

    public function lateralSoft()
    {
        $param = Request::param();

        $result = $this->LateralModel->updateSortOrder($param);

        return $this->success($result);
    }

    public function getIntroduction()
    {

        $param = Request::param();

        $result = $this->IntroductionModel->getIntroduction($param);

        return $this->success($result);
    }

    public function addIntroduction()
    {
        $param = Request::param();

        $result = $this->IntroductionModel->addIntroduction($param);

        return $this->success($result);
    }

    public function delIntroduction()
    {
        $param = Request::param();

        $result = $this->IntroductionModel->delIntroduction($param);

        return $this->success($result);
    }

    public function detailsIntroduction()
    {
        $param = Request::param();

        $result = $this->IntroductionModel->detailsIntroduction($param);

        return $this->success($result);
    }

    public function updateCodeContent()
    {
        $param = Request::param();

        $result = $this->IntroductionModel->updateCodeContent($param);

        return $this->success($result);
    }

    public function getMap()
    {
        $param = Request::param();

        $result = $this->MapModel->getMap($param);

        return $this->success($result);
    }

    public function addMap()
    {
        $param = Request::param();

        $result = $this->MapModel->addMap($param);

        return $this->success($result);
    }

    public function delMap()
    {
        $param = Request::param();

        $result = $this->MapModel->delMap($param);

        return $this->success($result);
    }

    public function detailsMap()
    {
        $param = Request::param();

        $result = $this->MapModel->detailsMap($param);

        return $this->success($result);
    }

    public function getCompanyBase()
    {
        $param = Request::param();

        $result = $this->CompanyBaseModel->get($param);

        return $this->success($result);
    }

    public function updateCompanyBase()
    {
        $param = Request::param();

        $result = $this->CompanyBaseModel->updates($param);

        return $this->success($result);
    }

    public function getCompanyTime()
    {
        $param = Request::param();

        $result = $this->CompanyTimeModel->getCompanyTime($param);

        return $this->success($result);
    }

    public function addCompanyTime()
    {
        $param = Request::param();

        $result = $this->CompanyTimeModel->addCompanyTime($param);

        return $this->success($result);
    }

    public function delCompanyTime()
    {
        $param = Request::param();

        $result = $this->CompanyTimeModel->delCompanyTime($param);

        return $this->success($result);
    }

    public function getCompanyCert()
    {
        $param = Request::param();

        $result = $this->CompanyCertModel->getCompanyCert($param);

        return $this->success($result);
    }

    public function addCompanyCert()
    {
        $param = Request::param();

        $result = $this->CompanyCertModel->addCompanyCert($param);

        return $this->success($result);
    }

    public function delCompanyCert()
    {
        $param = Request::param();

        $result = $this->CompanyCertModel->delCompanyCert($param);

        return $this->success($result);
    }

    public function getIntroductionAdvantage()
    {
        $param = Request::param();

        $result = $this->IntroductionAdvantageModel->getIntroduction($param);

        return $this->success($result);
    }

    public function addIntroductionAdvantage()
    {
        $param = Request::param();

        $result = $this->IntroductionAdvantageModel->addIntroduction($param);

        return $this->success($result);
    }

    public function detailsIntroductionAdvantage()
    {
        $param = Request::param();

        $result = $this->IntroductionAdvantageModel->detailsIntroduction($param);

        return $this->success($result);
    }

    public function delIntroductionAdvantage()
    {
        $param = Request::param();

        $result = $this->IntroductionAdvantageModel->delIntroduction($param);

        return $this->success($result);
    }

    public function getIntroductionScene()
    {
        $param = Request::param();

        $result = $this->IntroductionSceneModel->getIntroduction($param);

        return $this->success($result);
    }

    public function addIntroductionScene()
    {
        $param = Request::param();

        $result = $this->IntroductionSceneModel->addIntroduction($param);

        return $this->success($result);
    }

    public function detailsIntroductionScene()
    {
        $param = Request::param();

        $result = $this->IntroductionSceneModel->detailsIntroduction($param);

        return $this->success($result);
    }

    public function delIntroductionScene()
    {
        $param = Request::param();

        $result = $this->IntroductionSceneModel->delIntroduction($param);

        return $this->success($result);
    }

    public function getIntroductionComment()
    {
        $param = Request::param();

        $result = $this->IntroductionCommentModel->getIntroduction($param);

        return $this->success($result);
    }

    public function addIntroductionComment()
    {
        $param = Request::param();

        $result = $this->IntroductionCommentModel->addIntroduction($param);

        return $this->success($result);
    }

    public function detailsIntroductionComment()
    {
        $param = Request::param();

        $result = $this->IntroductionCommentModel->detailsIntroduction($param);

        return $this->success($result);
    }

    public function delIntroductionComment()
    {
        $param = Request::param();

        $result = $this->IntroductionCommentModel->delIntroduction($param);

        return $this->success($result);
    }

    public function getIntroductionProcess()
    {
        $param = Request::param();

        $result = $this->IntroductionProcessModel->getIntroduction($param);

        return $this->success($result);
    }

    public function addIntroductionProcess()
    {
        $param = Request::param();

        $result = $this->IntroductionProcessModel->addIntroduction($param);

        return $this->success($result);
    }

    public function detailsIntroductionProcess()
    {
        $param = Request::param();

        $result = $this->IntroductionProcessModel->detailsIntroduction($param);

        return $this->success($result);
    }

    public function delIntroductionProcess()
    {
        $param = Request::param();

        $result = $this->IntroductionProcessModel->delIntroduction($param);

        return $this->success($result);
    }

    public function getIntroductionFunctionBlock()
    {
        $param = Request::param();

        $result = $this->IntroductionFunctionBlockModel->getIntroduction($param);

        return $this->success($result);
    }

    public function getIntroductionFunctionBlockIndex()
    {
        $param = Request::param();

        $result = $this->IntroductionFunctionBlockModel->getIndexIntroduction($param);

        return $result;
    }

    public function addIntroductionFunctionBlock()
    {
        $param = Request::param();

        $result = $this->IntroductionFunctionBlockModel->addIntroduction($param);

        return $this->success($result);
    }

    public function detailsIntroductionFunctionBlock()
    {
        $param = Request::param();

        $result = $this->IntroductionFunctionBlockModel->detailsIntroduction($param);

        return $this->success($result);
    }

    public function delIntroductionFunctionBlock()
    {
        $param = Request::param();

        $result = $this->IntroductionFunctionBlockModel->delIntroduction($param);

        return $this->success($result);
    }

    public function getIntroductionFunctionItem()
    {
        $param = Request::param();

        $result = $this->IntroductionFunctionItemModel->getIntroduction($param);

        return $this->success($result);
    }

    public function addIntroductionFunctionItem()
    {
        $param = Request::param();

        $result = $this->IntroductionFunctionItemModel->addIntroduction($param);

        return $this->success($result);
    }

    public function detailsIntroductionFunctionItem()
    {
        $param = Request::param();

        $result = $this->IntroductionFunctionItemModel->detailsIntroduction($param);

        return $this->success($result);
    }

    public function delIntroductionFunctionItem()
    {
        $param = Request::param();

        $result = $this->IntroductionFunctionItemModel->delIntroduction($param);

        return $this->success($result);
    }

    public function getIntroductionCompare()
    {
        $param = Request::param();

        $result = $this->IntroductionCompareModel->getIntroduction($param);

        return $this->success($result);
    }

    public function addIntroductionCompare()
    {
        $param = Request::param();

        $result = $this->IntroductionCompareModel->addIntroduction($param);

        return $this->success($result);
    }

    public function detailsIntroductionCompare()
    {
        $param = Request::param();

        $result = $this->IntroductionCompareModel->detailsIntroduction($param);

        return $this->success($result);
    }

    public function delIntroductionCompare()
    {
        $param = Request::param();

        $result = $this->IntroductionCompareModel->delIntroduction($param);

        return $this->success($result);
    }

    public function getVipLevel()
    {
        $param = Request::param();

        $result = $this->VipLevelModel->getIntroduction($param);

        return $this->success($result);
    }

    public function addVipLevel()
    {
        $param = Request::param();

        $result = $this->VipLevelModel->addIntroduction($param);

        return $this->success($result);
    }

    public function detailsVipLevel()
    {
        $param = Request::param();

        $result = $this->VipLevelModel->detailsIntroduction($param);

        return $this->success($result);
    }

    public function delVipLevel()
    {
        $param = Request::param();

        $result = $this->VipLevelModel->delIntroduction($param);

        return $this->success($result);
    }


}
