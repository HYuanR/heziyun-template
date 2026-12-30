// Build targets downlevel JavaScript syntax; Safari 12 lacks this runtime API.
export const fromEntries = Object.fromEntries || function fromEntries(entries) {
    const result = {}
    for (const [key, value] of entries) {
        Object.defineProperty(result, key, { value, enumerable: true, writable: true, configurable: true })
    }
    return result
}

export function settlePromises(promises) {
    if (Promise.allSettled) return Promise.allSettled(promises)
    return Promise.all(Array.from(promises, promise => Promise.resolve(promise).then(
        value => ({ status: 'fulfilled', value }),
        reason => ({ status: 'rejected', reason }),
    )))
}
