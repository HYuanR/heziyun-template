<?php
namespace addon\idcsmart_huixinyun\controller;

use addon\idcsmart_huixinyun\logic\SiteContent;
use app\admin\model\AuthRuleModel;
use think\facade\Db;

require_once __DIR__.'/../logic/SiteContent.php';

final class SiteContentController
{
    private function authorized(string $action): bool
    {
        $admin = (int)get_admin_id();
        if ($admin === 1) return true;
        if ($admin < 1) return false;
        return in_array(self::class.'::'.$action, (new AuthRuleModel())->getAdminAuthRule($admin), true);
    }

    private function language(): string
    {
        return SiteContent::language(request()->param('lang', 'zh-cn'));
    }

    private function read(array $schema, bool $admin = false): array
    {
        $data = [];
        $rows = Db::name(SiteContent::TABLE)->where('language',$this->language())->select();
        foreach ($rows as $row) {
            $key = $row['section_key'];
            if (!isset($schema[$key])) continue;
            $source = json_decode($row['body'], true, 32, JSON_THROW_ON_ERROR);
            $data[$key] = $admin
                ? ['content'=>(object)$source, 'revision'=>(int)$row['revision'],'updated'=>(int)$row['updated_at']]
                : $source;
        }
        return $data;
    }

    public function feed()
    {
        try {
            $scope = request()->get('scope') === 'auth' ? 'auth' : 'web';
            $result = SiteContent::snapshot($this->read(SiteContent::schema()), $scope, time());
        } catch (\Throwable $error) {
            $result = ['status'=>503,'data'=>(object)[]];
        }
        return json($result)->header(['Cache-Control'=>'no-store']);
    }

    public function index()
    {
        if (!$this->authorized('index')) return json(['status'=>403,'msg'=>'没有查看官网内容的权限']);
        try {
            $schema = SiteContent::schema();
            $rows = $this->read($schema, true);
            $key = request()->get('section', '');
            if (!is_string($key) || ($key !== '' && !isset($schema[$key]))) {
                return json(['status'=>422,'msg'=>'未找到此页面对应的设置']);
            }
            $view = $key === '' ? ['sections'=>array_values($schema),'records'=>(object)$rows]
                : SiteContent::editor($key, $schema, $rows);
            $view['editable'] = $this->authorized('update');
            return json(['status'=>200,'data'=>$view])->header(['Cache-Control'=>'no-store']);
        } catch (\Throwable $e) {
            return $this->unavailable($e);
        }
    }

    public function update()
    {
        if (!$this->authorized('update') || !$this->authorized('index')) return json(['status'=>403,'msg'=>'没有修改官网内容的权限']);
        try {
            $schema = SiteContent::schema();
            $key = request()->post('section');
            if (!is_string($key) || !isset($schema[$key])) throw new \InvalidArgumentException('栏目不存在，请刷新页面');
            $rev = filter_var(request()->post('revision'), FILTER_VALIDATE_INT);
            if ($rev === false || $rev < 0) throw new \InvalidArgumentException('缺少内容版本，请重新加载');
            $body = request()->post('content');
            if (!is_array($body) || strlen(json_encode($body, JSON_UNESCAPED_UNICODE)) > SiteContent::LIMIT) {
                throw new \InvalidArgumentException('栏目内容无效或超过 512 KB，请减少内容或使用图片上传');
            }
            $clean = SiteContent::validate($schema[$key]['fields'], $body);
            $where = ['section_key'=>$key,'language'=>$this->language()];
            $data = ['body'=>json_encode((object)$clean, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
                'revision'=>$rev+1, 'updated_at'=>time(), 'updated_by'=>get_admin_id()];
            $table = Db::name(SiteContent::TABLE);
            if ($rev === 0) {
                try {
                    $written = $table->insert($where + $data);
                } catch (\Throwable $e) {
                    if (!Db::name(SiteContent::TABLE)->where($where)->count()) throw $e;
                    $written = 0;
                }
            } else {
                $written = $table->where($where + ['revision'=>$rev])->update($data);
            }
            if (!$written) return json(['status'=>409,'msg'=>'此栏目已在其他窗口更新。请保留当前输入，重新加载后核对。']);
            return json(['status'=>200,'msg'=>'保存成功','data'=>['content'=>(object)$clean,'revision'=>$rev+1,'updated'=>$data['updated_at']]]);
        } catch (\InvalidArgumentException $e) {
            return json(['status'=>422,'msg'=>$e->getMessage()]);
        } catch (\Throwable $e) {
            return $this->unavailable($e);
        }
    }

    private function unavailable(\Throwable $e)
    {
        $missing = strpos($e->getMessage(), '1146') !== false;
        return json(['status'=>503,'msg'=>$missing
            ? '尚未安装官网内容表。请确认目标库及表前缀后导入 huixin-site-content.sql。原站点不受影响。'
            : '官网内容读取或写入失败，请核对插件文件及数据库状态。未覆盖其他栏目。']);
    }
}
