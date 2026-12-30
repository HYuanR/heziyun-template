import '/src/utils/fontSize.js'
import '../migrated-interactions.js'
import { createApp } from 'vue'
import i18n from '@/i18n/index.js'
import { intersectDirective } from '@/utils/intersect.js'

export function mountCommerce(component, props = {}) {
    const app = createApp(component, props)
    app.use(i18n)
    app.directive('intersect', intersectDirective)
    app.mount('#app')
}
