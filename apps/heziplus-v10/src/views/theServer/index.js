import '@/theme/index.js'
import '/src/utils/fontSize.js'
import App from './index.vue'
import { mountPage } from '../mountPage.js'
import skeletonDirective from '@/utils/skeletonD.js'

mountPage(App, '#app', skeletonDirective)
