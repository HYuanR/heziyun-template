(function (window, document) {
    'use strict';

    function mountFriendManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__friendVueMounted) {
            return;
        }

        root.__friendVueMounted = true;

        var columns = [
            // {
            //     colKey: 'drag',
            //     title: '排序',
            //     width: 72,
            //     cell: 'drag-col',
            //     align: 'center'
            // },
            {
                colKey: 'titile',
                title: '友链标题',
                minWidth: 300,
                cell: 'titile',
                ellipsis: true
            },
            {
                colKey: 'url',
                title: '跳转地址',
                minWidth: 420,
                cell: 'url',
                ellipsis: true
            },
            {
                colKey: 'op',
                title: '操作',
                width: 150,
                cell: 'op',
                align: 'center'
            }
        ];

        window.HuixinAdmin.mount(root, {
            data: function () {
                return {
                    friendList: [],
                    columns: columns,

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

                    newBanner: this.createDefaultFriend(),
                    pluginName: 'idcsmart_huixinyun'
                };
            },

            computed: {
                dialogTitle: function () {
                    return this.newBanner.id
                        ? '编辑友情链接'
                        : '添加友情链接';
                },

                linkedCount: function () {
                    return this.friendList.filter(function (item) {
                        return Boolean(
                            String(item.url || '').trim()
                        );
                    }).length;
                }
            },

            methods: {
                createDefaultFriend: function () {
                    return {
                        id: null,
                        titile: '新友情链接',
                        url: ''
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
                            titile: row.titile || '',
                            url: row.url || ''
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
                            : this.friendList.slice();

                    var newData =
                        event && Array.isArray(event.newData)
                            ? event.newData.slice()
                            : this.friendList.slice();

                    this.isDragging = true;
                    this.tableLoading = true;
                    this.friendList = newData;

                    try {
                        var response = await updateSortOrderFriendSoft({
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
                        this.friendList = oldData;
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

                indexs: function () {
                    window.location.href = 'index.htm';
                },

                openVisible: function () {
                    this.newBanner = this.createDefaultFriend();
                    this.visible = true;
                },

                closeVisible: function () {
                    if (this.confirmLoading) {
                        return;
                    }

                    this.newBanner = this.createDefaultFriend();
                },

                validateFriend: function () {
                    var title = String(this.newBanner.titile || '').trim();
                    var url = String(this.newBanner.url || '').trim();

                    if (!title) {
                        this.$message.warning('请输入友链标题');
                        return false;
                    }

                    if (!url) {
                        this.$message.warning('请输入跳转地址');
                        return false;
                    }

                    if (/\s/.test(url)) {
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
                        var response = await getFriend({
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
                                    '获取友情链接列表失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.friendList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id),
                                titile:
                                    item.titile !== undefined
                                        ? item.titile
                                        : item.title || ''
                            });
                        });

                        this.pagination = Number(responseData.count) || 0;
                        this.pages = currentPage;
                        this.pageSize = currentLimit;

                        if (opts.rebuildTable) {
                            this.tableKey += 1;
                        }
                    } catch (error) {
                        if (!opts.silent) {
                            this.friendList = [];
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取友情链接列表失败，请稍后重试'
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
                        !this.validateFriend()
                    ) {
                        return;
                    }

                    this.confirmLoading = true;

                    try {
                        var payload = {
                            id: this.newBanner.id || null,
                            titile: String(
                                this.newBanner.titile || ''
                            ).trim(),
                            url: String(
                                this.newBanner.url || ''
                            ).trim()
                        };

                        var response = await addFriend(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存友情链接失败'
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
                        this.newBanner = this.createDefaultFriend();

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

                details: async function (id) {
                    if (this.detailLoading) {
                        return;
                    }

                    this.detailLoading = true;
                    this.visible = true;
                    this.newBanner = this.createDefaultFriend();

                    try {
                        var response = await detailsFriend({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取友情链接详情失败'
                                )
                            );
                        }

                        var detail = this.getResponseData(response);

                        this.newBanner = Object.assign(
                            this.createDefaultFriend(),
                            detail,
                            {
                                id: Number(detail.id || id),
                                titile:
                                    detail.titile !== undefined
                                        ? detail.titile
                                        : detail.title || ''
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
                        var response = await delFriend({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除友情链接失败'
                                )
                            );
                        }

                        var targetPage = this.pages;

                        if (
                            this.friendList.length === 1 &&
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
                }
            },

            created: function () {
                this.getBanner(
                    1,
                    this.pageSize,
                    { rebuildTable: true }
                );
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountFriendManager
        );
    } else {
        mountFriendManager();
    }
})(window, document);
