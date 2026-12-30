<?php
namespace addon\idcsmart_huixinyun\logic;

use InvalidArgumentException;
use DateTimeImmutable;
use DateTimeZone;

/** Shared field contract for the administrator and the read-only public feed. */
final class SiteContent
{
    public const TABLE = 'addon_idcsmart_huixinyun_site_content';
    public const LIMIT = 524288;

    public static function schema(): array
    {
        $map = [];
        foreach (glob(__DIR__.'/site-content/*.json') as $file) {
            foreach (json_decode(file_get_contents($file), true, 32, JSON_THROW_ON_ERROR) as $section) {
                if (isset($map[$section['key']])) throw new \LogicException('Duplicate section');
                $map[$section['key']] = $section;
            }
        }
        foreach ($map as $key => $definition) {
            if (isset($definition['extend'])) $map[$key]['fields'] = $map[$definition['extend']]['fields'];
        }
        if (!$map) throw new \LogicException('No schema');
        return $map;
    }

    // Each form receives only its own settings, option labels and cross-page usage hints.
    public static function editor(string $key, array $schema, array $rows): array
    {
        $records = isset($rows[$key]) ? [$key=>$rows[$key]] : [];
        $sections = [$key=>$schema[$key]];
        $usage = [];
        $collect = function (array $fields) use (&$collect, &$sections, &$records, $schema, $rows, $key) {
            foreach ($fields as $field) {
                if (!empty($field['fields'])) $collect($field['fields']);
                if (empty($field['source'])) continue;
                [$source,$list] = explode('.', $field['source'], 2);
                if ($source === $key || !isset($schema[$source])) continue;
                $sections[$source] = ['key'=>$source,'label'=>$schema[$source]['label'],'fields'=>[]];
                $data = (array)($rows[$source]['content'] ?? []);
                $keys = array_flip(['id','enabled','title','name','label','value','heading','file','question','endAt']);
                $records[$source]['content'][$list] = array_map(function ($item) use ($keys, $source) {
                    $option = array_intersect_key($item, $keys);
                    if (empty($item['enabled'])) $option['issue'] = '已停用';
                    elseif (!empty($item['endAt']) && self::stamp($item['endAt'], true) <= time()) $option['issue'] = '已过期';
                    elseif ($source === 'contacts' && empty($item['image']) && empty($item['url']) && empty($item['value'])) $option['issue'] = '待补资料';
                    elseif ($source === 'contactGroups' && empty($item['members']) && empty($item['backup'])) $option['issue'] = '未选择成员';
                    return $option;
                }, $data[$list] ?? []);
            }
        };
        $collect($schema[$key]['fields']);
        $scan = function (array $fields, array $data, string $title) use (&$scan, &$usage, $key) {
            foreach ($fields as $field) {
                $raw = $data[$field['key']] ?? null;
                if (!$raw) continue;
                if ($field['type'] === 'list') {
                    foreach ($raw as $item) $scan($field['fields'], $item, $title);
                } elseif (strpos($field['source'] ?? '', $key.'.') === 0) {
                    foreach ((array)$raw as $id) $usage[$id][] = $title.' / '.$field['label'];
                }
            }
        };
        foreach ($rows as $name=>$record) {
            if ($name !== $key && isset($schema[$name])) {
                $scan($schema[$name]['fields'], (array)$record['content'], $schema[$name]['label']);
            }
        }
        $view = ['sections'=>array_values($sections),'records'=>(object)$records,'usages'=>(object)$usage];
        if ($key === 'contacts' || $key === 'contactGroups') {
            $view['locations'] = (object)self::contactLocations($key, $rows);
        }
        return $view;
    }

