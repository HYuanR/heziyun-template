import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import test from 'node:test'
import { createQuoteQueue } from '../src/views/commerce/quote-queue.js'

test('domain search and cart reads share six slots and keep their original rows', async () => {
    const run = createQuoteQueue()
    const search = Array.from({ length: 500 }, (_, id) => ({ id }))
    const cart = Array.from({ length: 27 }, (_, id) => ({ id, position: id + 1 }))
    const calls = new Set()
    let active = 0
    let peak = 0
    async function quote(row) {
        assert.ok(!calls.has(row))
        calls.add(row)
        peak = Math.max(peak, ++active)
        await setImmediate()
        active--
        if (row.id === 3) row.error = true
        else row.price = row.id + 1
    }
    await Promise.all([run(search, new AbortController().signal, quote), run(cart, new AbortController().signal, quote)])
    assert.equal(peak, 6)
    assert.equal(calls.size, 527)
    assert.equal(search[3].error, true)
    assert.equal(search[499].price, 500)
    assert.deepEqual(cart[26], { id: 26, position: 27, price: 27 })
})

test('cancelled batches stop dispatching and do not block the replacement batch', async () => {
    const run = createQuoteQueue()
    const previous = new AbortController()
    const current = new AbortController()
    const calls = []
    const rows = Array.from({ length: 20 }, (_, id) => id)
    const reading = run(rows, previous.signal, async (id, signal) => {
        calls.push(id)
        await new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }))
    })
    const waiting = run(rows, previous.signal, () => assert.fail('queued request must be skipped'))
    previous.abort()
    await Promise.all([reading, waiting, run(rows, current.signal, id => calls.push(id))])
    assert.deepEqual(calls, [...rows.slice(0, 6), ...rows])
    await run(rows, previous.signal, () => assert.fail('aborted batch must not run'))
})
