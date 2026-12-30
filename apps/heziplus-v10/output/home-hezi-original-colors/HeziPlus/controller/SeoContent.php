<?php

namespace template\HeziPlus\controller;

use DOMDocument;
use DOMNode;
use DOMXPath;
use think\facade\Db;

final class SeoContent
{
    private const ADDONS = [
        'news' => 'IdcsmartNews',
        'announcement' => 'IdcsmartAnnouncement',
        'help' => 'IdcsmartHelp',
    ];

    public static function detail(string $section, int $id): ?array
    {
        if ($id < 1 || !self::enabled($section)) {
            return null;
        }

        $table = 'addon_idcsmart_' . $section;
        $category = $table . '_type_id';
        $article = self::published($section)
            ->field(['id', 'title', 'content', 'keywords', 'create_time', 'update_time', $category])
            ->where('id', $id)
            ->find();
        if (!$article) {
            return null;
        }

        $related = self::published($section)->where($category, $article[$category])->field('id,title');
        $older = (clone $related)->where('id', '<', $id)->order('id', 'desc')->find() ?: [];
        $newer = (clone $related)->where('id', '>', $id)->order('id', 'asc')->find() ?: [];
        $article['type'] = $section === 'help' ? '' : (string) Db::name($table . '_type')->where('id', $article[$category])->value('name');
        unset($article[$category]);
        $article['id'] = $id;
        $stylesheet = '';
        $article['content'] = self::cleanHtml((string) $article['content'], $stylesheet);
        $article['stylesheet'] = $stylesheet;
        $article['prev'] = $section === 'help' ? $older : $newer;
        $article['next'] = $section === 'help' ? $newer : $older;

        return $article;
    }

    public static function listing(int $classId, ?int $typeId, int $page, int $limit): ?array
    {
        $section = [1 => 'news', 2 => 'announcement'][$classId] ?? '';
        if ($page < 1 || $limit < 1 || $limit > 50 || !self::enabled($section)) {
            return null;
        }

        $table = 'addon_idcsmart_' . $section;
        $categories = Db::name($table . '_type')->field('id,name')->order('id', 'asc')->select()->toArray();
        $availableIds = array_map('intval', array_column($categories, 'id'));
        $categoryId = $typeId ?? ($availableIds[0] ?? null);
        if ($typeId !== null && !in_array($typeId, $availableIds, true)) {
            return null;
        }

        $total = 0;
        $items = [];
        if ($categoryId !== null) {
            $published = self::published($section)->where($table . '_type_id', $categoryId);
            $total = (int) (clone $published)->count();
            if ($page > max(1, (int) ceil($total / $limit))) {
                return null;
            }
            $items = $published->field('id,title,create_time')
                ->order('is_top', 'desc')->order('top_time', 'desc')->order('id', 'desc')
                ->page($page, $limit)->select()->toArray();
        } elseif ($page !== 1) {
            return null;
        }

        return ['kind' => 'list', 'classId' => $classId] + compact('categoryId', 'page', 'limit', 'categories', 'items', 'total');
    }

    public static function sitemapArticles(): iterable
    {
        foreach (self::ADDONS as $section => $addon) {
            if (!self::enabled($section)) {
                continue;
            }

            $previousId = 0;
            do {
                $rows = self::published($section)->field('id,create_time,update_time')
                    ->where('id', '>', $previousId)->order('id', 'asc')->limit(500)->select()->toArray();
                foreach ($rows as $row) {
                    $previousId = (int) $row['id'];
                    yield ['section' => $section] + $row;
                }
            } while (count($rows) === 500);
        }
    }

    private static function enabled(string $section): bool
    {
        return isset(self::ADDONS[$section]) && (bool) Db::name('plugin')
            ->where('module', 'addon')->where('name', self::ADDONS[$section])->where('status', 1)->value('id');
    }

