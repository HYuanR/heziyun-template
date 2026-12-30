import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import puppeteer from 'puppeteer'

// Start Vite first, then: node tests/banner.mjs http://127.0.0.1:5173
const base = process.argv[2] || 'http://127.0.0.1:5173'
const output = resolve('.tmp/banner-check')
await mkdir(output, { recursive: true })
const html = await (await fetch(base)).text()
const image = '/src/static/img/elasticCloud/banner.png'
const banners = [
    { id: '1', small: '精选', title: '弹性云计算，按需扩展算力', details: '按业务需求配置计算、存储和网络资源，支持随时升配。', img: image, url: '/elasticCloud.html' },
    { id: '2', small: '', title: '域名注册与管理', details: '查询可用域名，集中管理解析和续费。', img: '/src/static/img/domain/banner.webp', url: '/domain.html' },
    { id: '3', small: '安全', title: '云安全与服务保障', details: '为网站和业务系统提供稳定的运行环境。', img: '/src/static/img/guarantee/banner.png', url: '/guarantee.html' },
    { id: '4', small: '推荐', title: '轻量云服务器，快速部署应用', details: '一站式配置算力、云盘和网络，适合部署网站、开发环境与中小型应用。', img: image, url: '/cart/goodsList.htm' },
    { id: '5', small: '', title: '产品文档与入门指南', details: '查看从实例创建到应用部署的操作说明。', img: '/src/static/img/document/banner.webp', url: '/document.html' }
]

await writeFile(resolve(output, 'index.html'), `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Banner component checks</title><style>#header,#footer{display:none!important}.swiper-wrapper .arco-spin{height:100%}</style></head><body><main id="app"></main><script type="module">
import { createApp, ref, nextTick } from 'vue'
import Banner1 from '/src/components/index/HzBanner.vue'
import Banner2 from '/src/components/index/HzBannerTwo.vue'
import i18n from '/src/i18n/index.js'
import '/src/utils/fontSize.js'
import '/src/static/css/import.css'
import '/src/static/css/color.css'
import '/src/static/font/font.css'
const rows = ref(${JSON.stringify(banners)})
const variant = ref(2)
window.setBanners = async value => { rows.value = value; await nextTick() }
window.setVariant = async value => { variant.value = value; await nextTick() }
window.getBanners = () => JSON.parse(JSON.stringify(rows.value))
const app = createApp({ components: { Banner1, Banner2 }, setup: () => ({ rows, variant }), template: '<section class="creative-fullpage--slider"><Banner1 v-if="variant === 1" :banner="rows"/><Banner2 v-else :banner="rows" :autoplay-delay="1200"/></section>' })
app.use(i18n).mount('#app')
</script></body></html>`)

