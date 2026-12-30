import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Select the two server-owned cart layout branches without requiring ThinkPHP.
export function renderClientareaTemplate(html, { cart = false, root = 'HeziPlus', cartMode = '0', homeTheme = '1' } = {}) {
    const setting = String(cartMode) === '1' ? '1' : '0'
    const rendered = html.replace(/\{php\}if \(input\('get\.view'\) === 'cart'\):\{\/php\}([\s\S]*?)\{php\}else:\{\/php\}([\s\S]*?)\{php\}endif;\{\/php\}/g, (_, site, member) => cart ? site : member)
        .replaceAll("{:hui_set_theme('cart_url')}", setting)
        .replaceAll("{:function_exists('hui_set_theme') && in_array(hui_set_theme('client_url'), [0, '0'], true) ? '0' : '1'}", String(homeTheme) === '0' ? '0' : '1')
    if (!cart) return rendered

    const data = readFileSync(resolve('dev/heziyunData.js'), 'utf8')
    return rendered.replace(/\{include file="(header|footer)"\}/g, (_, name) => readFileSync(resolve(root, `${name}.html`), 'utf8'))
        .replaceAll("{:hui_set_theme('cart_url')}", setting)
        .replace(/<script\b[^>]*\bid="Heziyun-data"[^>]*>[\s\S]*?<\/script>/g, () => `<script id="Heziyun-data">${data}</script>`)
        .replace(/\{php\}[\s\S]*?\{\/php\}/g, '')
        .replace(/\{(?:\$[^}]*|if\s+condition=[^}]*|\/if|else\s*\/?|include\s+[^}]*)\}/g, '')
}
