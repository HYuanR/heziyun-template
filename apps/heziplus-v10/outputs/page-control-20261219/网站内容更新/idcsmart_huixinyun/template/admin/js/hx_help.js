;(function (win, doc) {
    'use strict'
    let current, bubble, hideTimer
    function close() {
        clearTimeout(hideTimer)
        if (current) {
            current.dataset.locked = ''
            current.setAttribute('aria-expanded', 'false')
            current.removeAttribute('aria-describedby')
        }
        bubble?.remove()
        bubble = current = null
    }
    function position() {
        if (!bubble || !current) return
        if (!current.isConnected || !current.offsetWidth) return close()
        const box = current.getBoundingClientRect()
        const w = bubble.offsetWidth, h = bubble.offsetHeight
        const x = Math.max(8, Math.min(innerWidth-w-8, box.left+box.width/2-w/2))
        const y = box.bottom+10+h < innerHeight ? box.bottom+8 : Math.max(6,box.top-h-8)
        bubble.style.left = x+'px'
        bubble.style.top = y+'px'
    }
    function show(button, text) {
        clearTimeout(hideTimer)
        if (current === button) return
        close()
        current = button
        bubble = doc.createElement('div')
        bubble.id = 'hx-inline-description'
        bubble.setAttribute('role','tooltip')
        bubble.className = 'hx-help-pop'
        bubble.textContent = text
        bubble.onpointerenter = () => clearTimeout(hideTimer)
        bubble.onpointerleave = leave
        button.setAttribute('aria-expanded','true')
        button.setAttribute('aria-describedby',bubble.id)
        doc.body.appendChild(bubble)
        position()
    }
    function leave() {
        clearTimeout(hideTimer)
        hideTimer = setTimeout(close,140)
    }
    function attach(parent,text,options={}) {
        if (!parent || !text) return
        const previous = parent.querySelector(':scope > .hx-ask')
        if (previous) return previous
        const button = doc.createElement('button')
        button.type='button'
        button.className='hx-ask'
        button.setAttribute('aria-label',(options.label||parent.textContent.trim()).slice(0,36)+'的帮助')
        button.setAttribute('aria-expanded','false')
        button.textContent='?'
        button.dataset.hint=text
        for(const name of ['pointerdown','mousedown','keydown','click'])button.addEventListener(name,e=>{
            e.stopPropagation()
            if(name==='mousedown')e.preventDefault()
            if(name==='click'){
                e.preventDefault()
                if(current===button && button.dataset.locked==='1'){button.dataset.locked='';close()}
                else {show(button,button.dataset.hint);button.dataset.locked='1'}
            }
            if(name==='keydown' && e.key==='Escape')close()
        })
        button.onfocus=()=>show(button,button.dataset.hint)
        button.onblur=()=>{if(current===button)close()}
        button.onpointerenter=e=>{if(e.pointerType==='mouse')show(button,button.dataset.hint)}
        button.onpointerleave=e=>{if(e.pointerType==='mouse'&&current===button&&button.dataset.locked!=='1')leave()}
        parent.appendChild(button)
        return button
    }
    doc.addEventListener('pointerdown',e=>{if(current && e.target!==current && !bubble?.contains(e.target))close()},true)
    doc.addEventListener('keydown',e=>{if(current && e.key==='Escape'){e.stopPropagation();close()}},true)
    win.addEventListener('resize',position)
    doc.addEventListener('scroll',position,true)
    const directive={
        mounted(el,binding){attach(el,binding.value?.text,{label:binding.value?.label})},
        updated(el,binding){
            const b=attach(el,binding.value?.text,{label:binding.value?.label})
            if(b)b.dataset.hint=binding.value.text
        },
        beforeUnmount(el){if(el.contains(current))close()}
    }
    win.HXHelp={attach,close,directive}
})(window,document)
