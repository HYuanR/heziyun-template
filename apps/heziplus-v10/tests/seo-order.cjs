const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const {compile, createRenderer, h} = require('vue')
const {admin, installed} = require('./helpers/admin-fixture.cjs')

const html = fs.readFileSync(admin + '/seo_new.html', 'utf8')
assert.doesNotMatch(html, /SEARCH ENGINE OPTIMIZATION/)
assert.match(html, /<h1 class="page-title">SEO 管理<\/h1>/)
compile(html.slice(html.indexOf('<div id="content"'), html.indexOf('<!-- API')))

async function check(count, reverse) {
  let rows = Array.from({length: count}, (_, i) => ({
    id: String(i * 2 + 1), name: '记录' + i, title: '标题' + i, page: 'index'
  }))
  const nextId = count * 2 + 1
  const errors = []
  const Axios = {async get(url, {params}) {
    let data
    if (url === '/huixin/getSeo') {
      assert.equal(params.sort, 'asc')
      const offset = (params.page - 1) * params.limit
      const ordered = reverse ? rows.slice().reverse() : rows
      data = {count: String(rows.length), list: ordered.slice(offset, offset + params.limit)}
    } else if (url === '/huixin/addSeo') {
      if (params.id) Object.assign(rows.find(row => Number(row.id) === params.id), params)
      else rows.push({...params, id: String(nextId)})
    } else if (url === '/huixin/delSeo') {
      rows = rows.filter(row => Number(row.id) !== params.id)
    } else throw Error(url)
    return {data: {code: 200, data}}
  }}
  let view
  const HuixinAdmin = {mount(root, options) {
    const renderer = createRenderer({createElement: () => ({}), insert() {}})
    const app = renderer.createApp({...options, render: () => h('div')})
    app.config.globalProperties.$message = {success() {}, error: msg => errors.push(msg)}
    view = app.mount(root)
  }}
  const context = vm.createContext({Axios, window: {HuixinAdmin}, document: {getElementsByClassName: () => [{}]}})
  for (const file of [installed + '/api/api_new.js', admin + '/js/seo_new.js']) {
    vm.runInContext(fs.readFileSync(file, 'utf8'), context)
  }
  await new Promise(resolve => setImmediate(resolve))
  const ids = () => Array.from(view.seoList, item => item.id)
  const expected = rows.map(item => Number(item.id))
  assert.deepEqual(ids(), expected.slice(0, 5))
  view.openVisible()
  Object.assign(view.seoForm, {name: '新增', title: '新标题', page: 'company'})
  await view.addSeoConfig()
  assert.equal(view.pages, Math.floor(count / 5) + 1)
  assert.equal(ids().at(-1), nextId)
  await view.refreshList()
  assert.equal(ids().at(-1), nextId)
  view.page({current: 1, pageSize: 5})
  view.seoForm = {...view.seoList[0], title: '修改标题'}
  await view.addSeoConfig()
  assert.equal(view.pages, 1)
  assert.equal(view.seoList[0].title, '修改标题')
  const all = []
  for (let current = 1; current <= view.lastPage; current++) {
    view.page({current, pageSize: 5})
    all.push(...ids())
  }
  assert.deepEqual(all, [...expected, nextId])
  await view.deletes(nextId)
  assert.equal(view.pages, Math.max(1, Math.ceil(count / 5)))
  view.page({current: 1, pageSize: 10})
  assert.deepEqual(ids(), expected.slice(0, 10))
  assert.deepEqual(errors, [])
}

async function run() {
  for (const count of [0, 4, 5, 12, 50, 53]) {
    for (const reverse of [false, true]) await check(count, reverse)
  }
  console.log('PASS: SEO template and 12 ordering, pagination, add, edit, refresh and delete cases')
}
run().catch(error => { console.error(error); process.exitCode = 1 })
