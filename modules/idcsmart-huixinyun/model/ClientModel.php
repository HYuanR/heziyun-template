<?php
namespace addon\idcsmart_huixinyun\model;

use think\db\Query;
use think\facade\Cache;
use think\Model;

class ClientModel extends Model
{
    protected $name = 'client';

    // 设置字段信息
    protected $schema = [
        'id'              => 'int',
        'username'        => 'string',
        'status'          => 'int',
        'email'           => 'string',
        'phone_code'      => 'int',
        'phone'           => 'string',
        'password'        => 'string',
        'credit'          => 'float',
        'company'         => 'string',
        'address'         => 'string',
        'language'        => 'string',
        'notes'           => 'string',
        'client_notes'    => 'string',
        'last_login_time' => 'int',
        'last_login_ip'   => 'string',
        'last_action_time'=> 'int',
        'create_time'     => 'int',
        'update_time'     => 'int',
        'operate_password'=> 'string',
        'notice_open'     => 'int',
        'notice_method'   => 'string',
        'country_id'      => 'int',
        'receive_sms'     => 'int',
        'receive_email'   => 'int',
    ];

    public function login($param)
    {
        // 检查用户名和密码是否传入
        if (empty($param['username']) || empty($param['password'])) {
            return ['status' => 0, 'message' => '用户名和密码不能为空'];
        }

        // 查找用户
        $user = $this->where('username', $param['username'])->find();

        if (!$user) {
            return ['status' => 0, 'message' => '用户名不存在'];
        }

        $password = '###' . md5(md5(AUTHCODE . $param['password']));

        if ($user->password !== $password) {
            return ['status' => 0, 'message' => '密码错误'];
        }

        $info = [
            'id' => $user->id,
            'name' => $user->username,
            'remember_password' => 0
        ];

        $jwt = create_jwt($info, 3600 * 24);

        return ['status' => 1, 'message' => '登录成功', 'data' => $jwt];
    }

}