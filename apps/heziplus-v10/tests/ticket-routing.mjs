import assert from 'node:assert/strict'
import { clientHref, guestPageAllowed, migratedViews, nativeTicketHref } from '../src/views/clientarea/routes.js'
import { sidebarMenuLink, sidebarSelectedKeys } from '../src/views/clientarea/components/sidebar-navigation.js'

globalThis.location = { origin: 'https://member.example.test' }
const addons = [{ id: 19, name: 'IdcsmartTicket' }, { id: 6, name: 'OtherPlugin' }]
const expected = [
    ['/plugin/19/ticket.htm', '/clientarea.html?view=ticket'],
    ['/plugin/19/addTicket.htm?host_id=42', '/clientarea.html?view=ticketCreate&host_id=42'],
    ['/plugin/19/ticketDetails.htm?id=87#reply-3', '/clientarea.html?view=ticketDetail&id=87#reply-3'],
    ['/plugin/19/ticket.htm?status=1&status=3&page=2', '/clientarea.html?view=ticket&status=1&status=3&page=2'],
]
for (const [source, destination] of expected) {
    assert.equal(nativeTicketHref(source, addons), destination)
    assert.equal(nativeTicketHref(clientHref('plugin', { page: source }), addons), destination)
    assert.equal(sidebarMenuLink({ url: source }, { addons }).href, destination)
}
for (const value of ['/plugin/6/ticket.htm', '/plugin/19/other.htm', 'https://outside.test/plugin/19/ticket.htm', 'https://user:pass@member.example.test/plugin/19/ticket.htm']) {
    assert.equal(nativeTicketHref(value, addons), '')
}
assert.equal(nativeTicketHref('/plugin/19/ticket.htm', []), '')
assert.equal(nativeTicketHref('/plugin/19/ticket.htm', [{ id: 19, name: 'OtherPlugin' }]), '')
assert.equal(sidebarMenuLink({ url: '/plugin/6/ticket.htm' }, { addons }).href, '/clientarea.html?view=plugin&page=%2Fplugin%2F6%2Fticket.htm')
const groups = [[{ key: 'support', href: '/clientarea.html?view=ticket' }]]
assert.deepEqual(sidebarSelectedKeys(groups, '/clientarea.html?view=ticketDetail&id=87'), ['support'])
assert.deepEqual(sidebarSelectedKeys(groups, '/clientarea.html?view=ticketCreate'), ['support'])
for (const view of ['ticket', 'ticketCreate', 'ticketDetail']) {
    assert.ok(migratedViews.has(view))
    assert.equal(guestPageAllowed(new URL(clientHref(view), location.origin), []), false)
}
console.log('PASS native ticket entry mapping, installed addon identity, legacy bookmarks, query/hash, sidebar selection and guest protection')
