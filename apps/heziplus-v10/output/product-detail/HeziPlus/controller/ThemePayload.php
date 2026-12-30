<?php

namespace template\HeziPlus\controller;

final class ThemePayload
{
    private const LISTS = [
        'headTypeNew' => ['id', 'title', 'isJump', 'url', 'recommend'],
        'headType' => ['id', 'title', 'types', 'recommend', 'style'],
        'head' => ['id', 'title', 'typeid', 'url', 'tips', 'recommend', 'style'],
        'block' => ['id', 'title', 'tips', 'img', 'url'],
        'shopType' => ['id', 'title', 'img'],
        'shop' => ['id', 'title', 'tips', 'cpu', 'ram'],
        'cloud_app' => ['id', 'name', 'img', 'position'],
        'cooperate' => ['id', 'name', 'url', 'img', 'status'],
        'map' => ['id', 'title', 'tips', 'position', 'x', 'y'],
        'friend' => ['id', 'title', 'url', 'sort'],
        'lateral' => ['id', 'title', 'small_img', 'url', 'img', 'contact', 'html', 'switch'],
    ];

    public static function encode(array $data, bool $alternateFooter = false): string
    {
        $payload = [];
        foreach (self::LISTS as $name => $fields) {
            $source = $name === 'cloud_app' ? 'cloudapp' : $name;
            $list = $data[$source] ?? [];
            if (is_array($list) || $list instanceof \ArrayAccess) {
                $list = $list['list'] ?? $list;
            }
            $payload[$name] = [];
            foreach (is_iterable($list) ? $list : [] as $item) {
                if (is_object($item) && !($item instanceof \ArrayAccess)) {
                    $item = get_object_vars($item);
                }
                if (!is_array($item) && !($item instanceof \ArrayAccess)) {
                    continue;
                }
                $row = [];
                foreach ($fields as $field) {
                    $value = $name === 'friend' && $field === 'title'
                        ? ($item['titile'] ?? $item['title'] ?? '')
                        : ($item[$field] ?? '');
                    $row[$field] = $field === 'isJump' ? (int) self::text($value) : self::text($value);
                }
                $payload[$name][] = $row;
            }
        }
        $payload['theme'] = (object) array_map([self::class, 'text'], (array) ($data['indexTheme'] ?? []));
        $payload['global'] = $alternateFooter && isset($data['group'])
            ? (object) $data['group']
            : (object) array_map([self::class, 'text'], (array) ($data['footer'] ?? []));
        $payload['globalcode'] = (object) ($data['globalcode'] ?? []);

        return json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_INVALID_UTF8_SUBSTITUTE) ?: '{}';
    }

    private static function text($value): string
    {
        return is_scalar($value) ? (string) $value : '';
    }
}