    // Report assignments, including indirect ones. Never mark a disabled placement as live.
    private static function contactLocations(string $key, array $rows): array
    {
        $footer = (array)($rows['footerContacts']['content'] ?? []);
        $side = (array)($rows['siteSidebar']['content'] ?? []);
        $groups = (array)($rows['contactGroups']['content'] ?? []);
        $byId = array_column($groups['items'] ?? [], null, 'id');
        $locations = [];
        $add = function ($id, string $location, bool $custom, array $row, bool $groupOn = true) use (&$locations) {
            if (!$id) return;
            $note = !$custom ? '未开启' : (empty($row['enabled']) || !$groupOn ? '已关闭' : '');
            if (!$note) $note = ['mobile'=>'仅手机','desktop'=>'仅电脑'][$row['device'] ?? ''] ?? '';
            if (!$note && in_array($row['scope'] ?? '', ['include','exclude'], true)) $note = '部分页面';
            $label = $location.($note ? '（'.$note.'）' : '');
            if (!in_array($label, $locations[$id] ?? [], true)) $locations[$id][] = $label;
        };
        if ($key === 'contacts') {
            foreach ($footer['placements'] ?? [] as $item) {
                $add($item['contact'] ?? '', '页脚', !empty($footer['custom']), $item);
                $add($item['fallback'] ?? '', '页脚备用', !empty($footer['custom']), $item);
            }
        }
        foreach ($side['items'] ?? [] as $item) {
            $custom = !empty($side['custom']);
            if (($item['kind'] ?? '') === 'contacts' && $key === 'contacts') {
                foreach ($item['members'] ?? [] as $id) $add($id, '侧边浮窗', $custom, $item);
            }
            if (($item['kind'] ?? '') !== 'group') continue;
            $id = $item['group'] ?? '';
            if ($key === 'contactGroups') {
                $add($id, '侧边浮窗', $custom, $item);
            } elseif (isset($byId[$id])) {
                $group = $byId[$id];
                foreach ($group['members'] ?? [] as $member) {
                    $add($member, '侧边浮窗 · 客服组', $custom, $item, !empty($group['enabled']));
                }
                $add($group['backup'] ?? '', '侧边浮窗 · 组内备用', $custom, $item, !empty($group['enabled']));
            }
        }
        return $locations;
    }

    public static function language($input): string
    {
        $code = strtolower((string)$input);
        if (in_array($code, ['zh-tw','zh-hk','zh-hant','zh_tw','zh-hant-tw'], true)) return 'zh-tw';
        return strpos($code, 'en') === 0 ? 'en-us' : 'zh-cn';
    }

    private static function stamp($value, bool $end = false): int
    {
        if (empty($value)) return 0;
        $zone = new DateTimeZone('Asia/Shanghai');
        $date = new DateTimeImmutable($value, $zone);
        if ($end && strlen($value) === 10) $date = $date->modify('+1 day');
        return $date->getTimestamp();
    }

    private static function scalar(array $field, $input)
    {
        $type = $field['type'];
        $fail = function ($hint) use ($field) { throw new InvalidArgumentException($field['label'].'：'.$hint); };
        if ($type === 'switch') {
            if (!in_array($input, [true,false,0,1,'0','1'], true)) $fail('请选择开启或关闭');
            return (bool)$input;
        }
        if ($type === 'refs') {
            if (!is_array($input) || count($input)>200) $fail('请重新选择');
            foreach ($input as $id) if (!is_string($id) || !preg_match('/^[a-zA-Z0-9_.:-]{1,90}$/D', $id)) $fail('选择项无效');
            return array_values(array_unique($input));
        }
        if (!is_scalar($input)) $fail('内容格式不正确');
        $s = trim((string)$input);
        if ($s === '') return '';
        if (strlen($s) > ($type==='textarea' ? 30000 : 2500)) $fail('内容过长');
        if (in_array($type, ['image','article','url'], true)) {
            $allowed = '~^(?:https?://[^/\s]+(?:[/?#].*)?|/(?!/).*|[A-Za-z0-9_.-]+\.html?(?:[?#].*)?)$~iD';
            $contact = $type === 'url' && preg_match('~^(?:mailto:[^@\s]+@[^@\s]+|tel:\+?[0-9 ()-]+|[?#].+)$~iD', $s);
            if (preg_match('~[\x00-\x1f\x7f<>\\\\]~', $s) || (!$contact && !preg_match($allowed, $s))) $fail('请使用站内路径或有效的网页地址');
        }
        if ($type==='number') {
            if (!is_numeric($s) || !is_finite((float)$s) || (float)$s < ($field['min'] ?? -1000000000) || (float)$s > ($field['max'] ?? 1000000000)) $fail('超出允许的数值范围');
            return $s + 0;
        }
        if ($type==='select') {
            foreach ($field['options'] as $option) if ((string)$option['value']===$s) return $option['value'];
            $fail('不在可选范围内');
        }
        if (in_array($type, ['product','category'], true) && !preg_match('/^[1-9]\d{0,14}$/D', $s)) $fail('请重新选择');
        if ($type==='ref' && !preg_match('/^[a-zA-Z0-9_.:-]{1,90}$/D', $s)) $fail('请选择有效记录');
        $format = ['date'=>'Y-m-d','time'=>'H:i','datetime'=>'Y-m-d\TH:i'][$type] ?? '';
        if ($format) {
            $date = DateTimeImmutable::createFromFormat('!'.$format, $s);
            if (!$date || $date->format($format) !== $s) $fail('时间格式有误');
        }
        return $s;
    }

