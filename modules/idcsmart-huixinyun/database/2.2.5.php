<?php

use think\facade\Db;

Db::execute(
    "ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_banner`
        MODIFY `title` TEXT NOT NULL COMMENT '轮播图标题或 HTML/CSS',
        MODIFY `details` TEXT NOT NULL COMMENT '轮播图详情或 HTML/CSS',
        MODIFY `small` TEXT NULL COMMENT '轮播图小标签或 HTML/CSS'"
);
