<?php

namespace template\HeziPlus\controller;

use app\admin\model\PluginModel;
use app\common\logic\ClientareaGuestPageLogic;
use app\common\logic\ClientareaThemeColorLogic;
use app\home\controller\HomeBaseController;
use think\facade\View;

final class DefaultProductDetail extends HomeBaseController
{
    public function show()
    {
        $id = $this->request->get('id');
        if (!is_string($id) || !ctype_digit($id) || ltrim($id, '0') === '') {
            return response('', 400);
        }

        // The account policy also applies to this fixed iframe document. The legacy
        // clientarea_index entry selects or redirects a theme and is not this route.
        $check = check_home_enforce_safe_method_redirect();
        if ($check['redirect']) {
            return redirect($check['url']);
        }

        $theme = 'pc/default';
        $directory = IDCSMART_ROOT . 'public/clientarea/template/' . $theme . '/';
        $template = $directory . 'productdetail.php';
        if (!is_file($template)) {
            return response('', 404);
        }

        $data = [
            'template_catalog' => 'clientarea',
            'themes' => $theme,
            'public_themes' => $theme,
            'themes_cart' => 'pc/' . (configuration('cart_theme') ?: 'default'),
            'addons' => (new PluginModel())->plugins('addon')['list'],
            'system_version' => configuration('system_version'),
            'clientarea_theme_color' => class_exists(ClientareaThemeColorLogic::class)
                ? (new ClientareaThemeColorLogic())->currentColor($theme) : (configuration('clientarea_theme_color') ?: 'default'),
            'home_no_login_pages_json' => class_exists(ClientareaGuestPageLogic::class)
                ? (new ClientareaGuestPageLogic())->templateJson() : '[]',
        ];
        if (function_exists('assign_clientarea_lang_config')) {
            $data = assign_clientarea_lang_config($data);
        }
        View::config(['view_path' => $directory, 'view_suffix' => 'php']);
        $html = View::fetch($template, $data);
        // Use the same versioned asset URLs as the native member document.
        $version = '?v=' . rawurlencode((string)$data['system_version']);
        $html = preg_replace_callback('~(<(?:script\b[^>]*?\bsrc|link\b[^>]*?\bhref)\s*=\s*)(["\'])([^"\'<>]+\.(?:js|css))\2~i',
            static function ($match) use ($version) {
                return $match[1] . $match[2] . $match[3] . $version . $match[2];
            }, $html);
        if (method_exists($this, 'applyViewAppendHook')) {
            $html = $this->applyViewAppendHook('clientarea_view_append', [
                'page_type' => 'clientarea_index', 'view_html' => 'productdetail',
                'themes' => $theme, 'public_themes' => $theme, 'client_id' => get_client_id(false),
            ], $html);
        }

        // Legacy links and dynamic module assets are authored relative to /productdetail.htm.
        $html = preg_replace('~<head\b[^>]*>~i', '$0<base href="/">', $html, 1);
        $documentReady = <<<'HTML'
<script>
window.addEventListener('DOMContentLoaded', function () {
    if (window.parent !== window) {
        window.parent.postMessage({type: 'hezi-default-detail-document'}, window.location.origin);
    }
}, {once: true});
</script>
HTML;
        $html = preg_replace('~</body\s*>~i', $documentReady . '$0', $html, 1);

        return response($html, 200, [
            'Cache-Control' => 'private, no-store',
            'X-Frame-Options' => 'SAMEORIGIN',
        ]);
    }
}
