(function () {
    const root = document.documentElement
    if (window.top !== window || root.hasAttribute('data-hezi-maintenance-monitor')) return
    root.setAttribute('data-hezi-maintenance-monitor', '')

    let blocked = root.hasAttribute('data-hezi-maintenance-page')
    let checking = false
    let reloading = false

    function showNotice(html) {
        const style = document.createElement('style')
        style.textContent = [
            'html, body { overflow: hidden !important; }',
            'body > :not(#hezi-maintenance-frame) { display: none !important; }',
            '#hezi-maintenance-frame { position: fixed; top: 0; left: 0; width: 100%; height: 100%; border: 0; z-index: 2147483647; background: #f1f2f7; }',
        ].join('\n')
        const frame = document.createElement('iframe')
        frame.id = 'hezi-maintenance-frame'
        frame.title = '网站维护公告'
        frame.setAttribute('sandbox', '')
        frame.srcdoc = html
        document.head.appendChild(style)
        document.body.appendChild(frame)
        frame.focus()
    }

    async function check() {
        if (checking || reloading || document.hidden) return
        checking = true
        try {
            const response = await fetch('/heziplus/maintenance-status', {
                cache: 'no-store',
                credentials: 'omit',
                mode: 'same-origin',
                redirect: 'error',
            })
            const status = response.headers.get('X-HeziPlus-Maintenance')
            if (response.status === 204 && status === '0' && blocked) {
                reloading = true
                window.location.reload()
            } else if (response.status === 503 && status === '1' && !blocked) {
                showNotice(await response.text())
                blocked = true
            }
        } catch {
            // Only the theme's confirmed status can activate or clear the notice.
        } finally {
            checking = false
        }
    }

    window.addEventListener('focus', check)
    window.addEventListener('pageshow', event => {
        if (event.persisted) check()
    })
    window.addEventListener('heziplus:maintenance-check', check)
    document.addEventListener('visibilitychange', check)
    setInterval(check, 15000)
    check()
})()
