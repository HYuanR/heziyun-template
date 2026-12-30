<?php

namespace template\HeziPlus\controller\controller;

use template\HeziPlus\controller\model\WebInfoModel;
use template\HeziPlus\controller\model\CloudAppModel;
use template\HeziPlus\controller\model\BannerModel;
use template\HeziPlus\controller\model\HeadTypeNewModel;
use template\HeziPlus\controller\model\HeadTypeModel;
use template\HeziPlus\controller\model\BlockModel;
use template\HeziPlus\controller\model\ShopTypeModel;
use template\HeziPlus\controller\model\ShopModel;
use template\HeziPlus\controller\model\LateralModel;
use template\HeziPlus\controller\model\MapModel;
use template\HeziPlus\controller\model\CooperateModel;
use template\HeziPlus\controller\model\HeadModel;
use template\HeziPlus\controller\model\GlobalCodeModel;
use template\HeziPlus\controller\model\CheckModel;
use think\facade\Request;
class OtherController
{
    public function __construct()
    {
        $this->CheckModel = new CheckModel();
    }
    public function group()
    {
        $tmp_3 = 8001;
        if ($this->getAuth() !== true) {
            $tmp_3 = 100;
        }
        $tmp_1 = 117;
        if ($tmp_3 == 100) {
            return $this->getAuth();
        } else {
            $WebInfoModel = new WebInfoModel();
            $data = $this->success($data);
            return $this->success($data);
        }
    }
    public function updateGroup()
    {
        $param = Request::param();
        $WebInfoModel = new WebInfoModel();
        $data = $this->success($data);
        return $this->success($data);
    }
    public function getCloudApp()
    {
        $tmp_8 = 747;
        if ($this->getAuth() !== true) {
            $tmp_8 = 30;
        }
        $tmp_1 = 126;
        if ($tmp_8 == 30) {
            return $this->getAuth();
        } else {
            $param = Request::param();
            $CloudAppModel = new CloudAppModel();
            $data = $CloudAppModel->getCloudApp($param);
            return $data;
        }
    }
    public function getBanner()
    {
        $tmp_9 = 8008;
        if ($this->getAuth() !== true) {
            $tmp_9 = 400;
        }
        $tmp_1 = 304;
        if ($tmp_9 == 400) {
            return $this->getAuth();
        } else {
            $param = Request::param();
            $BannerModel = new BannerModel();
            $data = $BannerModel->getBanner($param);
            return $data;
        }
    }
    public function getHeadTypeNew()
    {
        $param = Request::param();
        $HeadTypeNewModel = new HeadTypeNewModel();
        $data = $HeadTypeNewModel->getHeadTypeNew($param);
        return $data;
    }
    public function getHeadType()
    {
        $param = Request::param();
        $HeadTypeModel = new HeadTypeModel();
        $data = $HeadTypeModel->getHeadType($param);
        return $data;
    }
    public function getBlock()
    {
        $tmp_10 = 8001;
        if ($this->getAuth() !== true) {
            $tmp_10 = 63;
        }
        $tmp_1 = 114;
        if ($tmp_10 == 63) {
            return $this->getAuth();
        } else {
            $param = Request::param();
            $BlockModel = new BlockModel();
            $data = $BlockModel->getBlock($param);
            return $data;
        }
    }
    public function getShopType()
    {
        $param = Request::param();
        $ShopTypeModel = new ShopTypeModel();
        $data = $ShopTypeModel->getShopType($param);
        return $data;
    }
    public function getShop()
    {
        $param = Request::param();
        $ShopModel = new ShopModel();
        $data = $ShopModel->getShop($param);
        return $data;
    }
    public function getLateral()
    {
        $tmp_11 = 5834;
        if ($this->getAuth() !== true) {
            $tmp_11 = 306;
        }
        $tmp_1 = 195;
        if ($tmp_11 == 306) {
            return $this->getAuth();
        } else {
            $param = Request::param();
            $LateralModel = new LateralModel();
            $data = $LateralModel->getLateral($param);
            return $data;
        }
    }
    public function getMap()
    {
        $tmp_12 = 8014;
        if ($this->getAuth() !== true) {
            $tmp_12 = 221;
        }
        $tmp_1 = 252;
        if ($tmp_12 == 221) {
            return $this->getAuth();
        } else {
            $param = Request::param();
            $MapModel = new MapModel();
            $data = $MapModel->getMap($param);
            return $data;
        }
    }
    public function getCooperate()
    {
        $tmp_13 = 4931;
        if ($this->getAuth() !== true) {
            $tmp_13 = 187;
        }
        $tmp_1 = 12;
        if ($tmp_13 == 187) {
            return $this->getAuth();
        } else {
            $param = Request::param();
            $CooperateModel = new CooperateModel();
            $data = $CooperateModel->getCooperate($param);
            return $data;
        }
    }
    public function getHead()
    {
        $tmp_14 = 5839;
        if ($this->getAuth() !== true) {
            $tmp_14 = 72;
        }
        $tmp_1 = 64;
        if ($tmp_14 == 72) {
            return $this->getAuth();
        } else {
            $param = Request::param();
            $HeadModel = new HeadModel();
            $data = $HeadModel->getHead($param);
            return $data;
        }
    }
    public function getGlobalCode()
    {
        $param = Request::param();
        $GlobalCodeModel = new GlobalCodeModel();
        $data = $GlobalCodeModel->getGlobalCode();
        return $data;
    }
    public function getAuth()
    {
        $getAuth = $this->CheckModel->getAuth();
        $domain = Request::host();
        $tmp_15 = 5843;
        $tmp_6 = (bool) (!empty($getAuth['b']));
        if ($tmp_6) {
            $tmp_6 = (bool) (!empty($getAuth['c']));
        }
        if ($tmp_6) {
            $tmp_15 = 90;
        }
        $tmp_1 = 52;
        if ($tmp_15 == 90) {
            $iv = substr($this->hashs($getAuth['a'] . $domain), 0, 16);
            $dyn_18 = "is_array";
            if ($dyn_20($getAuth)) {
                $tmp_21 =& $getAuth['b'];
            } else {
                $tmp_21 = $getAuth['b'];
            }
            $dyn_22 = "is_array";
            if ($dyn_24($getAuth)) {
                $tmp_25 =& $getAuth['c'];
            } else {
                $tmp_25 = $getAuth['c'];
            }
            $dyn_26 = "is_array";
            if ($dyn_28($getAuth)) {
                $tmp_29 =& $getAuth['a'];
            } else {
                $tmp_29 = $getAuth['a'];
            }
            $data = $this->secureDecrypt($tmp_21, $tmp_25, $tmp_29, $iv);
            $tmp_5 = (bool) isset($data['code']);
            if ($tmp_5) {
                $tmp_5 = (bool) ($data['code'] !== 200);
            }
            if ($tmp_5) {
                return json($data);
            } else {
                $dyn_30 = "is_array";
                $tmp_5 = (bool) $dyn_32($data);
                if ($tmp_5) {
                    $dyn_34 = "time";
                    $tmp_5 = (bool) ($data['checkTime'] < $dyn_36());
                }
                if ($tmp_5) {
                    $dyn_37 = "is_array";
                    if ($dyn_39($getAuth)) {
                        $tmp_21 =& $getAuth['a'];
                    } else {
                        $tmp_21 = $getAuth['a'];
                    }
                    $request = $this->refreshAuth($tmp_21);
                    if ($request) {
                        $tmp_1 = $request;
                    } else {
                        $tmp_1 = true;
                    }
                    return $tmp_1;
                } else {
                    return true;
                }
            }
        } else {
            $tmp_40 = 5834;
            $dyn_41 = "is_array";
            if ($dyn_42($getAuth)) {
                $tmp_40 = 30;
            } else {
                $tmp_40 = 78;
            }
            $tmp_5 = 323;
            if ($tmp_40 == 30) {
                $tmp_21 =& $getAuth['a'];
            } else {
                $tmp_44 = 77;
                if ($tmp_40 == 78) {
                    $tmp_21 = $getAuth['a'];
                }
            }
            $request = $this->refreshAuth($tmp_21);
            $tmp_47 = 5837;
            if ($request == null) {
                $tmp_47 = 162;
            }
            $tmp_1 = 95;
            if ($tmp_47 == 162) {
                return true;
            } else {
                return json($request);
            }
        }
    }
    public function secureDecrypt($data, $sign, $key, $iv, $hmac_key = 'sign-secret')
    {
        $hmac_key = md5($this->hashs($key));
        $expectedSign = hash_hmac('sha256', $data, $hmac_key);
        $tmp_48 = 6877;
        if (!hash_equals($expectedSign, $sign)) {
            $tmp_48 = 209;
        }
        $tmp_1 = 20;
        if ($tmp_48 == 209) {
            $request = $this->refreshAuth($key);
            if ($request) {
                $tmp_1 = $request;
            } else {
                $tmp_1 = true;
            }
            return $tmp_1;
        } else {
            $dyn_49 = "base64_decode";
            $ciphertext_raw = $dyn_50($data);
            $json = openssl_decrypt($ciphertext_raw, 'AES-128-CBC', $key, OPENSSL_RAW_DATA, $iv);
            $res = json_decode($json, true);
            $tmp_51 = 6862;
            if (json_last_error() !== JSON_ERROR_NONE) {
                $tmp_51 = 102;
            }
            $tmp_1 = 20;
            if ($tmp_51 == 102) {
                $request = $this->refreshAuth($key);
                if ($request) {
                    $tmp_1 = $request;
                } else {
                    $tmp_1 = true;
                }
                return $tmp_1;
            } else {
                return $res;
            }
        }
    }
    public function refreshAuth($key)
    {
        $tmp_52 = array();
        $tmp_52['domain'] = Request::host();
        $tmp_52['data'] = $key;
        $tmp_52['sign'] = '2ddced7c-7643-43a9-a2a8-86707a0b0b5d';
        $res = curl('http://check.datice.cn/api/check', $tmp_52);
        $json = json_decode($res['content'], true);
        $tmp_53 = 5841;
        if (json_last_error() !== JSON_ERROR_NONE) {
            $tmp_53 = 168;
        }
        $tmp_1 = 6;
        if ($tmp_53 == 168) {
            return null;
        } else {
            $tmp_54 = 5836;
            $tmp_1 = $json['code'] ?? 0;
            $tmp_54 = 132;
            $tmp_1 = 285;
            if ($tmp_54 == 132) {
                return $json;
            } else {
                $hmac_key = md5($this->hashs($key));
                $expectedSign = hash_hmac('sha256', $json['data']['data'], $hmac_key);
                $tmp_55 = 5849;
                if ($expectedSign != $json['data']['sign']) {
                    $tmp_55 = 132;
                }
                $tmp_1 = 10;
                if ($tmp_55 == 132) {
                    $tmp_56 = array();
                    $tmp_56['code'] = 1001;
                    $tmp_56['message'] = '数据' . chr(242) . chr(188) . chr(130) . '常' . chr(247) . chr(175) . chr(164) . chr(251) . chr(148) . chr(148) . '賻qq213881649';
                    return $tmp_56;
                } else {
                    $this->CheckModel->updateSign($json['data']);
                    return null;
                }
            }
        }
    }
    public function hashs($param)
    {
        return hash('sha256', $param . 'GYPuV6qcigZoQcgacYDugbkQmSoEzWXr');
    }
    public function success($data)
    {
        $tmp_52 = array();
        $tmp_52['code'] = 200;
        $tmp_52['message'] = chr(245) . chr(147) . chr(141) . chr(243) . chr(189) . chr(129) . '成劒';
        $tmp_52['data'] = $data;
        return json($tmp_52);
    }
}
