(function () {
    'use strict'

    var config = {
        small: {
            baseSize: 16,
            designWidth: 1280
        },
        normal: {
            baseSize: 18.25,
            designWidth: 1460
        },
        maxWidth: 1920
    }
    var lastFontSize
    var lastInlineSize

    function setRemBase() {
        var docEl = document.documentElement

        var clientWidth = Math.min(
            docEl.clientWidth || window.innerWidth || document.body.clientWidth,
            config.maxWidth
        )

        var currentConfig = clientWidth < 1560 ? config.small : config.normal

        var scale = clientWidth / currentConfig.designWidth
        var fontSize = Math.min(currentConfig.baseSize * scale, currentConfig.baseSize)

        // CSSOM may normalize decimals. Compare the actual inline value to detect external changes.
        var style = docEl.style
        if (fontSize === lastFontSize && style.fontSize === lastInlineSize) return

        style.fontSize = fontSize + 'px'
        lastFontSize = fontSize
        lastInlineSize = style.fontSize
    }

    // 立即执行，不等 DOMContentLoaded
    setRemBase()

    // 监听窗口变化
    window.addEventListener('resize', setRemBase)
})()
