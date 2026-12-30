import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'
import { embeddedMenuTarget, sidebarLogo, sidebarMenuLink, sidebarSelectedKeys, safeSidebarUrl } from '../sidebar-navigation.js'
import { guestPageAllowed, migratedHref, pluginPagePath, productDetailBackHref } from '../../routes.js'

globalThis.location = { origin: 'https://console.example.test' }
const guestPage = url => new URL(migratedHref(url), location.origin)
assert.equal(guestPageAllowed(guestPage('/agreement.htm'), []), true)
assert.equal(guestPageAllowed(guestPage('/account.htm'), ['security.htm']), false)
assert.equal(guestPageAllowed(guestPage('/plugin/9/open.htm?id=2'), ['open.htm']), true)
assert.equal(guestPageAllowed(guestPage('/plugin/9/open.htm'), ['plugin/8/open.htm']), false)
assert.equal(guestPageAllowed(guestPage('/plugin/9/open.htm'), ['[', '^/plugin/9/']), true)
assert.equal(guestPageAllowed(guestPage('/clientarea.html?view=plugin&menu=4&page=/plugin/9/open.htm'), ['open.htm']), false)
const reminder = sidebarMenuLink({ url: 'https://docs.example.test/path?a=1&next=%2Fhome#section', second_reminder: 1 })
const query = new URL(reminder.href, location.origin).searchParams
assert.equal(query.get('view'), 'transfer')
assert.equal(query.get('target'), 'https://docs.example.test/path?a=1&next=%2Fhome#section')
assert.equal(reminder.target, '_blank')
assert.equal(reminder.rel, 'noopener noreferrer')
assert.equal(sidebarMenuLink({ url: 'https://docs.example.test', second_reminder: '1' }).href.startsWith('/clientarea.html?view=transfer&target='), true)
assert.equal(sidebarMenuLink({ url: 'https://docs.example.test/', second_reminder: 0 }).href, 'https://docs.example.test/')
assert.equal(sidebarMenuLink({ url: '//docs.example.test/path', second_reminder: 1 }).href.includes('view=transfer'), true)
assert.equal(sidebarMenuLink({ url: '/account.htm?type=3' }).href, '/clientarea.html?view=account&type=3')
assert.equal(sidebarMenuLink({ url: 'https://console.example.test/finance.htm?tab=3', second_reminder: 1 }).href, '/clientarea.html?view=finance&tab=3')
assert.equal(sidebarMenuLink({ url: '/security.htm?m=ssh' }).href, '/clientarea.html?view=security&m=ssh')
const list = sidebarMenuLink({ url: '/plugin/4/list.htm?tab=2' }).href
const detail = sidebarMenuLink({ url: '/plugin/4/detail.htm?id=9#result' }).href
assert.equal(new URL(list, location.origin).searchParams.get('page'), '/plugin/4/list.htm?tab=2')
assert.equal(new URL(detail, location.origin).searchParams.get('page'), '/plugin/4/detail.htm?id=9#result')
assert.deepEqual(sidebarSelectedKeys([[{key:'tickets',href:list}]], detail), ['tickets'])
for (const path of ['https://external.example.test/plugin/4/list.htm', '/console/v1/account', '/plugin/4/../x.htm', 'data:text/html,test']) assert.equal(pluginPagePath(path), '')
const embedded = { id:33, url:'custom_iframe.htm?iframe_url=https://support.example.test/app?p=3&mode=full#faq' }
assert.equal(embeddedMenuTarget(embedded),'https://support.example.test/app?p=3&mode=full#faq')
assert.equal(sidebarMenuLink(embedded).href, '/clientarea.html?view=plugin&menu=33')
assert.equal(embeddedMenuTarget({...embedded,url:'custom_iframe.htm?iframe_url=javascript:alert(1)'}), '')
assert.equal(sidebarMenuLink({...embedded,url:'custom_iframe.htm?iframe_url=javascript:alert(1)'}).href, '')
const remotePlugin = {id:9,url:'https://support.example.test/plugin/6/ticket.htm?tab=open',second_reminder:1}
assert.equal(embeddedMenuTarget(remotePlugin), remotePlugin.url)
assert.equal(embeddedMenuTarget({id:10,plugin:'Help',url:'https://service.example.test/kb'}),'https://service.example.test/kb')
assert.equal(sidebarMenuLink({id:10,menu_type:'plugin',url:'https://service.example.test/kb'}).href,'/clientarea.html?view=plugin&menu=10')
assert.equal(embeddedMenuTarget({id:11,url:'https://docs.example.test/help'}),'')
const confirmation = sidebarMenuLink(remotePlugin).href
assert.equal(new URL(confirmation,location.origin).searchParams.get('view'),'transfer')
assert.deepEqual(sidebarSelectedKeys([[{key:'external-tickets',href:confirmation}]],'/clientarea.html?view=plugin&menu=9'),['external-tickets'])
assert.equal(sidebarMenuLink({ url: '/goodsList.htm' }).href, '/goodsList.html')
assert.equal(migratedHref('/cart/goodsList.htm?fpg_id=8&spg_id=12&keywords=DCIM#plans'), '/goodsList.html?fpg_id=8&spg_id=12&keywords=DCIM#plans')
assert.equal(migratedHref('/cart/goods.htm?id=5&change=true#config'), '/goods.html?id=5&change=true#config')
assert.equal(migratedHref('/cart/shoppingCar.htm#checkout'), '/shoppingCar.html#checkout')
assert.equal(migratedHref('/cart/settlement.htm?cart=1#details'), '/settlement.html?cart=1#details')
assert.equal(migratedHref('login.htm?returnUrl=%2FshoppingCar.html'), '/clientarea.html?view=login&returnUrl=%2FshoppingCar.html')
assert.equal(migratedHref('/clientarea/account.htm?tab=1&tab=2#verify'), '/clientarea.html?view=account&tab=1&tab=2#verify')
const legacyList = '/product.htm?m=2635&tab=all#servers'
const legacyDetail = new URL(migratedHref(`/productdetail.htm?id=16&m=2635&returnUrl=${encodeURIComponent(legacyList)}#network`), location.origin)
assert.equal(legacyDetail.searchParams.get('id'), '16')
assert.equal(legacyDetail.searchParams.get('m'), '2635')
assert.equal(legacyDetail.hash, '#network')
assert.equal(productDetailBackHref(legacyDetail.searchParams), '/clientarea.html?view=product&m=2635&tab=all#servers')
for (const value of ['/finance.html', '/module/mf_cloud/product.htm?id=5', '/cart/goods_iframe.htm?id=5', '/console/v1/login', '/clientarea.html?view=account#profile', '#section', 'tel:01012345678', 'mailto:support@example.test', 'https://other.example.test/cart/goodsList.htm?fpg_id=8#plans']) {
    assert.equal(migratedHref(value), value)
}
assert.equal(migratedHref('javascript:alert(1)'), '')
assert.equal(migratedHref(''), '')
for (const value of ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'vbscript:msgbox(1)', 'file:///C:/Windows', 'ftp://example.test', '', null]) {
    assert.equal(safeSidebarUrl(value), '')
    assert.equal(sidebarMenuLink({ url: value, second_reminder: 1 }).href, '')
}
assert.equal(sidebarLogo({}).href, '/clientarea.html?view=home')
assert.equal(sidebarLogo({ clientarea_logo_url: '/home.htm', clientarea_logo_url_blank: 1 }).href, '/clientarea.html?view=home')
assert.equal(sidebarLogo({ clientarea_logo_url: '/account.htm?type=3', clientarea_logo_url_blank: '1' }).target, '_blank')
assert.equal(sidebarLogo({ clientarea_logo_url: 'https://brand.example.test/', clientarea_logo_url_blank: 0 }).href, 'https://brand.example.test/')
assert.equal(sidebarLogo({ clientarea_logo_url: 'javascript:alert(1)', system_logo: 'data:image/svg+xml,<svg/>' }).href, '/clientarea.html?view=home')
assert.equal(sidebarLogo({ system_logo: '/upload/common/default/logo.png' }).image, 'https://console.example.test/upload/common/default/logo.png')
assert.equal(sidebarLogo({ system_logo: 'javascript:alert(1)' }).image, '')

const filename = new URL('../ClientSidebar.vue', import.meta.url).pathname
const { descriptor, errors } = parse(fs.readFileSync(new URL('../ClientSidebar.vue', import.meta.url), 'utf8'), { filename })
assert.deepEqual(errors, [])
const script = compileScript(descriptor, { id: 'sidebar-check' })
assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename, id: 'sidebar-check', compilerOptions: { bindingMetadata: script.bindings } }).errors, [])
console.log('PASS sidebar navigation: external reminder targets; same-origin native routes; child-compatible links; logo configured/default destinations and new-tab flag; unsafe navigation/image protocols; SFC compile. No HTTP requests.')
