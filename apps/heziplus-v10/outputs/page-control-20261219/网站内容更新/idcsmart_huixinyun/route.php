<?php
use think\facade\Route;

require_once __DIR__ . '/common.php';

# 允许跨域
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';

Route::get('news/:id', "\\addon\\idcsmart_huixinyun\\controller\\NewsController@newsView")->ext('html');
Route::get('help/:id', "\\addon\\idcsmart_huixinyun\\controller\\NewsController@helpView")->ext('html');
Route::get('announcement/:id', "\\addon\\idcsmart_huixinyun\\controller\\NewsController@noticeView")->ext('html');
Route::get('server/:pages', "\\addon\\idcsmart_huixinyun\\controller\\ProductController@products")->ext('html');

# 前台
Route::group('console/v1',function (){
    Route::get('huixin/siteContent', "\\addon\\idcsmart_huixinyun\\controller\\SiteContentController@feed")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'site_content','_action'=>'feed']);

    
    Route::get('huixin/banner', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getBannerList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_banner']);

    Route::get('huixin/block', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getBlockList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_banner']);

    Route::get('huixin/shoptype', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getShopTypeList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::get('huixin/shop', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getShopList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::post('huixin/login', "\\addon\\idcsmart_huixinyun\\controller\\LoginController@login")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_login']);

    //获取头部二级分类
    Route::get('huixin/headtype', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getHeadTypeList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    //获取头部三级菜单
    Route::get('huixin/head', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getHeadIndexList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);
        
    Route::get('huixin/getGroup', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getGroup")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_group']);

    Route::get('huixin/getNewsList', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getNewsList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getNewsList']);
    
    Route::get('huixin/detailsNews', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsNews")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsNews']);

    Route::get('huixin/getNewsTypeList', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getNewsTypeList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::get('huixin/newsLabel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getNewsLabelList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::get('huixin/indexNewsList', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@indexNewsList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_indexNewsList']);


    Route::get('huixin/getMy', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getMy")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getmy']);

    Route::get('huixin/getIndexCooperate', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIndexCooperate")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIndexCooperate']);

    Route::get('huixin/getLoginTips', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getLoginTips")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getLoginTips']);

    Route::get('huixin/getAuth', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getAuth")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getAuth']);
    
    Route::get('huixin/getTheme', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getTheme")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getTheme']);

    //获取头部一级分类
    Route::get('huixin/getHeadTypeNewList', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getHeadTypeNewList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getHeadTypeNewList']);


    //获取侧边浮窗
    Route::get('huixin/getLateral', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getLateral")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getLateral']);

    Route::get('huixin/getMap', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getMap")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getMap']);

    Route::get('huixin/getCompanyBase', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getCompanyBase")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getCompanyBase']);

    Route::get('huixin/getCompanyTime', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getCompanyTime")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getCompanyTime']);

    Route::get('huixin/getCompanyCert', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getCompanyCert")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getCompanyCert']);

    Route::get('huixin/getFriend', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getFriend")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getFriend']);

    //产品介绍页管理
    /************************************************************/

    Route::get('huixin/getIntroduction', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroduction")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroduction']);

    Route::get('huixin/getIntroductionAdvantage', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionAdvantage")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionAdvantage']);

    Route::get('huixin/getIntroductionScene', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionScene")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionScene']);

    Route::get('huixin/getIntroductionComment', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionComment")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionComment']);

    Route::get('huixin/getIntroductionCompare', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionCompare")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionCompare']);

    Route::get('huixin/getIntroductionProcess', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionProcess")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionProcess']);

    Route::get('huixin/getIntroductionFunctionBlock', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionFunctionBlockIndex")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionFunctionBlockIndex']);

    /************************************************************/

    // Route::get('huixin/indexSetTheme', "\\addon\\idcsmart_huixinyun\\controller\\SetThemeController@index")
    //     ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_indexSetTheme']);

    Route::get('huixin/getGlobalCode', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@getGlobalCode")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getGlobalCode']);

    Route::get('huixin/getVipLevel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getVipLevel")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getVipLevel']);
})
    ->middleware(\app\http\middleware\Check::class)
    ->middleware(\app\http\middleware\ParamFilter::class);
    
# 后台
Route::group(DIR_ADMIN . '/v1',function (){
    Route::get('huixin/siteContent', "\\addon\\idcsmart_huixinyun\\controller\\SiteContentController@index")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'site_content','_action'=>'index']);
    Route::post('huixin/siteContent', "\\addon\\idcsmart_huixinyun\\controller\\SiteContentController@update")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'site_content','_action'=>'update']);

    Route::get('huixin/getQuota', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@getQuota")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getQuota']);

    Route::get('huixin/getStatisticsList', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@getStatisticsList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_statistics']);

    Route::get('huixin/getStatisticsSet', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@getStatisticsSet")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_statisticsSet']);

    Route::post('huixin/updateStatisticsSet', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@updateStatisticsSet")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_updateStatisticsSet']);

    Route::get('huixin/uaAnalysis', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@uaAnalysis")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_uaAnalysis']);

    # 带上默认参数,可以使用继承控制器app\admin\controller\PluginBaseController的一些通用方法,也可以不追加这些参数(_plugin插件名称C风格,_controller控制器名称C风格,_action方法名称C风格)
    Route::get('huixin/banner', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getBannerList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_banner']);

    Route::get('huixin/bannerSamples', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getBannerSamples")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_banner']);

    Route::post('huixin/addBanner', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addBanner")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_add']);

    Route::get('huixin/detailsBanner', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsBanner")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_details']);

    Route::get('huixin/delBanner', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delBanner")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_del']);

    Route::post('huixin/updateSortOrderBanner', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@updateSortOrderBanner")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_updateSortOrderBanner']);

    #快捷方块
    Route::get('huixin/block', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getBlockList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_banner']);

    Route::post('huixin/addBlock', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addBlock")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_add']);

    Route::get('huixin/detailsBlock', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsBlock")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_details']);

    Route::get('huixin/delBlock', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delBlock")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_del']);

    Route::post('huixin/blockSort', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@blockSort")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_blockSort']);

    #产品分类管理
    Route::get('huixin/shoptype', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getShopTypeList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::post('huixin/addShopType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addShopType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_add']);

    Route::get('huixin/detailsShopType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsShopType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_details']);
        
    Route::post('huixin/shopTypeSoft', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@shopTypeSoft")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shopTypeSoft']);

    Route::get('huixin/delShopType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delShopType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_del']);

    Route::post('huixin/shopSort', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@shopSort")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shopSort']);

    #头部分类管理
    Route::get('huixin/headtype', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getHeadTypeList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::post('huixin/addHeadType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addHeadType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_add']);

    Route::get('huixin/detailsHeadType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsHeadType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_details']);

    Route::post('huixin/headTypeSoft', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@headTypeSoft")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_headTypeSoft']);

    Route::post('huixin/headClassSoft', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@headClassSoft")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_headClassSoft']);

    Route::get('huixin/delHeadType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delHeadType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_del']);

    Route::post('huixin/headSoft', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@headSoft")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_headSoft']);

    #产品管理
    Route::get('huixin/shop', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getShopList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::post('huixin/addShop', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addShop")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_add']);

    Route::get('huixin/detailsShop', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsShop")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_details']);

    Route::get('huixin/delShop', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delShop")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_del']);

    #导航管理
    Route::get('huixin/head', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getHeadList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::post('huixin/addHead', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addHead")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_add']);

    Route::get('huixin/detailsHead', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsHead")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_details']);

    Route::get('huixin/delHead', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delHead")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_del']);

    Route::get('huixin/getGroup', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getGroup")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_group']);

    Route::post('huixin/updateGroup', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@updateGroup")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller' => 'index','_action' => 'idcsmart_huixinyun_update']);


    #新闻分类管理
    Route::get('huixin/newstype', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getNewsTypeList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::post('huixin/addNewsType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addNewsType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_add']);

    Route::get('huixin/detailsNewsType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsNewsType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_details']);

    Route::get('huixin/delNewsType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delNewsType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_del']);

        Route::get('huixin/newstype', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getNewsTypeList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    #新闻标签
    Route::get('huixin/newsLabel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getNewsLabelList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_shoptype']);

    Route::post('huixin/addNewsLabel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addNewsLabel")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_add']);

    Route::get('huixin/detailsNewsLabel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsNewsLabel")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_details']);

    Route::get('huixin/delNewsLabel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delNewsLabel")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_del']);

    #新闻管理
    Route::post('huixin/addNews', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addNews")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addNews']);

    Route::get('huixin/getNewsList', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getNewsList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getNewsList']);

    Route::get('huixin/detailsNews', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsNews")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsNews']);

    Route::get('huixin/detailsNewsAdmin', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsNewsAdmin")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsNewsAdmin']);

    Route::get('huixin/deleteNews', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@deleteNews")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_deleteNews']);


    #关于我们
    Route::get('huixin/getMy', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getMy")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getmy']);

    Route::post('huixin/updateMy', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@updateMy")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller' => 'index','_action' => 'idcsmart_huixinyun_updatemy']);

    Route::get('huixin/getUpdate', "\\addon\\idcsmart_huixinyun\\controller\\VersionController@getUpdate")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getmy']);
    Route::get('huixin/runUpdate', "\\addon\\idcsmart_huixinyun\\controller\\VersionController@runUpdate")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getmy']);
    Route::get('huixin/updateProgress', "\\addon\\idcsmart_huixinyun\\controller\\VersionController@updateProgress")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getmy']);

    #友情链接
    Route::get('huixin/getFriend', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getFriend")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getFriend']);

    Route::get('huixin/addFriend', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addFriend")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addFriend']);

    Route::get('huixin/delFriend', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delFriend")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delFriend']);

    Route::get('huixin/detailsFriend', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsFriend")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsFriend']);

    Route::post('huixin/friendSoft', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@friendSoft")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_friendSoft']);

    #合作伙伴
    Route::get('huixin/getCooperate', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getCooperate")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getCooperate']);

    Route::get('huixin/addCooperate', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addCooperate")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addCooperate']);

    Route::get('huixin/delCooperate', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delCooperate")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delCooperate']);

    Route::get('huixin/detailsCooperate', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsCooperate")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsCooperate']);

    #SEO相关
    Route::get('huixin/getSeo', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getSeo")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getSeo']);

    Route::get('huixin/addSeo', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addSeo")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addSeo']);

    Route::get('huixin/delSeo', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delSeo")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delSeo']);

    Route::get('huixin/detailsSeo', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsSeo")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsSeo']);

    #登录页提示相关
    Route::get('huixin/getLoginTips', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getLoginTips")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getLoginTips']);

    Route::get('huixin/addLoginTips', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addLoginTips")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addLoginTips']);
    
    Route::get('huixin/delLoginTips', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delLoginTips")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delLoginTips']);
    
    Route::get('huixin/detailsLoginTips', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsLoginTips")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsLoginTips']);


    #获取模板信息
    Route::get('huixin/getTheme', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getTheme")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getTheme']);
    
    Route::get('huixin/updateTheme', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@updateTheme")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_updateTheme']);

    #文件上传
    Route::post('huixin/upload', "\\addon\\idcsmart_huixinyun\\controller\\UploadController@upload")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_upload']);


    #授权码
    Route::get('huixin/abc', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getAuthCode")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_Auth']);
    Route::get('huixin/updateAbc', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@updateAuth")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_updateAuth']);

    //头部一级导航
    Route::get('huixin/getHeadTypeNewList', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getHeadTypeNewList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getHeadTypeNewList']);
    Route::get('huixin/addHeadNewType', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addHeadNewType")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addHeadNewType']);
    Route::get('huixin/delHeadTypeNew', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delHeadTypeNew")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delHeadTypeNew']);

    #侧边提示管理
    Route::get('huixin/getLateral', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getLateral")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getLateral']);

    Route::get('huixin/addLateral', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addLateral")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addLateral']);

    Route::get('huixin/delLateral', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delLateral")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delLateral']);

    Route::get('huixin/detailsLateral', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsLateral")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsLateral']);

    Route::post('huixin/lateralSoft', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@lateralSoft")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_lateralSoft']);

    #获取介绍页主内容
    Route::get('huixin/getIntroduction', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroduction")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroduction']);

    Route::post('huixin/addIntroduction', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addIntroduction")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addIntroduction']);

    Route::get('huixin/delIntroduction', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delIntroduction")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delIntroduction']);

    Route::get('huixin/detailsIntroduction', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsIntroduction")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsIntroduction']);
    Route::post('huixin/updateCodeContent', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@updateCodeContent")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_updateCodeContent']);

    #数据中心管理
    Route::get('huixin/getMap', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getMap")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getMap']);

    Route::get('huixin/addMap', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addMap")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addMap']);

    Route::get('huixin/delMap', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delMap")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delMap']);

    Route::get('huixin/detailsMap', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsMap")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsMap']);

    #公司介绍（基本信息）
    Route::get('huixin/getCompanyBase', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getCompanyBase")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getCompanyBase']);

    Route::get('huixin/updateCompanyBase', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@updateCompanyBase")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_updateCompanyBase']);

    #公司介绍（荣誉之路）
    Route::get('huixin/getCompanyTime', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getCompanyTime")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getCompanyTime']);

    Route::get('huixin/addCompanyTime', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addCompanyTime")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addCompanyTime']);

    Route::get('huixin/delCompanyTime', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delCompanyTime")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delCompanyTime']);

    #公司介绍（资质证书）
    Route::get('huixin/getCompanyCert', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getCompanyCert")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getCompanyCert']);

    Route::get('huixin/addCompanyCert', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addCompanyCert")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addCompanyCert']);

    Route::get('huixin/delCompanyCert', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delCompanyCert")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delCompanyCert']);


    #产品介绍页（产品优势管理）
    Route::get('huixin/getIntroductionAdvantage', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionAdvantage")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionAdvantage']);

    Route::get('huixin/addIntroductionAdvantage', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addIntroductionAdvantage")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addIntroductionAdvantage']);

    Route::get('huixin/detailsIntroductionAdvantage', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsIntroductionAdvantage")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsIntroductionAdvantage']);

    Route::get('huixin/delIntroductionAdvantage', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delIntroductionAdvantage")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delIntroductionAdvantage']);

    #产品介绍页（产品优势管理）
    Route::get('huixin/getIntroductionScene', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionScene")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionScene']);

    Route::get('huixin/addIntroductionScene', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addIntroductionScene")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addIntroductionScene']);

    Route::get('huixin/detailsIntroductionScene', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsIntroductionScene")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsIntroductionScene']);

    Route::get('huixin/delIntroductionScene', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delIntroductionScene")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delIntroductionScene']);


    #产品介绍页（客户之声管理）
    Route::get('huixin/getIntroductionComment', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionComment")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionComment']);

    Route::get('huixin/addIntroductionComment', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addIntroductionComment")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addIntroductionComment']);

    Route::get('huixin/detailsIntroductionComment', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsIntroductionComment")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsIntroductionComment']);

    Route::get('huixin/delIntroductionComment', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delIntroductionComment")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delIntroductionComment']);


    #产品介绍页（快速入门管理）
    Route::get('huixin/getIntroductionProcess', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionProcess")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionProcess']);

    Route::get('huixin/addIntroductionProcess', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addIntroductionProcess")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addIntroductionProcess']);

    Route::get('huixin/detailsIntroductionProcess', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsIntroductionProcess")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsIntroductionProcess']);

    Route::get('huixin/delIntroductionProcess', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delIntroductionProcess")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delIntroductionProcess']);

    
    #产品功能页（一级）
    Route::get('huixin/getIntroductionFunctionBlock', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionFunctionBlock")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionFunctionBlock']);

    Route::get('huixin/addIntroductionFunctionBlock', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addIntroductionFunctionBlock")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addIntroductionFunctionBlock']);

    Route::get('huixin/detailsIntroductionFunctionBlock', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsIntroductionFunctionBlock")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsIntroductionFunctionBlock']);

    Route::get('huixin/delIntroductionFunctionBlock', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delIntroductionFunctionBlock")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delIntroductionFunctionBlock']);

    #产品功能页（二级）
    Route::get('huixin/getIntroductionFunctionItem', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionFunctionItem")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionFunctionItem']);

    Route::get('huixin/addIntroductionFunctionItem', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addIntroductionFunctionItem")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addIntroductionFunctionItem']);

    Route::get('huixin/detailsIntroductionFunctionItem', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsIntroductionFunctionItem")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsIntroductionFunctionItem']);

    Route::get('huixin/delIntroductionFunctionItem', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delIntroductionFunctionItem")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delIntroductionFunctionItem']);

    #产品对比
    Route::get('huixin/getIntroductionCompare', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getIntroductionCompare")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getIntroductionCompare']);

    Route::get('huixin/addIntroductionCompare', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addIntroductionCompare")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addIntroductionCompare']);

    Route::get('huixin/detailsIntroductionCompare', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsIntroductionCompare")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsIntroductionCompare']);

    Route::get('huixin/delIntroductionCompare', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delIntroductionCompare")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delIntroductionCompare']);

    #会员中心等级
    Route::get('huixin/getVipLevel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@getVipLevel")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getVipLevel']);
    
    Route::get('huixin/addVipLevel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@addVipLevel")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addVipLevel']);
    
    Route::get('huixin/detailsVipLevel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@detailsVipLevel")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsVipLevel']);
    
    Route::get('huixin/delVipLevel', "\\addon\\idcsmart_huixinyun\\controller\\HuixinController@delVipLevel")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delVipLevel']);


    ####################其他
    Route::get('huixin/getGlobalCode', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@getGlobalCode")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getGlobalCode']);

    Route::post('huixin/updateGlobalCode', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@updateGlobalCode")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_updateGlobalCode']);

    Route::get('huixin/getCloudAppList', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@getCloudAppList")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_getCloudAppList']);

    Route::get('huixin/detailsCloudApp', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@detailsCloudApp")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_detailsCloudApp']);

    Route::get('huixin/addCloudApp', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@addCloudApp")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_addCloudApp']);

    Route::get('huixin/delCloudApp', "\\addon\\idcsmart_huixinyun\\controller\\OtherController@delCloudApp")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_delCloudApp']);

    Route::get('huixin/indexSetTheme', "\\addon\\idcsmart_huixinyun\\controller\\SetThemeController@index")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_indexSetTheme']);

    Route::get('huixin/saveSetTheme', "\\addon\\idcsmart_huixinyun\\controller\\SetThemeController@save")
        ->append(['_plugin'=>'idcsmart_huixinyun','_controller'=>'index','_action'=>'idcsmart_huixinyun_saveSetTheme']);
})
    ->allowCrossDomain([
        'Access-Control-Allow-Origin'        => $origin,
        'Access-Control-Allow-Credentials'   => 'true',
        'Access-Control-Max-Age'             => 600,
    ])
    ->middleware(\app\http\middleware\CheckAdmin::class)
    ->middleware(\app\http\middleware\ParamFilter::class);
