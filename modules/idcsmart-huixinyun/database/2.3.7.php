<?php

use think\facade\Db;

Db::execute(
    "ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_group` ADD `client_url` INT NOT NULL DEFAULT '0' AFTER `id`, ADD `cart_url` INT NOT NULL DEFAULT '0' AFTER `client_url`;"
);
