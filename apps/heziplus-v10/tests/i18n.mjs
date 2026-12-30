import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createI18n } from 'vue-i18n'
import arcoCN from '@arco-design/web-vue/lib/locale/lang/zh-cn.js'
import arcoHK from '@arco-design/web-vue/lib/locale/lang/zh-tw.js'
import arcoUS from '@arco-design/web-vue/lib/locale/lang/en-us.js'
import { babelParse } from 'vue/compiler-sfc'
import zh from '../src/lang/zh-CN.js'
import en from '../src/lang/en-US.js'
import { toTraditional } from '../src/i18n/traditional.js'
import { inspectTranslations } from './i18n-source.mjs'

for (const locale of ['zh-CN', 'en-US']) {
  const tree = babelParse(readFileSync(`src/lang/${locale}.js`, 'utf8'), { sourceType: 'module' })
  const checkDuplicates = (object, path = '') => {
    const keys = new Set()
    for (const property of object.properties) {
      const key = property.key.name ?? property.key.value
      assert.ok(!keys.has(key), `${locale}: duplicate translation ${path}${key}`)
      keys.add(key)
      if (property.value.type === 'ObjectExpression') checkDuplicates(property.value, `${path}${key}.`)
    }
  }
  checkDuplicates(tree.program.body.find(node => node.type === 'ExportDefaultDeclaration').declaration)
}

const flatten = (object, prefix = '') => Object.entries(object).flatMap(([key, value]) =>
  typeof value === 'object' && value !== null
    ? flatten(value, `${prefix}${key}.`)
    : [[`${prefix}${key}`, value]],
)
const globalMessages = { 'zh-CN': zh, 'en-US': en, 'zh-HK': toTraditional(zh) }
function checkDictionary(messages, owner) {
  const dictionaries = Object.fromEntries(Object.entries(messages).map(([locale, dictionary]) => [locale, Object.fromEntries(flatten(dictionary))]))
  for (const locale of ['zh-CN', 'en-US', 'zh-HK']) {
    assert.ok(dictionaries[locale], `${owner}: missing ${locale} dictionary`)
    assert.deepEqual(Object.keys(dictionaries['zh-CN']).sort(), Object.keys(dictionaries[locale]).sort(), `${owner}: ${locale} must contain the same keys`)
  }
  for (const key of Object.keys(dictionaries['zh-CN'])) {
    const parameters = message => [...message.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
    for (const locale of ['en-US', 'zh-HK']) assert.deepEqual(parameters(dictionaries['zh-CN'][key]), parameters(dictionaries[locale][key]), `${owner}: ${key} must use the same ${locale} interpolation parameters`)
  }
  for (const [locale, messages] of Object.entries(dictionaries)) {
    const i18n = createI18n({ legacy: false, locale, messages: { [locale]: { ...messages } }, flatJson: true })
    for (const [key, message] of Object.entries(messages)) {
      // English omits the Chinese measure words after the numeric card counters.
      if (locale === 'en-US' && /[\\/]home[\\/]HeziHomeCards\.vue$/.test(owner) &&
          ['ticketUnit', 'orderUnit', 'productUnit'].includes(key)) {
        assert.equal(message, '', `${owner}: English counters render the number alone`)
        continue
      }
      assert.ok(typeof message === 'string' && message.trim(), `${owner}: ${locale}: ${key} must contain text`)
      const errors = []
      const originalError = console.error
      try {
        console.error = (...args) => errors.push(args.join(' '))
        i18n.global.t(key, Object.fromEntries([...message.matchAll(/\{(\w+)\}/g)].map(match => [match[1], '1'])))
      } finally {
        console.error = originalError
      }
      assert.deepEqual(errors, [], `${owner}: ${locale}: ${key} must compile without errors`)
      if (locale === 'en-US') assert.doesNotMatch(message, /[\u3400-\u9fff]/u, `${owner}: ${key} must have an English translation`)
    }
  }
  return dictionaries
}
const dictionaries = checkDictionary(globalMessages, 'global')
// Match src/i18n/index.js, which also exposes Arco translations to page templates.
for (const [locale, arco] of Object.entries({ 'zh-CN': arcoCN, 'zh-HK': arcoHK, 'en-US': arcoUS })) {
  dictionaries[locale] = { ...Object.fromEntries(flatten(arco)), ...dictionaries[locale] }
}

const collect = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const path = join(directory, entry.name)
  return entry.isDirectory() ? collect(path) : /\.(vue|js)$/.test(path) ? [path] : []
})
let references = 0
let localComposers = 0
const checked = new WeakMap()
function checkReference(reference, path) {
  const local = reference.messages ? checked.get(reference.messages) : null
  for (const [locale, messages] of Object.entries(dictionaries)) {
    assert.ok(Object.hasOwn(local?.[locale] || {}, reference.key) || Object.hasOwn(messages, reference.key), `${path}: missing ${locale} translation for ${reference.key}`)
  }
}
// Guard the checker itself: local aliases must resolve locally, global fallback stays valid,
// and missing local keys/interpolation drift must still fail instead of being skipped.
const probe = inspectTranslations(`<script setup>
import { useI18n } from 'vue-i18n'
import { withTraditional } from '@/i18n/traditional.js'
const { t: localT } = useI18n({ useScope: 'local', messages: withTraditional({ 'zh-CN': { localOnly: '確認 {name}' }, 'en-US': { localOnly: 'Confirm {name}' } }) })
localT('localOnly'); localT('request.failed')
const global = useI18n({ useScope: 'global' }); global.t('request.failed')
</script><template>{{ localT('localOnly') }} {{ $t('request.failed') }}</template>`, resolve('src/i18n-probe.vue'))
checked.set(probe.dictionaries[0], checkDictionary(probe.dictionaries[0], 'scope probe'))
assert.equal(probe.references.length, 5)
probe.references.forEach(reference => checkReference(reference, 'scope probe'))
assert.throws(() => checkReference({ key: 'missingLocalProbe', messages: probe.dictionaries[0] }, 'scope probe'), /missing zh-CN translation/)
assert.throws(() => checkDictionary({ 'zh-CN': { key: '{name}' }, 'en-US': { key: '{other}' }, 'zh-HK': { key: '{name}' } }, 'parameter probe'), /interpolation/)
for (const path of collect('src')) {
  const source = readFileSync(path, 'utf8')
  const inspected = inspectTranslations(source, resolve(path))
  for (const messages of inspected.dictionaries) {
    if (!checked.has(messages)) checked.set(messages, checkDictionary(messages, path))
    localComposers++
  }
  for (const reference of inspected.references) {
    checkReference(reference, path)
    references++
  }
}
console.log(`Translation checks passed: ${Object.keys(dictionaries['zh-CN']).length} global keys per language, ${localComposers} local composers, ${references} references; Chinese/English/Traditional key, interpolation and message compilation parity.`)
