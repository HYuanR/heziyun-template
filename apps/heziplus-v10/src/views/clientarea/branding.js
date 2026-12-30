import axios from 'axios'

export async function getSiteBranding(options = {}) {
    const { data } = await axios.get('/console/v1/huixin/getGroup', { timeout: 15000, withCredentials: true, ...options })
    if (Number(data?.code) === 1001 || data?.status !== undefined && Number(data.status) !== 200 || !data?.data || typeof data.data !== 'object' || Array.isArray(data.data)) throw new Error(data?.msg || data?.message || 'Unable to load site branding')
    return data.data
}

export function clientPageTitle(page, websiteName) {
    const name = typeof websiteName === 'string' ? websiteName.trim() : ''
    return name && name !== '智简魔方V10业务管理系统' ? `${page} - ${name}` : page
}
