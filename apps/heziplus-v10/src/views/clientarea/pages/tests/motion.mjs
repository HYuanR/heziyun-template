// Capture a real CSS transition between its endpoints, without fixed sleeps.
export async function transitionFrame(page, selector, duration, property = '') {
    return page.$eval(selector, (node, {duration, property}) => new Promise((resolve, reject) => {
        const deadline = performance.now() + 2000
        function sample() {
            const animation = node.getAnimations().find(item => {
                const timing = item.effect.getComputedTiming()
                return (!property || item.transitionProperty === property) && Math.round(Number(item.effect.getTiming().duration)) === duration && timing.progress > .1 && timing.progress < .9
            })
            if (animation) {
                const style = getComputedStyle(node), box = node.getBoundingClientRect()
                resolve({ duration, progress: animation.effect.getComputedTiming().progress, property: animation.transitionProperty, opacity: Number(style.opacity), background: style.backgroundColor, transform: style.transform, width: box.width, height: box.height })
            } else if (performance.now() > deadline) reject(new Error(`No intermediate ${duration}ms transition on ${node.className}`))
            else requestAnimationFrame(sample)
        }
        sample()
    }), {duration, property})
}
