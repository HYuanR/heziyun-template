<?php
use addon\idcsmart_huixinyun\logic\Statistics;
use addon\idcsmart_huixinyun\controller\SetThemeController;

function hui_statistics_web($page) {
    try{
        $Statistics = new Statistics();
        $data = $Statistics->create('web', $page, []);
    
        return json_encode($data, true);
    } catch (\Throwable $e) {
        return $e->getMessage();
    }
    
}
function hui_statistics_client($page) {
    try{
        $Statistics = new Statistics();
        $data = $Statistics->create('clientarea', $page, []);

        return json_encode($data, true);
    } catch (\Throwable $e) {
        return $e->getMessage();
    }

}

function hui_statistics_home($page) {
    try{
        $Statistics = new Statistics();
        $data = $Statistics->create('home', $page, []);

        return json_encode($data, true);
    } catch (\Throwable $e) {
        return $e->getMessage();
    }
}

function hui_statistics_cart($page) {
    try{
        $Statistics = new Statistics();
        $data = $Statistics->create('cart', $page, []);

        return json_encode($data, true);
    } catch (\Throwable $e) {
        return $e->getMessage();
    }
}

function hui_set_theme($field) {
    $SetThemeController = new SetThemeController();

    $data = $SetThemeController->index($field);

    return $data;
}