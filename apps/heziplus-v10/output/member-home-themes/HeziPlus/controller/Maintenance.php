<?php

namespace template\HeziPlus\controller;

final class Maintenance
{
    public static function handle($request, \Closure $next)
    {
        $path = ltrim($request->pathinfo(), '/');
        $statusCheck = $path === 'heziplus/maintenance-status';
        $prefix = strtolower(preg_split('~[/.]~', $path, 2)[0]);
        if ((!$request->isGet() && !$request->isHead())
            || (!$statusCheck && $path !== '' && !preg_match('~\.html?$~iD', $path))
            || in_array($prefix, [strtolower(DIR_ADMIN), 'console', 'captcha', 'certification', 'gateway', 'install', 'upgrade'], true)) {
            return $next($request);
        }

        $config = configuration(['web_switch', 'web_theme', 'maintenance_mode', 'maintenance_mode_message', 'clientarea_url', 'www_url']);
        $clientareaUrl = $config['clientarea_url'] ?? '';
        if (empty($config['web_switch']) || strcasecmp((string) ($config['web_theme'] ?? ''), 'HeziPlus') !== 0
            || (int) ($config['maintenance_mode'] ?? 0) !== 1
            || ($clientareaUrl !== '' && empty($config['www_url']) && $request->domain() !== $clientareaUrl)) {
            return $statusCheck ? response('', 204, ['Cache-Control' => 'no-store', 'X-HeziPlus-Maintenance' => '0']) : $next($request);
        }

        // Render before the platform redirect so the notice never passes through the URL.
        $notice = htmlspecialchars((string) ($config['maintenance_mode_message'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $monitor = $statusCheck ? '' : '<script defer src="/web/HeziPlus/maintenance.js" data-hezi-maintenance></script>';
        $html = <<<HTML
<!DOCTYPE html>
<html lang="zh-CN" data-hezi-maintenance-page>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>网站维护中</title>
    {$monitor}
    <style>
        body { display: grid; place-items: center; min-height: 100vh; margin: 0; background: #f1f2f7; color: #1d2129; font: 16px/1.6 system-ui, "Microsoft YaHei", sans-serif; }
        main { box-sizing: border-box; width: calc(100% - 32px); max-width: 32rem; padding: 2rem; background: #fff; text-align: center; }
        h1 { margin: 0; font-size: 1.5rem; }
        p { margin: .75rem 0 0; color: #4e5969; white-space: pre-wrap; overflow-wrap: anywhere; }
        p:empty { display: none; }
    </style>
</head>
<body>
    <main role="alertdialog" aria-modal="true" aria-labelledby="maintenance-title">
        <h1 id="maintenance-title">网站维护中，请稍后访问</h1>
        <p>{$notice}</p>
    </main>
</body>
</html>
HTML;

        return response($request->isHead() ? '' : $html, 503, ['Cache-Control' => 'no-store', 'X-HeziPlus-Maintenance' => '1']);
    }
}
