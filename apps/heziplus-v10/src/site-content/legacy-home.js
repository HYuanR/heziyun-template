;(function (win) {
    async function collect(request, prefix) {
        const rows = []
        const ids = new Set()
        for (let page = 1; page <= 30; page++) {
            const { data: response } = await request({ page, limit: 100, sort: 'desc' })
            const data = response?.data
            const list = Array.isArray(data) ? data : data?.list
            if (!Array.isArray(list)) throw Error(response?.msg || '无法读取旧资料')
            for (const item of list) {
                const id = prefix + item.id
                if (!item.id || ids.has(id)) throw Error('原资料编号重复，请检查原栏目')
                ids.add(id)
                const url = String(item.url || '').trim()
                rows.push({
                    ...item, id, enabled: item.status == null || Number(item.status) === 1,
                    url: !url || url === '#' ? '' : /^[\w-]+\.html?([?#]|$)/i.test(url) ? '/' + url : url,
                })
            }
            if (!list.length || rows.length >= Number(data.count ?? list.length)) return rows
        }
        throw Error('原资料过多，请分批整理')
    }
    Object.assign(win.HX_IMPORTERS || (win.HX_IMPORTERS = {}), {
        async hero() {
            const [banners, quick] = await Promise.all([collect(getBannerList, 'banner-'), collect(getBlockList, 'block-')])
            return { customBanners: false, customQuick: false, banners, quick }
        },
        async homeCloud() {
            const items = await collect(getCloudAppList, 'cloud-')
            return { custom: false, items: items.map(x => ({ ...x, position: Number(x.position) === 1 ? '1' : '2' })) }
        },
    })
})(window)
