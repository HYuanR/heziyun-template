import { createApp } from 'vue'
import { intersectDirective } from '@/utils/intersect.js'
import i18n from '@/i18n/index.js'
// Each document can mount a header, page and footer independently.
export function mountPage(component, target = '#app', skeletonDirective) {
    const app = createApp(component)
    app.use(i18n)
    app.directive('intersect', intersectDirective)
    if (skeletonDirective) app.directive('skeleton', skeletonDirective)
    app.mount(target)
}
