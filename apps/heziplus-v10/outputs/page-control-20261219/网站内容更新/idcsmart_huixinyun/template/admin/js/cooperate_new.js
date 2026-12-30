(function (window, document) {
    'use strict';

    function mountCooperateManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__cooperateVueMounted) {
            return;
        }

        root.__cooperateVueMounted = true;

        var hasDisplaySettings = Boolean(window.HXOriginal && window.HXOriginal.mixin);
        var columns = [
            // {
            //     colKey: 'drag',
            //     title: '排序',
            //     width: 72,
            //     cell: 'drag-col',
            //     align: 'center'
            // },
            {
                colKey: 'name',
                title: '合作伙伴',
                minWidth: 240,
                cell: 'name',
                ellipsis: true
            },
            {
                colKey: 'img',
                title: '品牌图片',
                width: 190,
                cell: 'img',
                align: 'center'
            },
            {
                colKey: 'url',
                title: '跳转地址',
                minWidth: 280,
                cell: 'url',
                ellipsis: true
            },
            {
                colKey: 'status',
                title: '状态',
                width: 120,
                cell: 'status'
            },
            {
                colKey: 'op',
                title: '操作',
                width: hasDisplaySettings ? 232 : 150,
                fixed: 'right',
                cell: 'op',
                align: 'center'
            }
        ];

        window.HuixinAdmin.mount(root, {
            components: { HxConfig: window.HXConfig },
            mixins: hasDisplaySettings ? [window.HXOriginal.mixin('cooperate')] : [],
            data: function () {
                return {
                    cooperateList: [],
                    columns: columns,
                    hasDisplaySettings: hasDisplaySettings,
                    changingPartnerId: null,

                    visible: false,
                    tableLoading: false,
                    detailLoading: false,
                    confirmLoading: false,

                    pagination: 0,
                    pageSize: 5,
                    pages: 1,

                    tableKey: 0,
                    isDragging: false,
                    deletingIds: {},
                    brokenImages: {},
                    previewImageError: false,

                    newBanner: this.createDefaultPartner(),

                    uploadUrl: '',
                    pluginName: 'idcsmart_huixinyun',
                    uploadHeaders: {
                        Authorization: 'Bearer ' + (
                            localStorage.getItem('backJwt') || ''
                        )
                    },
                    autoUpload: true,
                    display: 'file',
                    abridgeName: [10, 8]
                };
            },

            computed: {
                dialogTitle: function () {
                    return this.newBanner.id
                        ? '编辑合作伙伴'
                        : '添加合作伙伴';
                },

                enabledCount: function () {
                    return this.cooperateList.filter(function (item) {
                        return Number(item.status) === 1;
                    }).length;
                },

                disabledCount: function () {
                    return this.cooperateList.filter(function (item) {
                        return Number(item.status) !== 1;
                    }).length;
                }
            },

            watch: {
                'newBanner.img': function () {
                    this.previewImageError = false;
                }
            },

            methods: {
                createDefaultPartner: function () {
                    return {
                        id: null,
                        name: '新合作伙伴',
                        url: '/',
                        img: '',
                        status: 1
                    };
                },

                getResponseData: function (response) {
                    if (!response || !response.data) {
                        return {};
                    }

                    return response.data.data || {};
                },

                getResponseMessage: function (response, fallback) {
                    if (
                        response &&
                        response.data &&
                        response.data.message
                    ) {
                        return response.data.message;
                    }

                    if (
                        response &&
                        response.data &&
                        typeof response.data.data === 'string'
                    ) {
                        return response.data.data;
                    }

                    return fallback;
                },

                isSuccessResponse: function (response) {
                    if (!response || !response.data) {
                        return false;
                    }

                    if (
                        response.data.code === undefined ||
                        response.data.code === null
                    ) {
                        return true;
                    }

                    return Number(response.data.code) === 200;
                },

                cleanSortRows: function (rows) {
                    return (Array.isArray(rows) ? rows : []).map(function (row) {
                        return {
                            id: Number(row.id),
                            name: row.name || '',
                            url: row.url || '',
                            img: row.img || '',
                            status: Number(row.status) === 1 ? 1 : 0
                        };
                    });
                },

                getSortRequest: function () {
                    var candidates = [
                        'updateSortOrderCooperateSort',
                        'updateSortOrderCooperate',
                        'updateCooperateSort',
                        'cooperateSort'
                    ];

                    for (var i = 0; i < candidates.length; i += 1) {
                        if (typeof window[candidates[i]] === 'function') {
                            return window[candidates[i]];
                        }
                    }

                    return null;
                },

                onDragSort: async function (event) {
                    if (this.isDragging || this.changingPartnerId !== null) {
                        return;
                    }

                    var oldData =
                        event && Array.isArray(event.data)
                            ? event.data.slice()
                            : this.cooperateList.slice();

                    var newData =
                        event && Array.isArray(event.newData)
                            ? event.newData.slice()
                            : this.cooperateList.slice();

                    var sortRequest = this.getSortRequest();

                    if (!sortRequest) {
                        this.cooperateList = oldData;
                        this.tableKey += 1;

                        this.$message.warning(
                            '当前 api.js 中未找到合作伙伴排序接口，请补充对应排序方法'
                        );
                        return;
                    }

                    this.isDragging = true;
                    this.tableLoading = true;
                    this.cooperateList = newData;

                    try {
                        var response = await sortRequest({
                            newData: this.cleanSortRows(newData),
                            oldData: this.cleanSortRows(oldData)
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '排序更新失败'
                                )
                            );
                        }

                        await this.getBanner(
                            this.pages,
                            this.pageSize,
                            {
                                silent: true,
                                rebuildTable: true
                            }
                        );

                        this.$message.success('排序更新成功');
                    } catch (error) {
                        this.cooperateList = oldData;
                        this.tableKey += 1;

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '排序更新失败，请稍后重试'
                        );

                        try {
                            await this.getBanner(
                                this.pages,
                                this.pageSize,
                                {
                                    silent: true,
                                    rebuildTable: true
                                }
                            );
                        } catch (refreshError) {
                            // 保留已经回滚的本地数据。
                        }
                    } finally {
                        this.tableLoading = false;
                        this.isDragging = false;
                    }
                },

                uploadSuccess: function (event) {
                    var response =
                        event &&
                        event.file &&
                        event.file.response
                            ? event.file.response
                            : event && event.response
                                ? event.response
                                : {};

                    var data = response && response.data
                        ? response.data
                        : {};

                    var url = data.url || response.url || '';

                    if (!url) {
                        this.$message.error(
                            '上传成功，但接口未返回图片地址'
                        );
                        return;
                    }

                    this.newBanner.img = url;
                    this.$message.success('图片上传成功');
                },

                uploadFail: function () {
                    this.$message.error(
                        '图片上传失败，请检查文件格式或登录状态'
                    );
                },

                markImageError: function (id) {
                    this.brokenImages[id] = true;
                },

                indexs: function () {
                    window.location.href = 'index.htm';
                },

                openVisible: function () {
                    this.newBanner = this.createDefaultPartner();
                    this.previewImageError = false;
                    this.visible = true;
                },

                closeVisible: function () {
                    if (this.confirmLoading) {
                        return;
                    }

                    this.newBanner = this.createDefaultPartner();
                    this.previewImageError = false;
                },

                validatePartner: function () {
                    var name = String(this.newBanner.name || '').trim();
                    var image = String(this.newBanner.img || '').trim();
                    var url = String(this.newBanner.url || '').trim();

                    if (!name) {
                        this.$message.warning('请输入合作伙伴名称');
                        return false;
                    }

                    if (!image) {
                        this.$message.warning('请上传图片或填写图片地址');
                        return false;
                    }

                    if (url && /\s/.test(url)) {
                        this.$message.warning('跳转地址不能包含空格');
                        return false;
                    }

                    return true;
                },

                getBanner: async function (page, limit, options) {
                    var opts = options || {};
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 5;

                    if (!opts.silent) {
                        this.tableLoading = true;
                    }

                    try {
                        var response = await getCooperate({
                            limit: currentLimit,
                            page: currentPage,
                            sort: 'desc'
                        });

                        if (
                            response &&
                            response.data &&
                            Number(response.data.code) === 1001
                        ) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取合作伙伴列表失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.cooperateList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id),
                                status: Number(item.status) === 1 ? 1 : 0
                            });
                        });

                        this.pagination = Number(responseData.count) || 0;
                        this.pages = currentPage;
                        this.pageSize = currentLimit;
                        this.brokenImages = {};

                        if (opts.rebuildTable) {
                            this.tableKey += 1;
                        }
                    } catch (error) {
                        if (!opts.silent) {
                            this.cooperateList = [];
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取合作伙伴列表失败，请稍后重试'
                            );
                        } else {
                            throw error;
                        }
                    } finally {
                        if (!opts.silent) {
                            this.tableLoading = false;
                        }
                    }
                },

                refreshList: async function () {
                    await this.getBanner(
                        this.pages,
                        this.pageSize,
                        { rebuildTable: true }
                    );

                    this.$message.success('列表已刷新');
                },

                addBanners: async function () {
                    if (
                        this.confirmLoading ||
                        !this.validatePartner()
                    ) {
                        return;
                    }

                    this.confirmLoading = true;

                    try {
                        var payload = {
                            id: this.newBanner.id || null,
                            name: String(this.newBanner.name || '').trim(),
                            url: String(this.newBanner.url || '').trim(),
                            img: String(this.newBanner.img || '').trim(),
                            status: Number(this.newBanner.status) === 1 ? 1 : 0
                        };

                        var response = await addCooperate(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存合作伙伴失败'
                                )
                            );
                        }

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                payload.id ? '修改成功' : '添加成功'
                            )
                        );

                        this.visible = false;
                        this.newBanner = this.createDefaultPartner();

                        await this.getBanner(
                            payload.id ? this.pages : 1,
                            this.pageSize,
                            { rebuildTable: true }
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存失败，请稍后重试'
                        );
                    } finally {
                        this.confirmLoading = false;
                    }
                },

                // 原合作伙伴接口一次保存整条资料。先读取最新详情，避免用列表缓存覆盖其他字段。
                setPartnerStatus: async function (row, enabled) {
                    var id = Number(row.id);
                    var status = enabled ? 1 : 0;
                    if (!id || this.changingPartnerId !== null || this.isDragging ||
                        this.deletingIds[id] || Number(row.status) === status) return;

                    this.changingPartnerId = id;
                    try {
                        var result = await detailsCooperate({ id: id });
                        var detail = this.getResponseData(result);
                        if (!this.isSuccessResponse(result) || !detail.name || !detail.img ||
                            (detail.id && Number(detail.id) !== id) || !Object.prototype.hasOwnProperty.call(detail, 'url')) {
                            throw new Error(this.getResponseMessage(result, '无法读取完整的合作伙伴资料，请刷新后重试'));
                        }
                        if (Number(detail.status) !== status) {
                            var saved = await addCooperate({
                                id: id,
                                name: detail.name,
                                img: detail.img,
                                url: detail.url,
                                status: status
                            });
                            if (!this.isSuccessResponse(saved) || Number(saved.data.code || saved.data.status) !== 200) {
                                throw new Error(this.getResponseMessage(saved, '修改展示状态失败，请重试'));
                            }
                        }
                        var current = this.cooperateList.find(function (item) { return Number(item.id) === id; });
                        if (current) current.status = status;
                        this.$message.success(status ? '已开启合作伙伴展示' : '已关闭合作伙伴展示');
                    } catch (error) {
                        this.$message.error(error.message || '修改展示状态失败，请重试');
                    } finally {
                        this.changingPartnerId = null;
                    }
                },

                details: async function (id) {
                    if (this.detailLoading) {
                        return;
                    }

                    this.detailLoading = true;
                    this.visible = true;
                    this.newBanner = this.createDefaultPartner();
                    this.previewImageError = false;

                    try {
                        var response = await detailsCooperate({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取合作伙伴详情失败'
                                )
                            );
                        }

                        var detail = this.getResponseData(response);

                        this.newBanner = Object.assign(
                            this.createDefaultPartner(),
                            detail,
                            {
                                id: Number(detail.id || id),
                                status: Number(detail.status) === 1 ? 1 : 0,
                                img: detail.img || '',
                                url: detail.url || '/'
                            }
                        );
                    } catch (error) {
                        this.visible = false;
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取详情失败，请稍后重试'
                        );
                    } finally {
                        this.detailLoading = false;
                    }
                },

                page: function (event) {
                    var current =
                        event && event.current
                            ? Number(event.current)
                            : 1;

                    var size =
                        event && event.pageSize
                            ? Number(event.pageSize)
                            : this.pageSize;

                    this.getBanner(
                        current,
                        size,
                        { rebuildTable: true }
                    );
                },

                deletes: async function (id) {
                    if (this.deletingIds[id]) {
                        return;
                    }

                    this.deletingIds[id] = true;
                    try {
                        var response = await delCooperate({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除合作伙伴失败'
                                )
                            );
                        }

                        var targetPage = this.pages;

                        if (
                            this.cooperateList.length === 1 &&
                            targetPage > 1
                        ) {
                            targetPage -= 1;
                        }

                        await this.getBanner(
                            targetPage,
                            this.pageSize,
                            { rebuildTable: true }
                        );

                        this.$message.success('删除成功');
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '删除失败，请稍后重试'
                        );
                    } finally {
                        delete this.deletingIds[id];
                    }
                },

                buildUploadUrl: function () {
                    var pathPart = window.location.pathname
                        .split('/')
                        .filter(Boolean)[0] || '';

                    var prefix = pathPart ? '/' + pathPart : '';

                    this.uploadUrl =
                        window.location.origin +
                        prefix +
                        '/v1/huixin/upload';
                },

                bootstrap: function () {
                    this.buildUploadUrl();

                    this.getBanner(
                        1,
                        this.pageSize,
                        { rebuildTable: true }
                    );
                }
            },

            created: function () {
                this.bootstrap();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountCooperateManager
        );
    } else {
        mountCooperateManager();
    }
})(window, document);
