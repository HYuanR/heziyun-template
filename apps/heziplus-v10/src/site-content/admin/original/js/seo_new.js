(function (window, document) {
    'use strict';

    function mountSeoManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__seoVueMounted) {
            return;
        }

        root.__seoVueMounted = true;

        var columns = [
            { colKey: 'id', title: '编号', width: 80, align: 'center' },
            { colKey: 'page', title: '对应页面', width: 170, cell: 'page' },
            { colKey: 'name', title: '配置名称', minWidth: 180, cell: 'name', ellipsis: true },
            { colKey: 'title', title: 'SEO 标题', minWidth: 260, cell: 'title', ellipsis: true },
            { colKey: 'describes', title: '页面描述', minWidth: 280, cell: 'description', ellipsis: true },
            { colKey: 'keyword', title: '关键词', minWidth: 260, cell: 'keyword' },
            { colKey: 'op', title: '操作', width: 140, cell: 'op', align: 'center' }
        ];

        window.HuixinAdmin.mount(root, {
            data: function () {
                return {
                    seoRows: [],
                    columns: columns,
                    visible: false,
                    tableLoading: false,
                    detailLoading: false,
                    detailRequest: 0,
                    confirmLoading: false,
                    pageSize: 5,
                    pages: 1,
                    deletingIds: {},
                    seoForm: this.createDefaultForm(),
                    pageOptions: [
                        { value: 'index', label: '首页' },
                        { value: 'guarantee', label: '服务保障' },
                        { value: 'gamePlan', label: '游戏解决方案' },
                        { value: 'mobile', label: '移动解决方案' },
                        { value: 'finance', label: '金融解决方案' },
                        { value: 'website', label: '网站解决方案' },
                        { value: 'ecommerce', label: '电商解决方案' },
                        { value: 'agent', label: '代理合作' },
                        { value: 'cpsExtension', label: 'CPS 推广' },
                        { value: 'company', label: '关于我们' },
                        { value: 'domain', label: '域名注册' },
                        { value: 'document', label: '文档中心' },
                        { value: 'bt', label: '宝塔面板' },
                        { value: 'goodsList', label: '商品目录' },
                        { value: 'cloudGuide', label: '选购指南' }
                    ]
                };
            },

            computed: {
                lastPage: function () {
                    return Math.max(1, Math.ceil(this.seoRows.length / this.pageSize));
                },
                seoList: function () {
                    var start = (this.pages - 1) * this.pageSize;
                    return this.seoRows.slice(start, start + this.pageSize);
                },
                dialogTitle: function () {
                    return this.detailLoading || this.seoForm.id ? '编辑 SEO 配置' : '添加 SEO 配置';
                }
            },

            methods: {
                hasDuplicate: function(row) {
                    return this.seoList.some(x => x.page === row.page && String(x.id) !== String(row.id));
                },
                seoSource: function(row) {
                    if (this.hasDuplicate(row)) return '当前列表存在同页面配置，请合并重复项';
                    if (!this.pageOptions.some(x => x.value === row.page)) return '请核对原页面的独立标题来源';
                    return String(row.title || '').trim() ? '标题取自此处配置' : '标题沿用页面默认值及站点名称';
                },
                createDefaultForm: function () {
                    return {
                        id: null,
                        name: '',
                        title: '',
                        page: '',
                        describes: '',
                        keyword: ''
                    };
                },

                getResponseData: function (response) {
                    if (!response || !response.data) {
                        return {};
                    }
                    return response.data.data || {};
                },

                getResponseMessage: function (response, fallback) {
                    if (response && response.data && response.data.message) {
                        return response.data.message;
                    }
                    if (response && response.data && typeof response.data.data === 'string') {
                        return response.data.data;
                    }
                    return fallback;
                },

                isSuccessResponse: function (response) {
                    if (!response || !response.data) {
                        return false;
                    }

                    var code = response.data.code;
                    if (code === undefined || code === null || code === '') {
                        return true;
                    }

                    code = Number(code);
                    if (code === 1001) {
                        return false;
                    }

                    return code === 0 || code === 200 || code === 1000 || response.data.data !== undefined;
                },

                getPageLabel: function (value) {
                    var matched = this.pageOptions.find(function (item) {
                        return item.value === value;
                    });
                    return matched ? matched.label : value || '未设置';
                },

                splitKeywords: function (value) {
                    return String(value || '')
                        .split(/[,，、;\n]+/)
                        .map(function (item) {
                            return item.trim();
                        })
                        .filter(Boolean)
                        .slice(0, 8);
                },

                indexs: function () {
                    window.location.href = 'index.htm';
                },

                openVisible: function () {
                    this.detailRequest++;
                    this.detailLoading = false;
                    this.seoForm = this.createDefaultForm();
                    this.visible = true;
                },

                closeVisible: function () {
                    if (this.confirmLoading) {
                        return;
                    }
                    this.seoForm = this.createDefaultForm();
                },

                getSeoList: async function (showLastPage) {
                    this.tableLoading = true;
                    try {
                        // 先按自增编号排列全部配置，再分页，兼容接口未按升序返回的情况。
                        var rows = [];
                        var page = 1;
                        do {
                            var response = await getSeo({ limit: 50, page: page++, sort: 'asc' });
                            if (!this.isSuccessResponse(response)) {
                                throw new Error(this.getResponseMessage(response, '获取 SEO 列表失败'));
                            }

                            var data = this.getResponseData(response);
                            var list = Array.isArray(data) ? data : data.list;
                            if (!Array.isArray(list) || !list.length) break;
                            rows.push(...list);
                        } while (rows.length < Number(data.count));

                        this.seoRows = rows.map(function (item) {
                            return Object.assign({}, item, { id: Number(item.id) });
                        }).sort(function (a, b) { return a.id - b.id; });

                        this.pages = showLastPage ? this.lastPage : Math.min(this.pages, this.lastPage);
                        return true;
                    } catch (error) {
                        this.$message.error(error && error.message ? error.message : '获取 SEO 列表失败，请稍后重试');
                        return false;
                    } finally {
                        this.tableLoading = false;
                    }
                },

                refreshList: async function () {
                    var success = await this.getSeoList();
                    if (success) {
                        this.$message.success('SEO 列表已刷新');
                    }
                },

                validateForm: function () {
                    var name = String(this.seoForm.name || '').trim();
                    var title = String(this.seoForm.title || '').trim();

                    if (!name) {
                        this.$message.warning('请输入配置名称');
                        return false;
                    }
                    if (!this.seoForm.page) {
                        this.$message.warning('请选择对应页面');
                        return false;
                    }
                    if (!title) {
                        this.$message.warning('请输入 SEO 标题');
                        return false;
                    }
                    return true;
                },

                addSeoConfig: async function () {
                    if (this.confirmLoading || !this.validateForm()) {
                        return;
                    }

                    this.confirmLoading = true;

                    try {
                        var payload = {
                            id: this.seoForm.id || undefined,
                            name: String(this.seoForm.name || '').trim(),
                            title: String(this.seoForm.title || '').trim(),
                            page: this.seoForm.page,
                            describes: String(this.seoForm.describes || '').trim(),
                            keyword: String(this.seoForm.keyword || '').trim()
                        };

                        var response = await addSeo(payload);
                        if (!this.isSuccessResponse(response)) {
                            throw new Error(this.getResponseMessage(response, '保存 SEO 配置失败'));
                        }

                        this.visible = false;
                        this.seoForm = this.createDefaultForm();
                        await this.getSeoList(!payload.id);

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                payload.id ? 'SEO 配置修改成功' : 'SEO 配置添加成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(error && error.message ? error.message : '保存 SEO 配置失败，请稍后重试');
                    } finally {
                        this.confirmLoading = false;
                    }
                },

                details: async function (id) {
                    if (this.detailLoading && this.visible) {
                        return;
                    }

                    this.visible = true;
                    this.detailLoading = true;
                    this.seoForm = this.createDefaultForm();
                    var request = ++this.detailRequest;

                    try {
                        var response = await detailsSeo({ id: id });
                        if (!this.visible || this.detailRequest !== request) return;
                        if (!this.isSuccessResponse(response)) {
                            throw new Error(this.getResponseMessage(response, '获取 SEO 详情失败'));
                        }

                        var item = this.getResponseData(response);
                        this.seoForm = Object.assign(this.createDefaultForm(), item, {
                            id: Number(item.id || id)
                        });
                    } catch (error) {
                        if (this.visible && this.detailRequest === request) {
                            this.visible = false;
                            this.$message.error(error && error.message ? error.message : '获取 SEO 详情失败，请稍后重试');
                        }
                    } finally {
                        if (this.detailRequest === request) this.detailLoading = false;
                    }
                },

                deletes: async function (id) {
                    if (this.deletingIds[id]) {
                        return;
                    }

                    this.deletingIds[id] = true;
                    try {
                        var response = await delSeo({ id: id });
                        if (!this.isSuccessResponse(response)) {
                            throw new Error(this.getResponseMessage(response, '删除 SEO 配置失败'));
                        }

                        await this.getSeoList();
                        this.$message.success('SEO 配置删除成功');
                    } catch (error) {
                        this.$message.error(error && error.message ? error.message : '删除 SEO 配置失败，请稍后重试');
                    } finally {
                        delete this.deletingIds[id];
                    }
                },

                page: function (event) {
                    var current = event && event.current ? Number(event.current) : 1;
                    var size = event && event.pageSize ? Number(event.pageSize) : this.pageSize;
                    this.pageSize = size;
                    this.pages = Math.min(current, this.lastPage);
                }
            },

            created: function () {
                this.getSeoList();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountSeoManager);
    } else {
        mountSeoManager();
    }
})(window, document);
