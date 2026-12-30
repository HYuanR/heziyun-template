import { reactive } from 'vue'
import { THEME_KEY } from './bootstrap.js'
import './base.less'
import './site.less'
import './scrollbars.less'

document.documentElement.classList.add('hezi-scrollbars')

const normalize = value => value === 'dark' ? 'dark' : 'light'
let saved = 'light'
let storageFailed = false
try { saved = normalize(localStorage.getItem(THEME_KEY)) } catch { storageFailed = true }
export const theme = reactive({ mode: saved, failed: storageFailed })

export function siteLogo(branding, preferFooter = theme.mode === 'dark') {
    return (preferFooter && branding?.logo) || branding?.logo1 || ''
}

function applyTheme() {
    document.documentElement.dataset.theme = theme.mode
    document.documentElement.style.colorScheme = theme.mode
    document.documentElement.style.backgroundColor = theme.mode === 'dark' ? '#101218' : ''
    document.body?.setAttribute('arco-theme', theme.mode)
}

export function setTheme(mode) {
    if (mode !== 'light' && mode !== 'dark') return
    theme.mode = mode
    applyTheme()
    try { localStorage.setItem(THEME_KEY, mode); theme.failed = false } catch { theme.failed = true }
}

applyTheme()
window.addEventListener('storage', event => {
    if (event.key !== THEME_KEY && event.key !== null) return
    theme.mode = normalize(event.newValue)
    theme.failed = false
    applyTheme()
})
