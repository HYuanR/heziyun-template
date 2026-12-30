const weekday = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const clocks = new Map()

function localClock(timestamp, zone) {
    if (!clocks.has(zone)) {
        try {
            clocks.set(zone, new Intl.DateTimeFormat('en-GB', {
                timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
            }))
        } catch {
            return localClock(timestamp, 'Asia/Shanghai')
        }
    }
    const parts = Object.fromEntries(clocks.get(zone).formatToParts(timestamp).map(p => [p.type, p.value]))
    return { day: Date.UTC(+parts.year, +parts.month - 1, +parts.day), hm: parts.hour + ':' + parts.minute }
}

function matchesDay(rule, day) {
    const d = new Date(day).getUTCDay()
    return rule.days === weekday[d] || rule.days === 'daily' || !rule.days ||
        (rule.days === 'weekdays' && d > 0 && d < 6) || (rule.days === 'weekend' && (d === 0 || d === 6))
}

function slots(rules, day) {
    const date = new Date(day).toISOString().slice(0, 10)
    const special = rules.filter(r => r.days === 'date' && r.date === date)
    const times = special.length ? special : rules.filter(r => matchesDay(r, day))
    return {
        special: Boolean(special.length),
        times: times.filter(r => !r.closed && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.from) &&
            /^([01]\d|2[0-3]):[0-5]\d$/.test(r.to) && r.from !== r.to)
            .sort((a, b) => a.from.localeCompare(b.from))
    }
}

// Work with local calendar dates, including a shift carried over from the previous day.
export function serviceHours(person, timestamp) {
    const rules = (person.hours || []).filter(r => r.enabled !== false)
    if (!rules.length) return { open: true, timed: false }
    const zone = person.zone || 'Asia/Shanghai'
    const { day, hm } = localClock(timestamp, zone)
    const current = slots(rules, day)
    const overnight = !current.special && slots(rules, day - 86400000).times.some(r => r.from > r.to && hm < r.to)
    const open = overnight || current.times.some(r => hm >= r.from && (r.from > r.to || hm < r.to))
    if (open) return { open, timed: true }
    for (let offset = 0; offset <= 7; offset++) {
        const next = day + offset * 86400000
        const match = slots(rules, next).times.find(r => offset || r.from > hm)
        if (match) return { open, timed: true, next: new Date(next).toISOString().slice(5, 10) + ' ' + match.from, zone }
    }
    return { open, timed: true }
}

export function indexContacts(items) {
    return new Map(items.filter(r => r.enabled !== false).map(r => [String(r.id), r]))
}

export function selectContacts(items, ids, now = Date.now()) {
    const source = items instanceof Map ? items : indexContacts(items)
    const selected = new Map()
    for (const id of ids) {
        let person = source.get(String(id))
        const visited = new Set()
        while (person && !visited.has(person.id)) {
            visited.add(person.id)
            const state = serviceHours(person, now)
            const fallback = source.get(String(person.backup))
            if (!state.open && fallback && !visited.has(fallback.id)) {
                person = fallback
                continue
            }
            selected.set(person.id, { ...person, state })
            break
        }
    }
    return [...selected.values()].sort((a, b) => Number(b.state.open) - Number(a.state.open))
}

export function directAction({ kind, value = '', extension, url = '' }) {
    const number = String(value).trim()
    if (kind === 'phone') {
        const phone = number.replace(/[\s().-]/g, '')
        return /^\+?\d{3,20}$/.test(phone) ? 'tel:' + phone + (/^\d+$/.test(extension) ? ';ext=' + extension : '') : ''
    }
    if (kind === 'email') return /^[^\s?&#:@]+@[^\s?&#:@]+\.[^\s?&#:@]+$/.test(number) ? 'mailto:' + number : ''
    if (kind === 'qq') return /^\d{5,15}$/.test(number) ? 'https://wpa.qq.com/msgrd?v=3&uin=' + number + '&site=qq&menu=yes' : ''
    return url
}

export function matchesPlacement(item, pathname, mobile) {
    if (item.enabled === false || item.device === (mobile ? 'desktop' : 'mobile')) return false
    const path = pathname === '/' ? '/index.html' : pathname
    const chosen = (item.pages || []).some(i => i.enabled !== false &&
        (i.path === path || i.path === '/server/' && path.startsWith('/server/')))
    if (item.scope === 'include') return chosen
    if (item.scope === 'exclude') return !chosen
    return true
}
