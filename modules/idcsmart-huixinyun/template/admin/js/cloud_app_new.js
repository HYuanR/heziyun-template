(function (window, document) {
    'use strict';

    function mountCloudAppManager() {
        var root = document.getElementsByClassName('cloud_app')[0];

        if (!root || root.__cloudAppVueMounted) {
            return;
        }

        root.__cloudAppVueMounted = true;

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
                title: '标签名称',
                minWidth: 280,
                cell: 'name',
                ellipsis: true
            },
            {
                colKey: 'img',
                title: '图标',
                width: 140,
                cell: 'img',
                align: 'center'
            },
            {
                colKey: 'position',
                title: '展示位置',
                width: 160,
                cell: 'position'
            },
            {
                colKey: 'hxstate',
                title: '前台展示',
                width: 126,
                cell: 'hxstate',
                align: 'center'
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

        if (!hasDisplaySettings) columns = columns.filter(function (column) { return column.colKey !== 'hxstate'; });

        window.HuixinAdmin.mount(root, {
            components: { HxConfig: window.HXConfig },
            mixins: hasDisplaySettings ? [window.HXOriginal.mixin('cloud_app')] : [],
            data: function () {
                return {
                    cloudAppList: [],
                    columns: columns,
                    hasDisplaySettings: hasDisplaySettings,

                    cloudappVisible: false,
                    cloudAppTipsVisible: false,

                    tableLoading: false,
                    detailLoading: false,
                    confirmLoading: false,
                    cloudAppTipsLoading: false,
                    cloudAppTipsSaving: false,

                    pagination: 0,
                    pageSize: 5,
                    pages: 1,

                    tableKey: 0,
                    isDragging: false,
                    deletingIds: {},
                    brokenImages: {},
                    previewImageError: false,

                    cloudAppData: this.createDefaultCloudApp(),
                    cloudAppTipsData: {
                        cloud_app_tips: ''
                    },

                    pluginName: 'idcsmart_huixinyun',
                    uploadUrl: '',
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
                cloudAppDialogTitle: function () {
                    return this.cloudAppData.id
                        ? '编辑云市场标签'
                        : '添加云市场标签';
                },

                leftCount: function () {
                    return this.cloudAppList.filter(function (item) {
                        return Number(item.position) === 0;
                    }).length;
                },

                rightCount: function () {
                    return this.cloudAppList.filter(function (item) {
                        return Number(item.position) === 1;
                    }).length;
                }
            },

            watch: {
                'cloudAppData.img': function () {
                    this.previewImageError = false;
                }
            },

            methods: {
                createDefaultCloudApp: function () {
                    return {
                        id: null,
                        name: '新云市场标签',
                        img: '',
                        position: 0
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
                            img: row.img || '',
                            position: Number(row.position) || 0
                        };
                    });
                },

                getSortRequest: function () {
                    var candidates = [
                        'updateSortOrderCloudAppSort',
                        'updateSortOrderCloudApp',
                        'updateCloudAppSort',
                        'cloudAppSort'
                    ];

                    for (var i = 0; i < candidates.length; i += 1) {
                        if (typeof window[candidates[i]] === 'function') {
                            return window[candidates[i]];
                        }
                    }

                    return null;
                },

                onDragSort: async function (event) {
                    if (this.isDragging) {
                        return;
                    }

                    var oldData =
                        event && Array.isArray(event.data)
                            ? event.data.slice()
                            : this.cloudAppList.slice();

                    var newData =
                        event && Array.isArray(event.newData)
                            ? event.newData.slice()
                            : this.cloudAppList.slice();

                    var sortRequest = this.getSortRequest();

                    if (!sortRequest) {
                        this.cloudAppList = oldData;
                        this.tableKey += 1;

                        this.$message.warning(
                            '当前 api.js 中未找到云市场排序接口，请补充对应排序方法'
                        );
                        return;
                    }

                    this.isDragging = true;
                    this.tableLoading = true;
                    this.cloudAppList = newData;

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

                        await this.getCloudAppLists(
                            this.pages,
                            this.pageSize,
                            {
                                silent: true,
                                rebuildTable: true
                            }
                        );

                        this.$message.success('排序更新成功');
                    } catch (error) {
                        this.cloudAppList = oldData;
                        this.tableKey += 1;

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '排序更新失败，请稍后重试'
                        );

                        try {
                            await this.getCloudAppLists(
                                this.pages,
                                this.pageSize,
                                {
                                    silent: true,
                                    rebuildTable: true
                                }
                            );
                        } catch (refreshError) {
                            // 保留回滚后的本地数据。
                        }
                    } finally {
                        this.tableLoading = false;
                        this.isDragging = false;
                    }
                },

                getCloudAppLists: async function (page, limit, options) {
                    var opts = options || {};
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 5;

                    if (!opts.silent) {
                        this.tableLoading = true;
                    }

                    try {
                        var response = await getCloudAppList({
                            page: currentPage,
                            limit: currentLimit,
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
                                    '获取云市场标签失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.cloudAppList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id),
                                position: Number(item.position) || 0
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
                            this.cloudAppList = [];
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取云市场标签失败，请稍后重试'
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
                    await this.getCloudAppLists(
                        this.pages,
                        this.pageSize,
                        { rebuildTable: true }
                    );

                    this.$message.success('列表已刷新');
                },

                openCreateDialog: function () {
                    this.cloudAppData = this.createDefaultCloudApp();
                    this.previewImageError = false;
                    this.cloudappVisible = true;
                },

                editCloudApp: async function (id) {
                    if (this.detailLoading) {
                        return;
                    }

                    this.cloudappVisible = true;
                    this.detailLoading = true;
                    this.cloudAppData = this.createDefaultCloudApp();

                    try {
                        var response = await detailsCloudApp({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取云市场标签详情失败'
                                )
                            );
                        }

                        var detail = this.getResponseData(response);

                        this.cloudAppData = Object.assign(
                            this.createDefaultCloudApp(),
                            detail,
                            {
                                id: Number(detail.id || id),
                                position: Number(detail.position) || 0,
                                img: detail.img || ''
                            }
                        );
                    } catch (error) {
                        this.cloudappVisible = false;
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取详情失败，请稍后重试'
                        );
                    } finally {
                        this.detailLoading = false;
                    }
                },

                validateCloudApp: function () {
                    var name = String(this.cloudAppData.name || '').trim();
                    var image = String(this.cloudAppData.img || '').trim();

                    if (!name) {
                        this.$message.warning('请输入云市场标签名称');
                        return false;
                    }

                    if (!image) {
                        this.$message.warning('请上传图标或填写图标地址');
                        return false;
                    }

                    return true;
                },

                addCloudApps: async function () {
                    if (
                        this.confirmLoading ||
                        !this.validateCloudApp()
                    ) {
                        return;
                    }

                    this.confirmLoading = true;

                    try {
                        var payload = {
                            id: this.cloudAppData.id || null,
                            name: String(this.cloudAppData.name || '').trim(),
                            img: String(this.cloudAppData.img || '').trim(),
                            position: Number(this.cloudAppData.position) || 0
                        };

                        var response = await addCloudApp(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存云市场标签失败'
                                )
                            );
                        }

                        this.$message.success(
                            payload.id ? '修改成功' : '添加成功'
                        );

                        this.cloudappVisible = false;
                        this.cloudAppData = this.createDefaultCloudApp();

                        await this.getCloudAppLists(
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

                deleteCloudAppItem: async function (id) {
                    if (this.deletingIds[id]) {
                        return;
                    }

                    this.deletingIds[id] = true;
                    try {
                        var response = await delCloudApp({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除云市场标签失败'
                                )
                            );
                        }

                        var targetPage = this.pages;

                        if (
                            this.cloudAppList.length === 1 &&
                            targetPage > 1
                        ) {
                            targetPage -= 1;
                        }

                        await this.getCloudAppLists(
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

                getGroupOtherParams: async function () {
                    this.cloudAppTipsLoading = true;

                    try {
                        var response = await getGroupOtherParam();

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取云市场介绍内容失败'
                                )
                            );
                        }

                        this.cloudAppTipsData = Object.assign(
                            { cloud_app_tips: '' },
                            this.getResponseData(response)
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取介绍内容失败，请稍后重试'
                        );
                    } finally {
                        this.cloudAppTipsLoading = false;
                    }
                },

                updateGroupOtherParams: async function () {
                    if (this.cloudAppTipsSaving) {
                        return;
                    }

                    this.cloudAppTipsSaving = true;

                    try {
                        var response = await updateGroupOtherParam({
                            cloud_app_tips:
                                this.cloudAppTipsData.cloud_app_tips || ''
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存云市场介绍内容失败'
                                )
                            );
                        }

                        this.cloudAppTipsVisible = false;
                        this.$message.success('介绍内容保存成功');
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存失败，请稍后重试'
                        );
                    } finally {
                        this.cloudAppTipsSaving = false;
                    }
                },

                openCloudAppTipsDia: function () {
                    this.cloudAppTipsVisible = true;
                    this.getGroupOtherParams();
                },

                closeTipsDialog: function () {
                    if (this.cloudAppTipsSaving) {
                        return;
                    }
                },

                beforeClose: function () {
                    if (this.confirmLoading) {
                        return;
                    }

                    this.cloudAppData = this.createDefaultCloudApp();
                    this.previewImageError = false;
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

                    this.getCloudAppLists(
                        current,
                        size,
                        { rebuildTable: true }
                    );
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
                            '上传成功，但接口未返回图标地址'
                        );
                        return;
                    }

                    this.cloudAppData.img = url;
                    this.$message.success('图标上传成功');
                },

                uploadFail: function () {
                    this.$message.error(
                        '图标上传失败，请检查文件格式或登录状态'
                    );
                },

                markImageError: function (id) {
                    this.brokenImages[id] = true;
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
                    this.getCloudAppLists(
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
            mountCloudAppManager
        );
    } else {
        mountCloudAppManager();
    }
})(window, document);
