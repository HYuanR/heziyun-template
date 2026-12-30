<?php

namespace template\HeziPlus\controller;

use think\facade\Db;
use template\HeziPlus\controller\controller\DivController;

final class Seo
{
    private const PAGES = [
        'index' => ['云计算服务', '查看云服务器、域名和行业解决方案，以及产品指南和最新公告。'],
        'agent' => ['代理合作', '了解代理合作方式、产品与服务支持。'],
        'bt' => ['宝塔面板', '查看宝塔面板安装指南、系统要求和常见问题。'],
        'cloudGuide' => ['云服务器选购指南', '按业务场景比较云服务器配置、地域与网络，了解选购常见问题。'],
        'company' => ['关于我们', '了解公司、服务能力和联系渠道。'],
        'cpsExtension' => ['推广合作', '了解推广合作方式和参与流程。'],
        'document' => ['帮助文档', '查找使用教程、常见问题和服务文档。'],
        'domain' => ['域名服务', '了解域名查询、注册和管理服务。'],
        'ecommerce' => ['电商解决方案', '了解电商网站和在线业务的云计算部署方案。'],
        'finance' => ['金融行业解决方案', '了解金融业务的云计算架构、安全和运维方案。'],
        'gamePlan' => ['游戏解决方案', '了解游戏业务部署、网络和云资源方案。'],
        'goodsList' => ['云服务器选购', '按地域和产品系列查看云服务器及其他可选产品。'],
        'guarantee' => ['服务保障', '了解服务保障、技术支持和售后服务。'],
        'mobile' => ['移动应用解决方案', '了解移动应用的云资源部署、网络和运维方案。'],
        'website' => ['网站解决方案', '了解网站建设、部署和运维所需的云资源。'],
    ];

    private const SECTIONS = ['news' => '新闻动态', 'announcement' => '公告中心', 'help' => '帮助文档'];
    private const WORKFLOWS = ['clientarea' => '会员中心', 'shoppingCar' => '购物车', 'settlement' => '确认订单', 'index_iframe' => '商品配置', 'goods_iframe' => '商品配置', 'goods' => '商品配置'];

    public static function prepare(array $data, string $template, string $url): array
    {
        $path = parse_url($url, PHP_URL_PATH);
        $origin = self::origin($url);
        $brand = self::plain($data['footer']['webname'] ?? configuration('website_name'));
        $query = [];
        parse_str(parse_url($url, PHP_URL_QUERY) ?? '', $query);
        $data['seo'] = self::metadata($data, self::WORKFLOWS[$template] ?? $brand, '', '', $brand);
        $data['seo_content'] = '';
        $data['seo_payload'] = '';

        if (is_string($path) && isset(self::PAGES[$template]) && ($template === 'index' ? in_array($path, ['/', '/index.html'], true) : $path === self::pagePath($template))) {
            [$title, $description] = self::PAGES[$template];
            $data['seo'] = self::metadata($data, $title, $description, $origin . self::pagePath($template), $brand, true);
            $links = [];
            if ($template === 'index') {
                $links = ['/goodsList.html' => self::PAGES['goodsList'][0], '/cloudGuide.html' => self::PAGES['cloudGuide'][0], self::archivePath(1) => self::SECTIONS['news'], self::archivePath(2) => self::SECTIONS['announcement'], '/document.html' => self::PAGES['document'][0]];
            } elseif ($template === 'goodsList') {
                foreach (self::products()->order('p.order', 'desc')->limit(12)->select() as $product) {
                    $links['/goods.html?id=' . (int) $product['id']] = $product['name'];
                }
            }
            return self::withPreview($data, $title, $data['seo']['description'], $links);
        }

        if ($path === '/new_Smell.html') {
            return self::archive($data, $query, $origin, $brand);
        }

        if ($path === '/goods.html') {
            $id = self::positiveInt($query['id'] ?? null);
            $product = $id ? self::products()->where('p.id', $id)->find() : null;
            if ($product && !empty($product['name'])) {
                $name = self::plain($product['name']);
                $summary = self::plain($product['description'] ?? '');
                $data['seo'] = self::metadata($data, $name, $summary, $origin . '/goods.html?id=' . $id, $brand);
                return self::withPreview($data, $name, $summary, ['/goodsList.html' => self::PAGES['goodsList'][0]]);
            }
        }

        if (is_string($path) && preg_match('~^/server/([A-Za-z0-9_-]+)\.html$~D', $path, $match)) {
            $introduction = $data['introduction'] ?? self::introductions()->where('file', $match[1])->find();
            if (!empty($introduction['title'])) {
                $title = self::plain($introduction['title']);
                $summary = self::plain($introduction['description'] ?? '');
                $data['seo'] = self::metadata($data, $title, $summary, $origin . $path, $brand);
                return self::withPreview($data, $title, $summary, ['/goodsList.html' => self::PAGES['goodsList'][0]]);
            }
        }

        if (is_string($path) && preg_match('~^/(news|announcement|help)/([1-9][0-9]*)\.html$~D', $path, $match)) {
            $id = self::positiveInt($match[2]);
            if ($id) {
                return self::article($data, $match[1], $id, $origin, $brand);
            }
        }

        return $data;
    }

