/* 在插件后台按需读取旧资料，仅返回待确认的表单草稿。 */
;(function (win) {
    'use strict'
    function data(response) {
        const body = response?.data
        if (!body || Number(body.code ?? body.status ?? 200) !== 200 || !body.data) {
            throw new Error(body?.msg || '读取原插件数据失败，请检查权限。')
        }
        return body.data
    }

    async function all(request, sort = 'desc') {
        const result = []
        const seen = new Set()
        for (let page = 1; ; page++) {
            const payload = data(await request({ page, limit: 200, sort }))
            const rows = Array.isArray(payload) ? payload : payload.list
            if (!Array.isArray(rows)) throw new Error('原插件列表格式异常，请检查后重试。')
            for (const row of rows) {
                if (!row.id || seen.has(String(row.id))) throw new Error('列表编号缺失或重复，已停止导入。')
                seen.add(String(row.id))
                result.push(row)
            }
            if (!rows.length || result.length >= Number(payload.count ?? payload.total ?? rows.length)) return result
        }
    }

    const text = value => String(value ?? '').trim()
    const parts = value => (Array.isArray(value) ? value : text(value).split(/[,，、\n]/)).map(text).filter(Boolean)
    const link = value => /^(?:https?:\/\/|\/(?!\/)|[?#].|[\w.-]+\.html?(?:[?#]|$)|mailto:|tel:)/i.test(text(value)) ? text(value) : ''

    function shifts(service) {
        const time = str => text(str).match(/(\d\d?:\d\d)\s*-\s*(\d\d?:\d\d)/)?.slice(1).map(t => t.padStart(5, '0'))
        const [start, end] = time(service.online_time_number) || []
        const [from, to] = time(service.rest_time) || []
        if (!start || start === end) return []
        const slots = start < from && from < to && to < end ? [[start, from], [to, end]] : [[start, end]]
        return slots.map(([from, to], index) => ({ id: 'shift-' + index, enabled: true, days: 'daily', from, to }))
    }

    async function contacts() {
        const [group, panels] = await Promise.all([getGroup().then(data), all(getLateral)])
        const items = []
        function add(id, title, kind, value, extra) {
            items.push({ id, enabled: false, title, kind, value, ...extra })
        }
        parts(group.phone).forEach((n, i) => add('phone-' + i, '服务热线 ' + (i + 1), 'phone', n))
        parts(group.qq).forEach((n, i) => add('qq-' + i, '客服 QQ ' + (i + 1), 'qq', n))
        if (link(group.wx)) add('wechat', '官方微信', 'wechat', '', { image: link(group.wx) })
        for (const panel of panels) {
            const id = 'panel-' + panel.id
            const title = panel.title || '侧边服务'
            if (Number(panel.switch) === 1) {
                if (link(panel.url)) add(id, title, 'link', '', { url: link(panel.url) })
                continue
            }
            if (link(panel.img)) add(id + '-qr', title, 'qr', '', { image: link(panel.img) })
            if (!panel.html) continue
            let details
            try { details = JSON.parse(panel.html)[0] }
            catch { throw new Error('原浮窗“' + title + '”的联系内容格式异常，请先在原浮窗中核对。') }
            ;(details?.columns || []).forEach((column, i) => {
                const value = text(column.contact_number)
                const url = link(column.link)
                if (!value && !url) return
                const kind = /^tel:/i.test(url) ? 'phone' : value.includes('@') ? 'email' : 'online'
                add(id + '-column-' + i, title, kind, value || url.replace(/^tel:/i, ''), { url, avatar: link(column.img_icon) })
            })
            ;(details?.online_service || []).forEach((row, i) => {
                if (!row.customer_name && !row.link) return
                add(id + '-staff-' + i, row.customer_name || title, 'online', '', {
                    url: link(row.link), avatar: link(row.img_headPortrait), department: title,
                    hours: shifts(row), notes: text(row.online_time)
                })
            })
        }
        return { items }
    }

    async function siteFooter() {
        const groups = []
        const links = []
        function group(title, entries) {
            const id = 'footer-' + groups.length
            groups.push({ id, title, enabled: true })
            for (const [title, url] of entries) {
                links.push({ id: 'child-' + links.length, enabled: true, title, url, group: id })
            }
        }
        const client = '/clientarea.html?view='
        const help = client + 'plugin&page=%2Fplugin%2F26%2Fsource.htm'
        const [site, theme] = await Promise.all([
            typeof getGroup === 'function' ? getGroup().then(data).catch(() => ({})) : {},
            typeof getTheme === 'function' ? getTheme({ type: 'index' }).then(data).catch(() => ({})) : {}
        ])
        const style = Array.isArray(theme) ? theme.find(row => row?.key === 'footer') : theme.footer
        const white = Number(style?.itemin ?? style?.value ?? style) === 2
        group(text(site.webname) + '计算', [['公司介绍', '/company.html'], ['荣誉资质', '/company.html']])
        const website = ['网站解决方案', '/website.html']
        const industries = [['游戏云解决方案', '/gamePlan.html'], ['金融云解决方案', '/finance.html'], ['电商云解决方案', '/ecommerce.html']]
        industries.splice(white ? 0 : 3, 0, website)
        group('行业解决方案', [...industries, ['移动云解决方案', '/mobile.html']])
        group('帮助与支持', [['账户问题', help], ['备案指南', help], ['常见问题', help], ['网站备案', help],
            ['工单服务', client + 'plugin&page=%2Fplugin%2F27%2Fticket.htm']])
        group('合作与生态', [['代理合作', '/agent.html'], ['CPS推广', '/cpsExtension.html'],
            ['官方公告', '/new_Smell.html?Class=1'], ['联系我们', '/company.html'], ['产品中心', '/goodsList.html']])
        group('管理与控制中心', [['控制中心', client + 'home'], ['安全中心', client + 'security'],
            ['资源中心', client + 'plugin&page=%2Fplugin%2F21%2Fsource.htm'], ['财务管理', client + 'finance'], ['账户管理', client + 'account']])
        return { custom: false, groups, links }
    }

    async function footerServices() {
        const items = [
            ['全天候售后服务', '7x24小时专业工程师品质服务'], ['极速服务应答', '秒级应答为业务保驾护航'],
            ['客户价值为先', '从服务价值到创造客户价值'], ['全方位安全保障', '打造一朵“透明可信”的云']
        ].map(([title, description], index) => ({ id: 'service-' + index, enabled: true, title, description }))
        return { custom: false, items }
    }


    async function homePartners() {
        const items = (await all(getCooperate)).map(row => ({
            id: 'cooperate-' + row.id, enabled: Number(row.status ?? 1) === 1, title: row.name,
            image: link(row.img), url: link(row.url), newTab: true
        }))
        return { hidden: false, custom: false, items }
    }

    async function homeAdvantages() {
        const items = [
            ['安全可靠', '多重安全防护机制，保障数据安全', ['数据加密', '访问控制', '实时监控']],
            ['快速响应', '7×24 小时技术支持，快速解决问题', ['7×24 在线', '分钟响应', '专业团队']],
            ['性能优异', '采用先进技术架构，确保高效运行', ['高并发', '低延迟', '高可用']],
            ['专业服务', '经验丰富的技术团队，提供专业支持', ['方案咨询', '实施部署', '运维支持']]
        ].map(([title, description, tags], i) => ({
            id: 'adv-' + i, title, description, enabled: true,
            tags: tags.map((title, j) => ({ id: 'tag-' + i + '-' + j, enabled: true, title }))
        }))
        return { hidden: false, custom: false, items }
    }

    win.HX_IMPORTERS = Object.assign(win.HX_IMPORTERS || {}, {
        contacts, siteFooter, footerServices, homePartners, homeAdvantages
    })
})(window)
