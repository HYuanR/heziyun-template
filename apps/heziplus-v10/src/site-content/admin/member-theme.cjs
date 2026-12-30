// Both switches share a legacy endpoint. Fetch the other choice just before saving.
async function readThemePair() {
    const { data } = await window.indexSetTheme()
    const pair = data.data
    if (Number(data.status ?? data.code) !== 200 || !pair ||
        !['client_url','cart_url'].every(k => ['0','1'].includes(String(pair[k])))) {
        throw new Error('无法读取主题设置，请重试')
    }
    return { client_url:String(pair.client_url), cart_url:String(pair.cart_url) }
}
async function changeTheme(field, value) {
    const pair = await readThemePair()
    if (pair[field] === String(value)) return
    pair[field] = String(value)
    const { data } = await window.saveSetTheme(pair)
    if (Number(data.status ?? data.code) !== 200) throw new Error(data.msg || '主题保存失败，请重试')
}

module.exports = function memberTheme(name, html, code) {
    code = code.replace("'use strict';", () => "'use strict';\n"+readThemePair+'\n'+changeTheme+'\n')
    if (name === 'group') {
        const label = html.indexOf('是否使用盒子云会员中心')
        const card = '<div class="option-card">'
        const start = html.lastIndexOf(card,label), end = html.indexOf(card,label)
        if (start < 0 || end <= start) throw new Error('Cannot locate member theme switch')
        html = (html.slice(0,start)+html.slice(end))
            .replace('v-model="setTheme.cart_url"', 'v-model="setTheme.cart_url" :disabled="savedCart===null || saving"')
        code = code.replace('setTheme: []', 'setTheme: { cart_url: null }, savedCart: null')
            .replace('data.is_client =', 'delete data.client_url; delete data.cart_url;\n                    data.is_client =')
            .replace('return this.createSnapshot() !== this.savedSnapshot;', 'return (this.savedCart !== null && this.savedCart !== this.setTheme.cart_url) || this.createSnapshot() !== this.savedSnapshot;')
            .replace(/async getSetTheme\(\) \{[\s\S]*?(?=getGroupOtherParams: async)/, `async getSetTheme() {
                    try {
                        const pair = await readThemePair()
                        this.savedCart = this.setTheme.cart_url = Number(pair.cart_url)
                    } catch (error) {
                        this.$message.error('读取购物车主题失败，请刷新后重试')
                    }
                },

                async saveSetThemes() {
                    const choice = this.setTheme.cart_url
                    if (this.savedCart === null || this.savedCart === choice) return
                    await changeTheme('cart_url', choice)
                    this.savedCart = choice
                },

                `)
            .replace(/this\.setSavedSnapshot\(\);\s+this\.saveSetThemes\(\)/, 'await this.saveSetThemes();\n                        this.setSavedSnapshot();')
        return {html,code}
    }
    html = html.replace('首页板块风格','模板主题管理')
        .replace('正在读取首页风格','正在读取主题')
        .replace('saving ? ', 'saving || memberSaving ? ')
        .replaceAll("'is-off': !item.itemin", "'is-off': !item.member && !item.itemin")
        .replaceAll("'is-violet': item.itemin > 1", "'is-violet': item.member ? item.itemin === 1 : item.itemin > 1")
        .replace("{{ item.itemin ?", "{{ item.member ? (memberError ? '读取失败' : memberLoading ? '读取中' : '主题 ' + (item.itemin + 1)) : item.itemin ?")
        .replace('<div class="theme-slider"', `<ha-button v-if="item.member && memberError" variant="outline" @click="loadMember">重新读取</ha-button>
              <div v-else class="theme-slider"`)
        .replace(':disabled="loading" :aria-labelledby', ':disabled="loading || (item.member && (memberLoading || memberSaving))" :aria-labelledby')
        .replace('pointerDrag && !loading"', 'pointerDrag && !loading && !(item.member && (memberLoading || memberSaving))"')
        .replace('>关闭</ha-radio-button>', ">{{ item.member ? '主题 1' : '关闭' }}</ha-radio-button>")
        .replace('{{ item.id === 8 ?', "{{ item.member ? '主题 2' : item.id === 8 ?")
    code = code.replace('sections: [],', `sections: [],
                    memberTheme: {id:14, key:'memberCenter', name:'会员中心', description:'主题 1 为盒子云样式，切换时商品目录随主题调整布局。', member:true, maxStyles:1, itemin:0},
                    memberSaving: false, memberLoading: true, memberError: false,`)
        .replace('item.id <= 3; })','item.id <= 3; }).concat(this.memberTheme)')
        .replace('created: function () {','created: function () {\n                this.loadMember();')
        .replace('methods: {', `methods: {
                async loadMember() {
                    this.memberLoading = true
                    this.memberError = false
                    try {
                        this.memberTheme.itemin = Number((await readThemePair()).client_url)
                    } catch (error) {
                        this.memberError = true
                    } finally {
                        this.memberLoading = false
                    }
                },
                async saveMember(next) {
                    if (this.memberLoading || this.memberSaving || this.memberError) return
                    this.memberSaving = true
                    const previous = this.memberTheme.itemin
                    this.memberTheme.itemin = next
                    try {
                        await changeTheme('client_url', next)
                        this.$message.success('会员中心主题已保存')
                    } catch (error) {
                        this.memberTheme.itemin = previous
                        this.$message.error('会员中心主题保存失败，请重试')
                    } finally {
                        this.memberSaving = false
                    }
                },`)
        .replace('item.itemin = next;', 'if (item.member) return this.saveMember(next);\n                    item.itemin = next;')
    return {html,code}
}
