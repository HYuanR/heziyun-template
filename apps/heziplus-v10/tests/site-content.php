<?php
use addon\idcsmart_huixinyun\logic\SiteContent;
require ($argv[1] ?? __DIR__.'/../outputs/page-control-20261219/网站内容更新/idcsmart_huixinyun').'/logic/SiteContent.php';
function check($ok,$text) { if (!$ok) throw new Exception($text); }
$schema = SiteContent::schema();
foreach ($schema as $section) {
    check(count($section['fields'])>0, $section['key']);
    $names = array_column($section['fields'],'key');
    check(count(array_unique($names))===count($names), 'duplicate '.$section['key']);
}
$fields = $schema['contacts']['fields'];
$contacts=['items'=>[
    ['id'=>'c1','kind'=>'phone','title'=>'热线','value'=>'123456','password'=>'must not persist'],
    ['id'=>'c2','kind'=>'qr','title'=>'服务群','image'=>'/pic.webp','enabled'=>false],
    ['id'=>'c3','kind'=>'wechat','title'=>'售前','image'=>'/wechat.png','endAt'=>'2026-12-20T00:00']
]];
$clean=SiteContent::validate($fields,$contacts);
check(!isset($clean['items'][0]['password']), 'unknown field');
$rows=['contacts'=>$clean,'authLogin'=>['headline'=>'auth'],'company'=>['tips'=>'web']];
$time=(new DateTimeImmutable('2026-12-19 23:59:00',new DateTimeZone('Asia/Shanghai')))->getTimestamp();
$feed=SiteContent::snapshot($rows,'web',$time);
check($feed['refreshAfter']===60 && count($feed['data']->contacts['items'])===2 && !isset($feed['data']->authLogin),'visibility and scheduling');
$feed=SiteContent::snapshot($rows,'auth',$time+60);
check(count($feed['data']->contacts['items'])===1 && !isset($feed['data']->company),'auth exposure');
foreach (['javascript:alert(1)','//other.test/abc','/\\other.test','data:text/html,abc'] as $url){
   $invalid=$contacts;$invalid['items'][0]['url']=$url;
   try { SiteContent::validate($fields,$invalid); throw new Exception('unsafe URL'); } catch (InvalidArgumentException $e) {}
}
check(SiteContent::language('zh-HK')==='zh-tw','traditional');
$assigned = [
    'contacts'=>['revision'=>2, 'content'=>(object)$clean],
    'footerContacts'=>['revision'=>5, 'content'=>(object)['placements'=>[['id'=>'p','contact'=>'c1']]]],
    'company'=>['revision'=>9, 'content'=>(object)['title'=>'another form']]
];
$view=SiteContent::editor('footerContacts',$schema,$assigned);
check(isset($view['records']->contacts['content']['items'][0]['title']) && !isset($view['records']->company),'only related options');
check(!isset($view['records']->contacts['content']['items'][1]['image']), 'option omits media');
$view=SiteContent::editor('contacts',$schema,$assigned);
check(count($view['usages']->c1)===1 && !isset($view['records']->footerContacts), 'inbound usage without other forms');
check($view['locations']->c1===['页脚（未开启）'], 'do not present an inactive footer as displayed');
$assigned['contactGroups']=['content'=>(object)['items'=>[['id'=>'g1','enabled'=>true,'members'=>['c1']]]]];
$assigned['siteSidebar']=['content'=>(object)['custom'=>true,'items'=>[
    ['kind'=>'group','group'=>'g1','enabled'=>true,'device'=>'mobile'],
    ['kind'=>'contacts','members'=>['c2'],'enabled'=>false]
]]];
$preview=SiteContent::editor('contacts',$schema,$assigned);
check(in_array('侧边浮窗 · 客服组（仅手机）',$preview['locations']->c1,true), 'indirect group placement');
check($preview['locations']->c2===['侧边浮窗（已关闭）'], 'disabled sidebar assignment');
check(SiteContent::editor('contactGroups',$schema,$assigned)['locations']->g1===['侧边浮窗（仅手机）'], 'group placement');
check(SiteContent::editor('siteSidebar',$schema,$assigned)['records']->contacts['content']['items'][1]['issue']==='已停用','disabled contact caution');
$hero=SiteContent::validate($schema['hero']['fields'], ['bannerRules'=>[
    ['id'=>'17','hidden'=>true,'button'=>'private'],
    ['id'=>'19','endAt'=>'2026-12-20T00:00','button'=>'active']
]]);
$scheduled=SiteContent::snapshot(['hero'=>$hero],'web',$time);
check($scheduled['refreshAfter']===60 && $scheduled['data']->hero['bannerRules'][0]===['id'=>'17','hidden'=>true] && $scheduled['data']->hero['bannerRules'][1]['button']==='active','original row controls');
$expired=SiteContent::snapshot(['hero'=>$hero],'web',$time+60);
check($expired['data']->hero['bannerRules'][1]===['id'=>'19','hidden'=>true], 'expired row stays hidden');
echo 'PASS '.count($schema).' sections, validation, enabled, expiry, exposure and languages'.PHP_EOL;
