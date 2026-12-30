<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;
use think\facade\Db;

class HuixinBanner extends Model
{
    protected $name = 'addon_idcsmart_huixinyun_banner';

    // 设置字段信息
    protected $schema = [
        'id'       => 'int',
        'img'      => 'string',
        'title'    => 'string',
        'small'    => 'string',
        'details'  => 'string',
        'url'      => 'string',
        'time'     => 'string',
    ];

    public function getBannerList($param)
    {
        $param['title'] = $param['title'] ?? '';
        $param['limit'] = $param['limit'] ?? 5;
        $param['page'] = $param['page'] ?? 1;
        $param['orderby'] = $param['orderby'] ?? 'id';
        $param['sort'] = $param['sort'] ?? 'desc';
        $count = $this->alias('aih')
            ->field('aih.id')
            ->where(function ($query) use($param) {
                if (!empty($param['name'])) {
                    $query->where('aih.title', 'like', "%{$param['title']}%");
                }
            })
            ->count();

        $list = $this->alias('aih')
            ->field('aih.id,aih.img,aih.title,aih.small,aih.details,aih.url,aih.time')
            ->limit($param['limit'])
            ->page($param['page'])
            ->order($param['orderby'], $param['sort'])
            ->select()
            ->toArray();



        foreach ($list as &$item) {
            $item = $this->hydrateBannerSampleFields($item);
            $item['time'] = date('Y-m-d H:i:s', $item['time']);
        }
        return ['list' => $list, 'count' => $count];
    }

    public function addBanner($param)
    {
        if (empty($param['img'])) {
            return '请上传图片';
        }

        $isBase64 = preg_match('/^data:image\/(\w+);base64,/', $param['img']);

        if ($isBase64) {
            $huixin_img = '/upload/' . $this->base64_decode_image($param['img'], 'upload/');
        } else {
            $huixin_img = $param['img'];
        }

        try {
            $fieldValues = [
                'title' => $this->normalizeBannerFieldValue(
                    $param['title'] ?? null,
                    'title'
                ),
                'small' => $this->normalizeBannerFieldValue(
                    $param['small'] ?? null,
                    'small'
                ),
                'details' => $this->normalizeBannerFieldValue(
                    $param['details'] ?? null,
                    'details'
                ),
            ];

            if (!empty($param['id'])) {

                $banner = $this->find($param['id']);
                if ($banner) {
                    $banner->title = $fieldValues['title'];
                    $banner->small = $fieldValues['small'];
                    $banner->details = $fieldValues['details'];
                    $banner->url = $param['url'] ?? null;
                    $banner->img = $huixin_img;
                    $banner->save();
                } else {
                    return '找不到指定的Banner';
                }
            } else {
                $this->create([
                    'title' => $fieldValues['title'],
                    'small' => $fieldValues['small'],
                    'details' => $fieldValues['details'],
                    'url' => $param['url'] ?? null,
                    'img' => $huixin_img,
                    'time' => time()
                ]);
            }

            return '操作成功';
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }

    public function delBanner($param)
    {
        try {
            if (empty($param['id'])) {
                return '缺少必要的参数';
            }

            $result = $this->destroy($param['id']);

            if ($result) {
                return '删除成功';
            } else {
                return '删除失败，未找到对应数据';
            }
        } catch (\Exception $e) {
            return $e->getMessage();
        }
    }


    public function detailsBanner($param)
    {
        $banner = $this->alias('aih')
            ->field('aih.id,aih.img,aih.title,aih.small,aih.details,aih.url,aih.time')
            ->where('id',$param['id'])
            ->find();

        if (!$banner) {
            return $banner;
        }

        return $this->hydrateBannerSampleFields($banner->toArray());
    }

    /**
     * 兼容旧数据：将数据库中的样板路径解析为页面可以直接渲染的 HTML/CSS。
     * 新增、修改和排序都会直接存储代码，不再写入样板路径。
     */
    protected function hydrateBannerSampleFields(array $banner)
    {
        foreach (['title', 'small', 'details'] as $field) {
            $value = $banner[$field] ?? '';
            $sample = $this->getBannerSample($value, $field);
            $banner[$field . '_sample_path'] = '';

            if ($sample === null && is_string($value) && $value !== '') {
                $sample = $this->findBannerSampleByContent($value, $field);
            }

            if ($sample !== null) {
                $banner[$field] = $sample['content'];
                $banner[$field . '_sample_path'] = $sample['path'];
            }
        }

        return $banner;
    }

    /**
     * 样板路径只能指向当前插件预设目录中的 demo、demo1...demoN 文件。
     */
    protected function getBannerSample($value, $expectedType)
    {
        $path = trim((string)$value);
        $pattern = '#^(?:/plugins/addon/idcsmart_huixinyun/)?'
            . 'sample/index/banner/(title|small|details)/(demo\d*\.html)$#i';

        if (!preg_match($pattern, $path, $matches)) {
            return null;
        }

        $type = strtolower($matches[1]);
        $fileName = strtolower($matches[2]);

        if ($type !== $expectedType) {
            return null;
        }

        $file = dirname(__DIR__)
            . DIRECTORY_SEPARATOR . 'sample'
            . DIRECTORY_SEPARATOR . 'index'
            . DIRECTORY_SEPARATOR . 'banner'
            . DIRECTORY_SEPARATOR . $type
            . DIRECTORY_SEPARATOR . $fileName;

        if (!is_file($file) || !is_readable($file)) {
            return null;
        }

        $content = file_get_contents($file);

        if ($content === false) {
            return null;
        }

        return [
            'path' => '/plugins/addon/idcsmart_huixinyun/sample/index/banner/'
                . $type . '/' . $fileName,
            'content' => $content,
        ];
    }

    /**
     * 所有轮播图字段都直接保存代码。
     * 若旧版页面仍提交样板路径，则读取白名单目录中的文件内容后保存，
     * 从而在再次保存时自动迁移旧数据。
     */
    protected function normalizeBannerFieldValue($value, $expectedType)
    {
        $value = $value === null ? null : trim((string)$value);

        if (
            is_string($value)
            && (
                strpos($value, 'sample/index/banner/') === 0
                || strpos(
                    $value,
                    '/plugins/addon/idcsmart_huixinyun/sample/index/banner/'
                ) === 0
            )
        ) {
            $sample = $this->getBannerSample($value, $expectedType);

            if ($sample === null) {
                throw new \InvalidArgumentException('轮播图样板路径无效或文件不存在');
            }

            return trim($sample['content']);
        }

        return $value;
    }

    protected function findBannerSampleByContent($value, $type)
    {
        $directory = dirname(__DIR__)
            . DIRECTORY_SEPARATOR . 'sample'
            . DIRECTORY_SEPARATOR . 'index'
            . DIRECTORY_SEPARATOR . 'banner'
            . DIRECTORY_SEPARATOR . $type;
        $files = glob($directory . DIRECTORY_SEPARATOR . 'demo*.html') ?: [];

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

            if (
                $content !== false
                && trim($content) === trim($value)
            ) {
                return [
                    'path' => '/plugins/addon/idcsmart_huixinyun/sample/index/banner/'
                        . $type . '/' . strtolower($fileName),
                    'content' => $content,
                ];
            }
        }

        return null;
    }

