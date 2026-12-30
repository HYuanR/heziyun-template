;(() => {
  function enhanceCategories() {
    const tabs = document.querySelector('.hy-dashboard .hy-module-toolbar .hy-tabs')
    if (!tabs || tabs.parentElement.classList.contains('hx-category-strip')) return

    const strip = document.createElement('div')
    strip.className = 'hx-category-strip'
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const selected = () => tabs.querySelector('.hy-tab[aria-selected="true"]') || tabs.querySelector('.hy-tab.is-active')
    const buttons = () => Array.from(tabs.querySelectorAll('.hy-tab:not(:disabled)'))
    const scrollBy = (distance, animate = true) => tabs.scrollBy({
      left: distance, behavior: animate && !reduced.matches ? 'smooth' : 'instant',
    })

    function makeArrow(direction, label) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'hx-category-arrow' + (direction > 0 ? ' is-next' : '')
      button.hidden = true
      button.title = label
      button.setAttribute('aria-label', label)
      button.addEventListener('click', () => scrollBy(direction * tabs.clientWidth * 0.8))
      return button
    }
    const previous = makeArrow(-1, '向左查看分类')
    const next = makeArrow(1, '向右查看分类')
    tabs.before(strip)
    strip.append(previous, tabs, next)

    function boundaries() {
      previous.disabled = tabs.scrollLeft <= 1
      next.disabled = tabs.scrollLeft + tabs.clientWidth >= tabs.scrollWidth - 1
    }
    function reveal(tab, animate = true) {
      if (!tab || !tabs.clientWidth) return
      const area = tabs.getBoundingClientRect()
      const item = tab.getBoundingClientRect()
      if (item.left < area.left) scrollBy(item.left - area.left - 4, animate)
      else if (item.right > area.right) scrollBy(item.right - area.right + 4, animate)
    }
    function refresh(animate = false) {
      const active = selected()
      previous.hidden = next.hidden = tabs.scrollWidth <= strip.clientWidth + 1
      if (active) buttons().forEach(tab => { tab.tabIndex = tab === active ? 0 : -1 })
      reveal(active, animate)
      boundaries()
    }

    tabs.addEventListener('scroll', boundaries, { passive: true })
    tabs.addEventListener('focusin', event => reveal(event.target.closest('.hy-tab')))
    tabs.addEventListener('click', event => reveal(event.target.closest('.hy-tab')))
    tabs.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const all = buttons()
      const index = all.indexOf(event.target.closest('.hy-tab'))
      if (index < 0) return
      const targets = {
        ArrowLeft: (index + all.length - 1) % all.length,
        ArrowRight: (index + 1) % all.length,
        Home: 0, End: all.length - 1,
      }
      const target = all[targets[event.key]]
      if (!target) return
      event.preventDefault()
      target.focus({ preventScroll: true })
      target.click()
    })

    new MutationObserver(() => refresh(true)).observe(tabs, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected'],
    })
    if (window.ResizeObserver) new ResizeObserver(() => refresh()).observe(strip)
    else window.addEventListener('resize', () => refresh())
    document.fonts?.ready.then(() => refresh())
    refresh()
  }

  // The original page mounts its Vue app in window.onload.
  if (document.readyState === 'complete') enhanceCategories()
  else window.addEventListener('load', () => requestAnimationFrame(enhanceCategories), { once: true })
})()
