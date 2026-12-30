import characters from './traditional-map.js'
import { fromEntries } from '../utils/compat.js'

export function toTraditional(value) {
    if (typeof value === 'string') return [...value].map(char => characters[char] || char).join('').replace(/云(?=服務|主機|端|平台|產品)/g, '雲').replace(/余額/g, '餘額').replace(/剩余/g, '剩餘')
    if (Array.isArray(value)) return value.map(toTraditional)
    if (value && typeof value === 'object') return fromEntries(Object.entries(value).map(([key, item]) => [key, toTraditional(item)]))
    return value
}

export function withTraditional(messages) {
    return { ...messages, 'zh-HK': messages['zh-HK'] || toTraditional(messages['zh-CN']) }
}