    #图片上传
    public function base64_decode_image($base64_image_content, $path)
    {
        if (preg_match('/^(data:\s*image\/(\w+);base64,)/', $base64_image_content, $result)) {
            $type = $result[2];
            $new_file = $path;
            if (!file_exists($new_file)) {
                mkdir($new_file, 0700);
            }
            $image = md5(uniqid()) . time() . ".{$type}";
            $new_file = $new_file . $image;
            if (file_put_contents($new_file, base64_decode(str_replace($result[1], '', $base64_image_content)))) {
                return $image;
            } else {
                return false;
            }
        } else {
            return false;
        }
    }

    public function updateSortOrder($param)
    {
        Db::startTrans();
        try {
            // JSON 转对象
            $newData = array_map(function ($v) {
                if (is_string($v)) {
                    $decoded = json_decode($v, false); // 转成对象
                    return $decoded ?: (object)[];
                } elseif (is_array($v)) {
                    return (object)$v; // 直接转对象
                } elseif (is_object($v)) {
                    return $v;
                }
                return (object)[];
            }, $param['newData']);

            $oldData = array_map(function ($v) {
                if (is_string($v)) {
                    $decoded = json_decode($v, false);
                    return $decoded ?: (object)[];
                } elseif (is_array($v)) {
                    return (object)$v;
                } elseif (is_object($v)) {
                    return $v;
                }
                return (object)[];
            }, $param['oldData']);

            foreach ($oldData as $index => $item) {
                if (is_object($item) && isset($item->id)) {
                    $updateData = [
                        'img' => isset($newData[$index]->img) ? $newData[$index]->img : $item->img,
                        'title' => $this->normalizeBannerFieldValue(
                            isset($newData[$index]->title) ? $newData[$index]->title : $item->title,
                            'title'
                        ),
                        'details' => $this->normalizeBannerFieldValue(
                            isset($newData[$index]->details) ? $newData[$index]->details : $item->details,
                            'details'
                        ),
                        'url' => isset($newData[$index]->url) ? $newData[$index]->url : $item->url,
                        'time' => time(),
                        'small' => $this->normalizeBannerFieldValue(
                            isset($newData[$index]->small) ? $newData[$index]->small : $item->small,
                            'small'
                        ),
                    ];

                    $result = $this->where('id', $item->id)->update($updateData);
                    if ($result === false) {
                        throw new \Exception("更新失败，ID：{$item->id}");
                    }
                }
            }

            Db::commit();
            return json(['status' => 200, 'message' => '更新成功']);
        } catch (\Exception $e) {
            Db::rollback();
            return json(['status' => 400, 'message' => '更新失败：' . $e->getMessage()]);
        }
    }
}