    public static function validate(array $fields, array $input): array
    {
        $out = [];
        foreach ($fields as $field) {
            $name = $field['key'];
            $raw = $input[$name] ?? null;
            if ($raw === null || $raw === '') {
                if (!empty($field['required'])) throw new InvalidArgumentException('请填写'.$field['label']);
                continue;
            }
            if ($field['type'] !== 'list') {
                $out[$name] = self::scalar($field, $raw);
                continue;
            }
            if (!is_array($raw) || count($raw) > 300) throw new InvalidArgumentException($field['label'].'最多 300 项');
            $out[$name] = [];
            $ids = [];
            foreach ($raw as $i=>$row) {
                $id = $row['id'] ?? '';
                if (!is_string($id) || !preg_match('/^[a-zA-Z0-9_.:-]{1,90}$/D', $id) || isset($ids[$id])) {
                    throw new InvalidArgumentException($field['label'].'有无效或重复的编号，请重新添加');
                }
                $ids[$id] = true;
                try {
                    $item = self::validate($field['fields'], $row);
                } catch (InvalidArgumentException $e) {
                    throw new InvalidArgumentException($field['label'].'第 '.($i+1).' 项 · '.$e->getMessage());
                }
                $out[$name][] = ['id'=>$id, 'enabled'=>!in_array($row['enabled'] ?? true, [0,'0',false], true)] + $item;
            }
        }
        if (!empty($out['maintenanceStart']) && !empty($out['maintenanceEnd']) && $out['maintenanceEnd'] <= $out['maintenanceStart']) {
            throw new InvalidArgumentException('预计恢复时间应晚于维护开始时间');
        }
        $from = self::stamp($out['startAt'] ?? '');
        $to = self::stamp($out['endAt'] ?? '', true);
        if ($from && $to && $to <= $from) throw new InvalidArgumentException('结束时间需晚于开始时间');
        return $out;
    }

    // Filter before serializing. Disabled or scheduled records never reach visitors.
    private static function visible(array $item, int $now, int &$next): ?array
    {
        if (isset($item['enabled']) && !$item['enabled']) return null;
        $start = self::stamp($item['startAt'] ?? '');
        $end = self::stamp($item['endAt'] ?? '', true);
        if ($end && $end <= $now) return null;
        if ($start > $now) { $next = min($next, $start); return null; }
        if ($end) $next = min($next,$end);
        foreach ($item as $key=>$value) {
            if (!is_array($value)) continue;
            $list = [];
            foreach ($value as $v) {
                $row = is_array($v) ? self::visible($v, $now, $next) : $v;
                if (is_array($v) && in_array($key, ['bannerRules','quickRules','appRules','partnerRules'], true)
                    && ($row === null || !empty($row['hidden']))) {
                    // Keep just the ID to suppress the original row, never its unpublished fields.
                    $list[] = ['id'=>$v['id'], 'hidden'=>true];
                } elseif ($row !== null) $list[] = $row;
            }
            $item[$key] = $list;
        }
        return $item;
    }

    public static function snapshot(array $rows, string $scope, int $now): array
    {
        $data = [];
        $next = PHP_INT_MAX;
        foreach ($rows as $key=>$row) {
            $auth = strpos($key, 'auth') === 0;
            if ($scope === 'auth' ? (!$auth && !in_array($key, ['contacts','contactGroups'], true)) : $auth) continue;
            $value = self::visible($row, $now, $next);
            if ($value) $data[$key] = $value;
        }
        return ['status'=>200,'data'=>(object)$data,'refreshAfter'=>$next === PHP_INT_MAX ? 0 : $next-$now];
    }
}
