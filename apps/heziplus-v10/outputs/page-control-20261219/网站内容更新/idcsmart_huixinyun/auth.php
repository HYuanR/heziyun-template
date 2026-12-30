<?php
/*
 *  定义权限
 */
return [ 
    [
        'title' => '盒子云模板控制器',
        'url' => '',
        'description' => '盒子云模板控制器',
        'child' => [
            [
                'title' => '官网栏目与认证页管理',
                'url' => 'site_content_new',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\SiteContentController::index',
                    'addon\idcsmart_huixinyun\controller\SiteContentController::update',
                ],
                'description' => '管理官网公开栏目、联系资料和登录注册页展示',
            ],
            [
                'title' => '插件首页',   
                'url' => 'index',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getAuthCode',
                    'addon\idcsmart_huixinyun\controller\HuixinController::updateAuth',
                ],
                'description' => '插件首页',
            ],
            [
                'title' => '轮播图管理',
                'url' => 'banner',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getBannerList',
                    'addon\idcsmart_huixinyun\controller\HuixinController::getBannerSamples',
                    'addon\idcsmart_huixinyun\controller\HuixinController::addBanner',
                    'addon\idcsmart_huixinyun\controller\HuixinController::detailsBanner',
                    'addon\idcsmart_huixinyun\controller\HuixinController::delBanner',
                ],
                'description' => '轮播图管理',
            ],
            [
                'title' => '快捷方块管理',   
                'url' => 'block',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getBlockList',
                    'addon\idcsmart_huixinyun\controller\HuixinController::addBlock',
                    'addon\idcsmart_huixinyun\controller\HuixinController::detailsBlock',
                    'addon\idcsmart_huixinyun\controller\HuixinController::delBlock',
                ],
                'description' => '快捷方块管理',
            ],
            [
                'title' => '推荐商品管理',
                'url' => 'shop',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getShopTypeList',
                    'addon\idcsmart_huixinyun\controller\HuixinController::addShopType',
                    'addon\idcsmart_huixinyun\controller\HuixinController::detailsShopType',
                    'addon\idcsmart_huixinyun\controller\HuixinController::delShopType',
                    'addon\idcsmart_huixinyun\controller\HuixinController::getShopList',
                    'addon\idcsmart_huixinyun\controller\HuixinController::addShop',
                    'addon\idcsmart_huixinyun\controller\HuixinController::detailsShop',
                    'addon\idcsmart_huixinyun\controller\HuixinController::delShop',
                ],
                'description' => '推荐商品管理',
            ],
            [
                'title' => '全局管理',
                'url' => 'group',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getGroup',
                    'addon\idcsmart_huixinyun\controller\HuixinController::updateGroup',
                ],
                'description' => '全局管理',
            ],
            [
                'title' => 'SEO管理',
                'url' => 'seo',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getSeo',
                    'addon\idcsmart_huixinyun\controller\HuixinController::addSeo',
                    'addon\idcsmart_huixinyun\controller\HuixinController::delSeo',
                    'addon\idcsmart_huixinyun\controller\HuixinController::detailsSeo',
                ],
                'description' => 'SEO管理',
            ],
            [
                'title' => '头部管理',
                'url' => 'head',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getHeadTypeList',
                    'addon\idcsmart_huixinyun\controller\HuixinController::addHeadType',
                    'addon\idcsmart_huixinyun\controller\HuixinController::detailsHeadType',
                    'addon\idcsmart_huixinyun\controller\HuixinController::delHeadType',
                    'addon\idcsmart_huixinyun\controller\HuixinController::getHeadList',
                    'addon\idcsmart_huixinyun\controller\HuixinController::addHead',
                    'addon\idcsmart_huixinyun\controller\HuixinController::detailsHead',
                    'addon\idcsmart_huixinyun\controller\HuixinController::delHead',
                ],
                'description' => '头部管理',
            ],
            [
                'title' => '关于我们管理',
                'url' => 'my',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getMy',
                    'addon\idcsmart_huixinyun\controller\HuixinController::updateMy'
                ],
                'description' => '关于我们管理',
            ],
            [
                'title' => '友情链接管理',
                'url' => 'friend',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getFriend',
                    'addon\idcsmart_huixinyun\controller\HuixinController::addFriend',
                    'addon\idcsmart_huixinyun\controller\HuixinController::delFriend',
                    'addon\idcsmart_huixinyun\controller\HuixinController::detailsFriend'
                ],
                'description' => '友情链接管理',
            ],
            [
                'title' => '合作伙伴管理',
                'url' => 'cooperate',
                'auth_rule' => [
                    'addon\idcsmart_huixinyun\controller\HuixinController::getCooperate',
                    'addon\idcsmart_huixinyun\controller\HuixinController::addCooperate',
                    'addon\idcsmart_huixinyun\controller\HuixinController::delCooperate',
                    'addon\idcsmart_huixinyun\controller\HuixinController::detailsCooperate'
                ],
                'description' => '合作伙伴管理',
            ],
        ]
    ]
];
