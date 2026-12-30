<?php

namespace template\HeziPlus\controller;

use DOMDocument;
use DOMNode;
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
        $article['content'] = self::cleanHtml((string) $article['content']);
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

    // Re-emit article markup rather than copying arbitrary CMS attributes to initial HTML.
    private static function cleanHtml(string $html): string
    {
        if (!class_exists(DOMDocument::class)) {
            throw new \RuntimeException('The PHP DOM extension is required to render article HTML.');
        }

        for ($depth = 0; $depth < 2 && preg_match('/^\s*&(?:amp;)?lt;[a-z][a-z0-9]*(?:[\s&\/]|$)/i', $html); $depth++) {
            $html = html_entity_decode($html, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        }
        $document = new DOMDocument();
        $document->loadHTML('<?xml encoding="UTF-8"><!doctype html><html><body>' . $html . '</body></html>', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        $body = $document->getElementsByTagName('body')->item(0);
        return $body ? self::cleanNode($body) : '';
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
        'table' => [], 'caption' => [], 'thead' => [], 'tbody' => [], 'tfoot' => [], 'tr' => [],
        'details' => [], 'summary' => [],
    ];

    private static function cleanNode(DOMNode $node): string
    {
        if ($node->nodeType === XML_TEXT_NODE || $node->nodeType === XML_CDATA_SECTION_NODE) {
            return self::escape($node->nodeValue);
        }
        if ($node->nodeType !== XML_ELEMENT_NODE) {
            return '';
        }
        $tag = strtolower($node->nodeName);
        if (in_array($tag, ['script', 'style', 'iframe', 'embed', 'object', 'svg', 'math', 'template', 'noscript', 'form', 'textarea', 'select', 'button'], true)) {
            return '';
        }

        $children = '';
        foreach ($node->childNodes as $child) {
            $children .= self::cleanNode($child);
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
            if (in_array($name, ['src', 'href', 'poster'], true) && !self::safeUrl($value, $name === 'href')) {
                continue;
            }
            $attrs .= ' ' . $name . '="' . self::escape($value) . '"';
        }

        if ($tag === 'h1') {
            $tag = 'h2';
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
