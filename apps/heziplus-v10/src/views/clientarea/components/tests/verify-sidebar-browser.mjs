import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

const base = new URL(process.argv[2] || 'http://127.0.0.1:5175')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(path.join(root, '.verify-sidebar-'))
await writeFile(path.join(fixture, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"></head><body><div id="app"></div><script type="module">import{createApp}from'vue';import'@arco-design/web-vue/dist/arco.css';import Sidebar from'../ClientSidebar.vue';import{useClientareaContext}from'../../context.js';import i18n from'@/i18n/index.js';const ctx=useClientareaContext();ctx.commonData={website_name:'Fixture brand',clientarea_logo_url:'/account.htm?type=3',clientarea_logo_url_blank:1,system_logo:'javascript:alert(1)'};ctx.menu=[{id:1,name:'Home fixture',url:'/home.htm'},{id:2,name:'External fixture',url:'https://docs.example.test/help?a=1#intro',second_reminder:1},{id:3,name:'Unsafe fixture',url:'javascript:alert(1)'},{id:4,name:'Group fixture',child:[{id:5,name:'Child fixture',url:'https://support.example.test/',second_reminder:1}]},{id:6,name:'Plugin fixture',url:'/plugin/1/list.htm',plugin:'DisabledPlugin'}];window.sidebarContext=ctx;createApp(Sidebar,{mobile:true}).use(i18n).mount('#app')</script></body></html>`)
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
let browser
try {
    browser = await puppeteer.launch({ headless: true, executablePath })
    const page = await browser.newPage()
    const errors = []
    const apiRequests = []
    page.on('pageerror', cause => errors.push(cause.message))
    await page.setRequestInterception(true)
    page.on('request', request => {
        const url = new URL(request.url())
        if (url.origin !== base.origin) return request.abort()
        if (['/src/views/header/index.js', '/src/views/footer/index.js'].includes(url.pathname)) return request.respond({ status: 200, contentType: 'application/javascript', body: '' })
        if (url.pathname.startsWith('/console/v1/')) { apiRequests.push(url.pathname); return request.abort() }
        return request.continue()
    })
    await page.goto(new URL(`/src/views/clientarea/components/${path.basename(fixture)}/index.html`, base).href, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.client-sidebar')
    const logo = await page.$eval('.client-drawer-logo', node => ({ href: node.getAttribute('href'), target: node.target, rel: node.rel, images: node.querySelectorAll('img').length }))
    assert.equal(logo.href, '/clientarea.html?view=account&type=3')
    assert.equal(logo.target, '_blank')
    assert.equal(logo.rel, 'noopener noreferrer')
    assert.equal(logo.images, 0)
    const links = await page.$$eval('.client-sidebar a', nodes => nodes.map(node => ({ name: node.textContent.trim(), href: node.getAttribute('href'), target: node.target, rel: node.rel })))
    const external = links.find(link => link.name === 'External fixture')
    assert.equal(new URL(external.href, base).searchParams.get('target'), 'https://docs.example.test/help?a=1#intro')
    assert.equal(external.target, '_blank')
    assert.equal(external.rel, 'noopener noreferrer')
    assert.equal(new URL(links.find(link => link.name === 'Child fixture').href, base).searchParams.get('view'), 'transfer')
    assert.equal(links.some(link => link.name === 'Unsafe fixture' || link.name === 'Plugin fixture'), false)
    assert.equal(links.find(link => link.name === 'Home fixture').href, '/clientarea.html?view=home')
    await page.evaluate(() => { window.sidebarContext.commonData = { clientarea_logo_url: 'javascript:alert(1)' } })
    await page.waitForFunction(() => document.querySelector('.client-drawer-logo')?.getAttribute('href') === '/clientarea.html?view=home')
    assert.equal(await page.$eval('.client-drawer-logo', node => node.hasAttribute('target')), false)
    assert.deepEqual(apiRequests, [])
    assert.deepEqual(errors, [])
    console.log('PASS sidebar browser: rendered logo destination/new-tab configuration; native fallback; parent/child external reminder links; unsafe links/images disabled; plugin filtering. No backend API requests.')
} finally {
    await browser?.close()
    const target = path.resolve(fixture)
    if (target.startsWith(root + path.sep)) await rm(target, { recursive: true, force: true })
}
