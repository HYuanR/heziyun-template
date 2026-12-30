//获取轮播图列表
function getBannerList(params) {
    return Axios.get("/huixin/banner", { params: params });
}

//获取轮播图预设样板
function getBannerSamples() {
    return Axios.get("/huixin/bannerSamples");
}

//添加轮播图
function addBanner(params) {
    return Axios.post("/huixin/addBanner", params);
}

//获取轮播图详情
function detailsBanner(params) {
    return Axios.get("/huixin/detailsBanner", { params: params });
}

//删除轮播图
function delBanner(params) {
    return Axios.get("/huixin/delBanner", { params: params });
}

//获取快捷方块列表
function getBlockList(params) {
    return Axios.get("/huixin/block", { params: params });
}

//添加快捷方块
function addBlock(params) {
    return Axios.post("/huixin/addBlock", params);
}

//获取快捷方块详情
function detailsBlock(params) {
    return Axios.get("/huixin/detailsBlock", { params: params });
}

//删除快捷方块
function delBlock(params) {
    return Axios.get("/huixin/delBlock", { params: params });
}

//获取产品分类列表
function getShopType(params) {
    return Axios.get("/huixin/shoptype", { params: params });
}

//添加产品分类
function addShopType(params) {
    return Axios.post("/huixin/addShopType", params);
}

//获取产品分类详情
function detailsShopType(params) {
    return Axios.get("/huixin/detailsShopType", { params: params });
}

//删除产品分类
function delShopType(params) {
    return Axios.get("/huixin/delShopType", { params: params });
}

//获取头部分类列表
function getHeadType(params) {
    return Axios.get("/huixin/headtype", { params: params });
}

//添加头部分类
function addHeadType(params) {
    return Axios.post("/huixin/addHeadType", params);
}

//获取头部分类详情
function detailsHeadType(params) {
    return Axios.get("/huixin/detailsHeadType", { params: params });
}

//删除头部分类
function delHeadType(params) {
    return Axios.get("/huixin/delHeadType", { params: params });
}

//获取产品列表
function getShop(params) {
    return Axios.get("/huixin/shop", { params: params });
}

//添加产品
function addShop(params) {
    return Axios.post("/huixin/addShop", params);
}

//获取产品详情
function detailsShop(params) {
    return Axios.get("/huixin/detailsShop", { params: params });
}

//删除产品
function delShop(params) {
    return Axios.get("/huixin/delShop", { params: params });
}

//获取头部列表
function getHead(params) {
    return Axios.get("/huixin/head", { params: params });
}

//添加头部
function addHead(params) {
    return Axios.post("/huixin/addHead", params);
}

//获取头部详情
function detailsHead(params) {
    return Axios.get("/huixin/detailsHead", { params: params });
}

//删除头部
function delHead(params) {
    return Axios.get("/huixin/delHead", { params: params });
}

function getGroup()
{
    return Axios.get("/huixin/getGroup");
}

function updateGroup(params)
{
    return Axios.post("/huixin/updateGroup", { params: params });
}

//获取新闻分类列表
function getNewsType(params) {
    return Axios.get("/huixin/newstype", { params: params });
}

//添加新闻分类
function addNewsType(params) {
    return Axios.post("/huixin/addNewsType", params);
}

//获取新闻分类详情
function detailsNewsType(params) {
    return Axios.get("/huixin/detailsNewsType", { params: params });
}

//删除新闻分类
function delNewsType(params) {
    return Axios.get("/huixin/delNewsType", { params: params });
}


//获取新闻标签列表
function getNewsLabel(params) {
    return Axios.get("/huixin/newsLabel", { params: params });
}

//添加新闻标签
function addNewsLabel(params) {
    return Axios.post("/huixin/addNewsLabel", params);
}

//获取新闻标签详情
function detailsNewsLabel(params) {
    return Axios.get("/huixin/detailsNewsLabel", { params: params });
}

//删除新闻标签
function delNewsLabel(params) {
    return Axios.get("/huixin/delNewsLabel", { params: params });
}


//添加新闻
function addNews(params) {
    return Axios.post("/huixin/addNews", params);
}

//添加新闻
function getNewsList(params) {
    return Axios.get("/huixin/getNewsList", { params: params });
}

//获取新闻详情
function detailsNews(params) {
    return Axios.get("/huixin/detailsNewsAdmin", { params: params });
}

//获取新闻详情
function deleteNews(params) {
    return Axios.get("/huixin/deleteNews", { params: params });
}