    public static function articleTemplate(array $data): array
    {
        return self::ensureTemplate($data, 'newsDetail');
    }

    public static function serverTemplate(array $data): array
    {
        return self::ensureTemplate($data, 'theServer');
    }

    private static function ensureTemplate(array $data, string $template): array
    {
        if (!empty($data['seo']['canonical']) && !empty($data['seo_content'])) {
            return $data;
        }
        try {
            return self::prepare($data, $template, request()->url(true));
        } catch (\Throwable $error) {
            return $data;
        }
    }

    private static function archive(array $data, array $query, string $origin, string $brand): array
    {
        $class = ($query['Class'] ?? '') === '2' ? 2 : 1;
        $section = $class === 2 ? 'announcement' : 'news';
        $title = self::SECTIONS[$section];
        $type = self::positiveInt($query['type'] ?? null);
        $page = self::positiveInt($query['page'] ?? null) ?? 1;
        $limit = self::positiveInt($query['limit'] ?? null) ?? 10;
        $limit = in_array($limit, [20, 30, 50], true) ? $limit : 10;
        $listing = $page <= 100000 ? SeoContent::listing($class, $type, $page, $limit) : null;
        $description = $class === 2 ? '查看服务通知、维护计划和最新公告。' : '查看产品动态、技术资讯和公司新闻。';
        $sectionLinks = [self::archivePath(1) => self::SECTIONS['news'], self::archivePath(2) => self::SECTIONS['announcement']];
        if (!$listing || ($type && $type !== (int) ($listing['categoryId'] ?? 0)) || ($page > 1 && !$listing['items'])) {
            $data['seo'] = self::metadata($data, $title, $description, '', $brand);
            return self::withPreview($data, $title, $description, $sectionLinks);
        }

        $defaultType = (int) ($listing['categories'][0]['id'] ?? 0);
        $currentType = (int) ($listing['categoryId'] ?? 0);
        $canonicalType = $currentType !== $defaultType ? $currentType : 0;
        $categories = [];
        foreach ($listing['categories'] as $category) {
            $categoryId = (int) $category['id'];
            $categories[self::archivePath($class, $categoryId === $defaultType ? 0 : $categoryId, 1, $limit)] = $category['name'];
            if ($canonicalType && $categoryId === $canonicalType) {
                $title .= ' - ' . self::plain($category['name']);
            }
        }
        $heading = $page > 1 ? $title . ' - 第 ' . $page . ' 页' : $title;
        $canonical = $limit === 10 ? $origin . self::archivePath($class, $canonicalType, $page) : '';
        $data['seo'] = self::metadata($data, $heading, $description, $canonical, $brand);
        $data['seo_payload'] = self::json($listing);
        $html = '<main class="hezi-seo-preview"><h1>' . self::escape($heading) . '</h1><p>' . self::escape($description) . '</p>';
        $html .= self::links($sectionLinks + $categories);
        $html .= '<ul>';
        foreach ($listing['items'] as $item) {
            $html .= '<li><a href="/' . $section . '/' . (int) $item['id'] . '.html">' . self::escape($item['title']) . '</a></li>';
        }
        $html .= '</ul>';
        $pages = [];
        if ($page > 1) {
            $pages[self::archivePath($class, $canonicalType, $page - 1, $limit)] = '上一页';
        }
        if ($page * $limit < $listing['total']) {
            $pages[self::archivePath($class, $canonicalType, $page + 1, $limit)] = '下一页';
        }
        $data['seo_content'] = $html . self::links($pages) . '</main>';
        return $data;
    }

