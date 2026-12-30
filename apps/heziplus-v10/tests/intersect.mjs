import assert from 'node:assert/strict'

const frames = new Map()
const delays = new Map()
const observed = new Map()
let sequence = 0
const reducedMotion = { matches: false }

globalThis.IntersectionObserver = class {
    constructor(callback, options) { this.callback = callback; this.options = options }
    observe(target) { observed.set(target, this) }
    unobserve(target) { observed.delete(target) }
    disconnect() {
        for (const [target, observer] of observed) if (observer === this) observed.delete(target)
    }
}
globalThis.window = {
    IntersectionObserver,
    requestAnimationFrame(callback) { frames.set(++sequence, callback); return sequence },
    cancelAnimationFrame(id) { frames.delete(id) },
    matchMedia() { return reducedMotion },
}

const nativeSetTimeout = globalThis.setTimeout
const nativeClearTimeout = globalThis.clearTimeout
globalThis.setTimeout = (callback, delay, ...args) => {
    delays.set(++sequence, { callback: () => callback(...args), delay })
    return sequence
}
globalThis.clearTimeout = id => delays.delete(id)

function flush(queue) {
    const pending = [...queue.values()]
    queue.clear()
    for (const callback of pending) (callback.callback || callback)()
}

function element() {
    const classes = new Set()
    return {
        isConnected: true,
        style: { opacity: '.75', visibility: '', transitionProperty: 'color', transitionDuration: '180ms', transitionTimingFunction: 'linear', willChange: '' },
        classList: { add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value) },
    }
}

function intersect(target, isIntersecting) {
    observed.get(target)?.callback([{ target, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 }])
}

try {
    const { intersectDirective: directive } = await import('../src/utils/intersect.js')
    const lazy = { isConnected: true, get style() { assert.fail('A handler-only observer must not read inline styles') } }
    let lazyLoads = 0
    directive.mounted(lazy, { value: { threshold: 0, rootMargin: '280px 0px', initialClass: '', useStyleHidden: false, handler: () => lazyLoads++ } })
    intersect(lazy, true)
    assert.equal(lazyLoads, 1)
    assert.equal(frames.size, 0)
    assert.equal(observed.has(lazy), false)

    const animated = element()
    directive.mounted(animated, { value: { class: 'bottom-top', threshold: [1, .1, .1, 0], delay: 40 } })
    assert.deepEqual(observed.get(animated).options.threshold, [0, .1, 1])
    assert.equal(animated.style.opacity, '0')
    intersect(animated, true)
    assert.deepEqual([...delays.values()].map(item => item.delay), [40])
    intersect(animated, false)
    assert.equal(delays.size, 0)
    intersect(animated, true)
    flush(delays)
    assert.equal(animated.classList.contains('bottom-top'), false)
    flush(frames)
    assert.equal(animated.classList.contains('bottom-top'), true)
    assert.equal(animated.style.opacity, '.75')
    assert.deepEqual([...delays.values()].map(item => item.delay), [354])
    flush(delays)
    assert.equal(animated.style.transitionDuration, '180ms')

    const first = element(), second = element()
    const removeItself = { initialClass: '', useStyleHidden: false, handler: () => directive.unmounted(first) }
    directive.mounted(first, { value: removeItself })
    directive.mounted(second, { value: 'bottom-top' })
    assert.equal(observed.get(first), observed.get(second))
    intersect(first, true)
    assert.equal(observed.has(second), true)
    intersect(second, true)
    assert.equal(frames.size, 1)
    directive.unmounted(second)
    assert.equal(frames.size, 0)

    delete window.IntersectionObserver
    const { intersectDirective: fallback } = await import('../src/utils/intersect.js?no-intersection-observer')
    reducedMotion.matches = true
    const oldBrowser = element()
    let fallbackLoads = 0
    fallback.inserted(oldBrowser, { value: { class: 'bottom-top', handler: () => fallbackLoads++ } })
    assert.equal(oldBrowser.style.transitionDuration, '0ms')
    flush(frames)
    assert.equal(fallbackLoads, 1)
    flush(frames)
    assert.equal(oldBrowser.classList.contains('bottom-top'), true)
    assert.equal(oldBrowser.style.transitionDuration, '180ms')
    fallback.unbind(oldBrowser)
    console.log('PASS entrance directive: pooled observer, no handler-only style work, delayed entry and exit cancellation, frame cleanup, reduced motion, and Vue 2/no-IO fallback')
} finally {
    globalThis.setTimeout = nativeSetTimeout
    globalThis.clearTimeout = nativeClearTimeout
}
