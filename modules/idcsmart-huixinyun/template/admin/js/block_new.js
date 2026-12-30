(function (window, document) {
    'use strict';

    function mountBlockManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__blockVueMounted) {
            return;
        }

        root.__blockVueMounted = true;

        var hasDisplaySettings = Boolean(window.HXOriginal && window.HXOriginal.mixin);
        var columns = [
            {
                colKey: 'drag',
                title: '排序',
                width: 72,
                cell: 'drag-col',
                align: 'center'
            },
            {
                colKey: 'img',
                title: '图标',
                width: 112,
                cell: 'img',
                align: 'center'
            },
            {
                colKey: 'title',
                title: '标题',
                minWidth: 220,
                cell: 'title',
                ellipsis: true
            },
            {
                colKey: 'tips',
                title: '描述',
                minWidth: 280,
                cell: 'tips',
                ellipsis: true
            },
            {
                colKey: 'time',
                title: '添加时间',
                width: 180,
                cell: 'time'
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
            mixins: hasDisplaySettings ? [window.HXOriginal.mixin('block')] : [],
            data: function () {
                return {
                    blockList: [],
                    columns: columns,
                    hasDisplaySettings: hasDisplaySettings,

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

                    newBanner: this.createDefaultBlock(),

                    pluginName: 'idcsmart_huixinyun'
                };
            },

            computed: {
                dialogTitle: function () {
                    return this.newBanner.id
                        ? '编辑快捷方块'
                        : '添加快捷方块';
                },

                linkedCount: function () {
                    return this.blockList.filter(function (item) {
                        var url = String(item.url || '').trim();

                        return Boolean(url && url !== '/');
                    }).length;
                }
            },

            watch: {
                'newBanner.img': function () {
                    this.previewImageError = false;
                }
            },

            methods: {
                createDefaultBlock: function () {
                    return {
                        id: null,
                        title: '新快捷入口',
                        tips: '',
                        img: '',
                        url: '/'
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

                sanitizeSortList: function (list) {
                    return (Array.isArray(list) ? list : []).map(function (item) {
                        return {
                            id: Number(item.id),
                            title: item.title || '',
                            tips: item.tips || '',
                            img: item.img || '',
                            url: item.url || '',
                            time: item.time || ''
                        };
                    });
                },

                onDragSort: async function (event) {
                    if (this.isDragging) {
                        return;
                    }

                    var oldData =
                        event && Array.isArray(event.data)
                            ? event.data.slice()
                            : this.blockList.slice();

                    var newData =
                        event && Array.isArray(event.newData)
                            ? event.newData.slice()
                            : this.blockList.slice();

                    this.isDragging = true;
                    this.tableLoading = true;
                    this.blockList = newData;

                    try {
                        var response = await updateSortOrderBlockSort({
                            newData: this.sanitizeSortList(newData),
                            oldData: this.sanitizeSortList(oldData)
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(response, '排序更新失败')
                            );
                        }

                        // 等待服务端返回最新排序，再重建表格拖拽实例。
                        await this.getBlockList(this.pages, this.pageSize, {
                            silent: true,
                            rebuildTable: true
                        });

                        this.$message.success('排序更新成功');
                    } catch (error) {
                        this.blockList = oldData;
                        this.tableKey += 1;

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '排序更新失败，请稍后重试'
                        );

                        try {
                            await this.getBlockList(this.pages, this.pageSize, {
                                silent: true,
                                rebuildTable: true
                            });
                        } catch (refreshError) {
                            // 保留已经回滚的本地数据。
                        }
                    } finally {
                        this.tableLoading = false;
                        this.isDragging = false;
                    }
                },

                uploadImg: function (file) {
                    if (!file) {
                        return false;
                    }

                    if (!file.type || file.type.indexOf('image/') !== 0) {
                        this.$message.error('请选择有效的图片文件');
                        return false;
                    }

                    var maxSize = 5 * 1024 * 1024;

                    if (file.size > maxSize) {
                        this.$message.warning('图标文件建议不要超过 5MB');
                        return false;
                    }

                    var reader = new FileReader();
                    var vm = this;

                    reader.onload = function (loadEvent) {
                        vm.newBanner.img =
                            loadEvent &&
                            loadEvent.target
                                ? loadEvent.target.result
                                : '';

                        vm.previewImageError = false;
                    };

                    reader.onerror = function () {
                        vm.$message.error('图片读取失败，请重新选择');
                    };

                    reader.readAsDataURL(file);
                    // Read locally, then submit the data URL with the existing save request.
                    return false;
                },

                markImageError: function (id) {
                    this.brokenImages[id] = true;
                },

                indexs: function () {
                    window.location.href = 'index.htm';
                },

                openVisible: function () {
                    this.newBanner = this.createDefaultBlock();
                    this.previewImageError = false;
                    this.visible = true;
                },

                closeVisible: function () {
                    if (this.confirmLoading) {
                        return;
                    }

                    this.newBanner = this.createDefaultBlock();
                    this.previewImageError = false;
                },

                validateBlock: function () {
                    var title = String(this.newBanner.title || '').trim();
                    var image = String(this.newBanner.img || '').trim();
                    var url = String(this.newBanner.url || '').trim();

                    if (!title) {
                        this.$message.warning('请输入快捷方块标题');
                        return false;
                    }

                    if (!image) {
                        this.$message.warning('请选择图标或填写图标地址');
                        return false;
                    }

                    if (url && /\s/.test(url)) {
                        this.$message.warning('跳转地址不能包含空格');
                        return false;
                    }

                    return true;
                },

                getBlockList: async function (page, limit, options) {
                    var opts = options || {};
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 5;

                    if (!opts.silent) {
                        this.tableLoading = true;
                    }

                    try {
                        var response = await getBlockList({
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
                                    '获取快捷方块列表失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.blockList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id)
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
                            this.blockList = [];
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取快捷方块列表失败，请稍后重试'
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
                    try {
                        await this.getBlockList(this.pages, this.pageSize, {
                            rebuildTable: true
                        });

                        this.$message.success('列表已刷新');
                    } catch (error) {
                        // getBlockList 已处理提示。
                    }
                },

                addBanners: async function () {
                    if (this.confirmLoading || !this.validateBlock()) {
                        return;
                    }

                    this.confirmLoading = true;

                    try {
                        var payload = {
                            id: this.newBanner.id || null,
                            title: String(this.newBanner.title || '').trim(),
                            tips: String(this.newBanner.tips || '').trim(),
                            img: String(this.newBanner.img || '').trim(),
                            url: String(this.newBanner.url || '').trim()
                        };

                        var response = await addBlock(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存快捷方块失败'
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
                        this.newBanner = this.createDefaultBlock();

                        await this.getBlockList(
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

                details: async function (id) {
                    if (this.detailLoading) {
                        return;
                    }

                    this.detailLoading = true;
                    this.visible = true;
                    this.newBanner = this.createDefaultBlock();
                    this.previewImageError = false;

                    try {
                        var response = await detailsBlock({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取快捷方块详情失败'
                                )
                            );
                        }

                        var detail = this.getResponseData(response);

                        this.newBanner = Object.assign(
                            this.createDefaultBlock(),
                            detail,
                            {
                                id: Number(detail.id || id),
                                title: detail.title || '',
                                tips: detail.tips || '',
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

                    this.getBlockList(current, size, {
                        rebuildTable: true
                    });
                },

                deletes: async function (id) {
                    if (this.deletingIds[id]) {
                        return;
                    }

                    this.deletingIds[id] = true;
                    try {
                        var response = await delBlock({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除快捷方块失败'
                                )
                            );
                        }

                        var targetPage = this.pages;

                        if (this.blockList.length === 1 && targetPage > 1) {
                            targetPage -= 1;
                        }

                        await this.getBlockList(targetPage, this.pageSize, {
                            rebuildTable: true
                        });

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

                bootstrap: function () {
                    this.getBlockList(1, this.pageSize, {
                        rebuildTable: true
                    });
                }
            },

            created: function () {
                this.bootstrap();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountBlockManager);
    } else {
        mountBlockManager();
    }
})(window, document);
