<?php
// Run with: php tests/maintenance.php <V10 installation directory>.

use think\App;
use think\Request;

$root = rtrim($argv[1] ?? '', '/\\');
require $root . '/vendor/autoload.php';
require $root . '/vendor/topthink/framework/src/helper.php';
define('DIR_ADMIN', 'test-admin');

function add_hook($name, $callback) {}

function configuration(array $keys): array
{
    return array_intersect_key($GLOBALS['settings'], array_flip($keys));
}

function requestPage(string $path, string $method = 'GET', string $host = 'example.test')
{
    $app = app();
    $request = (new Request())->withServer([
        'REQUEST_URI' => $path, 'REQUEST_METHOD' => $method, 'HTTP_HOST' => $host, 'HTTPS' => 'on',
    ]);
    $app->instance('request', $request);
    return $app->middleware->pipeline()->send($request)->then(function () { return response('next'); });
}

function expect(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}

$app = new App(__DIR__);
$app->config->set(['connections' => ['mysql' => ['prefix' => 'fixture_']]], 'database');
$app->instance(\think\exception\Handle::class, new class {
    public function report(Throwable $error): void { throw $error; }
});
require __DIR__ . '/../controller/hooks.php';
$settings = ['web_switch' => '1', 'web_theme' => 'HeziPlus', 'maintenance_mode' => '1', 'maintenance_mode_message' => '维护中...'];

$home = requestPage('/clientarea.html?view=home');
expect($home->getCode() === 503 && $home->getHeader('Cache-Control') === 'no-store', 'Member center must return an uncached HTTP 503.');
expect(strpos($home->getContent(), '维护中...') !== false, 'Default configured notice is missing.');
expect(strpos($home->getContent(), 'data-hezi-maintenance-page') !== false && strpos($home->getContent(), '/web/HeziPlus/maintenance.js') !== false, 'The standalone maintenance dialog must watch for recovery.');
$active = requestPage('/heziplus/maintenance-status');
expect($active->getCode() === 503 && $active->getHeader('X-HeziPlus-Maintenance') === '1' && $active->getHeader('Cache-Control') === 'no-store', 'Open pages must be able to confirm active maintenance.');
expect(strpos($active->getContent(), 'role="alertdialog"') !== false && strpos($active->getContent(), '<script') === false, 'The status response must provide a script-free maintenance dialog.');
expect(requestPage('/')->getCode() === 503, 'The website root must return HTTP 503.');
$head = requestPage('/home.htm', 'HEAD');
expect($head->getCode() === 503 && $head->getContent() === '', 'HEAD must report maintenance without a body.');

$settings['maintenance_mode_message'] = "第一行 & # + ?\n第二行 <strong>维护</strong>";
$multiline = requestPage('/news/1.html')->getContent();
expect(strpos($multiline, "第一行 &amp; # + ?\n第二行 &lt;strong&gt;维护&lt;/strong&gt;") !== false, 'The notice must preserve literal punctuation and line breaks.');
expect(strpos($multiline, 'white-space: pre-wrap') !== false, 'The page must display line breaks.');
$settings['maintenance_mode_message'] = '';
expect(strpos(requestPage('/clientarea.html')->getContent(), '网站维护中，请稍后访问') !== false, 'An empty notice still needs the default heading.');

foreach (['/console/v1/common', '/test-admin/login.htm', '/test-admin.htm', '/captcha/image.html', '/gateway/payment.html', '/certification/callback.html', '/upgrade/upgrade.php'] as $path) {
    expect(requestPage($path)->getContent() === 'next', 'Maintenance middleware must leave this route to the platform: ' . $path);
}
expect(requestPage('/clientarea.html', 'POST')->getContent() === 'next', 'Non-document methods must still reach the platform.');

$settings['clientarea_url'] = 'https://member.example.test';
expect(requestPage('/clientarea.html')->getContent() === 'next', 'The platform must handle a configured domain redirect.');
expect(requestPage('/clientarea.html', 'GET', 'member.example.test')->getCode() === 503, 'The maintenance page must work on the configured clientarea host.');
$settings['www_url'] = 'https://www.example.test';
expect(requestPage('/clientarea.html')->getCode() === 503, 'A separately configured website uses the maintenance response.');

$settings['web_switch'] = '0';
expect(requestPage('/')->getContent() === 'next', 'A disabled website must keep its platform behavior.');
$settings['web_switch'] = '1';
$settings['web_theme'] = 'default';
expect(requestPage('/')->getContent() === 'next', 'Other themes must keep their platform behavior.');
$settings['web_theme'] = 'HeziPlus';
$settings['maintenance_mode'] = '0';
expect(requestPage('/')->getContent() === 'next', 'Turning maintenance off must allow the normal route.');
$inactive = requestPage('/heziplus/maintenance-status');
expect($inactive->getCode() === 204 && $inactive->getHeader('X-HeziPlus-Maintenance') === '0' && $inactive->getHeader('Cache-Control') === 'no-store', 'Open pages must be able to confirm recovery.');

echo "Maintenance response checks passed.\n";
