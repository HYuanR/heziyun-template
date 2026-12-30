import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import puppeteer from 'puppeteer'

const origin = process.argv[2] || 'http://127.0.0.1:5173'
const capture = process.argv[3]
const output = '.tmp/domain-responsive'
if (capture) mkdirSync(output, { recursive: true })
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const suffixes = ['.com','.cn','.com.cn','.technology','.net','.org','.cloud','.网络','.international','.site','.xyz','.dev','.shop','.top','.online','.company','.email']
const errors = []

async function open(width, touch, mode) {
    const page = await browser.newPage()
    await page.setViewport({ width, height: 960, hasTouch: touch })
    page.setDefaultTimeout(7000)
    page.on('pageerror', e => errors.push(e.message))
    await page.evaluateOnNewDocument(mode => {
        localStorage.setItem('arco-locale', mode === 'en' ? 'en-US' : 'zh-CN')
        window.open = url => { window.lastCatalog = url }
    }, mode)
    await page.setRequestInterception(true)
    page.on('request', req => {
        const url = new URL(req.url())
        if (url.protocol === 'data:') return req.continue()
        if (url.origin !== origin || req.method() !== 'GET') return req.abort()
        if (!url.pathname.startsWith('/console/')) return req.continue()
        const send = data => req.respond({ contentType: 'application/json', body: JSON.stringify({ status: 200, data }) })
        if (url.pathname.endsWith('/idcsmart_domain/domain_suffix')) return send((mode === 'empty' ? [] : suffixes).map(suffix=>({suffix})))
        if (url.pathname.endsWith('/idcsmart_domain/config')) return send(mode === 'empty' ? null : { domain_url:'/goodsList.html', default_search_domain:'.cn' })
        if (url.pathname.endsWith('/huixin/siteContent')) return send({domainIntro: {
            defaultSuffix: mode === 'empty' ? '' : '.com.cn',
            items: suffixes.slice(0,mode === 'single' ? 1 : suffixes.length).map((suffix, index) => ({
                suffix, tag: index === 0 ? '热门' : '', reason: index === 0 ? '适合企业官网、个人品牌和跨境业务，便于客户记忆与查找。' : '适合个人网站和企业门户。'
            })),
        }})
        return send({list:[]})
    })
    await page.goto(origin+'/domain.html', {waitUntil:'domcontentloaded'})
    await page.waitForSelector(mode === 'empty' ? '.domain-unavailable' : '.mySwiper.swiper-initialized')
    await page.waitForFunction(() => !document.querySelector('.Heziyun-loader-wrapper'))
    await page.evaluate(()=>document.fonts.ready)
    await new Promise(resolve=>setTimeout(resolve,380))
    if (capture) await page.screenshot({path:output+'/'+capture+'-'+width+'-'+mode+'.png',fullPage:true})
    return page
}
try {
    for (const [width,touch,mode] of [[390,true,'zh'],[1440,false,'zh'],[820,true,'en'],[768,true,'zh'],[320,true,'en'],[1024,false,'single'],[390,true,'empty']]) {
        const page = await open(width,touch,mode)
        const state = await page.evaluate(()=>{
            const get=s=>document.querySelector(s)
            const box=s=>{
                const el=get(s)
                if (!el) return null
                const {x,y,width,height} = el.getBoundingClientRect()
                return { x:Math.round(x), y:Math.round(y), w:Math.round(width), h:Math.round(height), opacity:getComputedStyle(el).opacity }
            }
            return { width:document.documentElement.scrollWidth, search:box('.Heziyun-search'), input:box('.Heziyun-search input'), suffix:box('.Heziyun-itemSelect'), card:box('.swiper-slide'), action:box('.swiper-slide button'), pagination:box('.swiper-pagination'), swiper:box('.mySwiper'), cardEnd:get('.swiper-slide p')?.getBoundingClientRect().bottom }
        })
        assert.equal(state.width,width,'no horizontal overflow')
        assert.ok(state.search.h>=44 && state.input.w>=110 && state.suffix.w>=76,'search controls fit the viewport')
        if (mode==='empty') {
            assert.equal(state.card,null)
            assert.ok(await page.$eval('.domain-query',el=>el.disabled))
            assert.ok(await page.$eval('.Heziyun-itemSelect',el=>el.disabled))
        } else {
            assert.equal(state.card.h,214)
            assert.ok(state.cardEnd<=state.action.y,'the query button never overlaps the description')
            assert.ok(state.pagination.h<=24,'pagination stays on a single line')
            assert.equal(state.action.opacity,touch?'1':'0')
            assert.equal(await page.$eval('.Heziyun-itemSelect',el=>el.textContent.trim()),'.com.cn')
            if(mode==='single'){
                assert.ok(Math.abs(state.card.x+state.card.w/2-width/2)<2,'single card is centered')
                assert.equal(state.pagination.w,0)
            }
            if(width===390){
                await page.tap('.Heziyun-itemSelect')
                await page.waitForSelector('.Heziyun-suffix:not(.suffix-enter-active)')
                await page.tap('.Heziyun-suffix .Heziyun-item:nth-child(4)')
                await page.waitForFunction(()=>document.querySelector('.Heziyun-itemSelect').textContent.trim()==='.technology')
                await page.waitForSelector('.Heziyun-suffix',{hidden:true})
                await page.tap('.swiper-slide button')
                assert.ok(await page.$eval('.Heziyun-search input',el=>el===document.activeElement))
                await page.type('.Heziyun-search input','example')
                await page.tap('.domain-query')
                await page.waitForFunction(()=>window.lastCatalog)
                const target = new URL(await page.evaluate(()=>window.lastCatalog))
                assert.equal(target.searchParams.get('domain'),'example')
                assert.equal(target.searchParams.get('suffix'),'.com')
                await page.tap('.swiper-button-next')
                await page.waitForFunction(()=>document.querySelector('.mySwiper').swiper.activeIndex===1)
            }
            if(width===1440){
                await page.focus('.Heziyun-itemSelect')
                await page.keyboard.press('ArrowDown')
                await page.waitForSelector('.Heziyun-suffix:not(.suffix-enter-active)')
                assert.ok(await page.$eval('.Heziyun-suffix .Heziyun-active',el=>el===document.activeElement))
                await page.keyboard.press('Escape')
                await page.waitForSelector('.Heziyun-suffix',{hidden:true})
                await page.hover('.swiper-slide')
                await page.waitForFunction(()=>getComputedStyle(document.querySelector('.swiper-slide button')).opacity==='1')
                await page.waitForFunction(()=>document.querySelector('.swiper-slide').getBoundingClientRect().top - document.querySelector('.mySwiper').getBoundingClientRect().top<12)
            }
        }
        console.log('PASS domain layout',width,mode,state.search.h,state.card?.h||'empty')
        await page.close()
    }
    assert.deepEqual(errors,[])
} finally { await browser.close() }
