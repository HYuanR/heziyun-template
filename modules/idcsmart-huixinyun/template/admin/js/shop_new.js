(function (window, document) {
    'use strict';

    function mountShopManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__shopVueMounted) {
            return;
        }

        root.__shopVueMounted = true;

        var shopColumns = [
            {
                colKey: 'drag',
                title: '排序',
                width: 72,
                cell: 'drag-col',
                align: 'center'
            },
            {
                colKey: 'title',
                title: '产品信息',
                minWidth: 220,
                cell: 'title',
                ellipsis: true
            },
            {
                colKey: 'configuration',
                title: '基础配置',
                minWidth: 300,
                cell: 'configuration'
            },
            {
                colKey: 'money',
                title: '金额',
                width: 130,
                cell: 'money'
            },
            {
                colKey: 'typeid',
                title: '所属分类',
                width: 140,
                cell: 'typeid'
            },
            // {
            //     colKey: 'status',
            //     title: '展示状态',
            //     width: 170,
            //     cell: 'status'
            // },
            {
                colKey: 'url',
                title: '跳转地址',
                minWidth: 220,
                cell: 'url',
                ellipsis: true
            },
            {
                colKey: 'op',
                title: '操作',
                width: 140,
                cell: 'op',
                align: 'center'
            }
        ];

        var typeColumns = [
            {
                colKey: 'drag',
                title: '排序',
                width: 72,
                cell: 'drag-col',
                align: 'center'
            },
            {
                colKey: 'title',
                title: '分类名称',
                minWidth: 260,
                cell: 'title'
            },
            {
                colKey: 'img',
                title: '分类图标',
                width: 190,
                cell: 'img'
            },
            {
                colKey: 'op',
                title: '操作',
                width: 190,
                cell: 'op',
                align: 'center'
            }
        ];

        window.HuixinAdmin.mount(root, {
            components: { HxConfig: window.HXConfig },
            data: function () {
                return {
                    shopData: [],
                    typeShopList: [],
                    selectType: [],

                    columns: shopColumns,
                    columns1: typeColumns,

                    visible: false,
                    typeVisible: false,

                    shopLoading: false,
                    typeLoading: false,
                    editShopLoading: false,
                    confirmLoading: false,

                    pagination: 0,
                    pageSize: 10,
                    pages: 1,

                    count: 0,
                    typePageSize: 5,
                    typePages: 1,

                    shopTableKey: 0,
                    typeTableKey: 0,
                    shopSortLocked: false,
                    typeSortLocked: false,

                    deletingShopIds: {},
                    deletingTypeIds: {},
                    savingTypeRows: {},

                    typeRowSeed: 0,

                    editShop: this.createDefaultShop(),

                    pluginName: 'idcsmart_huixinyun',
                    uploadUrl: '',
                    uploadHeaders: {
                        Authorization: 'Bearer ' + (
                            localStorage.getItem('backJwt') || ''
                        )
                    }
                };
            },

            computed: {
                shopDialogTitle: function () {
                    return this.editShop.id
                        ? '编辑推荐产品'
                        : '添加推荐产品';
                },

                recommendCount: function () {
                    return this.shopData.filter(function (item) {
                        return Number(item.isRecommend) === 1;
                    }).length;
                },

                activityCount: function () {
                    return this.shopData.filter(function (item) {
                        return Number(item.isActivity) === 1;
                    }).length;
                },

                typeNameMap: function () {
                    var map = {};

                    this.selectType.forEach(function (item) {
                        map[String(item.value)] = item.label;
                    });

                    return map;
                }
            },

            methods: {
                createDefaultShop: function () {
                    return {
                        id: null,
                        title: '新推荐产品',
                        tips: '',
                        cpu: '',
                        ram: '',
                        rom: '',
                        data_rom: '',
                        internet: '',
                        defense: '',
                        money: '',
                        url: '/',
                        typeid: '',
                        isActivity: 2,
                        isRecommend: 0,
                        discount: ''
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
                        var cleanRow = Object.assign({}, row);

                        delete cleanRow.isEditor;
                        delete cleanRow.isNew;
                        delete cleanRow._original;
                        delete cleanRow._rowKey;

                        return cleanRow;
                    });
                },

                displayValue: function (value, unit) {
                    if (
                        value === undefined ||
                        value === null ||
                        String(value).trim() === ''
                    ) {
                        return '-';
                    }

                    return String(value) + unit;
                },

                formatMoney: function (value) {
                    if (
                        value === undefined ||
                        value === null ||
                        String(value).trim() === ''
                    ) {
                        return '-';
                    }

                    var numberValue = Number(value);

                    if (Number.isNaN(numberValue)) {
                        return String(value);
                    }

                    return numberValue.toFixed(2).replace(/\.00$/, '');
                },

                getCategoryName: function (row) {
                    var id = row && (
                        row.typeid !== undefined
                            ? row.typeid
                            : row.type_id
                    );

                    var fallback = row && (
                        row.type_title ||
                        row.type_name ||
                        row.category_title
                    );

                    return this.typeNameMap[String(id)] || fallback || '未分类';
                },

                onDragSort: async function (event) {
                    if (this.shopSortLocked) {
                        return;
                    }

                    var oldData =
                        event && Array.isArray(event.data)
                            ? event.data.slice()
                            : this.shopData.slice();

                    var newData =
                        event && Array.isArray(event.newData)
                            ? event.newData.slice()
                            : this.shopData.slice();

                    this.shopSortLocked = true;
                    this.shopLoading = true;
                    this.shopData = newData;

                    try {
                        var response = await updateSortOrderShopSort({
                            newData: this.cleanSortRows(newData),
                            oldData: this.cleanSortRows(oldData)
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '产品排序更新失败'
                                )
                            );
                        }

                        await this.getShopList(this.pages, this.pageSize, {
                            silent: true,
                            rebuildTable: true
                        });

                        this.$message.success('产品排序更新成功');
                    } catch (error) {
                        this.shopData = oldData;
                        this.shopTableKey += 1;

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '产品排序更新失败，请稍后重试'
                        );

                        try {
                            await this.getShopList(this.pages, this.pageSize, {
                                silent: true,
                                rebuildTable: true
                            });
                        } catch (refreshError) {
                            // 保留回滚后的本地数据。
                        }
                    } finally {
                        this.shopLoading = false;
                        this.shopSortLocked = false;
                    }
                },

                onDragSort2: async function (event) {
                    if (this.typeSortLocked) {
                        return;
                    }

                    var oldData =
                        event && Array.isArray(event.data)
                            ? event.data.slice()
                            : this.typeShopList.slice();

                    var newData =
                        event && Array.isArray(event.newData)
                            ? event.newData.slice()
                            : this.typeShopList.slice();

                    if (
                        oldData.some(function (row) { return !row.id; }) ||
                        newData.some(function (row) { return !row.id; })
                    ) {
                        this.$message.warning('请先保存新增分类，再调整排序');
                        this.typeTableKey += 1;
                        return;
                    }

                    this.typeSortLocked = true;
                    this.typeLoading = true;
                    this.typeShopList = newData;

                    try {
                        var response = await updateSortOrderShopTypeSoft({
                            newData: this.cleanSortRows(newData),
                            oldData: this.cleanSortRows(oldData)
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '分类排序更新失败'
                                )
                            );
                        }

                        await this.getShopTypeList(
                            this.typePages,
                            this.typePageSize,
                            {
                                silent: true,
                                rebuildTable: true
                            }
                        );

                        await this.selectTypes();

                        this.$message.success('分类排序更新成功');
                    } catch (error) {
                        this.typeShopList = oldData;
                        this.typeTableKey += 1;

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '分类排序更新失败，请稍后重试'
                        );

                        try {
                            await this.getShopTypeList(
                                this.typePages,
                                this.typePageSize,
                                {
                                    silent: true,
                                    rebuildTable: true
                                }
                            );
                        } catch (refreshError) {
                            // 保留回滚后的本地数据。
                        }
                    } finally {
                        this.typeLoading = false;
                        this.typeSortLocked = false;
                    }
                },

                beforeUpload: function (file) {
                    if (!file) {
                        return false;
                    }

                    if (!file.type || file.type.indexOf('image/') !== 0) {
                        this.$message.warning('请选择有效的图片文件');
                        return false;
                    }

                    if (file.size > 5 * 1024 * 1024) {
                        this.$message.warning('分类图标不能超过 5MB');
                        return false;
                    }

                    return true;
                },

                uploadSuccess: function (event, row) {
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
                        this.$message.error('上传成功，但接口未返回图片地址');
                        return;
                    }

                    row['img'] = url;
                    this.$message.success('分类图标上传成功');
                },

                uploadFail: function () {
                    this.$message.error('分类图标上传失败，请检查文件或登录状态');
                },

                getTypeRowKey: function (row) {
                    return row.id
                        ? 'id-' + row.id
                        : row._rowKey || 'new';
                },

                openTypeVisible: async function () {
                    this.typeVisible = true;

                    await this.getShopTypeList(
                        this.typePages,
                        this.typePageSize,
                        { rebuildTable: true }
                    );
                },

                closeTypeVisible: function () {
                    this.removeUnsavedTypeRows();
                },

                removeUnsavedTypeRows: function () {
                    this.typeShopList = this.typeShopList.filter(function (row) {
                        return Boolean(row.id);
                    });
                },

                getShopTypeList: async function (page, limit, options) {
                    var opts = options || {};
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 5;

                    if (!opts.silent) {
                        this.typeLoading = true;
                    }

                    try {
                        var response = await getShopType({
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
                                    '获取产品分类失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.typeShopList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id),
                                isEditor: false,
                                isNew: false
                            });
                        });

                        this.count = Number(responseData.count) || 0;
                        this.typePages = currentPage;
                        this.typePageSize = currentLimit;

                        if (opts.rebuildTable) {
                            this.typeTableKey += 1;
                        }
                    } catch (error) {
                        if (!opts.silent) {
                            this.typeShopList = [];
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取产品分类失败，请稍后重试'
                            );
                        } else {
                            throw error;
                        }
                    } finally {
                        if (!opts.silent) {
                            this.typeLoading = false;
                        }
                    }
                },

                updateShopType: async function (row) {
                    var title = String(row.title || '').trim();

                    if (!title) {
                        this.$message.warning('请输入分类名称');
                        return;
                    }

                    var rowKey = this.getTypeRowKey(row);

                    if (this.savingTypeRows[rowKey]) {
                        return;
                    }

                    this.savingTypeRows[rowKey] = true;
                    try {
                        var response = await addShopType({
                            id: row.id || null,
                            title: title,
                            img: row.img || ''
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存产品分类失败'
                                )
                            );
                        }

                        this.$message.success(
                            row.id ? '分类修改成功' : '分类添加成功'
                        );

                        await this.getShopTypeList(
                            this.typePages,
                            this.typePageSize,
                            { rebuildTable: true }
                        );

                        await this.selectTypes();
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存分类失败，请稍后重试'
                        );
                    } finally {
                        delete this.savingTypeRows[rowKey];
                    }
                },

                addNewRow: function () {
                    var hasUnsaved = this.typeShopList.some(function (row) {
                        return !row.id;
                    });

                    if (hasUnsaved) {
                        this.$message.warning('请先保存当前新增分类');
                        return;
                    }

                    this.typeRowSeed += 1;

                    this.typeShopList.unshift({
                        id: null,
                        _rowKey: 'new-' + this.typeRowSeed,
                        isEditor: true,
                        isNew: true,
                        title: '',
                        img: ''
                    });

                    this.typeTableKey += 1;
                },

                setIsEditorFalse: function (row) {
                    this.typeShopList.forEach(function (item) {
                        item.isEditor = false;
                        delete item._original;
                    });

                    row['_original'] = {
                        title: row.title,
                        img: row.img
                    };
                    row['isEditor'] = true;
                },

                cancelTypeEdit: function (row) {
                    if (!row.id) {
                        var index = this.typeShopList.indexOf(row);

                        if (index !== -1) {
                            this.typeShopList.splice(index, 1);
                        }

                        return;
                    }

                    if (row._original) {
                        row.title = row._original.title;
                        row.img = row._original.img;
                    }

                    row.isEditor = false;
                    delete row['_original'];
                },

                delShopTypes: async function (id) {
                    if (this.deletingTypeIds[id]) {
                        return;
                    }

                    this.deletingTypeIds[id] = true;
                    try {
                        var response = await delShopType({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除产品分类失败'
                                )
                            );
                        }

                        var targetPage = this.typePages;

                        if (
                            this.typeShopList.filter(function (row) {
                                return Boolean(row.id);
                            }).length === 1 &&
                            targetPage > 1
                        ) {
                            targetPage -= 1;
                        }

                        await this.getShopTypeList(
                            targetPage,
                            this.typePageSize,
                            { rebuildTable: true }
                        );

                        await this.selectTypes();

                        this.$message.success('分类删除成功');
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '删除分类失败，请稍后重试'
                        );
                    } finally {
                        delete this.deletingTypeIds[id];
                    }
                },

                selectTypes: async function () {
                    try {
                        var response = await getShopType({
                            page: 1,
                            limit: 200,
                            sort: 'desc'
                        });

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.selectType = list.map(function (item) {
                            return {
                                label: item.title,
                                value: Number(item.id)
                            };
                        });
                    } catch (error) {
                        this.selectType = [];
                    }
                },

                indexs: function () {
                    window.location.href = 'index.htm';
                },

                openVisible: function () {
                    this.editShop = this.createDefaultShop();
                    this.visible = true;
                },

                closeVisible: function () {
                    if (this.confirmLoading) {
                        return;
                    }

                    this.editShop = this.createDefaultShop();
                },

                validateShop: function () {
                    var title = String(this.editShop.title || '').trim();
                    var category = this.editShop.typeid;
                    var url = String(this.editShop.url || '').trim();

                    if (!title) {
                        this.$message.warning('请输入产品标题');
                        return false;
                    }

                    if (
                        category === undefined ||
                        category === null ||
                        String(category).trim() === ''
                    ) {
                        this.$message.warning('请选择所属分类');
                        return false;
                    }

                    if (url && /\s/.test(url)) {
                        this.$message.warning('跳转地址不能包含空格');
                        return false;
                    }

                    return true;
                },

                getShopList: async function (page, limit, options) {
                    var opts = options || {};
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 10;

                    if (!opts.silent) {
                        this.shopLoading = true;
                    }

                    try {
                        var response = await getShop({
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
                                    '获取推荐产品失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.shopData = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id),
                                isActivity: Number(item.isActivity),
                                isRecommend: Number(item.isRecommend)
                            });
                        });

                        this.pagination = Number(responseData.count) || 0;
                        this.pages = currentPage;
                        this.pageSize = currentLimit;

                        if (opts.rebuildTable) {
                            this.shopTableKey += 1;
                        }
                    } catch (error) {
                        if (!opts.silent) {
                            this.shopData = [];
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取推荐产品失败，请稍后重试'
                            );
                        } else {
                            throw error;
                        }
                    } finally {
                        if (!opts.silent) {
                            this.shopLoading = false;
                        }
                    }
                },

                refreshShopList: async function () {
                    await this.getShopList(this.pages, this.pageSize, {
                        rebuildTable: true
                    });

                    this.$message.success('列表已刷新');
                },

                addShops: async function () {
                    if (this.confirmLoading || !this.validateShop()) {
                        return;
                    }

                    this.confirmLoading = true;

                    try {
                        var payload = Object.assign({}, this.editShop, {
                            id: this.editShop.id || null,
                            title: String(this.editShop.title || '').trim(),
                            tips: String(this.editShop.tips || '').trim(),
                            url: String(this.editShop.url || '').trim(),
                            typeid: Number(this.editShop.typeid),
                            isActivity: Number(this.editShop.isActivity),
                            isRecommend: Number(this.editShop.isRecommend),
                            discount: String(this.editShop.discount || '').trim()
                        });

                        var response = await addShop(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存推荐产品失败'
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
                        this.editShop = this.createDefaultShop();

                        await this.getShopList(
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
                    if (this.editShopLoading) {
                        return;
                    }

                    this.editShopLoading = true;
                    this.visible = true;
                    this.editShop = this.createDefaultShop();

                    try {
                        var response = await detailsShop({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取产品详情失败'
                                )
                            );
                        }

                        var detail = this.getResponseData(response);

                        this.editShop = Object.assign(
                            this.createDefaultShop(),
                            detail,
                            {
                                id: Number(detail.id || id),
                                typeid:
                                    detail.typeid === undefined ||
                                    detail.typeid === null ||
                                    detail.typeid === ''
                                        ? ''
                                        : Number(detail.typeid),
                                isActivity:
                                    detail.isActivity === undefined ||
                                    detail.isActivity === null ||
                                    detail.isActivity === ''
                                        ? 2
                                        : Number(detail.isActivity),
                                isRecommend:
                                    detail.isRecommend === undefined ||
                                    detail.isRecommend === null ||
                                    detail.isRecommend === ''
                                        ? 0
                                        : Number(detail.isRecommend),
                                url: detail.url || '/'
                            }
                        );
                    } catch (error) {
                        this.visible = false;
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取产品详情失败，请稍后重试'
                        );
                    } finally {
                        this.editShopLoading = false;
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

                    this.getShopList(current, size, {
                        rebuildTable: true
                    });
                },

                typePage: function (event) {
                    var current =
                        event && event.current
                            ? Number(event.current)
                            : 1;

                    var size =
                        event && event.pageSize
                            ? Number(event.pageSize)
                            : this.typePageSize;

                    this.getShopTypeList(current, size, {
                        rebuildTable: true
                    });
                },

                delShops: async function (id) {
                    if (this.deletingShopIds[id]) {
                        return;
                    }

                    this.deletingShopIds[id] = true;
                    try {
                        var response = await delShop({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除推荐产品失败'
                                )
                            );
                        }

                        var targetPage = this.pages;

                        if (this.shopData.length === 1 && targetPage > 1) {
                            targetPage -= 1;
                        }

                        await this.getShopList(targetPage, this.pageSize, {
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
                        delete this.deletingShopIds[id];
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
                    this.getShopList(1, this.pageSize, {
                        rebuildTable: true
                    });
                    this.getShopTypeList(1, this.typePageSize, {
                        rebuildTable: true
                    });
                    this.selectTypes();
                }
            },

            created: function () {
                this.bootstrap();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountShopManager);
    } else {
        mountShopManager();
    }
})(window, document);
