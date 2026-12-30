<?php
require_once __DIR__ . '/SeoContent.php';
require_once __DIR__ . '/Seo.php';
require_once __DIR__ . '/Maintenance.php';
require_once __DIR__ . '/ThemePayload.php';
require_once __DIR__ . '/router.php';

use template\HeziPlus\controller\Maintenance;
use template\HeziPlus\controller\Seo;
use template\HeziPlus\controller\controller\DivController;
use template\HeziPlus\controller\controller\OtherController;

app()->middleware->add(\Closure::fromCallable([Maintenance::class, 'handle']));
app()->middleware->add(\Closure::fromCallable([Seo::class, 'articleStatus']));

add_hook('web_data_custom', function($param){

    $DivController = new DivController();
    $OtherController = new OtherController();
    
    //
    $data['footer'] = $DivController->footer()->toArray();
    $data['friend'] = $DivController->friend();
    $data['banner'] = $OtherController->getBanner();
    $data['headTypeNew'] = $OtherController->getHeadTypeNew();
    $data['headType'] = $OtherController->getHeadType();
    $data['block'] = $OtherController->getBlock();
    $data['shopType'] = $OtherController->getShopType();
    $data['shop'] = $OtherController->getShop();
    $data['lateral'] = $OtherController->getLateral();
    $data['map'] = $OtherController->getMap();
    $data['head'] = $OtherController->getHead();
    $data['cooperate'] = $OtherController->getCooperate();
    $data['domain'] = request()->domain();
    $data['indexTheme'] = $DivController->getIndexTheme();
    $data['cloudapp'] = $OtherController->getCloudApp();
    $data['globalcode'] = $OtherController->getGlobalCode();
    $seoList = $DivController->seo();

    $data['title'] = '';
    $data['keywords'] = '';
    $data['description'] = '';
    
    // Leave the native catalog, checkout, and member pages reachable in either portal mode.
    $nativeTemplates = ['clientarea', 'goodsList', 'goods', 'shoppingCar', 'settlement', 'goods_iframe', 'index_iframe'];
    if ($param['tpl_name'] === 'clientarea') {
        $data['guest_pages_json'] = class_exists(\app\common\logic\ClientareaGuestPageLogic::class)
            ? (new \app\common\logic\ClientareaGuestPageLogic())->templateJson() : '[]';
    }
    $portalMode = (int) ($data['footer']['is_client'] ?? 0);
    if (!in_array($param['tpl_name'], $nativeTemplates, true) && in_array($portalMode, [1, 2], true)) {
        header('Location: ' . ($portalMode === 1 ? '/goodsList.html' : '/clientarea.html?view=home'));
        exit;
    }

    foreach ($seoList as $value) {
        if($value['page'] == $param['tpl_name']){
            $data['title'] = $value['title'];
            $data['keywords'] = $value['keyword'];
            $data['description'] = $value['describes'];
        }
    }

    try {
        $data = Seo::prepare($data, $param['tpl_name'], $param['url'] ?? request()->url(true));
    } catch (\Throwable $error) {
        // Preserve the existing page and its client-side requests if SEO data is unavailable.
    }

    return ['data' => $data];
});
