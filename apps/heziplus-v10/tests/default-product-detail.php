<?php
// Run with: php tests/default-product-detail.php <V10 installation directory>.
namespace app\admin\model {
    class PluginModel {
        public function plugins($kind) {
            return ['list' => [['name' => 'FixtureAddon', 'id' => 5]]];
        }
    }
}

namespace {
    use think\App;
    use think\Request;

    $root = realpath($argv[1] ?? '');
    if (!$root || !is_file($root . '/vendor/autoload.php')) {
        throw new RuntimeException('Pass a V10 installation with the default client template.');
    }
    define('IDCSMART_ROOT', $root . DIRECTORY_SEPARATOR);
    define('DIR_ADMIN', 'admin');
    require $root . '/vendor/autoload.php';
    require $root . '/vendor/topthink/framework/src/helper.php';
    require $root . '/app/http/middleware/CheckClientCookieJwt.php';
    require $root . '/app/home/controller/BaseController.php';
    require $root . '/app/home/controller/HomeBaseController.php';
    require __DIR__ . '/../controller/DefaultProductDetail.php';

    // Only server settings and account policy are fixtures. Routing, middleware, template
    // compilation, includes and the installed product detail itself run through ThinkPHP.
    function configuration($key) {
        if (is_array($key)) return array_fill_keys($key, '');
        return $key === 'system_version' ? 'fixture' : '';
    }
    function get_client_id($parent = true) { return 0; }
    function assign_clientarea_lang_config($data) {
        return $data + ['lang_home' => 'en-us', 'lang_home_open' => 1, 'lang_home_follow_browser' => 0];
    }
    function check_home_enforce_safe_method_redirect() {
        return ['redirect' => $GLOBALS['requireAccountSetup'], 'url' => '/account.htm'];
    }
    function hook($name, $params) {
        if ($name === 'clientarea_index') throw new RuntimeException('Dispatched the legacy theme-selection hook.');
        return [];
    }
    function view_tpl_replace($content, $data, $name = '') { return $content; }

    function detailRequest($id, $requireAccountSetup = false) {
        $GLOBALS['requireAccountSetup'] = $requireAccountSetup;
        $app = new App(__DIR__);
        $app->instance(\think\exception\Handle::class, new class {
            public function report($error) { throw $error; }
        });
        $app->setRuntimePath(dirname(__DIR__) . '/.tmp/default-product-detail/');
        $app->config->set(require IDCSMART_ROOT . 'config/view.php', 'view');
        $app->config->set(['connections' => ['mysql' => ['prefix' => 'fixture_']]], 'database');
        $request = (new Request())->withServer([
            'REQUEST_METHOD' => 'GET', 'PATH_INFO' => '/console/v1/heziplus/productdetail',
        ])->withGet(['id' => $id, 'm' => '36', 'theme' => 'other']);
        $app->instance('request', $request);
        return $app->route->dispatch($request, function () { require __DIR__ . '/../controller/router.php'; });
    }

    function expect($pass, $message) {
        if (!$pass) throw new RuntimeException($message);
    }

    expect(detailRequest('bad')->getCode() === 400, 'An invalid ID must stop before loading the template.');
    expect(detailRequest('0')->getCode() === 400, 'Zero is not a product ID.');
    $guard = detailRequest('20', true);
    expect($guard->getCode() === 302 && $guard->getData() === '/account.htm', 'The normal account security gate must run.');
    $response = detailRequest('00020');
    expect($response->getCode() === 200, 'Expected rendered default template, got HTTP ' . $response->getCode());
    $html = $response->getContent();
    foreach (['<base href="/">', 'class="product_detail', '/clientarea/template/pc/default/js/productdetail.js?v=fixture',
        '/clientarea/template/pc/default/utils/request.js', 'FixtureAddon', 'en-us', 'hezi-default-detail-document'] as $required) {
        expect(strpos($html, $required) !== false, 'Missing from the rendered default template: ' . $required);
    }
    expect(strpos($html, '{$') === false && strpos($html, '{include') === false, 'PHP template tags must be resolved.');
    echo "PASS default product detail: real route and installed default template, base URL, addons, language, document signal, ID and account checks.\n";
}