const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync)
const browser = await puppeteer.launch({ headless: true, executablePath })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push(error.message))
const active = () => page.$eval('.hz-banner2__tab.is-active', el => el.textContent.trim())
const colorAlpha = color => {
    if (color === 'transparent') return 0
    return color.startsWith('rgba(') ? parseFloat(color.split(',').at(-1)) : 1
}
const waitForBannerTwoSlide = index => page.waitForFunction(expectedIndex => {
    const slider = document.querySelector('.hz-banner2__swiper')
    if (slider?.swiper?.realIndex !== expectedIndex || slider.swiper.animating) return false
    const frame = slider.getBoundingClientRect()
    const slide = slider.querySelector('.swiper-slide-active')?.getBoundingClientRect()
    return slide && Math.abs(slide.x - frame.x) <= .5 && Math.abs(slide.y - frame.y) <= .5
}, { timeout: 2000 }, index)
const waitForBannerTwoSelection = index => page.waitForFunction(expectedIndex => {
    const nav = document.querySelector('.hz-banner2__navigation')
    const tab = nav.querySelectorAll('.hz-banner2__tab')[expectedIndex].getBoundingClientRect()
    const marker = nav.querySelector('.hz-banner2__selection')?.getBoundingClientRect()
    return marker && Math.abs(marker.top - tab.top) <= 1 && Math.abs(marker.height - tab.height) <= 1
}, { timeout: 2000 }, index)
const checkBannerTwoTransition = async (from, to) => {
    await page.click(`.hz-banner2__tab:nth-child(${to + 1})`)
    const sample = await page.waitForFunction((fromIndex, toIndex) => {
        const slider = document.querySelector('.hz-banner2__swiper')
        if (slider.swiper.realIndex !== toIndex || !slider.swiper.animating) return false
        const nav = document.querySelector('.hz-banner2__navigation')
        const tabs = nav.querySelectorAll('.hz-banner2__tab')
        const fromTop = tabs[fromIndex].getBoundingClientRect().top
        const targetTab = tabs[toIndex]
        const tab = targetTab.getBoundingClientRect()
        const markerElement = nav.querySelector('.hz-banner2__selection')
        const marker = markerElement?.getBoundingClientRect()
        const entering = slider.querySelector('.swiper-slide-active')
        const leaving = slider.swiper.slides[fromIndex]
        const fade = [entering, leaving].every(slide => {
            const opacity = Number(getComputedStyle(slide).opacity)
            return opacity > .02 && opacity < .98
        })
        const frame = slider.getBoundingClientRect()
        const slide = entering.getBoundingClientRect()
        const stationary = Math.abs(slide.x - frame.x) <= .5 && Math.abs(slide.y - frame.y) <= .5
        const movingBetweenRows = marker && Math.min(fromTop, tab.top) + 2 < marker.top && marker.top < Math.max(fromTop, tab.top) - 2
        if (!fade || !stationary || !movingBetweenRows) return false
        const style = getComputedStyle(markerElement)
        return {
            rowWide: Math.abs(marker.left - tab.left) <= 1 && Math.abs(marker.width - tab.width) <= 1,
            background: style.backgroundColor,
            border: style.borderRightColor,
            borderWidth: style.borderRightWidth,
            tabBackground: getComputedStyle(targetTab).backgroundColor
        }
    }, { timeout: 2000 }, from, to)
    const paint = await sample.jsonValue()
    await sample.dispose()
    assert.ok(paint.rowWide, 'The sliding selection must span the full campaign row')
    assert.ok(colorAlpha(paint.background) > 0 && colorAlpha(paint.background) < 1, 'The sliding selection must carry a translucent fill')
    assert.equal(paint.borderWidth, '2px', 'The sliding selection must carry the side line')
    assert.ok(colorAlpha(paint.border) > 0, 'The sliding selection side line must be visible')
    assert.equal(colorAlpha(paint.tabBackground), 0, 'The selected desktop tab must let the sliding selection show through')
    await waitForBannerTwoSlide(to)
    await waitForBannerTwoSelection(to)
}
const slideTo = async index => {
    await page.evaluate(value => document.querySelectorAll('.hz-banner2__tab')[value].click(), index)
    await page.waitForFunction(value => document.querySelectorAll('.hz-banner2__tab')[value]?.classList.contains('is-active'), {}, index)
    await waitForBannerTwoSlide(index)
}
const checkBannerTwoProgress = async viewport => {
    const progress = await page.$eval('.hz-banner2__tab.is-active .hz-banner2__progress', indicator => {
        const nav = indicator.closest('.hz-banner2__navigation')
        const property = '--banner-progress'
        const previous = nav.style.getPropertyValue(property)
        nav.style.setProperty(property, '.5')
        const { bottom, height, left, right, transform, display } = getComputedStyle(indicator)
        const { a, d } = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform)
        nav.style.setProperty(property, previous)
        return { bottom, height, left, right, a, d, visible: display !== 'none' }
    })
    assert.deepEqual(progress, { bottom: '0px', height: '2px', left: '0px', right: '0px', a: .5, d: 1, visible: true }, `Theme 2 horizontal progress at ${viewport}`)
}
const bannerTwoTiming = () => page.$eval('.hz-banner2', hero => {
    const { realIndex, autoplay, params } = hero.querySelector('.hz-banner2__swiper').swiper
    const progress = Number(getComputedStyle(hero.querySelector('.hz-banner2__navigation')).getPropertyValue('--banner-progress'))
    return { realIndex, progress, timeLeft: autoplay.timeLeft, delay: params.autoplay.delay }
})
const resumeBannerTwo = async () => {
    await page.mouse.move(1900, 950)
    await page.waitForFunction(() => {
        const autoplay = document.querySelector('.hz-banner2__swiper')?.swiper?.autoplay
        return autoplay?.running && !autoplay.paused
    })
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    return bannerTwoTiming()
}
const waitForBannerTwoWidth = (targetPage, width) => targetPage.waitForFunction(expected => {
    const slider = document.querySelector('.hz-banner2__swiper')
    return innerWidth === expected && slider?.swiper && slider.swiper.width === slider.clientWidth
        && slider.clientWidth === document.documentElement.clientWidth
}, {}, width)
const checkBannerTwoMedia = async (targetPage, label, required = true) => {
    const mediaLayout = await targetPage.$eval('.hz-banner2__swiper', slider => {
        const slide = slider.querySelector('.swiper-slide-active')
        const media = slide.querySelector('.hz-banner2__media')
        if (!media) return null
        const rect = media.getBoundingClientRect()
        const covers = element => {
            const frame = element.getBoundingClientRect()
            return ['x', 'y', 'width', 'height'].every(metric => Math.abs(rect[metric] - frame[metric]) <= .5)
        }
        const { objectFit, objectPosition } = getComputedStyle(media)
        return { objectFit, objectPosition, coversSlide: covers(slide), coversSlider: covers(slider), hasSize: rect.width > 0 && rect.height > 0 }
    })
    if (!mediaLayout && !required) return
    assert.deepEqual(mediaLayout, { objectFit: 'cover', objectPosition: '50% 50%', coversSlide: true, coversSlider: true, hasSize: true }, `Theme 2 media at ${label}`)
}

