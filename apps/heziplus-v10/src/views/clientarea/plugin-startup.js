import { pluginPagePath } from './routes.js'

const legacyApiPath = '/clientarea/template/pc/Hezi/api/common.js'
const startupReads = { getCommon: '/common', getMenu: '/menu', accountDetail: '/account' }

function shareLegacyReads(doc) {
    const child = doc.defaultView
    if (!child || !Array.from(doc.scripts).some(script => {
        if (!script.src) return false
        const url = new URL(script.src, doc.baseURI)
        return url.origin === location.origin && url.pathname === legacyApiPath
    })) return

    const restorers = []
    for (const [name, path] of Object.entries(startupReads)) {
        const read = child[name]
        if (typeof read !== 'function' ||
            Function.prototype.toString.call(read).match(/return\s+Axios\.get\(\s*["'`]([^"'`]+)["'`]/)?.[1] !== path) continue

        let pending
        const sharedRead = function (...args) {
            if (args.length) return read.apply(this, args)
            let session
            try { session = JSON.stringify([child.localStorage.getItem('jwt'), child.localStorage.getItem('lang')]) }
            catch { return read.call(this) }
            if (pending?.session === session) {
                // Keep the legacy consumers' response bodies independent.
                return pending.promise.then(response => ({
                    ...response,
                    data: response.data && typeof response.data === 'object'
                        ? JSON.parse(JSON.stringify(response.data))
                        : response.data,
                }))
            }
            const promise = read.call(this)
            pending = { session, promise }
            const clear = () => { if (pending?.promise === promise) pending = undefined }
            promise.then(clear, clear)
            return promise
        }
        child[name] = sharedRead
        restorers.push(() => { if (child[name] === sharedRead) child[name] = read })
    }
    return () => restorers.forEach(restore => restore())
}

// The iframe's load event arrives after its legacy window.onload code. Arm the
// shared reads before that code, then let the frame continue its original load.
export function preparePluginStartup(frame) {
    let timer, doc, restore
    const prepare = () => {
        if (frame.contentDocument === doc) restore = shareLegacyReads(doc)
    }
    function observe() {
        doc = frame.contentDocument
        if (!doc || !pluginPagePath(doc.URL)) {
            timer = setTimeout(observe, 24)
        } else if (doc.readyState === 'loading') {
            doc.addEventListener('DOMContentLoaded', prepare, { once: true })
        } else if (doc.readyState === 'interactive') {
            prepare()
        }
    }
    observe()
    return () => {
        clearTimeout(timer)
        doc?.removeEventListener('DOMContentLoaded', prepare)
        if (frame.contentDocument === doc) restore?.()
    }
}
