#!/usr/bin/env python3
"""仓库完整性自检：PHP/JS 语法、ZIP 完整性与加密/授权残留检查。"""
import os, re, sys, zipfile, subprocess, concurrent.futures

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'node_modules', '.git', '.tmp', '__pycache__'}

PHP = os.environ.get('PHP_BIN', 'php')
NODE = os.environ.get('NODE_BIN', 'node')

FORBIDDEN = [
    ('AES 加密包装', re.compile(r'hezi-module:v4:')),
    ('远程授权接口', re.compile(r'user\.divcloud\.cn|PRODUCT_API')),
    ('授权拒绝页', re.compile(r'LicenseDenied|hezi-license-blocked')),
    ('授权公钥入口', re.compile(r'PUBLIC_KEY.*BEGIN PUBLIC KEY|/abc\.js')),
    ('前端授权插件', re.compile(r'jwtVerifier|coreRequest\.js')),
    ('字符串数组混淆', re.compile(r'hezi_[0-9a-f]{10}_0x[0-9a-f]+')),
]

def walk_files():
    for dp, dn, fn in os.walk(ROOT):
        dn[:] = [d for d in dn if d not in SKIP_DIRS]
        for f in fn:
            yield os.path.join(dp, f)

def lint_php(p):
    r = subprocess.run([PHP, '-l', p], capture_output=True, text=True)
    return None if r.returncode == 0 else (os.path.relpath(p, ROOT), r.stdout.strip()[:200])

def lint_js(p):
    r = subprocess.run([NODE, '--check', p], capture_output=True, text=True)
    return None if r.returncode == 0 else (os.path.relpath(p, ROOT), r.stderr.strip()[:200])

def check_zip(p):
    try:
        with zipfile.ZipFile(p) as z:
            bad = z.testzip()
            if bad: return (os.path.relpath(p, ROOT), 'CRC failed: ' + bad)
            for name in z.namelist():
                if name.lower().endswith(('.php', '.html', '.js')):
                    data = z.read(name)
                    for label, pat in FORBIDDEN:
                        if pat.search(data.decode('latin1')):
                            return (os.path.relpath(p, ROOT) + '::' + name, label)
    except Exception as e:
        return (os.path.relpath(p, ROOT), str(e))
    return None

def main():
    files = list(walk_files())
    phps = [p for p in files if p.lower().endswith('.php')]
    jss = [p for p in files if p.lower().endswith(('.js', '.mjs', '.cjs'))]
    zips = [p for p in files if p.lower().endswith('.zip')]
    others = [p for p in files if p.lower().endswith(('.html', '.htm', '.phtml', '.md', '.json', '.css'))]

    errors = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        for r in ex.map(lint_php, phps):
            if r: errors.append(('PHP 语法', r))
        for r in ex.map(lint_js, jss):
            if r: errors.append(('JS 语法', r))
        for r in ex.map(check_zip, zips):
            if r: errors.append(('压缩包', r))

    for p in others + [z for z in zips]:
        try:
            if p in zips: continue
            text = open(p, 'rb').read().decode('latin1')
            for label, pat in FORBIDDEN:
                if pat.search(text):
                    errors.append(('残留检查', (os.path.relpath(p, ROOT), label)))
                    break
        except Exception:
            pass

    print('PHP %d, JS %d, ZIP %d, 其他文本 %d' % (len(phps), len(jss), len(zips), len(others)))
    if errors:
        print('发现 %d 个问题：' % len(errors))
        for kind, item in errors[:40]:
            print('  [%s] %s -> %s' % (kind, item[0], item[1]))
        return 1
    print('全部检查通过')
    return 0

if __name__ == '__main__':
    sys.exit(main())
