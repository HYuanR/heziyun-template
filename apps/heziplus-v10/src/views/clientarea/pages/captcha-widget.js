const callbackNames = ['captchaCheckSuccsss', 'captchaCheckCancel']
const jqueryPath = '/clientarea/template/pc/default/js/common/jquery.mini.js'
let activeWidget

function isExecutable(script) {
    return !script.type || /^(?:module|(?:text|application)\/(?:java|ecma)script)$/i.test(script.type)
}

function activateScript(placeholder, signal, standaloneBootstrap) {
    const script = document.createElement('script')
    for (const { name, value } of placeholder.attributes) {
        if (name !== 'async' && name !== 'defer') script.setAttribute(name, value)
    }
    const src = placeholder.getAttribute('src')
    if (src !== null) {
        const url = new URL(src, location.href)
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
            (url.protocol === 'http:' && url.origin !== location.origin)) {
            throw new Error('Invalid captcha script URL')
        }
        script.src = url.href
        script.async = false
    } else {
        // A self-contained GeeTest bootstrap can declare const/let and finish asynchronously.
        // Give each attempt its own bindings, including the callbacks used by its SDK handlers.
        script.textContent = standaloneBootstrap
            ? `(function(captchaCheckSuccsss, captchaCheckCancel) {\n${placeholder.textContent}\n}).call(window, window.captchaCheckSuccsss, window.captchaCheckCancel);`
            : placeholder.textContent
    }
    if (src === null && script.type !== 'module') {
        placeholder.replaceWith(script)
        return
    }
    return new Promise((resolve, reject) => {
        const finish = error => {
            clearTimeout(timeout)
            signal.removeEventListener('abort', abort)
            script.removeEventListener('load', loaded)
            script.removeEventListener('error', failed)
            if (error) {
                script.remove()
                reject(error)
            } else resolve()
        }
        const abort = () => finish(new Error('Captcha cancelled'))
        const loaded = () => finish()
        const failed = () => finish(new Error('Captcha script failed to load'))
        const timeout = setTimeout(() => finish(new Error('Captcha script timed out')), 20000)
        script.addEventListener('load', loaded)
        script.addEventListener('error', failed)
        signal.addEventListener('abort', abort, { once: true })
        if (signal.aborted) abort()
        else placeholder.replaceWith(script)
    })
}

