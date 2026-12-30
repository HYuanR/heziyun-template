export const THEME_KEY = 'hezi.theme.mode'

// Run before page styles and Vue mount so a saved dark theme never paints white first.
export const THEME_BOOTSTRAP = `(function(){var mode='light';try{if(localStorage.getItem('${THEME_KEY}')==='dark')mode='dark'}catch(e){}var root=document.documentElement;root.dataset.theme=mode;root.style.colorScheme=mode;if(mode==='dark')root.style.backgroundColor='#101218';function apply(){if(document.body)document.body.setAttribute('arco-theme',root.dataset.theme||mode)}apply();if(!document.body)document.addEventListener('DOMContentLoaded',apply,{once:true})})();`

export function injectThemeBootstrap(html) {
    if (html.includes('data-hezi-theme-init')) return html
    return html.replace(/<head(?:\s[^>]*)?>/i, match => `${match}\n<script data-hezi-theme-init>${THEME_BOOTSTRAP}</script>`)
}
