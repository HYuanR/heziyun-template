import { useI18n } from 'vue-i18n'
import { Message } from '@arco-design/web-vue'
import { computed, ref, toValue, watch } from 'vue'
import { useSiteSection, safeSiteUrl } from '@/site-content/useSiteSection.js'
import { indexContacts, selectContacts, directAction } from './contactData.js'
import { migratedHref } from '@/views/clientarea/routes.js'

const clock = ref(Date.now())
let readers = 0
let timer

export function useDirectory() {
    const directory = useSiteSection('contacts')
    const source = computed(() => indexContacts(directory.value.items || []))
    const scheduled = computed(() => directory.value.items?.some(row =>
        row.enabled !== false && row.hours?.some(slot => slot.enabled !== false)))
    if (typeof window !== 'undefined') {
        watch(scheduled, (active, _, cleanup) => {
            if (!active) return
            if (++readers === 1) {
                clock.value = Date.now()
                timer = setInterval(() => { clock.value = Date.now() }, 30000)
            }
            cleanup(() => { if (!--readers) clearInterval(timer) })
        }, { immediate: true, flush: 'sync' })
    }
    return ids => selectContacts(source.value, ids || [], scheduled.value ? clock.value : Date.now())
        .map(row => {
            const direct = directAction(row)
            const href = ['phone', 'email', 'qq'].includes(row.kind) ? direct : migratedHref(safeSiteUrl(direct))
            return { ...row, href, image: safeSiteUrl(row.image), avatar: safeSiteUrl(row.avatar) }
        }).filter(row => row.title && (row.value || row.href || row.image))
}

export function useContacts(ids) {
    const resolve = useDirectory()
    return computed(() => resolve(toValue(ids)))
}

export { useScreen } from '../useScreen.js'

export function useContactActions() {
    const { locale } = useI18n()
    const labels = computed(() => locale.value.startsWith('en')
        ? { copy: 'Copy', done: 'Copied', manual: 'Select the text to copy it', open: 'Service hours', rest: 'Off duty', next: 'Next shift', ext: 'ext.', qr: 'Enlarge QR code' }
        : { copy: '复制', done: '已复制', manual: '请选中内容手动复制', open: '服务时段内', rest: '休息中', next: '下次服务', ext: '转', qr: '放大二维码' })

    async function copy(value) {
        try {
            await navigator.clipboard.writeText(value)
            Message.success(labels.value.done)
        } catch {
            Message.info(labels.value.manual)
        }
    }
    return { labels, copy }
}