//获取用户中心详情
function getMy()
{
    return Axios.get("/huixin/getMy");
}

//修改用户中心详情
function updateMy(params)
{
    return Axios.post("/huixin/updateMy", { params: params });
}

function getUpdate()
{
    return Axios.get("/huixin/getUpdate");
}

function runUpdate(params)
{
    return Axios.get("/huixin/runUpdate", { params: params || {} });
}

function getUpdateProgress()
{
    // 轮询请求加时间戳，防止浏览器或中间缓存重复返回旧进度。
    return Axios.get("/huixin/updateProgress", {
        params: { _t: Date.now() }
    });
}

//获取友链
function getFriend(params)
{
    return Axios.get("/huixin/getFriend", { params: params });
}

//获取友链详情
function detailsFriend(params)
{
    return Axios.get("/huixin/detailsFriend", { params: params });
}

//获取友链详情
function delFriend(params)
{
    return Axios.get("/huixin/delFriend", { params: params });
}

//获取友链详情
function addFriend(params)
{
    return Axios.get("/huixin/addFriend", { params: params });
}



//获取合作伙伴
function getCooperate(params)
{
    return Axios.get("/huixin/getCooperate", { params: params });
}

//获取合作伙伴详情
function detailsCooperate(params)
{
    return Axios.get("/huixin/detailsCooperate", { params: params });
}

//删除合作伙伴
function delCooperate(params)
{
    return Axios.get("/huixin/delCooperate", { params: params });
}

//添加合作伙伴
function addCooperate(params)
{
    return Axios.get("/huixin/addCooperate", { params: params });
}

function abc(params)
{
    return Axios.get("/huixin/abc", { params: params });
}

function updateabc(params)
{
    return Axios.get("/huixin/updateAbc", { params: params });
}


//获取SEO
function getSeo(params)
{
    return Axios.get("/huixin/getSeo", { params: params });
}

//获取SEO详情
function detailsSeo(params)
{
    return Axios.get("/huixin/detailsSeo", { params: params });
}

//删除SEO
function delSeo(params)
{
    return Axios.get("/huixin/delSeo", { params: params });
}

//添加SEO
function addSeo(params)
{
    return Axios.get("/huixin/addSeo", { params: params });
}

//获取模板信息
function getTheme(params)
{
    return Axios.get("/huixin/getTheme", { params: params });
}

//更新模板信息
function updateTheme(params)
{
    return Axios.get("/huixin/updateTheme", { params: params });
}

//获取头部一级导航
function getHeadTypeNewList(params)
{
    return Axios.get("/huixin/getHeadTypeNewList", { params: params });
}

//更新头部一级导航
function addHeadNewType(params)
{
    return Axios.get("/huixin/addHeadNewType", { params: params });
}

//删除头部一级导航
function delHeadTypeNew(params)
{
    return Axios.get("/huixin/delHeadTypeNew", { params: params });
}

//获取侧边栏
function getLateral(params)
{
    return Axios.get("/huixin/getLateral", { params: params });
}

//获取侧边栏详情
function detailsLateral(params)
{
    return Axios.get("/huixin/detailsLateral", { params: params });
}

//删除侧边栏
function delLateral(params)
{
    return Axios.get("/huixin/delLateral", { params: params });
}

//添加或修改侧边栏
function addLateral(params)
{
    return Axios.get("/huixin/addLateral", { params: params });
}

//获取介绍页主内容
function getIntroduction(params)
{
    return Axios.get("/huixin/getIntroduction", { params: params });
}

//获取介绍页主内容详情
function detailsIntroduction(params)
{
    return Axios.get("/huixin/detailsIntroduction", { params: params });
}

//删除介绍页主内容
function delIntroduction(params)
{
    return Axios.get("/huixin/delIntroduction", { params: params });
}

//添加介绍页主内容
function addIntroduction(params)
{
    return Axios.post("/huixin/addIntroduction", params);
}
function updateCodeContent(params)
{
    return Axios.post("/huixin/updateCodeContent", params );
}



//获取位置信息
function getMap(params)
{
    return Axios.get("/huixin/getMap", { params: params });
}

//获取位置信息详情
function detailsMap(params)
{
    return Axios.get("/huixin/detailsMap", { params: params });
}

//删除位置信息
function delMap(params)
{
    return Axios.get("/huixin/delMap", { params: params });
}

