<?php
namespace addon\idcsmart_huixinyun\controller;

use think\facade\Request;
use think\response\Json;
use think\facade\Filesystem;

class UploadController
{
    /**
     * 文件上传处理
     * @return Json
     */
    public function upload()
    {
        // 获取上传文件
        $file = Request::file('file');
        $param = Request::param();
        if (!$file) {
            return json([
                'code' => 400,
                'message' => '请选择要上传的文件'
            ]);
            
        }
        if(empty($param['url'])){
            $param['url'] = 'uploads';
        }
    
        // 获取文件真实信息
        $fileInfo = [
            'name' => $file->getOriginalName(),
            'size' => $file->getSize(),
            'tmp_name' => $file->getPathname(),
            'type' => $file->getMime(),
        ];
    
        // 第二层：PHP原生验证
        $allowedExtensions = [
            'jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx', 'zip',
            'mp4', 'webm', 'ogv', 'avi', 'mov', 'mkv', 'flv', 'm4v', '3gp', '3g2',
            'svg', 'webp', 'xdb'
        ];
        
        $allowedMimeTypes = [
            'image/jpeg',
            'image/png',
            'image/jpg',
            'image/gif',
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/zip',
            
            'video/mp4',
            'video/webm',
            'video/ogg',
            'video/x-msvideo',
            'video/quicktime',
            'video/x-matroska',
            'video/x-flv',
            'video/x-m4v',
            'video/3gpp',
            'video/3gpp2',
            'image/svg+xml' // 添加 SVG 的 MIME 类型
        ];
        
        $extension = strtolower(pathinfo($fileInfo['name'], PATHINFO_EXTENSION));
        if (!in_array($extension, $allowedExtensions)) {
            return json([
                'code' => 400,
                'message' => '不允许的文件扩展名'
            ]);
        }
        
        // if (!in_array($fileInfo['type'], $allowedMimeTypes)) {
        //     return json([
        //         'code' => 400,
        //         'message' => '不允许的文件类型'
        //     ]);
        // }
        
    
        // 保存文件（使用随机文件名）
        try {
            $saveName = \think\facade\Filesystem::disk('public')
                ->putFileAs(
                    $param['url'],
                    $file,
                    uniqid().'.'.$extension
                );
    
            return json([
                'code' => 200, 
                'message' => '操作成功', 
                'data' => [
                    'url' => '/storage/'.$saveName,
                    'path' => $saveName,
                    'original_name' => $fileInfo['name'],
                    'size' => $fileInfo['size'],
                    'type' => $fileInfo['type']
                ]
            ]);
    
        } catch (\Exception $e) {
            return json([
                'code' => 400,
                'message' => '文件保存失败: '.$e->getMessage()
            ]);
        }
    }
}