export function mountCaptchaWidget(html, signal, { verified, cancel, failed }) {
    activeWidget?.cancel()
    const host = document.createElement('div')
    host.dataset.captchaPlugin = ''
    const callbacks = []
    const previous = callbackNames.map(name => Object.getOwnPropertyDescriptor(window, name))
    const existingScripts = new Set(document.scripts)
    const legacyDivCloud = html.includes('/plugins/captcha/div_cloud/js/index.js') && html.includes('geetestAutoShown')
    const widget = { dispose, cancel, ready: Promise.resolve().then(render) }
    let startupTimer, originalInit, observedInit, instance
    activeWidget = widget
    window.addEventListener('error', scriptFailed, true)

    function observeGeetest(event) {
        if (event && !(event.target instanceof HTMLScriptElement)) return
        const init = window.initGeetest4
        if (typeof init !== 'function' || init === observedInit) return
        originalInit = init
        observedInit = function (options, setup) {
            return init.call(this, options, function (captcha) {
                if (signal.aborted || activeWidget !== widget) { captcha.destroy?.(); return }
                instance = captcha
                captcha.onClose?.(() => { Promise.resolve().then(callbacks[1]) })
                captcha.onError?.(() => { if (!signal.aborted && activeWidget === widget) failed() })
                if (!legacyDivCloud || options.product !== 'bind') {
                    clearTimeout(startupTimer)
                    return setup.call(this, captcha)
                }
                // DivCloud auto-opens once per browser storage and otherwise waits for an Element UI button.
                // Each Arco submit already requests its own challenge. Open it once when this instance is ready.
                const show = captcha.showCaptcha.bind(captcha)
                let opened = false
                captcha.showCaptcha = () => {
                    if (opened || signal.aborted || activeWidget !== widget) return
                    opened = true
                    try { show(); clearTimeout(startupTimer) } catch { failed() }
                }
                const result = setup.call(this, captcha)
                captcha.onReady(captcha.showCaptcha)
                return result
            })
        }
        window.initGeetest4 = observedInit
    }

    function isNewLoader(script) {
        return script instanceof HTMLScriptElement && !existingScripts.has(script) &&
            (/\/gt4?\.js(?:[?#]|$)/i.test(script.src) || legacyDivCloud && /\/plugins\/captcha\/div_cloud\/js\/index\.js(?:[?#]|$)/i.test(script.src))
    }

    function scriptFailed(event) {
        if (activeWidget !== widget || signal.aborted) return
        if (host.contains(document.currentScript) || (isNewLoader(event.target) && !event.target.onerror)) failed()
    }

    function dispose() {
        clearTimeout(startupTimer)
        document.removeEventListener('load', observeGeetest, true)
        if (observedInit && window.initGeetest4 === observedInit) window.initGeetest4 = originalInit
        window.removeEventListener('error', scriptFailed, true)
        for (const script of [...document.scripts].filter(isNewLoader)) {
            script.onload = script.onerror = null
            script.remove()
        }
        // Give the plugin's success/close handler the rest of its current call to tear down its own UI.
        Promise.resolve().then(() => {
            host.remove()
            try { instance?.destroy?.() } catch { /* The plugin may already have destroyed its instance. */ }
        })
        if (activeWidget !== widget) return
        activeWidget = undefined
        callbackNames.forEach((name, index) => {
            if (window[name] !== callbacks[index]) return
            if (previous[index] === undefined) delete window[name]
            else Object.defineProperty(window, name, previous[index])
        })
    }

    callbacks.push(
        (ok, captcha, token) => {
            if (activeWidget === widget && !signal.aborted && ok &&
                typeof captcha === 'string' && captcha && typeof token === 'string' && token) verified({ captcha, token })
        },
        () => { if (activeWidget === widget && !signal.aborted) cancel() },
    )
    callbackNames.forEach((name, index) => { window[name] = callbacks[index] })

    async function render() {
        if (signal.aborted || activeWidget !== widget) return
        // This executable fragment comes only from the configured server-side captcha plugin.
        const template = document.createElement('template')
        template.innerHTML = html
        template.content.querySelectorAll('base, meta[http-equiv]').forEach(node => node.remove())
        const scripts = [...template.content.querySelectorAll('script')].filter(isExecutable)
        if (scripts.some(script => /\binitGeetest4\b|\/gt4\.js\b/.test(script.textContent + ' ' + (script.getAttribute('src') || '')))) {
            startupTimer = setTimeout(failed, 20000)
            observeGeetest()
            // The backend plugin may append gt4.js itself and use it in its load handler.
            document.addEventListener('load', observeGeetest, true)
        }
        const inline = scripts.filter(script => !script.hasAttribute('src'))
        const bootstrap = inline.length === 1 && inline[0] === scripts[scripts.length - 1] &&
            inline[0].type !== 'module' && /\binitGeetest4?\b/.test(inline[0].textContent) &&
            ![...template.content.querySelectorAll('*')].some(node => node.getAttributeNames().some(name => /^on/i.test(name)))
            ? inline[0] : null
        const needsJquery = scripts.some(script => !script.hasAttribute('src') && /\bjQuery\b|(?:^|[^\w$])\$\s*[.(]/m.test(script.textContent))
        const hasJqueryScript = scripts.some(script => /\/jquery[^/]*\.js(?:[?#]|$)/i.test(script.getAttribute('src') || ''))
        if (needsJquery && !hasJqueryScript && !window.jQuery) {
            const dependency = document.createElement('script')
            dependency.setAttribute('src', jqueryPath)
            template.content.prepend(dependency)
            scripts.unshift(dependency)
        }
        if (signal.aborted) return
        host.appendChild(template.content)
        document.body.appendChild(host)
        for (const placeholder of scripts) {
            if (signal.aborted || activeWidget !== widget) return
            await activateScript(placeholder, signal, placeholder === bootstrap)
        }
    }

    return widget
}
