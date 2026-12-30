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
                    seoList: [],
                    columns: columns,
                    visible: false,
                    tableLoading: false,
                    detailLoading: false,
                    detailRequest: 0,
                    confirmLoading: false,
                    pagination: 0,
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
                        { value: 'document', label: '文档中心' }
                    ]
                };
            },

            computed: {
                dialogTitle: function () {
                    return this.detailLoading || this.seoForm.id ? '编辑 SEO 配置' : '添加 SEO 配置';
                }
            },

            methods: {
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

                getSeoList: async function (page, limit, options) {
                    var opts = options || {};
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 5;

                    if (!opts.silent) {
                        this.tableLoading = true;
                    }

                    try {
                        var response = await getSeo({
                            limit: currentLimit,
                            page: currentPage,
                            sort: 'desc'
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(this.getResponseMessage(response, '获取 SEO 列表失败'));
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : Array.isArray(responseData)
                                ? responseData
                                : [];

                        this.seoList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id)
                            });
                        });

                        this.pagination = Number(responseData.count);
                        if (!Number.isFinite(this.pagination)) {
                            this.pagination = this.seoList.length;
                        }

                        this.pages = currentPage;
                        this.pageSize = currentLimit;
                        return true;
                    } catch (error) {
                        if (!opts.silent) {
                            this.seoList = [];
                            this.$message.error(error && error.message ? error.message : '获取 SEO 列表失败，请稍后重试');
                            return false;
                        }
                        throw error;
                    } finally {
                        if (!opts.silent) {
                            this.tableLoading = false;
                        }
                    }
                },

                refreshList: async function () {
                    var success = await this.getSeoList(this.pages, this.pageSize);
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

                        var targetPage = payload.id ? this.pages : 1;
                        this.visible = false;
                        this.seoForm = this.createDefaultForm();
                        await this.getSeoList(targetPage, this.pageSize);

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

                        var targetPage = this.pages;
                        if (this.seoList.length === 1 && targetPage > 1) {
                            targetPage -= 1;
                        }

                        await this.getSeoList(targetPage, this.pageSize);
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
                    this.getSeoList(current, size);
                }
            },

            created: function () {
                this.getSeoList(1, this.pageSize);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountSeoManager);
    } else {
        mountSeoManager();
    }
})(window, document);
