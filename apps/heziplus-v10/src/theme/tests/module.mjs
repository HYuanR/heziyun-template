import assert from 'node:assert/strict'
import fs from 'node:fs'
import less from 'less'
import puppeteer from 'puppeteer'

const base = fs.readFileSync(new URL('../base.less', import.meta.url), 'utf8')
const source = fs.readFileSync(new URL('../module.less', import.meta.url), 'utf8')
assert.doesNotMatch(source, /filter\s*:|\*\s*\{/)
const css = (await less.render(base + '\n' + source)).css
const browser = await puppeteer.launch({ headless: true, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync) })
try {
    const page = await browser.newPage()
    const requests = []
    await page.setRequestInterception(true)
    page.on('request', request => { requests.push(request.url()); request.abort() })
    await page.setContent(`<style>body,.goods,.template{background:white;color:black}.el-input__inner,.el-radio-button__inner,.el-select-dropdown{background:white;color:#222;border:1px solid #ddd}.el-form-item__error{color:#f56c6c}.el-button--danger{color:white;background:#f56c6c}.price{color:#0052d9}${css}</style><div class="goods"><div class="template"><h2>Product configuration</h2><input class="el-input__inner" value="Fixture"><label class="el-radio-button"><input class="el-radio-button__orig-radio" type="radio" checked><span class="el-radio-button__inner">Monthly</span></label><div class="price">$30.00</div><p class="el-form-item__error">Original validation error</p><button class="el-button--danger">Danger action</button></div></div><div class="el-select-dropdown"><div class="el-select-dropdown__item selected">Selected region</div></div>`)
    const values = () => page.evaluate(() => Object.fromEntries(['body','.template','.el-input__inner','.el-radio-button__inner','.el-select-dropdown','.price','.el-form-item__error','.el-button--danger'].map(selector => { const style=getComputedStyle(document.querySelector(selector)); return [selector,[style.backgroundColor,style.color]] })))
    const light = await values()
    await page.evaluate(() => document.documentElement.dataset.theme = 'dark')
    const dark = await values()
    assert.equal(dark['.template'][0], 'rgb(25, 28, 36)')
    assert.equal(dark['.el-input__inner'][0], 'rgb(37, 42, 54)')
    assert.equal(dark['.el-select-dropdown'][0], 'rgb(37, 42, 54)')
    assert.equal(dark['.el-radio-button__inner'][0], 'rgb(120, 166, 255)')
    assert.equal(dark['.el-radio-button__inner'][1], 'rgb(16, 18, 24)')
    assert.deepEqual(dark['.el-form-item__error'], light['.el-form-item__error'])
    assert.deepEqual(dark['.el-button--danger'], light['.el-button--danger'])
    await page.evaluate(() => document.documentElement.dataset.theme = 'light')
    assert.deepEqual(await values(), light)
    assert.deepEqual(requests, [])
    console.log('PASS legacy module theme: real Less; fields/selected choices/teleported dropdown/price; semantic error/danger unchanged; exact light restoration; no network.')
} finally { await browser.close() }