//添加或修改位置信息
function addMap(params)
{
    return Axios.get("/huixin/addMap", { params: params });
}



//获取公司基本信息
function getCompanyBase(params)
{
    return Axios.get("/huixin/getCompanyBase", { params: params });
}

//修改公司基本信息
function updateCompanyBase(params)
{
    return Axios.get("/huixin/updateCompanyBase", { params: params });
}


//////////////////////公司介绍（荣誉之路）///////////////////////////////
function getCompanyTime(params)
{
    return Axios.get("/huixin/getCompanyTime", { params: params });
}

function addCompanyTime(params)
{
    return Axios.get("/huixin/addCompanyTime", { params: params });
}

function delCompanyTime(params)
{
    return Axios.get("/huixin/delCompanyTime", { params: params });
}

//////////////////////公司介绍（资质证书）///////////////////////////////
function getCompanyCert(params)
{
    return Axios.get("/huixin/getCompanyCert", { params: params });
}

function addCompanyCert(params)
{
    return Axios.get("/huixin/addCompanyCert", { params: params });
}

function delCompanyCert(params)
{
    return Axios.get("/huixin/delCompanyCert", { params: params });
}

//////////////////////产品介绍页（产品优势管理）///////////////////////////////
function getIntroductionAdvantage(params)
{
    return Axios.get("/huixin/getIntroductionAdvantage", { params: params });
}

function addIntroductionAdvantage(params)
{
    return Axios.get("/huixin/addIntroductionAdvantage", { params: params });
}

function detailsIntroductionAdvantage(params)
{
    return Axios.get("/huixin/detailsIntroductionAdvantage", { params: params });
}

function delIntroductionAdvantage(params)
{
    return Axios.get("/huixin/delIntroductionAdvantage", { params: params });
}

//////////////////////产品介绍页（应用场景管理）///////////////////////////////
function getIntroductionScenes(params)
{
    return Axios.get("/huixin/getIntroductionScene", { params: params });
}

function addIntroductionScenes(params)
{
    return Axios.get("/huixin/addIntroductionScene", { params: params });
}

function detailsIntroductionScenes(params)
{
    return Axios.get("/huixin/detailsIntroductionScene", { params: params });
}

function delIntroductionScenes(params)
{
    return Axios.get("/huixin/delIntroductionScene", { params: params });
}

//////////////////////产品介绍页（客户之声）///////////////////////////////
function getIntroductionComment(params)
{
    return Axios.get("/huixin/getIntroductionComment", { params: params });
}

function addIntroductionComment(params)
{
    return Axios.get("/huixin/addIntroductionComment", { params: params });
}

function detailsIntroductionComment(params)
{
    return Axios.get("/huixin/detailsIntroductionComment", { params: params });
}

function delIntroductionComment(params)
{
    return Axios.get("/huixin/delIntroductionComment", { params: params });
}

//////////////////////产品介绍页（客户之声）///////////////////////////////
function getIntroductionCompare(params)
{
    return Axios.get("/huixin/getIntroductionCompare", { params: params });
}

function addIntroductionCompare(params)
{
    return Axios.get("/huixin/addIntroductionCompare", { params: params });
}

function detailsIntroductionCompare(params)
{
    return Axios.get("/huixin/detailsIntroductionCompare", { params: params });
}

function delIntroductionCompare(params)
{
    return Axios.get("/huixin/delIntroductionCompare", { params: params });
}

//////////////////////产品介绍页（快速入门）///////////////////////////////
function getIntroductionProcess(params)
{
    return Axios.get("/huixin/getIntroductionProcess", { params: params });
}

function addIntroductionProcess(params)
{
    return Axios.get("/huixin/addIntroductionProcess", { params: params });
}

function detailsIntroductionProcess(params)
{
    return Axios.get("/huixin/detailsIntroductionProcess", { params: params });
}

function delIntroductionProcess(params)
{
    return Axios.get("/huixin/delIntroductionProcess", { params: params });
}

//////////////////////产品功能页（一级）///////////////////////////////
function getIntroductionFunctionBlock(params)
{
    return Axios.get("/huixin/getIntroductionFunctionBlock", { params: params });
}

function addIntroductionFunctionBlock(params)
{
    return Axios.get("/huixin/addIntroductionFunctionBlock", { params: params });
}

function detailsIntroductionFunctionBlock(params)
{
    return Axios.get("/huixin/detailsIntroductionFunctionBlock", { params: params });
}

