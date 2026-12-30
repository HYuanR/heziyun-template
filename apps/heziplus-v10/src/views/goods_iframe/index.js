import '@/theme/index.js'
import App from '../goods/index.vue'
import { mountCommerce } from '../commerce/bootstrap.js'
mountCommerce(App, { embedded: true })
