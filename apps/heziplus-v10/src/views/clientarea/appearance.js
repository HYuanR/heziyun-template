import { nextTick, reactive, watch } from 'vue'
import { theme, setTheme } from '@/theme/index.js'
const defaults = { headerColor: '#ffffff', asideColor: '#ffffff', menuMode: 'expanded', density: 'standard', collapsed: false }
const color = (value, fallback = '#ffffff') => /^#[\da-f]{6}$/i.test(value || '') ? value.toLowerCase() : /^#[\da-f]{3}$/i.test(value || '') ? '#' + value.slice(1).split('').map(char => char + char).join('').toLowerCase() : fallback
let saved = {}
try { const value = JSON.parse(localStorage.getItem('hui_theme_settings') || '{}'); saved = value && typeof value === 'object' && !Array.isArray(value) ? value : {} } catch { /* Use the default palette. */ }
let collapsed = false
try { collapsed = localStorage.getItem('hui_sidebar_collapsed') === '1' } catch { /* Use an expanded sidebar. */ }
const defaultPalettes = { light: { headerColor:'#ffffff',asideColor:'#ffffff' }, dark: { headerColor:'#191c24',asideColor:'#191c24' } }
const palettes = {}
for (const mode of ['light', 'dark']) {
    const stored = saved.palettes?.[mode] || (mode === 'light' ? saved : {})
    palettes[mode] = { headerColor:color(stored.headerColor,defaultPalettes[mode].headerColor),asideColor:color(stored.asideColor,defaultPalettes[mode].asideColor) }
}
export const appearance = reactive({ ...defaults, ...palettes[theme.mode], menuMode: saved.menuMode === 'dropdown' ? 'dropdown' : 'expanded', density: saved.density === 'compact' ? 'compact' : 'standard', collapsed })
export const appearanceStatus = reactive({ failed: false })
let syncingStorage = false
watch(() => theme.mode, (mode, previous) => {
    palettes[previous] = { headerColor:appearance.headerColor,asideColor:appearance.asideColor }
    Object.assign(appearance, palettes[mode])
}, { flush:'sync' })
function saveAppearance(value = appearance) {
    palettes[theme.mode] = { headerColor:value.headerColor,asideColor:value.asideColor }
    try { localStorage.setItem('hui_theme_settings', JSON.stringify({ ...value,palettes })); localStorage.setItem('hui_sidebar_collapsed', value.collapsed ? '1' : '0'); appearanceStatus.failed = false } catch { appearanceStatus.failed = true }
}
watch(appearance, value => { if (!syncingStorage) saveAppearance(value) }, { deep: true })
watch(() => appearance.density, density => {
    if (document.documentElement.dataset.huiDensity === density) return
    document.documentElement.dataset.huiDensity = density
    nextTick(() => window.dispatchEvent(new Event('resize')))
}, { immediate:true })
window.addEventListener('storage', event => {
    if (event.key !== 'hui_theme_settings' || !event.newValue) return
    let value
    try { value = JSON.parse(event.newValue) } catch { return }
    if (!value || typeof value !== 'object' || Array.isArray(value)) return
    syncingStorage = true
    for (const mode of ['light','dark']) {
        const stored = value.palettes?.[mode] || (mode === 'light' ? value : {})
        palettes[mode] = { headerColor:color(stored.headerColor,defaultPalettes[mode].headerColor),asideColor:color(stored.asideColor,defaultPalettes[mode].asideColor) }
    }
    Object.assign(appearance, palettes[theme.mode], { menuMode:value.menuMode === 'dropdown' ? 'dropdown' : 'expanded',density:value.density === 'compact' ? 'compact' : 'standard',collapsed:value.collapsed === true })
    appearanceStatus.failed = false
    nextTick(() => { syncingStorage = false })
})
export function resetAppearance() {
    setTheme('light')
    Object.assign(palettes, { light:{...defaultPalettes.light},dark:{...defaultPalettes.dark} })
    Object.assign(appearance, defaults)
    saveAppearance()
}
export function colorText(value) {
    const rgb = color(value).slice(1).match(/../g).map(value => parseInt(value, 16))
    return rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114 < 150 ? '#f4f6fa' : '#202a3a'
}
