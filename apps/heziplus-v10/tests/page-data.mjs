import assert from 'node:assert/strict'
import { parseHeziyunData, readPageData } from '../src/utils/heziyunData.js'

let script = null
globalThis.document = { getElementById: id => id === 'Heziyun-data' ? script : null }
try {
    assert.equal(readPageData(), null)
    script = { type: 'application/json', textContent: '{"theme":{"head":"1"},"head":[]}' }
    const header = readPageData()
    assert.equal(header.theme.head, '1')
    assert.equal(readPageData(), header, 'Public page and footer reuse the header snapshot')
    const editable = parseHeziyunData()
    editable.head.push('test')
    assert.deepEqual(header.head, [], 'Mutable callers still receive their own data')

    script.textContent = '{"theme":{"head":"2"}}'
    const changed = readPageData()
    assert.equal(changed.theme.head, '2')
    script = { ...script }
    assert.notEqual(readPageData(), changed, 'A new script node has its own lifetime')

    script = { type: '', textContent: "var theme = { head: '1' }\nvar head = []" }
    assert.deepEqual(readPageData(), { theme: { head: '1' }, head: [] })
    assert.notEqual(readPageData(), readPageData(), 'Legacy scripts keep their own parsing behavior')
} finally {
    delete globalThis.document
}
console.log('PASS page data sharing, isolation, replacement and legacy script handling')
