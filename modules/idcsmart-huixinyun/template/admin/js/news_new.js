(function (window, undefined) {
    var old_onload = window.onload;
    window.onload = function () {
        const help = document.getElementsByClassName("newscreat")[0];

        // 表格列配置
        const initialColumns = [
            { colKey: 'id', title: '编号', width: '70'},
            { colKey: 'title', title: '标题', width: '150'},
            { colKey: 'type', title: '所属分类' },
            { colKey: 'label', title: '标签'},
            { colKey: 'sketch', title: '描述' },
            { colKey: 'keyword', title: '关键词'},
            { colKey: 'createTime', title: '创建时间'},
            { colKey: 'op', title: '操作'}
        ];

        const typeColumns = [
            { colKey: 'id', title: '编号', width: '70'  },
            { colKey: 'title', title: '标题', cell: 'title' },
            { colKey: 'op', title: '操作', cell: 'op' }
        ];

        const labelColumns = [
            { colKey: 'id', title: '编号', width: '70'  },
            { colKey: 'title', title: '标题', cell: 'title' },
            { colKey: 'bgColor', title: '背景颜色', cell: 'bgcolor' },
            { colKey: 'fontColor', title: '字体颜色', cell: 'fontcolor' },
            { colKey: 'op', title: '操作', cell: 'op' }
        ];

        // Vue 实例化
        window.HuixinAdmin.mount(help, {
            data() {
                return {
                    data: [],
                    newsData: [],
                    selectType: [],
                    typeVisible: false,
                    typeShopList: [],
                    newsLabelList: [],
                    columns: initialColumns,
                    columns1: typeColumns,
                    columns2: labelColumns,
                    count: 0,
                    labelCount: 0,
                    pagination1: {
                        defaultCurrent: 1,
                        defaultPageSize: 5,
                        total: 500,
                    },
                    visible: false,
                    newBanner: {
                        title: '',
                        tips: '',
                        img: ''
                    },
                    newsLoading: false,
                    confirmLoading: false,
                    tableLoading: false,
                    newsRequest: 0,
                    pagination: 0,
                    pageSize: 10,
                    pageSizeOptions: [],
                    pages: 1,
                    typePageSize: 5,
                    typePages: 1,
                    labelPages: 1,
                    labelPageSize: 5,
                    editShopLoading: false,
                    editShop: {
                        title: '',
                        tips: '',
                        cpu: '',
                        ram: '',
                        rom: '',
                        data_rom: '',
                        internet: '',
                        defense: '',
                        money: '', 
                        url: '',
                        typeid: ''
                    },
                    pluginName: 'idcsmart_huixinyun',
                };
            },
            methods: {
                // 排序事件
                onDragSort({ currentIndex, current, targetIndex, target, data, newData, e }) {
                    console.log('重新排序', currentIndex, current, targetIndex, target, data, newData, e);
                    this.newsData = newData;
                },

                jumpAddNews(){
                    window.location.href = 'news_editor_new.htm'
                },

                typeVisibles() {
                    this.typeVisible = !this.typeVisible
                },

                async getShopTypeList(page = 1, limit = 5) {
                    const res = await getNewsType({
                        page,
                        limit,
                        sort: 'desc'
                    })

                    this.typeShopList = res.data.data.list.map(item => ({
                        ...item,
                        isEditor: false
                    }))
                    this.count = res.data.data.count
                    // console.log(res)
                },

                async getNewsLabelList(page = 1, limit = 5) {
                    const res = await getNewsLabel({
                        page,
                        limit,
                        sort: 'desc'
                    })

                    this.newsLabelList = res.data.data.list.map(item => ({
                        ...item,
                        isEditor: false
                    }))
                    this.labelCount = res.data.data.count
                    // console.log(res)
                },

                async updateShopType(param) {
                    const res = await addNewsType({
                        id: param.id,
                        title: param.title
                    })
                    this.$message.success('修改成功');
                    this.getShopTypeList()
                    console.log(res)
                },

                async updateNewsLabel(param) {
                    const res = await addNewsLabel({
                        id: param.id,
                        title: param.title,
                        bgColor: param.bgColor,
                        fontColor: param.fontColor
                    })
                    this.$message.success('修改成功');
                    this.getNewsLabelList()
                    console.log(res)
                },

                async addNewRow() {
                    await this.getShopTypeList(1, 4)
                    this.typePages = 1
                    this.typePageSize = 5
                    this.typeShopList.unshift({
                        id: null,
                        isEditor: true,
                        title: ''
                    })
                },

                async addNewsLabelRow() {
                    await this.getNewsLabelList(1, 4)
                    this.labelPages = 1
                    this.labelPageSize = 5
                    this.newsLabelList.unshift({
                        id: null,
                        isEditor: true,
                        title: '',
                        bgColor: '',
                        fontColor: ''
                    })
                },

                async delShopTypes(id) {
                    const res = await delNewsLabel({id})
                    this.getNewsLabelList(this.labelPages, this.labelPageSize)
                    this.$message.success('删除成功');
                    console.log(res)
                },

                async delShopTypess(id) {
                    const res = await delNewsType({id})
                    this.getShopTypeList(this.typePages, this.typePageSize)
                    this.$message.success('删除成功');
                    console.log(res)
                },

                setIsEditorFalse(id) {
                    this.typeShopList.forEach(item => {
                        item.isEditor = false
                    })
                
                    const item = this.typeShopList.find(item => item.id === id)
                    if (item) {
                        item.isEditor = true
                    }
                },

                setIsEditorLabel(id) {
                    this.newsLabelList.forEach(item => {
                        item.isEditor = false
                    })
                
                    const item = this.newsLabelList.find(item => item.id === id)
                    if (item) {
                        item.isEditor = true
                    }
                },

                async selectTypes() {
                    const res = await getNewsType({
                        page: 1,
                        limit: 200
                    })
                
                    // 将返回的数据格式化成需要的格式
                    this.selectType = res.data.data.list.map(item => ({
                        label: item.title,
                        value: item.id // 如果需要将 `id` 转为字符串形式，可以使用 toString()
                    }))
                
                    // console.log(formattedData)
                },                

                uploadImg(event) {
                    const file = event.target.files[0];
                    if (file) {
                        if (file.type.startsWith('image/')) {
                            const reader = new FileReader();
                            reader.onload = (e) => {
                                this.newBanner.img = e.target.result;
                            };
                            reader.readAsDataURL(file);
                            this.changeimg = true;
                        } else {
                            this.$message.error('请上传有效的图片文件。');
                        }
                    }
                    console.log(this.data);
                },

                indexs() {
                    window.location.href = 'index.htm'
                },

                successBanner(){
                    this.addBanners()
                },

                openVisible() {
                    this.visible = true
                },

                closeVisible() {
                    // console.log('您关闭了对话框')
                    Object.keys(this.editShop).forEach(key => {
                        this.editShop[key] = ''
                    })
                },

                async getShopList(page = 1, limit = 10) {
                    const request = ++this.newsRequest;
                    this.tableLoading = true
                    try {
                        const res = await getNewsList({limit, page, sort: 'desc'});
                        if (request !== this.newsRequest) return;
                        const result = res.data;
                        if (!result || Number(result.code) === 1001 || !result.data || !Array.isArray(result.data.list)) {
                            throw new Error(result && result.message || '新闻列表加载失败');
                        }
                        this.newsData = result.data.list.map(item => ({
                            ...item,
                            id: parseInt(item.id),
                        }));
                        this.pagination = result.data.count;
                        this.pages = page;
                        this.pageSize = limit;
                    } catch (error) {
                        if (request === this.newsRequest) this.$message.error(error.message || '新闻列表加载失败');
                    } finally {
                        if (request === this.newsRequest) this.tableLoading = false;
                    }
                },

                async addShops() {
                    // console.log(this.editShop)
                    const res = await addShop(this.editShop);
                    this.$message.success({
                        content: res.data.data,
                        duration: 2000,
                        className: 'test_class',
                    })
                    // this.confirmLoading = false
                    this.visible = false
                    this.closeVisible()
                    this.getShopList()
                    console.log(res)
                },

                async details(id) {
                    this.editShopLoading = true
                    this.visible = true
                    const res = await detailsShop({id});
                    // console.log(res)
                    this.editShop = res.data.data
                    this.editShopLoading = false
                    console.log(this.newBanner)
                },

                page(e) {
                    this.getShopList(e.current, e.pageSize)
                },

                typePage(e) {
                    console.log(e)
                    this.typePageSize = e.pageSize
                    this.typePages = e.current
                    this.getShopTypeList(e.current, e.pageSize)
                },

                labelPage(e) {
                    console.log(e)
                    this.labelPageSize = e.pageSize
                    this.labelPages = e.current
                    this.getNewsLabelList(e.current, e.pageSize)
                },

                async delShops(id) {
                    const res = await delShop({id})
                    this.getShopList()
                    console.log(res)
                },

                jumpAddNews(id) {
                    window.location.href = 'news_editor_new.htm?id=' + id
                },

                AddNews() {
                    window.location.href = 'news_editor_new.htm'
                },

                async deleteNewss(id) {
                    const res = await deleteNews({id});
                    this.$message.success(res.data.message);
                    this.getShopList()
                }
            },

            created() {
                
                this.getShopTypeList()
                this.getShopList()
                this.selectTypes()
                this.getNewsLabelList()
            },
        });

        // 如果有原来的 onload 事件，执行它
        if (typeof old_onload === "function") {
            old_onload();
        }
    };
})(window);
