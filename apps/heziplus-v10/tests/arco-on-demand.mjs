import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { parseAst } from 'vite'
import { parse } from 'vue/compiler-sfc'
import { arcoOnDemandPlugin } from '../build/arcoOnDemandPlugin.js'

const require = createRequire(import.meta.url)
const plugin = arcoOnDemandPlugin()
const styles = new Set()
let checked = 0

function check(code, id) {
    const result = plugin.transform.call({ parse: parseAst }, code, id)
    if (!result) return
    assert.ok(result.code.startsWith(code + '\n'), 'Style imports preserve the original script')
    for (const statement of parseAst(result.code.slice(code.length)).body) {
        assert.equal(statement.type, 'ImportDeclaration')
        require.resolve(statement.source.value)
        styles.add(statement.source.value)
    }
    checked++
}

function scan(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name)
        if (entry.isDirectory()) scan(path)
        else if (/\.(vue|js)$/.test(path)) {
            const source = readFileSync(path, 'utf8')
            assert.ok(!source.includes("import '@arco-design/web-vue/dist/arco.css'"), path + ' uses on-demand styles')
            if (path.endsWith('.vue')) {
                const { descriptor } = parse(source)
                for (const script of [descriptor.script, descriptor.scriptSetup]) {
                    if (script) check(script.content, path)
                }
            } else check(source, path)
        }
    }
}

scan('src')
check("import { Message, Notification, Modal } from '@arco-design/web-vue'", 'services.js')
for (const component of ['message', 'notification', 'modal', 'input', 'table', 'form', 'dropdown', 'tabs', 'avatar']) {
    assert.ok(styles.has(`@arco-design/web-vue/es/${component}/style/css.js`), component + ' has its official styles')
}
assert.ok(checked > 0)
assert.equal(plugin.transform.call({ parse: () => assert.fail('Dependencies must be excluded') },
    "import { Button } from '@arco-design/web-vue'", '/node_modules/example/index.js'), null)
console.log(`PASS Arco on-demand styles for ${checked} project scripts and ${styles.size} component styles, including service APIs`)
