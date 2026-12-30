import { onBeforeUnmount, reactive, ref } from 'vue'
import { clientRequest } from '/api/clientarea.js'

export { clientRequest }
export function useProductTable(endpoint, extra = () => ({})) {
    const rows = ref([]), meta = ref({}), loading = ref(false), error = ref(''), ready = ref(false)
    const query = reactive({ page: 1, limit: 20, keywords: '', orderby: 'id', sort: 'desc' })
    let controller, generation = 0
    async function load(reset = false) {
        if (reset) query.page = 1
        const own = ++generation
        controller?.abort(); controller = new AbortController()
        loading.value = true; error.value = ''; ready.value = false
        try {
            const data = await clientRequest(typeof endpoint === 'function' ? endpoint() : endpoint, { params: { ...query, ...extra() }, signal: controller.signal })
            if (own !== generation) return
            if (!Array.isArray(data.list)) throw new Error('Invalid list response')
            const count = Number(data.count) || 0
            if (query.page > 1 && !data.list.length && count <= (query.page - 1) * query.limit) {
                query.page = Math.max(1, Math.ceil(count / query.limit)); return load()
            }
            rows.value = data.list; meta.value = data; ready.value = true
        } catch (failure) { if (own === generation && !controller.signal.aborted) error.value = failure.message }
        finally { if (own === generation) loading.value = false }
    }
    onBeforeUnmount(() => { generation++; controller?.abort() })
    return { rows, meta, loading, error, ready, query, load }
}
export function allowed(permissions, name) {
    return permissions === 'all' || (Array.isArray(permissions) && permissions.some(rule => typeof rule === 'string' && rule.includes(name)))
}
export function hasAddon(addons, name) { return Array.isArray(addons) && addons.some(addon => (typeof addon === 'string' ? addon : addon.name) === name) }
export function dateTime(value, locale = 'zh-CN') {
    return Number(value) > 0 ? new Date(Number(value) * 1000).toLocaleString(locale) : '—'
}
export function safeUrl(value) { try { const url = new URL(value, location.origin); return ['https:', 'http:'].includes(url.protocol) ? url.href : '' } catch { return '' } }
export async function copyText(value) { await navigator.clipboard.writeText(String(value)) }
export const protocolPorts = { ssh: '22', telnet: '23', http: '80', https: '443', mssql: '1433', oracle: '1521', mysql: '3306', rdp: '3389', postgresql: '5432', redis: '6379', icmp: '1-65535', all: '1-65535', all_tcp: '1-65535', all_udp: '1-65535' }
export function validRule(form) {
    const [ip, prefix, ...rest] = String(form.ip || '').trim().split('/')
    const octets = ip.split('.')
    const validIp = octets.length === 4 && octets.every(part => /^\d{1,3}$/.test(part) && Number(part) <= 255)
    const validPrefix = prefix === undefined || (/^\d+$/.test(prefix) && Number(prefix) <= 32)
    const ports = String(form.port).split('-')
    const validPort = form.protocol === 'icmp' && String(form.port) === '0' || ports.length <= 2 && ports.every(port => /^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= 65535) && (ports.length === 1 || Number(ports[0]) <= Number(ports[1]))
    return Boolean(form.protocol) && validIp && validPrefix && !rest.length && validPort
}
