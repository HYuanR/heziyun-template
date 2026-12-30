import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { babelParse, parse } from 'vue/compiler-sfc'
import { toTraditional, withTraditional } from '../src/i18n/traditional.js'

const workspace = resolve('.')
const traditionalFile = resolve('src/i18n/traditional.js')
const modules = new Map()
export function walk(node, visit) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) { node.forEach(item => walk(item, visit)); return }
  if (node.type) visit(node)
  for (const [key, value] of Object.entries(node)) if (!['loc', 'extra', 'comments', 'tokens'].includes(key)) walk(value, visit)
}
function moduleFile(specifier, owner) {
  const target = specifier.startsWith('@/') ? resolve(workspace, 'src', specifier.slice(2))
    : specifier.startsWith('.') ? resolve(dirname(owner), specifier) : resolve(workspace, specifier.replace(/^\//, ''))
  const file = [target, `${target}.js`, join(target, 'index.js')].find(candidate => existsSync(candidate) && statSync(candidate).isFile())
  assert.ok(file, `${owner}: translation module not found: ${specifier}`)
  return file
}
function environment(source, file) {
  const tree = babelParse(source, { sourceType: 'module', plugins: ['typescript'] })
  const bindings = new Map(), imports = new Map(), exports = new Map(), values = new Map()
  for (const node of tree.program.body) {
    if (node.type === 'ImportDeclaration') for (const item of node.specifiers) imports.set(item.local.name, { source: node.source.value, name: item.type === 'ImportDefaultSpecifier' ? 'default' : item.imported?.name })
    const declaration = node.type === 'ExportNamedDeclaration' ? node.declaration : node
    if (declaration?.type === 'VariableDeclaration') for (const item of declaration.declarations) if (item.id.type === 'Identifier') bindings.set(item.id.name, item.init)
    if (node.type === 'ExportDefaultDeclaration') exports.set('default', node.declaration)
    if (node.type === 'ExportNamedDeclaration') {
      if (declaration?.type === 'VariableDeclaration') for (const item of declaration.declarations) exports.set(item.id.name, item.id)
      for (const item of node.specifiers || []) exports.set(item.exported.name, item.local)
    }
  }
  function value(name) {
    if (values.has(name)) return values.get(name)
    let result
    if (bindings.has(name)) result = evaluate(bindings.get(name))
    else if (imports.has(name)) {
      const imported = imports.get(name), target = moduleFile(imported.source, file)
      if (target === traditionalFile) result = { withTraditional, toTraditional }[imported.name]
      else {
        if (!modules.has(target)) modules.set(target, environment(readFileSync(target, 'utf8'), target))
        result = modules.get(target).exported(imported.name)
      }
    } else assert.fail(`${file}: unsupported translation binding ${name}`)
    values.set(name, result)
    return result
  }
  function evaluate(node) {
    assert.ok(node, `${file}: missing translation expression`)
    if (['StringLiteral', 'NumericLiteral', 'BooleanLiteral'].includes(node.type)) return node.value
    if (node.type === 'NullLiteral') return null
    if (node.type === 'Identifier') return value(node.name)
    if (node.type === 'ArrayExpression') return node.elements.map(evaluate)
    if (node.type === 'TSAsExpression') return evaluate(node.expression)
    if (node.type === 'ObjectExpression') {
      const result = {}, keys = new Set()
      for (const property of node.properties) {
        if (property.type === 'SpreadElement') { Object.assign(result, evaluate(property.argument)); continue }
        const key = property.computed ? evaluate(property.key) : property.key.name ?? property.key.value
        assert.ok(!keys.has(key), `${file}: duplicate translation ${key}`)
        keys.add(key); result[key] = evaluate(property.value)
      }
      return result
    }
    if (node.type === 'CallExpression') {
      const fn = evaluate(node.callee)
      assert.ok([withTraditional, toTraditional].includes(fn), `${file}: only project translation helpers may evaluate dictionary calls`)
      return fn(...node.arguments.map(evaluate))
    }
    if (node.type === 'TemplateLiteral') return node.quasis.map((part, index) => part.value.cooked + (node.expressions[index] ? evaluate(node.expressions[index]) : '')).join('')
    if (node.type === 'MemberExpression') return evaluate(node.object)[node.computed ? evaluate(node.property) : node.property.name]
    if (node.type === 'BinaryExpression' && node.operator === '+') return evaluate(node.left) + evaluate(node.right)
    assert.fail(`${file}: unsupported translation expression ${node.type}`)
  }
  return { tree, imports, evaluate, exported: name => { assert.ok(exports.has(name), `${file}: missing translation export ${name}`); return evaluate(exports.get(name)) } }
}
function literal(node) {
  return node?.type === 'StringLiteral' ? node.value : node?.type === 'TemplateLiteral' && !node.expressions.length ? node.quasis[0].value.cooked : null
}
const propertyName = property => property.key?.name ?? property.key?.value
export function inspectTranslations(source, file) {
  const descriptor = file.endsWith('.vue') ? parse(source, { filename: file }).descriptor : null
  const scripts = descriptor ? [descriptor.script, descriptor.scriptSetup].filter(Boolean).map(script => script.content) : [source]
  const translators = new Map(), composers = new Map(), dictionaries = [], references = []
  const environments = scripts.map(script => environment(script, file))
  for (const env of environments) walk(env.tree, node => {
    if (node.type !== 'VariableDeclarator' || node.init?.type !== 'CallExpression' || node.init.callee.type !== 'Identifier') return
    const imported = env.imports.get(node.init.callee.name)
    if (imported?.source !== 'vue-i18n' || imported.name !== 'useI18n') return
    const options = node.init.arguments[0]
    const properties = options?.type === 'ObjectExpression' ? options.properties : []
    const message = properties.find(property => propertyName(property) === 'messages')?.value
    const scope = literal(properties.find(property => propertyName(property) === 'useScope')?.value)
    const local = scope === 'local' || Boolean(message && scope !== 'global')
    const messages = local ? env.evaluate(message) : null
    if (local) { assert.ok(messages && typeof messages === 'object', `${file}: local composer requires a dictionary`); dictionaries.push(messages) }
    if (node.id.type === 'ObjectPattern') for (const property of node.id.properties) if (property.key?.name === 't') translators.set(property.value.name, messages)
    if (node.id.type === 'Identifier') composers.set(node.id.name, messages)
  })
  const addReference = (callee, key) => {
    if (key === null) return
    if (callee.type === 'Identifier' && (['t', '$t'].includes(callee.name) || translators.has(callee.name))) references.push({ key, messages: callee.name === '$t' ? null : translators.get(callee.name) || null })
    if (callee.type === 'MemberExpression' && !callee.computed && ['t', '$t'].includes(callee.property.name)) references.push({ key, messages: callee.object.type === 'Identifier' ? composers.get(callee.object.name) || null : null })
  }
  for (const env of environments) walk(env.tree, node => { if (node.type === 'CallExpression') addReference(node.callee, literal(node.arguments[0])) })
  if (descriptor?.template) {
    const names = [...new Set(['t', '$t', ...translators.keys()])].map(name => name.replace(/[$]/g, '\\$')).join('|')
    const pattern = new RegExp(`(?<![\\w$])(${names})\\(\\s*(['"])([^'"\\n]+)\\2`, 'g')
    for (const match of descriptor.template.content.matchAll(pattern)) references.push({ key: match[3], messages: match[1] === '$t' ? null : translators.get(match[1]) || null })
  }
  return { dictionaries, references }
}
