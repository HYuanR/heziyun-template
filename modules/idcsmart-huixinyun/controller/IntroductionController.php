<?php
namespace addon\idcsmart_huixinyun\controller;

use addon\idcsmart_huixinyun\model\IntroductionAdvantageModel;
use addon\idcsmart_huixinyun\model\IntroductionSceneModel;
use addon\idcsmart_huixinyun\model\IntroductionCommentModel;
use addon\idcsmart_huixinyun\model\IntroductionProcessModel;
use addon\idcsmart_huixinyun\model\IntroductionFunctionBlockModel;
use addon\idcsmart_huixinyun\model\IntroductionFunctionItemModel;
use addon\idcsmart_huixinyun\model\IntroductionCompareModel;
use addon\idcsmart_huixinyun\model\IntroductionModel;
use app\event\controller\PluginAdminBaseController;
use think\facade\Request;

class HuixinController extends PluginAdminBaseController
{
    public function __construct()
    {
        $this->IntroductionAdvantageModel = new IntroductionAdvantageModel();
        $this->IntroductionSceneModel = new IntroductionSceneModel();
        $this->IntroductionCommentModel = new IntroductionCommentModel();
        $this->IntroductionProcessModel = new IntroductionProcessModel();
        $this->IntroductionFunctionBlockModel = new IntroductionFunctionBlockModel();
        $this->IntroductionFunctionItemModel = new IntroductionFunctionItemModel();
        $this->IntroductionCompareModel = new IntroductionCompareModel();
        $this->IntroductionModel = new IntroductionModel();
    }


}