    private static function published(string $section)
    {
        $query = Db::name('addon_idcsmart_' . $section)->where('hidden', 0);
        if ($section !== 'announcement') {
            // The addon itself clears hidden when scheduled content becomes public.
            $query->where(function ($query) {
                $query->where('cron_release', 0)->whereOr('cron_release_time', '<=', time());
            });
        }
        return $query;
    }

    // Serialize the body and keep permitted CSS scoped to this article.
    private static function cleanHtml(string $html, string &$stylesheet = ''): string
    {
        if (!class_exists(DOMDocument::class)) {
            throw new \RuntimeException('The PHP DOM extension is required to render article HTML.');
        }

        for ($depth = 0; $depth < 2 && preg_match('/^\s*&(?:amp;)?lt;(?:!doctype\b|[a-z][a-z0-9-]*(?:[\s&\/]|$))/i', $html); $depth++) {
            $html = html_entity_decode($html, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        }
        // libxml otherwise parses the tutorial markup inside a textarea as real elements.
        $html = preg_replace_callback(
            '~(<textarea\b(?:[^<>"\']|"[^"]*"|\'[^\']*\')*>)(.*?)(</textarea\s*>)~is',
            static function (array $match): string {
                return $match[1] . self::escape(html_entity_decode($match[2], ENT_QUOTES | ENT_HTML5, 'UTF-8')) . $match[3];
            },
            $html
        ) ?? $html;
        // An early document close can be left behind after a pasted code example.
        $boundary = 'hezi-article-boundary-' . substr(hash('sha256', $html), 0, 16);
        $html = preg_replace(
            '~</body\s*>\s*</html\s*>(?=\s*(?:</[a-z][a-z0-9-]*\s*>\s*)*<[a-z][a-z0-9-]*(?:[\s/>]))~i',
            '<!--' . $boundary . '-->',
            $html,
            1,
            $hasSuffix
        ) ?? $html;
        $document = new DOMDocument();
        $document->loadHTML('<?xml encoding="UTF-8">' . $html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        $body = $document->getElementsByTagName('body')->item(0);
        $stylesheet = '';
        if (!$body) {
            return '';
        }

        if ($hasSuffix) {
            self::restoreArticleSuffix($body, $boundary);
        }
        $scope = 'hezi-article-' . substr(hash('sha256', $html), 0, 16);
        $xpath = new DOMXPath($document);
        $styles = $xpath->query('//style[not(ancestor::textarea or ancestor::template or ancestor::noscript or ancestor::svg or ancestor::iframe or ancestor::object)]');
        foreach ($styles as $node) {
            $stylesheet .= self::cleanStylesheet($node->textContent, $scope);
        }
        $bodyHtml = self::cleanNode($body);
        return $stylesheet === '' ? $bodyHtml : '<div class="' . $scope . '">' . $bodyHtml . '</div>';
    }

    private static function restoreArticleSuffix(DOMNode $body, string $boundary): void
    {
        $wrapper = null;
        foreach ($body->childNodes as $node) {
            if ($node->nodeType === XML_COMMENT_NODE && $node->nodeValue === $boundary) {
                // A single styled wrapper before the stray close is the article's layout root.
                while ($wrapper && $node->nextSibling) {
                    $wrapper->appendChild($node->nextSibling);
                }
                return;
            }
            if ($node->nodeType === XML_COMMENT_NODE || $node->nodeName === 'style'
                || ($node->nodeType === XML_TEXT_NODE && trim($node->nodeValue) === '')) {
                continue;
            }
            if ($wrapper || !in_array($node->nodeName, ['div', 'section', 'article'], true)
                || !$node->hasAttribute('class')) {
                return;
            }
            $wrapper = $node;
        }
    }

    private const ARTICLE_TAGS = [
        'a' => ['href', 'title'], 'img' => ['src', 'alt', 'title', 'width', 'height'],
        'video' => ['src', 'poster', 'width', 'height', 'controls'], 'audio' => ['src', 'controls'],
        'source' => ['src', 'type'], 'time' => ['datetime'], 'td' => ['colspan', 'rowspan'],
        'th' => ['colspan', 'rowspan', 'scope'], 'ol' => ['start'],
        'p' => [], 'div' => [], 'span' => [], 'section' => [], 'figure' => [], 'figcaption' => [],
        'h1' => [], 'h2' => [], 'h3' => [], 'h4' => [], 'h5' => [], 'h6' => [], 'br' => [], 'hr' => [],
        'strong' => [], 'b' => [], 'em' => [], 'i' => [], 'u' => [], 's' => [], 'sub' => [], 'sup' => [],
        'del' => [], 'ins' => [], 'mark' => [], 'small' => [], 'pre' => [], 'code' => [], 'kbd' => [],
        'blockquote' => [], 'ul' => [], 'li' => [], 'dl' => [], 'dt' => [], 'dd' => [],
        'table' => ['border', 'cellpadding', 'cellspacing', 'width'], 'caption' => [], 'thead' => [], 'tbody' => [], 'tfoot' => [], 'tr' => [],
        'details' => [], 'summary' => [], 'textarea' => ['rows', 'cols'],
    ];

    private const ARTICLE_STYLE_PROPERTIES = [
        'color', 'background-color', 'background', 'font-family', 'font-size', 'font-weight',
        'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-decoration',
        'text-indent', 'text-transform', 'vertical-align', 'white-space', 'word-break',
        'overflow-wrap', 'list-style-type', 'width', 'height', 'max-width', 'max-height',
        'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
        'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
        'border', 'border-color', 'border-style', 'border-width', 'border-radius',
        'border-top', 'border-right', 'border-bottom', 'border-left',
        'border-collapse', 'border-spacing', 'display', 'gap', 'align-items',
        'justify-content', 'flex-direction', 'flex-wrap', 'grid-template-columns',
        'flex', 'flex-basis', 'flex-grow', 'flex-shrink', 'min-width', 'min-height',
        'resize', 'outline', 'box-sizing', 'overflow', 'overflow-x', 'overflow-y',
        'text-overflow', 'background-image', 'box-shadow',
    ];

    private const ARTICLE_STYLE_FUNCTIONS = [
        'rgb', 'rgba', 'hsl', 'hsla', 'linear-gradient', 'calc', 'min', 'max', 'clamp',
        'repeat', 'minmax', 'fit-content',
    ];
    private const ARTICLE_SELECTOR = '~\A(?:[a-z][a-z0-9-]*|\.[a-z_][a-z0-9_-]*)(?:\.[a-z_][a-z0-9_-]*)*(?::nth-child\((?:odd|even|\d+)\))?(?:(?:\s*>\s*|\s+)(?:[a-z][a-z0-9-]*|\.[a-z_][a-z0-9_-]*)(?:\.[a-z_][a-z0-9_-]*)*(?::nth-child\((?:odd|even|\d+)\))?)*\z~i';

    private static function cleanStyle(string $style): string
    {
        $declarations = [];
        foreach (explode(';', $style) as $declaration) {
            [$property, $value] = array_pad(explode(':', $declaration, 2), 2, '');
            $property = strtolower(trim($property));
            $value = trim($value);
            if (!in_array($property, self::ARTICLE_STYLE_PROPERTIES, true) || $value === ''
                || !preg_match("~\A[\p{L}\p{M}\p{N}\s#.,%+*/'\"()-]+\z~u", $value)) {
                continue;
            }

            preg_match_all('/([\p{L}\p{M}\p{N}_-]+)\s*\(/iu', $value, $functions);
            if (!array_diff(array_map('strtolower', $functions[1]), self::ARTICLE_STYLE_FUNCTIONS)) {
                $declarations[] = $property . ':' . $value;
            }
        }
        return implode(';', $declarations);
    }

    private static function cleanStylesheet(string $css, string $scope): string
    {
        $css = preg_replace('~/\*.*?\*/~s', '', $css);
        preg_match_all('/[{}]/', $css, $braces, PREG_OFFSET_CAPTURE);
        $start = $open = $depth = 0;
        $nested = false;
        $safe = '';
        foreach ($braces[0] as [$brace, $position]) {
            if ($brace === '{') {
                if ($depth++ === 0) {
                    $open = $position;
                    $nested = false;
                } else {
                    $nested = true;
                }
                continue;
            }
            if ($depth > 0 && --$depth > 0) {
                continue;
            }
            if ($open >= $start && !$nested) {
                $selectorText = substr($css, $start, $open - $start);
                $declarations = self::cleanStyle(substr($css, $open + 1, $position - $open - 1));
                $selectors = [];
                foreach (explode(',', $selectorText) as $selector) {
                    $selector = trim($selector);
                    if (preg_match(self::ARTICLE_SELECTOR, $selector)) {
                        $selectors[] = '.' . $scope . ' ' . $selector;
                    }
                }
                if ($selectors && $declarations !== '') {
                    $safe .= implode(',', $selectors) . '{' . $declarations . '}';
                }
            }
            $start = $position + 1;
        }
        return $safe;
    }

    private static function cleanNode(DOMNode $node): string
    {
        if ($node->nodeType === XML_TEXT_NODE || $node->nodeType === XML_CDATA_SECTION_NODE) {
            return self::escape($node->nodeValue);
        }
        if ($node->nodeType !== XML_ELEMENT_NODE) {
            return '';
        }
        $tag = strtolower($node->nodeName);
        if (in_array($tag, ['script', 'style', 'iframe', 'embed', 'object', 'svg', 'math', 'template', 'noscript', 'form', 'select', 'button'], true)) {
            return '';
        }

        $children = '';
        if ($tag === 'textarea') {
            if (!$node->hasAttribute('readonly')) {
                return '';
            }
            $children = self::escape($node->textContent);
        } else {
            foreach ($node->childNodes as $child) {
                $children .= self::cleanNode($child);
            }
        }
        $allowed = self::ARTICLE_TAGS[$tag] ?? null;
        if ($allowed === null) {
            return $children;
        }

        $attrs = '';
        foreach ($allowed as $name) {
            if (!$node->hasAttribute($name)) {
                continue;
            }
            $value = trim($node->getAttribute($name));
            if ($tag === 'img' && $name === 'src') {
                $value = str_replace(' ', '%20', $value);
            }
            if (in_array($name, ['src', 'href', 'poster'], true) && !self::safeUrl($value, $name === 'href')) {
                continue;
            }
            $attrs .= ' ' . $name . '="' . self::escape($value) . '"';
        }

        $class = trim($node->getAttribute('class'));
        if ($class !== '') {
            $attrs .= ' class="' . self::escape($class) . '"';
        }
        $alignment = strtolower(trim($node->getAttribute('align')));
        if (in_array($alignment, ['left', 'center', 'right', 'justify'], true)) {
            $attrs .= ' align="' . $alignment . '"';
        }
        $style = self::cleanStyle($node->getAttribute('style'));
        if ($style !== '') {
            $attrs .= ' style="' . self::escape($style) . '"';
        }

        if ($tag === 'h1') {
            $tag = 'h2';
        }
        if ($tag === 'textarea') {
            $attrs .= ' readonly spellcheck="false"';
        }
        if ($tag === 'video' || $tag === 'audio') {
            $attrs .= ' preload="none"';
        }
        return '<' . $tag . $attrs . '>' . (in_array($tag, ['img', 'source', 'br', 'hr'], true) ? '' : $children . '</' . $tag . '>');
    }

    private static function safeUrl(string $value, bool $link): bool
    {
        if ($value === '' || strpos($value, '\\') !== false || preg_match('/[\x00-\x20\x7f]/', $value)) {
            return false;
        }
        if (!preg_match('/^[a-z][a-z0-9+.\-]*:/i', $value)) {
            return true;
        }
        return preg_match('~^https?://~i', $value) || ($link && preg_match('/^(mailto|tel):/i', $value));
    }

    private static function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
