import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import puppeteer from 'puppeteer'

const root = fileURLToPath(new URL('../', import.meta.url)), output = path.join(root, '.tmp/sidebar-selection')
fs.mkdirSync(output, { recursive: true })
const menu = [
    { id: 1, name: 'Home', url: 'home.htm', icon: 'icon-a-ziyuan124' },
    { id: 2, name: 'Products', icon: 'icon-a-ziyuan99', child: [
        { id: 21, name: 'All products', url: 'crossModule.htm', icon: 'icon-a-ziyuan98' }, { id: 22, name: 'Product list', url: 'productList.htm' },
        { id: 23, name: 'Generic module', url: 'product.htm' }, { id: 24, name: 'Cloud module', url: 'product.htm?m=cloud' }, { id: 25, name: 'DCIM module', url: 'product.htm?m=dcim' },
    ] },
    { id: 3, name: 'Billing', child: [{ id: 31, name: 'Finance', url: 'finance.htm' }] },
    { id: 4, name: 'Account', child: [{ id: 41, name: 'Account profile', url: 'account.htm' }, { id: 42, name: 'Account logs', url: 'account.htm?type=log' }] },
    { id: 5, name: 'Security', child: [{ id: 51, name: 'Security groups', url: 'security_group.htm' }, { id: 52, name: 'API keys', url: 'security.htm' }] },
    { id: 6, name: 'Help', url: '/help.htm', icon: '' },
]
const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style></head><body class="hezi-clientarea"><div id="app" class="clientarea-app"></div><script type="module">
import {createApp,h,nextTick} from 'vue';import {Drawer} from '@arco-design/web-vue';import i18n from '/src/i18n/index.js';import Sidebar from '/src/views/clientarea/components/ClientSidebar.vue';import {useClientareaContext} from '/src/views/clientarea/context.js';import {appearance} from '/src/views/clientarea/appearance.js';import {setTheme} from '/src/theme/index.js';import '/node_modules/@arco-design/web-vue/dist/arco.css';import '/src/views/clientarea/styles.less';import '/src/views/clientarea/dark.less';
const params=new URLSearchParams(location.search),mobile=params.get('mobile')==='1',fixture=params.get('fixture'),menu=${JSON.stringify(menu)};if(fixture==='module-only')menu[1].child=menu[1].child.filter(item=>item.url.includes('?m='));if(fixture==='exact-detail')menu[1].child.push({id:26,name:'Exact product',url:'productdetail.htm?id=20'});const context=useClientareaContext();Object.assign(context,{menu:fixture==='flat'?[{id:1,name:'Home',url:'home.htm'},{id:2,name:'Account standalone',url:'account.htm'}]:menu,menuLoaded:true,addons:[],addonsLoaded:true,permissions:'all',permissionsLoaded:true,authenticated:true,account:{id:7},commonData:{website_name:'Fixture Cloud'}});i18n.global.locale.value='en-US';setTheme(params.get('theme')==='dark'?'dark':'light');Object.assign(appearance,{collapsed:params.get('collapsed')==='1',menuMode:params.get('menu')==='dropdown'?'dropdown':'expanded'});document.querySelector('#app').classList.toggle('is-collapsed',appearance.collapsed&&!mobile);const app=mobile?createApp({render:()=>h(Drawer,{visible:true,header:false,footer:false,placement:'left',width:250,bodyStyle:{padding:0,height:'100%',overflow:'hidden'}},{default:()=>h(Sidebar,{mobile:true})})}):createApp(Sidebar);app.use(i18n).mount('#app');window.context=context;window.appearance=appearance;window.setTheme=setTheme;await nextTick();window.fixtureReady=true;
</script></body></html>`
const server = await createServer({ root, configFile: false, appType: 'custom', cacheDir: path.join(root, '.tmp/sidebar-selection-vite'), plugins: [vue()], resolve: { alias: { '@': path.join(root, 'src') } }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
server.middlewares.use(async (request, response, next) => { if (!request.url.startsWith('/clientarea.html')) return next(); response.setHeader('Content-Type', 'text/html'); response.end(await server.transformIndexHtml(request.url, html)) })
await server.listen()
const base = server.resolvedUrls.local[0].replace(/\/$/, ''), errors = [], apiRequests = [], externalRequests = [], results = []
let browser, page
const routes = [
    ['view=productdetail&id=20', 'All products'],
    ['view=productdetail&id=20&m=cloud', 'Cloud module'], ['view=productdetail&id=20&m=unknown', 'All products'],
    ['view=productdetail&id=20&fixture=exact-detail', 'Exact product'],
    ['view=product&m=cloud', 'Cloud module'], ['view=product&m=unknown', 'Generic module'],
    ['view=account&type=log', 'Account logs'], ['view=account&type=unknown', 'Account profile'], ['view=account', 'Account profile'],
    ['view=orderDetail&id=99', 'Finance'], ['view=withdrawal', 'Finance'], ['view=group_rules&id=8', 'Security groups'],
    ['view=productdetail&id=20&fixture=module-only', null],
    ['view=account&fixture=flat', 'Account standalone'], ['view=home', 'Home'], ['view=productList', 'Product list'],
]
async function open(query, theme, extra = '') {
    await page.setViewport({ width: extra.includes('mobile=1') ? 390 : 1440, height: 900 })
    await page.goto(`${base}/clientarea.html?${query}&theme=${theme}${extra}`, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.fixtureReady === true)
    await page.waitForFunction(() => !document.getAnimations().some(animation => animation.playState === 'running'))
}
async function selectedLabel() { return page.$$eval('.client-sidebar .arco-menu-item.arco-menu-selected', nodes => nodes.map(node => node.innerText.trim())) }
async function assertSelection(expected) {
    assert.deepEqual(await selectedLabel(), expected ? [expected] : [], 'Exactly one matching leaf, or none when its module cannot be inferred')
    const sample = await page.evaluate(() => {
        const sidebar = document.querySelector('.client-sidebar'), style = getComputedStyle(sidebar)
        const parent = [...sidebar.querySelectorAll('.arco-menu-inline-header')].map(node => ({ background: getComputedStyle(node).backgroundColor, color: getComputedStyle(node).color, icon: node.querySelector('.arco-menu-icon') && getComputedStyle(node.querySelector('.arco-menu-icon')).color, arrow: getComputedStyle(node.querySelector('.arco-menu-icon-suffix')).display, cursor:getComputedStyle(node).cursor, selected:node.classList.contains('arco-menu-selected') }))
        const active = [...sidebar.querySelectorAll('.arco-menu-item.arco-menu-selected')].map(node => ({ background: getComputedStyle(node).backgroundColor, color: getComputedStyle(node).color, link: getComputedStyle(node.querySelector('a')).color, icon: node.querySelector('.arco-menu-icon') && getComputedStyle(node.querySelector('.arco-menu-icon')).color }))
        return { parent, active, sidebarColor: style.color, theme: document.documentElement.dataset.theme, expanded:sidebar.classList.contains('is-all-expanded') }
    })
    for (const parent of sample.parent) {
        assert.notEqual(parent.background, 'rgb(0, 82, 217)', 'Group title has no blue selected fill')
        if(sample.expanded || parent.selected) assert.equal(parent.color, sample.expanded ? sample.theme === 'dark' ? 'rgb(164, 173, 190)' : 'rgb(107, 114, 128)' : sample.sidebarColor)
        if (parent.icon && (sample.expanded || parent.selected)) assert.equal(parent.icon, parent.color)
        if(sample.expanded){assert.equal(parent.arrow,'none');assert.equal(parent.cursor,'default');assert.equal(parent.background,'rgba(0, 0, 0, 0)')}
        else assert.notEqual(parent.arrow,'none','Dropdown arrows remain visible')
    }
    for (const active of sample.active) { assert.equal(active.background, 'rgb(0, 82, 217)'); assert.equal(active.link, active.color); if (active.icon) assert.equal(active.icon, active.color); assert.ok(active.color.startsWith('rgba(255, 255, 255') || active.color === 'rgb(255, 255, 255)') }
}
async function parentHeader(label) {
    const handle = await page.evaluateHandle(label => [...document.querySelectorAll('.client-sidebar .arco-menu-inline-header,.client-sidebar .arco-menu-pop-header')].find(node => node.innerText.trim() === label || node.getAttribute('aria-label') === label), label)
    const element = handle.asElement(); assert.ok(element, 'Missing group ' + label); return element
}
async function screenshot(name) { await page.screenshot({ path: path.join(output, name), fullPage: true }) }
try {
    const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
    browser = await puppeteer.launch({ headless: true, executablePath }); page = await browser.newPage(); page.setDefaultTimeout(12000)
    page.on('pageerror', error => errors.push(error.message))
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.setRequestInterception(true)
    page.on('request', request => { const url = new URL(request.url()); if (url.origin !== base) { externalRequests.push(request.url()); return request.abort() } if (url.pathname.startsWith('/console/') || url.pathname === '/home.htm') { apiRequests.push({ url: request.url(), method: request.method() }); return request.abort() } return request.continue() })
    for (const theme of ['light', 'dark']) {
        for (const [query, label] of routes) {
            await open(query, theme); await assertSelection(label)
            results.push({ theme, query, selected: label, mode: 'expanded' })
            if (query === 'view=productdetail&id=20') {
                const icons = await page.$$eval('.client-sidebar .arco-menu-icon', nodes => nodes.map(node => [
                    node.parentElement.textContent.trim(), node.querySelector('.client-nav-icon')?.classList[1],
                ]))
                assert.deepEqual(icons, [['Home', 'icon-a-ziyuan124'], ['Products', 'icon-a-ziyuan99'], ['All products', 'icon-a-ziyuan98']], 'Only configured menu glyphs occupy an icon slot')
                const link = '.client-sidebar .arco-menu-item.arco-menu-selected a'
                await page.hover(link); await assertSelection('All products')
                const geometry = await page.$eval(link, node => {
                    const row = node.closest('.arco-menu-item'), rect = row.getBoundingClientRect(), area = row.closest('.client-sidebar-content').getBoundingClientRect()
                    return { left:rect.left-area.left, right:area.right-rect.right, padding:getComputedStyle(row).paddingInline, decoration:getComputedStyle(node).textDecorationLine }
                })
                assert.deepEqual(geometry, {left:0,right:0,padding:'0px',decoration:'none'})
                await screenshot(`detail-expanded-${theme}.png`)
                for(const label of ['Products','Billing']){
                    const header=await parentHeader(label);await header.hover();await assertSelection('All products');await header.click()
                    assert.ok(await header.evaluate(node=>node.nextElementSibling.getBoundingClientRect().height>0),'All-expanded parent clicks cannot hide children')
                }
                await page.evaluate(()=>window.appearance.menuMode='dropdown');await assertSelection('All products')
                await page.evaluate(()=>window.appearance.menuMode='expanded');await assertSelection('All products')
            }
        }

        await open('view=productdetail&id=20', theme, '&menu=dropdown'); await assertSelection('All products')
        const header = await parentHeader('Products')
        assert.ok(await page.$eval('.arco-menu-item.arco-menu-selected', node => node.getBoundingClientRect().height > 0), 'Selected submenu initially opens in dropdown mode')
        await header.click(); await page.waitForFunction(() => document.querySelector('.arco-menu-item.arco-menu-selected').getBoundingClientRect().height === 0)
        await header.click(); await page.waitForFunction(() => document.querySelector('.arco-menu-item.arco-menu-selected').getBoundingClientRect().height > 0)
        await assertSelection('All products'); results.push({ theme, mode: 'dropdown', selected: 'All products', toggle: true })

        await open('view=productdetail&id=20', theme, '&collapsed=1&menu=dropdown')
        const help = await page.$('.client-sidebar a[href*="help.htm"]')
        const billing = await parentHeader('Billing')
        for (const [element, label] of [[help, 'Help'], [billing, 'Billing']]) {
            assert.ok(await element.evaluate((node, label) => node.innerText.trim() === label && node.checkVisibility({ opacityProperty: true }), label), 'Iconless labels remain visible when collapsed')
        }
        const collapsed = await page.$('.client-sidebar.is-collapsed .arco-menu-pop-header.arco-menu-selected'); assert.ok(collapsed)
        const collapsedColors = await collapsed.evaluate(node => ({ background: getComputedStyle(node).backgroundColor, color: getComputedStyle(node).color, icon: getComputedStyle(node.querySelector('.arco-menu-icon')).color }))
        assert.equal(collapsedColors.background, 'rgb(0, 82, 217)'); assert.equal(collapsedColors.color, collapsedColors.icon)
        assert.ok(await collapsed.evaluate(node => {
            const rect = node.getBoundingClientRect(), icon = node.querySelector('.arco-menu-icon').getBoundingClientRect()
            return Math.abs(rect.width-node.closest('.client-sidebar-content').clientWidth) < 1 && Math.abs(icon.x+icon.width/2-rect.x-rect.width/2) < 1
        }), 'Collapsed group occupies the full rail with a centered icon')
        const homeIcon = await page.$('.client-sidebar.is-collapsed .arco-menu-item .arco-menu-icon')
        await homeIcon.hover()
        assert.ok(await homeIcon.evaluate(node => {
            const rect = node.getBoundingClientRect()
            return document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('a')?.getAttribute('href')?.includes('view=home')
        }), 'The collapsed leaf icon itself follows the link')
        await collapsed.hover(); await page.waitForSelector('.client-sidebar-popup .arco-trigger-menu-item.arco-trigger-menu-selected', { visible: true })
        assert.deepEqual(await page.$$eval('.client-sidebar-popup .arco-trigger-menu-item.arco-trigger-menu-selected', nodes => nodes.filter(node => node.getClientRects().length).map(node => node.innerText.trim())), ['All products'])
        const popup = await page.$('.client-sidebar-popup .arco-trigger-menu-item.arco-trigger-menu-selected'); await popup.hover()
        const popupColors = await popup.evaluate(node => ({ background: getComputedStyle(node).backgroundColor, color: getComputedStyle(node).color, link: getComputedStyle(node.querySelector('a')).color, icon: getComputedStyle(node.querySelector('.arco-trigger-menu-icon')).color }))
        assert.equal(popupColors.background, 'rgb(0, 82, 217)'); assert.equal(popupColors.link, popupColors.color); assert.equal(popupColors.icon, popupColors.color)
        await screenshot(`detail-collapsed-popup-${theme}.png`); results.push({ theme, mode: 'collapsed popup', selected: 'All products' })

        await open('view=account&type=log', theme, '&mobile=1&collapsed=1&menu=dropdown'); await assertSelection('Account logs')
        assert.ok(await page.$('.client-sidebar.is-mobile:not(.is-collapsed)')); assert.equal(await page.$('.client-sidebar-toggle'), null)
        assert.ok(await page.$eval('.client-sidebar.is-mobile', node => node.getBoundingClientRect().width > 0 && getComputedStyle(node).display !== 'none'), 'Mobile sidebar is visible in the native drawer')
        assert.ok(await page.$eval('.client-sidebar .arco-menu-item.arco-menu-selected', node => node.getClientRects().length > 0), 'Mobile selected child is visible')
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
        await screenshot(`account-mobile-${theme}.png`); results.push({ theme, mode: 'mobile', selected: 'Account logs' })

        await page.evaluate(()=>window.appearance.menuMode='expanded');await assertSelection('Account logs')
        await screenshot(`account-mobile-expanded-${theme}.png`);results.push({theme,mode:'mobile expanded',selected:'Account logs'})
    }
    assert.deepEqual(errors, []); assert.deepEqual(apiRequests, []); assert.deepEqual(externalRequests, [])
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify({ passed: results.length, results, runtimeErrors: errors, apiRequests, externalRequests }, null, 2))
    console.log(JSON.stringify({ passed: results.length, runtimeErrors: errors, apiRequests, externalRequests, screenshots: output }, null, 2))
} catch (failure) {
    const evidence = { failure: failure.message, results, errors, apiRequests, externalRequests, body: await page?.$eval('body', node => node.innerText).catch(() => '') }
    fs.writeFileSync(path.join(output, 'failure-results.json'), JSON.stringify(evidence, null, 2)); await page?.screenshot({ path: path.join(output, 'failure.png'), fullPage: true }).catch(() => {}); console.error(JSON.stringify(evidence, null, 2)); throw failure
} finally { await browser?.close(); await server.close() }
