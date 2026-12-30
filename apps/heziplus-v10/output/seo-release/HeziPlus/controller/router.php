<?php
use think\facade\Route;

Route::group(DIR_ADMIN . '/v1',function (){
    Route::get('/huixin/web/group', 'template\HeziPlus\controller\controller\OtherController@group');
    Route::get('/huixin/web/updateGroup', 'template\HeziPlus\controller\controller\OtherController@updateGroup');
})->middleware(\app\http\middleware\CheckAdmin::class);

Route::get('robots$', '\template\HeziPlus\controller\Seo@robotsResponse')->ext('txt');
Route::get('sitemap$', '\template\HeziPlus\controller\Seo@sitemapResponse')->ext('xml');
