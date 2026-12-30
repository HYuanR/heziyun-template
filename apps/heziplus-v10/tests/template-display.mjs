import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { sectionForDisplay } from '../src/site-content/useSiteSection.js'

const folder = new URL('../src/site-content/schema/', import.meta.url)
let checked = 0
for (const file of readdirSync(folder).filter(name => name.endsWith('.json'))) {
    const sections = JSON.parse(readFileSync(new URL(file, folder)))
    for (const { key, fields = [] } of sections) {
        for (const field of fields) {
            if (field.fields) sections.push({ key: key + '.' + field.key, fields: field.fields })
        }
        for (const flag of fields.filter(f => f.type === 'switch' && f.key.startsWith('custom'))) {
            const onlySwitch = Object.freeze({ [flag.key]: true })
            assert.equal(sectionForDisplay(key, onlySwitch)[flag.key], false, key + '.' + flag.key)
            const lists = fields.filter(f => ['refs', 'list'].includes(f.type))
            const matches = lists.filter(f => sectionForDisplay(key, { ...onlySwitch, [f.key]: [] })[flag.key])
            assert.equal(matches.length, 1, key + '.' + flag.key + ' needs exactly one source list')
            const active = { ...onlySwitch, [matches[0].key]: [{ id: 'example' }] }
            assert.equal(sectionForDisplay(key, active), active)
            checked++
        }
    }
}
const footer = { custom: true, heading: '联系我们' }
assert.equal(sectionForDisplay('footerContacts', footer), footer)
assert.deepEqual(sectionForDisplay('footerServices', { custom: true, customFriends: true, friends: [] }),
    { custom: false, customFriends: true, friends: [] })
assert.deepEqual(sectionForDisplay('siteNavigation', { custom: true, links: [] }), { custom: false, links: [] })
assert.ok(checked >= 47)
console.log('PASS', checked, 'template switches preserve untouched content and respect deliberately emptied lists')
