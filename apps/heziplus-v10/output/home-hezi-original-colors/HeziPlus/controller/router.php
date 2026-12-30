<?php
use think\facade\Route;

Route::group(DIR_ADMIN . '/v1',function (){
    Route::get('/huixin/web/group', 'template\HeziPlus\controller\controller\OtherController@group');
    Route::get('/huixin/web/updateGroup', 'template\HeziPlus\controller\controller\OtherController@updateGroup');
})->middleware(\app\http\middleware\CheckAdmin::class);

Route::get('console/v1/heziplus/account/avatar$', '\template\HeziPlus\controller\AccountAvatar@show')
    ->middleware(\app\http\middleware\CheckHome::class);

Route::get('console/v1/heziplus/productdetail$', '\template\HeziPlus\controller\DefaultProductDetail@show')
    ->middleware(\app\http\middleware\CheckClientCookieJwt::class);

Route::get('robots$', '\template\HeziPlus\controller\Seo@robotsResponse')->ext('txt');
Route::get('sitemap$', '\template\HeziPlus\controller\Seo@sitemapResponse')->ext('xml');
