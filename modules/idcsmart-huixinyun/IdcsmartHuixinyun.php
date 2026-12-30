<?php
namespace addon\idcsmart_huixinyun;

use app\common\lib\Plugin;
use think\facade\Db;
/*
 * 汇鑫云模板控制器
 * @author 汇鑫云
 * @time 2025-02-09
 */
class IdcsmartHuixinyun extends Plugin
{
    # 插件基本信息
    public $info = array(
        'name' => 'IdcsmartHuixinyun',
        'title' => '盒子云模板控制器',
        'description' => '控制盒子云模板',
        'author' => '盒子云',  //开发者
        'version' => '1.1.0', // 版本号
    );

    # 插件安装
    public function install()
    {
        $sql_array = file_get_contents(app()->getRootPath() . 'public/plugins/addon/idcsmart_huixinyun/divcloud.sql');
        $sql = explode(';', $sql_array);
        foreach ($sql as $v){
            if (empty($v) || $v == '') {
                continue;
            }
            Db::execute($v);
        }
        # 安装成功返回true，失败false
        return true;
    }
    # 插件卸载
    public function uninstall()
    {
        $tables = [
    'idcsmart_addon_idcsmart_huixinyun_banner',
    'idcsmart_addon_idcsmart_huixinyun_block',
    'idcsmart_addon_idcsmart_huixinyun_check',
    'idcsmart_addon_idcsmart_huixinyun_cloudapp',
    'idcsmart_addon_idcsmart_huixinyun_company_base',
    'idcsmart_addon_idcsmart_huixinyun_company_cert',
    'idcsmart_addon_idcsmart_huixinyun_company_time',
    'idcsmart_addon_idcsmart_huixinyun_cooperate',
    'idcsmart_addon_idcsmart_huixinyun_friendship',
    'idcsmart_addon_idcsmart_huixinyun_global_code',
    'idcsmart_addon_idcsmart_huixinyun_group',
    'idcsmart_addon_idcsmart_huixinyun_head',
    'idcsmart_addon_idcsmart_huixinyun_head_type',
    'idcsmart_addon_idcsmart_huixinyun_head_type_new',
    'idcsmart_addon_idcsmart_huixinyun_introduction',
    'idcsmart_addon_idcsmart_huixinyun_introduction_advantage',
    'idcsmart_addon_idcsmart_huixinyun_introduction_comment',
    'idcsmart_addon_idcsmart_huixinyun_introduction_compare',
    'idcsmart_addon_idcsmart_huixinyun_introduction_function_block',
    'idcsmart_addon_idcsmart_huixinyun_introduction_function_item',
    'idcsmart_addon_idcsmart_huixinyun_introduction_process',
    'idcsmart_addon_idcsmart_huixinyun_introduction_scene',
    'idcsmart_addon_idcsmart_huixinyun_lateral',
    'idcsmart_addon_idcsmart_huixinyun_map',
    'idcsmart_addon_idcsmart_huixinyun_my',
    'idcsmart_addon_idcsmart_huixinyun_news',
    'idcsmart_addon_idcsmart_huixinyun_news_label',
    'idcsmart_addon_idcsmart_huixinyun_news_type',
    'idcsmart_addon_idcsmart_huixinyun_seo',
    'idcsmart_addon_idcsmart_huixinyun_shop',
    'idcsmart_addon_idcsmart_huixinyun_shop_type',
    'idcsmart_addon_idcsmart_huixinyun_site_content',
    'idcsmart_addon_idcsmart_huixinyun_statistics_set',
    'idcsmart_addon_idcsmart_huixinyun_theme',
    'idcsmart_addon_idcsmart_huixinyun_version',
    'idcsmart_addon_idcsmart_huixinyun_vip_level',
];
        
        foreach ($tables as $table) {
            try {
                // 检查表是否存在
                $checkSql = "SHOW TABLES LIKE '{$table}'";
                $result = Db::query($checkSql);
                
                if (!empty($result)) {
                    Db::execute("DROP TABLE `{$table}`");
                }
            } catch (\Exception $e) {
                // 忽略错误，继续执行
                continue;
            }
        }
        
        return true;
    }
    
    public function webSeoCustom($params)
    {
        //
    }
}