try {
    await page.setViewport({ width: 2048, height: 1000 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await page.goto(`${base}/.tmp/banner-check/index.html`, { waitUntil: 'networkidle0' })
    await page.mouse.move(700, 300)
    assert.equal(await page.$$eval('.hz-banner2__tab', els => els.length), 5)
    assert.equal(await page.$('.hz-banner2__playback'), null)
    const initialTab = await active()
    const inactiveIndex = await page.$$eval('.hz-banner2__tab', tabs => tabs.findIndex(tab => !tab.classList.contains('is-active')))
    const inactiveTab = `.hz-banner2__tab:nth-child(${inactiveIndex + 1})`
    await page.hover(inactiveTab)
    assert.equal(await active(), initialTab, 'Hovering the inactive campaign must keep the current slide')
    await page.click(inactiveTab)
    await page.waitForSelector(`${inactiveTab}[aria-current="true"]`)
    assert.equal(await page.$eval('.swiper-slide-active h2', el => el.textContent), banners[inactiveIndex].title)
    await waitForBannerTwoSlide(inactiveIndex)
    assert.equal(await page.$$eval('.hz-banner2__navigation .hz-banner2__selection', markers => markers.length), 1)
    await waitForBannerTwoSelection(inactiveIndex)
    await checkBannerTwoTransition(inactiveIndex, inactiveIndex + 1)
    await checkBannerTwoTransition(inactiveIndex + 1, inactiveIndex)
    await page.evaluate(() => document.activeElement.blur())
    await page.mouse.move(700, 300)
    await slideTo(3)
    assert.match(await active(), /轻量云/)
    await checkBannerTwoProgress('desktop')
    await checkBannerTwoMedia(page, 'fixture desktop')
    const geometry = await page.evaluate(() => {
        const nav = document.querySelector('.hz-banner2__navigation').getBoundingClientRect()
        const title = document.querySelector('.swiper-slide-active h2').getBoundingClientRect()
        const action = document.querySelector('.swiper-slide-active .hz-banner2__action').getBoundingClientRect()
        return { separated: nav.right < title.left, titleAboveAction: title.bottom < action.top }
    })
    assert.deepEqual(geometry, { separated: true, titleAboveAction: true })
    const desktopRow = await page.$eval('.hz-banner2__tab.is-active', tab => ({
        rowHeight: tab.getBoundingClientRect().height,
        frameHeight: tab.closest('.hz-banner2').getBoundingClientRect().height
    }))
    assert.ok(desktopRow.rowHeight >= 44 && desktopRow.rowHeight <= desktopRow.frameHeight * .13, `Desktop campaign rows must use the shorter height: ${JSON.stringify(desktopRow)}`)
    const actionSelector = '.swiper-slide-active .hz-banner2__action'
    assert.equal(await page.$eval(actionSelector, el => el.getAttribute('href')), '/goodsList.html', 'The legacy catalog target uses the migrated route')
    for (const selector of [
        actionSelector,
        '.hz-banner2__tab.is-active .hz-banner2__badge'
    ]) {
        const radius = await page.$eval(selector, element => getComputedStyle(element).borderRadius)
        assert.equal(radius, '0px', `${selector} must have square corners`)
    }
    await (await page.$('.hz-banner2')).screenshot({ path: resolve(output, 'desktop.png') })
    const actionBounds = await page.$eval(actionSelector, action => {
        const { x, y, width, height } = action.getBoundingClientRect()
        return { x, y, width, height }
    })
    const lightPosition = () => page.$eval(actionSelector, action => parseFloat(getComputedStyle(action).getPropertyValue('--banner-action-light-x')))
    await page.mouse.move(actionBounds.x + actionBounds.width * .25, actionBounds.y + actionBounds.height / 2)
    const leftLight = await lightPosition()
    await page.mouse.move(actionBounds.x + actionBounds.width * .75, actionBounds.y + actionBounds.height / 2)
    assert.ok(await lightPosition() > leftLight, 'The action highlight must follow the pointer')
    await page.mouse.move(700, 300)

    // Hover pauses autoplay; keyboard selection keeps the selected control focused.
    const held = await active()
    await new Promise(resolve => setTimeout(resolve, 1500))
    assert.equal(await active(), held)
    await page.focus('.hz-banner2__tab.is-active')
    await page.keyboard.press('ArrowDown')
    await page.waitForFunction(title => document.activeElement?.textContent.includes(title), {}, banners[4].title)
    await page.waitForFunction(title => document.querySelector('.hz-banner2__tab.is-active')?.textContent.includes(title), {}, banners[4].title)
    await page.keyboard.press('Home')
    await page.waitForFunction(title => document.querySelector('.hz-banner2__tab.is-active')?.textContent.includes(title), {}, banners[0].title)

    // Keyboard focus keeps autoplay paused after the pointer leaves.
    await page.mouse.move(1900, 950)
    const focused = await active()
    await new Promise(resolve => setTimeout(resolve, 1500))
    assert.equal(await active(), focused)
    await page.evaluate(() => document.activeElement.blur())
    await page.waitForFunction(previous => document.querySelector('.hz-banner2__tab.is-active')?.textContent.trim() !== previous, { timeout: 5000 }, focused)

    // Leaving the banner resumes the current countdown; deliberately selecting another tab starts a full one.
    await page.waitForFunction(() => {
        const swiper = document.querySelector('.hz-banner2__swiper')?.swiper
        const nav = document.querySelector('.hz-banner2__navigation')
        const progress = Number(getComputedStyle(nav).getPropertyValue('--banner-progress'))
        return swiper?.autoplay.running && !swiper.autoplay.paused && !swiper.animating && progress >= .3 && progress <= .5
    })
    await page.mouse.move(700, 300)
    const heldTiming = await bannerTwoTiming()
    assert.ok(heldTiming.progress >= .3 && heldTiming.progress < .75, `Hover must begin during an active countdown: ${JSON.stringify(heldTiming)}`)
    await new Promise(resolve => setTimeout(resolve, heldTiming.delay + 100))
    const heldAfterWait = await bannerTwoTiming()
    assert.equal(heldAfterWait.realIndex, heldTiming.realIndex)
    assert.ok(Math.abs(heldAfterWait.progress - heldTiming.progress) <= .02, `Hover must preserve the visible progress: ${JSON.stringify(heldAfterWait)}`)

    const resumedTiming = await resumeBannerTwo()
    assert.equal(resumedTiming.realIndex, heldTiming.realIndex)
    assert.ok(resumedTiming.progress >= heldTiming.progress - .04, `Leaving the banner must resume the current progress: ${JSON.stringify(resumedTiming)}`)
    assert.ok(resumedTiming.timeLeft <= heldTiming.delay * (1 - heldTiming.progress) + 100, `Leaving the banner must retain the elapsed time: ${JSON.stringify(resumedTiming)}`)
    await page.waitForFunction(({ realIndex, progress }) => {
        const swiper = document.querySelector('.hz-banner2__swiper')?.swiper
        const nav = document.querySelector('.hz-banner2__navigation')
        const elapsed = Number(getComputedStyle(nav).getPropertyValue('--banner-progress'))
        return swiper?.realIndex === realIndex && elapsed > progress + .04
    }, { timeout: 1000 }, heldTiming)

    await page.mouse.move(700, 300)
    const nextIndex = (heldTiming.realIndex + 1) % banners.length
    const nextTab = `.hz-banner2__tab:nth-child(${nextIndex + 1})`
    await page.click(nextTab)
    await page.waitForSelector(`${nextTab}[aria-current="true"]`)
    await page.waitForFunction(() => !document.querySelector('.hz-banner2__swiper').swiper.animating)
    const selectedTiming = await bannerTwoTiming()
    assert.equal(selectedTiming.realIndex, nextIndex)
    assert.equal(selectedTiming.progress, 0, 'Manual selection must reset progress immediately')
    await page.evaluate(() => document.activeElement.blur())
    const freshTiming = await resumeBannerTwo()
    assert.equal(freshTiming.realIndex, nextIndex)
    assert.ok(freshTiming.progress < .2 && freshTiming.timeLeft >= heldTiming.delay * .8, `The manually selected slide must start a full countdown: ${JSON.stringify(freshTiming)}`)

    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.waitForFunction(() => document.querySelector('.hz-banner2__swiper')?.swiper?.autoplay?.running === false)
    const reduced = await active()
    await new Promise(resolve => setTimeout(resolve, 2000))
    assert.equal(await active(), reduced)
    const reducedIndex = ((await bannerTwoTiming()).realIndex + 1) % banners.length
    await page.click(`.hz-banner2__tab:nth-child(${reducedIndex + 1})`)
    const reducedSlide = await page.$eval('.hz-banner2__swiper', slider => ({
        index: slider.swiper.realIndex,
        animating: slider.swiper.animating,
        offset: slider.querySelector('.swiper-slide-active').getBoundingClientRect().y - slider.getBoundingClientRect().y
    }))
    assert.deepEqual(reducedSlide, { index: reducedIndex, animating: false, offset: 0 }, 'Reduced motion must show the clicked slide immediately')
    await page.evaluate(() => document.activeElement.blur())

    await page.setViewport({ width: 390, height: 844 })
    await waitForBannerTwoWidth(page, 390)
    await slideTo(3)
    assert.match(await active(), /轻量云/)
    assert.equal(await page.$eval('.swiper-slide-active h2', el => el.textContent), banners[3].title)
    await checkBannerTwoMedia(page, 'fixture mobile')
    await (await page.$('.hz-banner2')).screenshot({ path: resolve(output, 'mobile.png') })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(await page.$eval('.hz-banner2__navigation', el => getComputedStyle(el).flexDirection), 'row')
    const mobileNavigation = await page.$eval('.hz-banner2__navigation', nav => {
        const { left, right } = nav.getBoundingClientRect()
        const style = getComputedStyle(nav)
        return {
            edgeToEdge: Math.abs(left) <= .5 && Math.abs(right - document.documentElement.clientWidth) <= .5,
            scrollable: nav.scrollWidth > nav.clientWidth && ['auto', 'scroll'].includes(style.overflowX),
            scrollbarHidden: style.scrollbarWidth === 'none' || getComputedStyle(nav, '::-webkit-scrollbar').display === 'none'
        }
    })
    assert.deepEqual(mobileNavigation, { edgeToEdge: true, scrollable: true, scrollbarHidden: true })
    assert.ok(await page.$$eval('.hz-banner2__selection', markers => markers.every(marker => getComputedStyle(marker).display === 'none')), 'The sliding side marker must be hidden on phones')
    const mobileFill = await page.$eval('.hz-banner2__tab.is-active', tab => getComputedStyle(tab).backgroundColor)
    assert.ok(colorAlpha(mobileFill) > 0, 'The selected mobile tab must retain its own fill')
    assert.ok(await page.$$eval('.hz-banner2__tab', tabs => tabs.every(tab => tab.getBoundingClientRect().height >= 44)), 'Mobile campaign rows must be at least 44px high')
    assert.equal(await page.$eval('.swiper-slide-active .hz-banner2__action', el => {
        const bounds = el.getBoundingClientRect()
        return bounds.left >= 0 && bounds.right <= innerWidth && bounds.height >= 44
    }), true)

    const waitForMobileTab = index => page.waitForFunction(expectedIndex => {
        const nav = document.querySelector('.hz-banner2__navigation')
        const selected = nav.querySelector('.hz-banner2__tab.is-active')
        if (selected !== nav.querySelectorAll('.hz-banner2__tab')[expectedIndex]) return false
        const row = nav.getBoundingClientRect()
        const tab = selected.getBoundingClientRect()
        const scrolled = expectedIndex === 0 ? nav.scrollLeft === 0 : nav.scrollLeft > 0
        return scrolled && tab.left >= row.left - .5 && tab.right <= row.right + .5
    }, { timeout: 2000 }, index)
    const lastTabIndex = banners.length - 1
    await slideTo(0)
    await waitForMobileTab(0)
    await slideTo(lastTabIndex)
    await waitForMobileTab(lastTabIndex)
    const previousTab = `.hz-banner2__tab:nth-child(${lastTabIndex})`
    await page.click(previousTab)
    await page.waitForSelector(`${previousTab}[aria-current="true"]`)
    await waitForBannerTwoSlide(lastTabIndex - 1)
    await page.evaluate(() => document.activeElement.blur())
    await slideTo(0)
    await waitForMobileTab(0)

    await page.mouse.move(150, 120)
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await checkBannerTwoProgress('mobile')
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])

    // Theme 2 renders rich copy and keeps campaign labels plain.
    const raw = {
        id: 'raw', title: '<strong>购买</strong>（blue-v10）（hot-模板）',
        details: '说明 (blue-plain) &amp; <strong onclick="return false">兼容（GPU-V100）</strong><style>.banner-fixture-only { color: red }</style>',
        small: '<b>上新</b>', img: '/missing-banner.webp', url: '/company.html'
    }
    await page.evaluate(row => window.setBanners([row]), raw)
    await page.waitForSelector('.hz-banner2__title')
    assert.equal(await page.$eval('.hz-banner2__title', el => el.textContent), '购买v10模板')
    assert.equal(await page.$eval('.hz-banner2__description', el => el.textContent), '说明 plain & 兼容（GPU-V100）')
    assert.equal(await page.$eval('.hz-banner2__title .Heziyun-blue', el => el.textContent), 'v10')
    assert.equal(await page.$eval('.hz-banner2__description strong', el => el.textContent), '兼容（GPU-V100）')
    assert.equal(await page.$('.hz-banner2__description style, .hz-banner2__description [onclick]'), null)
    assert.equal(await page.$('.hz-banner2__navigation'), null)
    await page.waitForFunction(() => !document.querySelector('.hz-banner2__media'))
    assert.equal(await page.$eval('.hz-banner2__action', el => el.getAttribute('href')), raw.url)
    await page.evaluate(rows => window.setBanners(rows), [raw, banners[0]])
    assert.deepEqual(await page.$eval('.hz-banner2__tab', tab => ({
        title: tab.querySelector('.hz-banner2__tab-title').textContent,
        tip: tab.title,
        badge: tab.querySelector('.hz-banner2__badge').textContent,
        rich: Boolean(tab.querySelector('strong, b, .Heziyun-blue, .Heziyun-hot')),
    })), { title: '购买v10模板', tip: '上新 购买v10模板', badge: '上新', rich: false })

    // Banner1 still owns recursive markers and never mutates its input.
    const styled = { ...raw, img: image, details: '说明 (blue-plain)', small: '（blueGradient-说明（orange-重磅））' }
    await page.evaluate(async row => { await window.setBanners([row]); await window.setVariant(1) }, styled)
    await page.waitForSelector('.Heziyun-blue')
    assert.equal(await page.$eval('.title .Heziyun-blue', el => el.textContent), 'v10')
    assert.equal(await page.$eval('.Heziyun-blueGradient .Heziyun-orange', el => el.textContent), '重磅')
    assert.deepEqual(await page.evaluate(() => window.getBanners()), [styled])
    await (await page.$('.Heziyunswiper')).screenshot({ path: resolve(output, 'banner1.png') })
    await page.evaluate(() => window.setVariant(2))
    assert.equal(await page.$eval('.hz-banner2__title', el => el.textContent), '购买v10模板')

    await page.evaluate(() => window.setBanners([]))
    assert.equal(await page.$('.hz-banner2'), null)
    await page.evaluate(rows => window.setBanners(rows), banners)
    await page.waitForSelector('.hz-banner2__tab')
    assert.equal(await page.$$eval('.hz-banner2__tab', els => els.length), 5)

    // The indicator follows Swiper's clock when hover stops and restarts it.
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await page.setViewport({ width: 1440, height: 900 })
    await page.evaluate(() => window.setVariant(1))
    const banner1 = '.Heziyunswiper.swiper-initialized'
    const getIndicator = () => page.$eval(banner1, element => {
        const { realIndex, autoplay, params } = element.swiper
        const bullets = [...element.querySelectorAll('.swiper-pagination-bullet')]
        const enabled = bullets.find(bullet => bullet.classList.contains('swiper-pagination-bullet-active'))
        const matrix = new DOMMatrixReadOnly(getComputedStyle(enabled, '::before').transform)
        const fill = matrix.m41 < 0 ? 1 + matrix.m41 / enabled.offsetWidth : matrix.m11
        return { realIndex, indicatorIndex: bullets.indexOf(enabled), fill, elapsed: 1 - autoplay.timeLeft / params.autoplay.delay }
    })
    await page.mouse.move(10, 890)
    await page.waitForFunction(selector => {
        const swiper = document.querySelector(selector)?.swiper
        return swiper?.autoplay.running && swiper.autoplay.timeLeft > 0 && swiper.autoplay.timeLeft < swiper.params.autoplay.delay * 0.7
    }, {}, banner1)
    await page.hover(banner1)
    await page.waitForFunction(selector => !document.querySelector(selector)?.swiper.autoplay.running, {}, banner1)
    const heldIndicator = await getIndicator()
    await new Promise(resolve => setTimeout(resolve, 550))
    assert.ok(Math.abs((await getIndicator()).fill - heldIndicator.fill) < 0.02, 'Hover must hold the current indicator')
    await page.mouse.move(10, 890)
    await page.waitForFunction(selector => {
        const swiper = document.querySelector(selector)?.swiper
        const elapsed = 1 - swiper.autoplay.timeLeft / swiper.params.autoplay.delay
        return swiper.autoplay.running && elapsed > 0.025 && elapsed < 0.15
    }, {}, banner1)
    const resumedIndicator = await getIndicator()
    assert.equal(resumedIndicator.indicatorIndex, resumedIndicator.realIndex)
    assert.ok(Math.abs(resumedIndicator.fill - resumedIndicator.elapsed) < 0.04, `Expected fill to follow autoplay after hover: ${JSON.stringify(resumedIndicator)}`)
    await page.$eval(`${banner1} .swiper-pagination-bullet:nth-child(3)`, element => element.click())
    await page.waitForFunction(selector => document.querySelector(selector)?.swiper.realIndex === 2, {}, banner1)
    assert.equal((await getIndicator()).indicatorIndex, 2)

    // Check the same homepage and CMS data that the development server shows by default.
    const integrated = await browser.newPage()
    let useFixture = false
    await integrated.setRequestInterception(true)
    integrated.on('request', request => {
        // Keep this geometry baseline independent of active campaigns. home-content.mjs exercises the overlays.
        if (new URL(request.url()).pathname === '/console/v1/huixin/siteContent') {
            return request.respond({ contentType: 'application/json', body: '{"status":200,"data":{}}' })
        }
        if (useFixture && request.isNavigationRequest() && request.frame() === integrated.mainFrame()) {
            const source = html.replace(/var banner = [\s\S]*?(?=var block =)/, `var banner = ${JSON.stringify(homepageBanners)}\n  `)
                .replace(/'banner':\s*'[12]'/, `'banner': '${bannerVariant}'`)
                .replace(/'block':\s*'3'/, `'block': '${blockVariant}'`)
            request.respond({ status: 200, contentType: 'text/html', body: source })
        } else request.continue()
    })

    await integrated.setViewport({ width: 1700, height: 825 })
    await integrated.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    const banner2 = '.banner-layout-two .hz-banner2'
    const paintedOne = `${banner1} .swiper-slide-active .slider-inner`
    const paintedTwo = `${banner2} .hz-banner2__swiper.swiper-initialized`
    const loadHome = async selector => {
        await integrated.goto(base, { waitUntil: 'domcontentloaded' })
        await integrated.waitForSelector(selector)
        await integrated.waitForSelector('.Heziyun-header-superclass')
        await integrated.waitForSelector('.Heziyun-loader-wrapper', { hidden: true })
        await integrated.evaluate(() => document.fonts.ready)
    }
    const bounds = selector => integrated.$eval(selector, element => {
        const { x, y, width, height } = element.getBoundingClientRect()
        return { x, y, width, height }
    })
    await integrated.goto(base, { waitUntil: 'domcontentloaded' })
    const cms = await integrated.evaluate(() => ({
        bannerVariant: String(window.theme?.banner),
        shortcutVariant: String(window.theme?.block),
        slideCount: window.banner?.length,
        firstLink: window.banner?.[0]?.url,
        secondLink: window.banner?.[1]?.url
    }))
    assert.ok(['1', '2'].includes(cms.bannerVariant) && cms.slideCount > 0, 'Homepage CMS must supply a banner theme and slides')
    const isBannerTwo = cms.bannerVariant === '2'
    await integrated.waitForSelector(isBannerTwo ? paintedTwo : paintedOne)
    const hero = isBannerTwo ? banner2 : banner1
    const slide = `${hero} .swiper-slide-active`
    if (cms.firstLink) {
        const action = isBannerTwo ? '.hz-banner2__action' : '.creative-slide--btn'
        assert.equal(await integrated.$eval(`${slide} ${action}`, element => element.getAttribute('href')), cms.firstLink)
    }
    if (isBannerTwo) {
        assert.equal(await integrated.$$eval(`${banner2} .hz-banner2__tab`, tabs => tabs.length), cms.slideCount > 1 ? cms.slideCount : 0)
        const title = await integrated.$eval(`${slide} h2`, element => element.textContent.trim())
        assert.ok(title, 'Homepage CMS title must be visible')
        assert.doesNotMatch(title, /[（(](?:blue|hot|blueLabel|blueGradient|orange)-/)
        await integrated.waitForFunction(() => {
            const media = document.querySelector('.hz-banner2 .swiper-slide-active .hz-banner2__media')
            return !media || (media.tagName === 'IMG' ? media.complete && media.naturalWidth > 0 : media.readyState >= 2)
        })
    }
    await integrated.waitForSelector('.Heziyun-header-superclass')
    await integrated.waitForSelector('.Heziyun-loader-wrapper', { hidden: true })
    await integrated.evaluate(() => document.fonts.ready)
    await integrated.screenshot({ path: resolve(output, 'homepage-desktop.png') })
    let actualDesktopFrame
    if (isBannerTwo && cms.slideCount > 1) {
        const secondTab = `${banner2} .hz-banner2__tab:nth-child(2)`
        await integrated.$eval(secondTab, button => button.click())
        await integrated.waitForSelector(`${secondTab}[aria-current="true"]`)
        if (cms.secondLink) {
            assert.equal(await integrated.$eval(`${slide} .hz-banner2__action`, action => action.getAttribute('href')), cms.secondLink)
        }
        const shortcut = cms.shortcutVariant === '1' ? '.Heziyun-quick' : `.Heziyun-quick${cms.shortcutVariant}`
        if (['1', '2', '3'].includes(cms.shortcutVariant)) await integrated.waitForSelector(shortcut)
        const layout = await integrated.$eval(paintedTwo, (painted, shortcutSelector) => {
            const root = painted.closest('.hz-banner2')
            const frame = painted.getBoundingClientRect()
            const activeSlide = painted.querySelector('.swiper-slide-active')
            const title = activeSlide.querySelector('h2').getBoundingClientRect()
            const action = activeSlide.querySelector('.hz-banner2__action').getBoundingClientRect()
            const nav = root.querySelector('.hz-banner2__navigation').getBoundingClientRect()
            const header = document.querySelector('.Heziyun-header-superclass').getBoundingClientRect()
            const shortcuts = document.querySelector(shortcutSelector)?.getBoundingClientRect()
            const top = Math.max(frame.top, header.bottom)
            const bottom = Math.min(frame.bottom, shortcuts?.top ?? frame.bottom)
            return {
                top, bottom,
                viewportWidth: document.documentElement.clientWidth,
                navTop: nav.top,
                titleTop: title.top,
                contentMid: (title.top + action.bottom) / 2,
                actionHeight: action.height,
                fits: Math.min(nav.top, title.top) >= top && Math.max(nav.bottom, action.bottom) <= bottom
            }
        }, shortcut)
        actualDesktopFrame = await bounds(paintedTwo)
        assert.equal(actualDesktopFrame.width, layout.viewportWidth, 'The selected campaign must keep the full banner width')
        const clearHeight = layout.bottom - layout.top
        const clearMid = (layout.top + layout.bottom) / 2
        assert.ok(layout.fits, `Campaign controls must fit between the header and shortcuts: ${JSON.stringify(layout)}`)
        assert.ok(Math.abs(layout.navTop - layout.titleTop) <= 1, `Second campaign navigation must align with the title: ${JSON.stringify(layout)}`)
        assert.ok(Math.abs(layout.contentMid - clearMid) <= 4, `Second campaign content must be centered: ${JSON.stringify(layout)}`)
        assert.ok(layout.actionHeight >= 44 && Math.abs(layout.actionHeight - clearHeight * .096) <= 2, `Second campaign action height must match the reference ratio and stay at least 44px: ${JSON.stringify(layout)}`)
        const cropTop = Math.ceil(layout.top)
        await integrated.screenshot({
            path: resolve(output, 'homepage-second-campaign-hero.png'),
            clip: { x: actualDesktopFrame.x, y: cropTop, width: actualDesktopFrame.width, height: Math.floor(layout.bottom) - cropTop }
        })
        await integrated.screenshot({ path: resolve(output, 'homepage-second-campaign-full.png'), fullPage: true })
        await checkBannerTwoMedia(integrated, 'CMS desktop', false)

        const resizeSecondCampaign = async (width, height) => {
            await integrated.setViewport({ width, height })
            await waitForBannerTwoWidth(integrated, width)
            assert.equal(await integrated.$eval(secondTab, tab => tab.getAttribute('aria-current')), 'true', `The second campaign must stay selected at ${width}px`)
            assert.equal(await integrated.$eval(paintedTwo, slider => slider.swiper.realIndex), 1)
            await checkBannerTwoMedia(integrated, `CMS resize to ${width}px`, false)
            return bounds(paintedTwo)
        }
        const mobileFrame = await resizeSecondCampaign(390, 844)
        assert.ok(mobileFrame.width < actualDesktopFrame.width && mobileFrame.height < actualDesktopFrame.height, 'The painted frame must adapt to the phone viewport')
        assert.deepEqual(mobileFrame, await bounds(banner2), 'Theme 2 artwork must fill its mobile frame')
        await integrated.screenshot({ path: resolve(output, 'homepage-second-campaign-mobile.png') })
        assert.deepEqual(await resizeSecondCampaign(1700, 825), actualDesktopFrame, 'The desktop frame must return to its original geometry')

        // The real CMS video is served by the local backend when present.
        const video = await integrated.$(`${slide} video.hz-banner2__media`)
        if (video && await video.evaluate(media => media.readyState >= 1 && !media.error)) {
            const firstTab = `${banner2} .hz-banner2__tab:first-child`
            await integrated.click(firstTab)
            await integrated.waitForSelector(`${firstTab}[aria-current="true"]`)
            await integrated.click(secondTab)
            await integrated.waitForSelector(`${secondTab}[aria-current="true"]`)
            await integrated.evaluate(() => document.activeElement.blur())
            await integrated.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
            await integrated.waitForFunction(media => !media.paused, {}, video)
            const initialTime = await video.evaluate(media => media.currentTime)
            await integrated.waitForFunction((media, start) => Math.abs(media.currentTime - start) > .1, {}, video, initialTime)
            assert.equal(await integrated.$eval(banner2, hero => hero.matches(':hover')), true)
            assert.equal(await integrated.$eval(paintedTwo, slider => slider.swiper.autoplay.running), false)
            assert.equal(await integrated.$eval(secondTab, tab => tab.getAttribute('aria-current')), 'true')

            await integrated.click(firstTab)
            await integrated.waitForSelector(`${firstTab}[aria-current="true"]`)
            await integrated.waitForFunction(media => media.paused, {}, video)

            await integrated.click(secondTab)
            await integrated.waitForSelector(`${secondTab}[aria-current="true"]`)
            await integrated.waitForFunction(media => !media.paused, {}, video)
            await integrated.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
            await integrated.waitForFunction(media => media.paused, {}, video)
            const pausedTime = await video.evaluate(media => media.currentTime)
            await new Promise(resolve => setTimeout(resolve, 250))
            assert.equal(await video.evaluate(media => media.currentTime), pausedTime)
            await integrated.mouse.move(1500, 800)
        } else {
            console.log('SKIP: the local CMS did not supply a playable video for the second campaign.')
        }
    }
    await integrated.setViewport({ width: 390, height: 844 })
    await loadHome(isBannerTwo ? paintedTwo : paintedOne)
    await integrated.screenshot({ path: resolve(output, 'homepage-mobile.png') })

    // Exercise both themes and all shortcut styles with deterministic banner content.
    const longBanner = {
        ...banners.at(-1),
        title: '面向成长型企业的高性能云计算和跨区域备份容灾解决方案',
        details: '从业务迁移到日常运维，统一管理跨地区的计算资源、数据备份与网络配置。'.repeat(4)
    }
    const homepageBanners = [...banners.slice(0, -1), longBanner]
    let blockVariant = 3
    let bannerVariant = 2
    useFixture = true
    const checkBannerTwoLayout = async (width, shortcut) => {
        for (const index of [0, homepageBanners.length - 1]) {
            await integrated.$eval(`${banner2} .hz-banner2__tab:nth-child(${index + 1})`, button => button.click())
            const { title, details } = homepageBanners[index]
            await integrated.waitForFunction(expected => document.querySelector('.hz-banner2 .swiper-slide-active h2')?.textContent === expected, {}, title)
            const layout = await integrated.$eval(banner2, (hero, shortcut) => {
                const frame = hero.getBoundingClientRect()
                const slide = hero.querySelector('.swiper-slide-active')
                const title = slide.querySelector('h2').getBoundingClientRect()
                const description = slide.querySelector('.hz-banner2__description')
                const action = slide.querySelector('.hz-banner2__action').getBoundingClientRect()
                const nav = hero.querySelector('.hz-banner2__navigation').getBoundingClientRect()
                const shortcutTop = document.querySelector(shortcut).getBoundingClientRect().top
                const headerBottom = document.querySelector('.Heziyun-header-superclass')?.getBoundingClientRect().bottom ?? 0
                const mobile = matchMedia('(max-width: 768px)').matches
                return {
                    details: description.textContent,
                    copyAboveAction: title.bottom <= description.getBoundingClientRect().top && description.getBoundingClientRect().bottom <= action.top,
                    navSeparated: mobile ? action.bottom <= nav.top : nav.right <= title.left,
                    actionInFrame: action.height >= 44 && action.left >= frame.left && action.right <= frame.right && action.bottom <= frame.bottom,
                    controlsAboveShortcuts: mobile || Math.max(action.bottom, nav.bottom) <= shortcutTop,
                    controlsBelowHeader: Math.min(title.top, nav.top) >= headerBottom
                }
            }, shortcut)
            assert.deepEqual(layout, { details, copyAboveAction: true, navSeparated: true, actionInFrame: true, controlsAboveShortcuts: true, controlsBelowHeader: true }, `Theme 2 layout at ${width}px with slide ${index + 1} and shortcut style ${blockVariant}`)
        }
    }
    for (const width of [1700, 1440, 1280, 390, 320]) {
        await integrated.setViewport({ width, height: width === 1700 ? 825 : 844 })
        const mobile = width <= 768
        for (blockVariant of width === 1440 ? [1, 2, 3] : [3]) {
            const shortcut = blockVariant === 1 ? '.Heziyun-quick' : `.Heziyun-quick${blockVariant}`
            const shortcutReady = blockVariant === 3 ? `${shortcut} .swiper-initialized` : shortcut
            bannerVariant = 1
            await loadHome(paintedOne)
            await integrated.waitForSelector(shortcutReady)
            const expected = { banner: await bounds(mobile ? banner1 : paintedOne), shortcut: await bounds(shortcut) }
            assert.ok(expected.banner.width > 0 && expected.banner.height > 0, 'Theme 1 banner must be visible')
            if (width === 1700 && actualDesktopFrame) {
                assert.deepEqual(actualDesktopFrame, expected.banner, 'The homepage second campaign must match the Theme 1 artwork at 1700px')
            }
            if (width === 1440 && blockVariant === 3) {
                assert.equal(await integrated.$$eval(`${banner1} > .swiper-pagination .swiper-pagination-bullet`, els => els.length), banners.length)
                assert.equal(await integrated.$eval(shortcutReady, element => !!element.swiper.pagination?.el), false)
            }

            bannerVariant = 2
            await loadHome(paintedTwo)
            await integrated.waitForSelector(shortcutReady)
            assert.equal(await integrated.$('.Heziyunswiper'), null)
            const frame = await bounds(mobile ? banner2 : paintedTwo)
            assert.deepEqual(frame, expected.banner, `Homepage banner frame geometry at ${width}px`)
            if (mobile) {
                assert.ok(Math.abs(frame.height - width * .75) <= .5, `The mobile banner frame must remain 75vw at ${width}px`)
                assert.deepEqual(await bounds(paintedTwo), frame, `Theme 2 artwork must fill the mobile frame at ${width}px`)
                const headerBottom = await integrated.$eval('.Heziyun-header-superclass', header => header.getBoundingClientRect().bottom)
                assert.ok(Math.abs(frame.y - headerBottom) <= .5, `Theme 2 artwork must begin directly below the mobile header at ${width}px`)
            }
            assert.deepEqual(await bounds(shortcut), expected.shortcut, `Shortcut style ${blockVariant} geometry at ${width}px`)
            await checkBannerTwoLayout(width, shortcut)
        }
    }

    assert.deepEqual(errors, [], 'Component runtime errors')
    console.log('PASS: homepage CMS, aligned second campaign, responsive media, matching banner frame and shortcut geometry, long copy layout, banner progress, Theme 1 markers, Theme 2 rich copy and plain indicators, sliding selection marker and stationary crossfades, compact campaign rows, hover and focus pause, autoplay resuming, keyboard, reduced motion, mobile edge-to-edge scrolling tabs, single/empty/dynamic data, failed media.')
    console.log(`Screenshots: ${output}`)
} finally {
    await browser.close()
}
