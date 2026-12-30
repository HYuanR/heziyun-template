import '@/theme/index.js'
import { createApp } from 'vue'
import App from './index.vue'
import i18n from '@/i18n/index.js'
const app = createApp(App)
app.use(i18n)
app.mount('#app')
