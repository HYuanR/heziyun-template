import { THEME_BOOTSTRAP } from '../src/theme/bootstrap.js'

const maintenanceAttribute = 'data-hezi-maintenance'
const productionMaintenanceScript = '/web/HeziPlus/maintenance.js'
const headPattern = /<head(?:\s[^>]*)?>/i

export function injectMaintenanceMonitor(html) {
    if (html.includes(maintenanceAttribute)) return html
    return html.replace(headPattern, head => `${head}\n<script defer src="${productionMaintenanceScript}" ${maintenanceAttribute}></script>`)
}

export function themeHtmlPlugin() {
    return {
        name:'heziplus-theme-bootstrap',
        transformIndexHtml(_html, { server }) {
            return [
                { tag: 'script', attrs: { 'data-hezi-theme-init': '' }, children: THEME_BOOTSTRAP, injectTo: 'head-prepend' },
                { tag: 'script', attrs: { [maintenanceAttribute]: '', defer: true, src: server ? '/maintenance.js' : productionMaintenanceScript }, injectTo: 'head-prepend' },
            ]
        },
    }
}