    private static function article(array $data, string $section, int $id, string $origin, string $brand): array
    {
        $article = SeoContent::detail($section, $id);
        if (!$article || empty($article['title'])) {
            return $data;
        }
        $title = self::plain($article['title']);
        $description = self::plain(str_replace(['</p>', '</div>', '<br>'], ['</p> ', '</div> ', '<br> '], $article['content']));
        $canonical = $origin . '/' . $section . '/' . $id . '.html';
        $data['seo'] = self::metadata($data, $title, $description ?: $title, $canonical, $brand);
        $data['seo']['type'] = 'article';
        $published = self::timestamp($article['create_time'] ?? null);
        $modified = self::timestamp($article['update_time'] ?? null);
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => $section === 'news' ? 'NewsArticle' : 'Article',
            'headline' => $title,
            'description' => $data['seo']['description'],
            'mainEntityOfPage' => $canonical,
        ];
        if ($published) {
            $schema['datePublished'] = $published;
        }
        if ($modified) {
            $schema['dateModified'] = $modified;
        }
        if ($brand !== '') {
            $schema['publisher'] = ['@type' => 'Organization', 'name' => $brand];
        }
        $data['seo']['json_ld'] = self::json($schema);
        if ($article['stylesheet'] !== '') {
            $article['content'] = '<style>' . $article['stylesheet'] . '</style>' . $article['content'];
        }
        unset($article['stylesheet']);
        $data['seo_payload'] = self::json(['kind' => 'detail', 'section' => $section, 'id' => $id, 'article' => $article]);
        $archive = $section === 'help' ? '/document.html' : self::archivePath($section === 'announcement' ? 2 : 1);
        $links = [];
        foreach (['prev', 'next'] as $direction) {
            $neighbor = $article[$direction] ?? [];
            if (!empty($neighbor['id']) && !empty($neighbor['title'])) {
                $links['/' . $section . '/' . (int) $neighbor['id'] . '.html'] = $neighbor['title'];
            }
        }
        $html = '<main class="hezi-seo-preview">' . self::links(['/' => '首页', $archive => self::SECTIONS[$section]]) . '<article><h1>' . self::escape($title) . '</h1>';
        if ($published) {
            $html .= '<time datetime="' . self::escape($published) . '">' . substr($published, 0, 10) . '</time>';
        }
        $data['seo_content'] = $html . '<div>' . $article['content'] . '</div></article>' . self::links($links) . '</main>';
        return $data;
    }

    public static function sitemap(int $page = 0): ?string
    {
        $origin = self::origin(request()->url(true));
        $items = iterator_to_array(self::sitemapEntries());
        $pages = array_chunk($items, 50000, true);
        $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        if ($page === 0 && count($pages) > 1) {
            $xml .= '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
            foreach ($pages as $index => $entries) {
                $xml .= "\n  <sitemap><loc>" . self::escape($origin . '/sitemap.xml?page=' . ($index + 1)) . '</loc></sitemap>';
            }
            return $xml . "\n</sitemapindex>\n";
        }
        $index = max(0, $page - 1);
        if (!isset($pages[$index]) || ($page && count($pages) === 1)) {
            return null;
        }
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
        foreach ($pages[$index] as $path => $modified) {
            $xml .= "\n  <url><loc>" . self::escape($origin . $path) . '</loc>';
            if ($modified !== '') {
                $xml .= '<lastmod>' . self::escape($modified) . '</lastmod>';
            }
            $xml .= '</url>';
        }
        return $xml . "\n</urlset>\n";
    }

    private static function sitemapEntries(): iterable
    {
        foreach (self::PAGES as $page => $unused) {
            yield self::pagePath($page) => '';
        }
        if (Db::name('plugin')->where('name', 'IdcsmartHuixinyun')->where('status', 1)->value('id')) {
            foreach (self::introductions()->field('file,title')->order('id')->cursor() as $introduction) {
                if (!empty($introduction['title']) && preg_match('/^[A-Za-z0-9_-]+$/D', (string) $introduction['file'])) {
                    yield '/server/' . $introduction['file'] . '.html' => '';
                }
            }
            foreach (SeoContent::sitemapArticles() as $item) {
                $section = $item['section'];
                if ($section !== 'help') {
                    yield self::archivePath($section === 'announcement' ? 2 : 1) => '';
                }
                yield '/' . $section . '/' . (int) $item['id'] . '.html' => self::timestamp($item['update_time'] ?: $item['create_time']);
            }
        }
        foreach (self::products()->order('p.id', 'asc')->field('p.id')->cursor() as $product) {
            yield '/goods.html?id=' . (int) $product['id'] => '';
        }
    }

    public static function robots(): string
    {
        return "User-agent: *\nAllow: /\nSitemap: " . self::origin(request()->url(true)) . "/sitemap.xml\n";
    }

    public function robotsResponse()
    {
        return self::siteResponse('text/plain', \Closure::fromCallable([self::class, 'robots']));
    }

    public function sitemapResponse()
    {
        return self::siteResponse('application/xml', static function () {
            $page = request()->get('page', '0');
            return is_scalar($page) && preg_match('/^(0|[1-9][0-9]{0,5})$/D', (string) $page) ? self::sitemap((int) $page) : null;
        });
    }

    private static function siteResponse(string $type, \Closure $generate)
    {
        try {
            if (!configuration('web_switch') || strcasecmp((string) configuration('web_theme'), 'HeziPlus') !== 0) {
                return response('', 404);
            }
            $footer = (new DivController())->footer()->toArray();
            if (in_array((int) ($footer['is_client'] ?? 0), [1, 2], true)) {
                return response('', 404);
            }
            $body = $generate();
            return response($body ?? '', $body === null ? 404 : 200, ['Content-Type' => $type . '; charset=UTF-8', 'Cache-Control' => 'no-cache']);
        } catch (\Throwable $error) {
            return response('', 503, ['Retry-After' => '300', 'Cache-Control' => 'no-store']);
        }
    }

    public static function articleStatus($request, \Closure $next)
    {
        $response = $next($request);
        if ($response->getCode() === 200 && preg_match('~^/?(?:news|announcement|help)/[1-9][0-9]*\.html$~D', $request->pathinfo()) && $response instanceof \think\response\Json) {
            $body = $response->getData();
            if (is_array($body) && ($body['code'] ?? null) === 404) {
                $response->code(404);
            }
        }
        return $response;
    }

    private static function products()
    {
        return Db::name('product')->alias('p')
            ->join('product_group g', 'p.product_group_id=g.id')
            ->join('product_group parent_group', 'g.parent_id=parent_group.id')
            ->where('p.hidden', 0)->where('p.product_id', 0)
            ->where('g.hidden', 0)->where('parent_group.hidden', 0)
            ->field('p.id,p.name,p.description');
    }

    private static function introductions()
    {
        return Db::name('addon_idcsmart_huixinyun_introduction');
    }

    private static function metadata(array $data, string $title, string $description, string $canonical, string $brand, bool $useConfigured = false): array
    {
        $label = $brand !== '' && $title !== $brand ? $title . ' - ' . $brand : $title;
        return [
            'title' => ($useConfigured ? self::plain($data['title'] ?? '') : '') ?: ($label ?: '网站'),
            'description' => ($useConfigured ? self::plain($data['description'] ?? '') : '') ?: $description,
            'canonical' => $canonical,
            'robots' => $canonical !== '' ? 'index, follow' : 'noindex, follow',
            'type' => 'website',
            'image' => self::shareImage($data, $canonical),
            'json_ld' => '',
        ];
    }

    private static function shareImage(array $data, string $canonical): string
    {
        $logo = trim((string) ($data['footer']['logo1'] ?? ''));
        if ($logo === '' || strpos($logo, '\\') !== false || preg_match('/[\x00-\x20\x7f]/', $logo)) {
            return '';
        }
        if (preg_match('~^https?://~i', $logo)) {
            return $logo;
        }
        if (strpos($logo, ':') !== false || strpos($logo, '//') === 0) {
            return '';
        }
        $origin = self::origin($canonical ?: ($data['domain'] ?? ''));
        return $origin . '/' . ltrim($logo, '/');
    }

    private static function withPreview(array $data, string $title, string $summary, array $links = []): array
    {
        $data['seo_content'] = '<main class="hezi-seo-preview"><h1>' . self::escape($title) . '</h1><p>' . self::escape($summary) . '</p>' . self::links($links) . '</main>';
        return $data;
    }

    private static function links(array $links): string
    {
        if (!$links) {
            return '';
        }
        $html = '<nav><ul>';
        foreach ($links as $href => $title) {
            $html .= '<li><a href="' . self::escape($href) . '">' . self::escape($title) . '</a></li>';
        }
        return $html . '</ul></nav>';
    }

    private static function origin(string $url): string
    {
        foreach ([configuration('website_url'), $url] as $candidate) {
            $parts = parse_url((string) $candidate);
            if (!empty($parts['host']) && in_array($parts['scheme'] ?? '', ['http', 'https'], true)) {
                return $parts['scheme'] . '://' . $parts['host'] . (isset($parts['port']) ? ':' . $parts['port'] : '');
            }
        }
        throw new \RuntimeException('Public website origin is unavailable');
    }

    private static function pagePath(string $page): string
    {
        return $page === 'index' ? '/' : '/' . $page . '.html';
    }

    private static function archivePath(int $class, int $type = 0, int $page = 1, int $limit = 10): string
    {
        return '/new_Smell.html?Class=' . $class . ($type ? '&type=' . $type : '') . ($page > 1 ? '&page=' . $page : '') . ($limit !== 10 ? '&limit=' . $limit : '');
    }

    private static function positiveInt($value): ?int
    {
        return is_string($value) && preg_match('/^[1-9][0-9]*$/D', $value) && (string) (int) $value === $value ? (int) $value : null;
    }

    private static function timestamp($value): string
    {
        return (int) $value > 0 ? date(DATE_ATOM, (int) $value) : '';
    }

    private static function plain($value): string
    {
        $text = html_entity_decode(strip_tags((string) $value), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        return mb_substr(trim(preg_replace('/\s+/u', ' ', $text) ?? ''), 0, 160, 'UTF-8');
    }

    private static function escape($value): string
    {
        return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    private static function json(array $value): string
    {
        return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_INVALID_UTF8_SUBSTITUTE) ?: '';
    }
}