function delIntroductionFunctionBlock(params)
{
    return Axios.get("/huixin/delIntroductionFunctionBlock", { params: params });
}


//////////////////////产品功能页（二级）///////////////////////////////
function getIntroductionFunctionItem(params)
{
    return Axios.get("/huixin/getIntroductionFunctionItem", { params: params });
}

function addIntroductionFunctionItem(params)
{
    return Axios.get("/huixin/addIntroductionFunctionItem", { params: params });
}

function detailsIntroductionFunctionItem(params)
{
    return Axios.get("/huixin/detailsIntroductionFunctionItem", { params: params });
}

function delIntroductionFunctionItem(params)
{
    return Axios.get("/huixin/delIntroductionFunctionItem", { params: params });
}

//////////////////////产品对比///////////////////////////////
function getIntroductionCompare(params)
{
    return Axios.get("/huixin/getIntroductionCompare", { params: params });
}

function addIntroductionCompare(params)
{
    return Axios.get("/huixin/addIntroductionCompare", { params: params });
}

function detailsIntroductionCompare(params)
{
    return Axios.get("/huixin/detailsIntroductionCompare", { params: params });
}

function delIntroductionCompare(params)
{
    return Axios.get("/huixin/delIntroductionCompare", { params: params });
}

//////////////////////会员中心等级///////////////////////////////
function getVipLevel(params)
{
    return Axios.get("/huixin/getVipLevel", { params: params });
}

function addVipLevel(params)
{
    return Axios.get("/huixin/addVipLevel", { params: params });
}

function detailsVipLevel(params)
{
    return Axios.get("/huixin/detailsVipLevel", { params: params });
}

function delVipLevel(params)
{
    return Axios.get("/huixin/delVipLevel", { params: params });
}

////////////////////列表排序///////////////////////
function updateSortOrderBanner(params)
{
    return Axios.post("/huixin/updateSortOrderBanner", params);
}

function updateSortOrderBlockSort(params)
{
    return Axios.post("/huixin/blockSort", params);
}

function updateSortOrderShopSort(params)
{
    return Axios.post("/huixin/shopSort", params);
}

function updateSortOrderHeadSoft(params)
{
    return Axios.post("/huixin/headSoft", params);
}

function updateSortOrderFriendSoft(params)
{
    return Axios.post("/huixin/friendSoft", params);
}

function updateSortOrderLateralSoft(params)
{
    return Axios.post("/huixin/lateralSoft", params);
}
function updateSortOrderHeadTypeSoft(params)
{
    return Axios.post("/huixin/headTypeSoft", params);
}
function updateSortOrderHeadClassSoft(params)
{
    return Axios.post("/huixin/headClassSoft", params);
}
function updateSortOrderShopTypeSoft(params)
{
    return Axios.post("/huixin/shopTypeSoft", params);
}

function getStatisticsList(params)
{
    return Axios.get("/huixin/getStatisticsList", { params: params });
}

function getStatisticsSet()
{
    return Axios.get("/huixin/getStatisticsSet");
}

function updateStatisticsSet(params)
{
    return Axios.post("/huixin/updateStatisticsSet", params);
}

function uaAnalysis(params)
{
    return Axios.get("/huixin/uaAnalysis", { params: params });
}

function getQuota(params) 
{
    return Axios.get("/huixin/getQuota");
}

/*
 * 开放
 */
function getGroupOtherParam(params)
{
    return Axios.get("/huixin/web/group", { params: params });
}

function updateGroupOtherParam(params)
{
    return Axios.get("/huixin/web/updateGroup", { params: params });
}

function getGlobalCode(params)
{
    return Axios.get("/huixin/getGlobalCode", { params: params });
}

function updateGlobalCode(params)
{
    return Axios.post("/huixin/updateGlobalCode", params)
}

function getCloudAppList(params)
{
    return Axios.get("/huixin/getCloudAppList", { params: params })
}

function detailsCloudApp(params)
{
    return Axios.get("/huixin/detailsCloudApp", { params: params })
}

function addCloudApp(params)
{
    return Axios.get("/huixin/addCloudApp", { params: params })
}

function delCloudApp(params)
{
    return Axios.get("/huixin/delCloudApp", { params: params })
}


function indexSetTheme(params)
{
    return Axios.get("/huixin/indexSetTheme", { params: params })
}

function saveSetTheme(params)
{
    return Axios.get("/huixin/saveSetTheme", { params: params })
}
