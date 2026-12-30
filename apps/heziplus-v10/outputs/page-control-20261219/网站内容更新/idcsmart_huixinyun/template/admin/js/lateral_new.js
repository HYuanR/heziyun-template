(function (window, document) {
    'use strict';

    function mountLateralManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__lateralVueMounted) {
            return;
        }

        root.__lateralVueMounted = true;

        var columns = [
            // {
            //     colKey: 'drag',
            //     title: '排序',
            //     width: 72,
            //     cell: 'drag-col',
            //     align: 'center'
            // },
            {
                colKey: 'title',
                title: '标题',
                minWidth: 220,
                cell: 'title',
                ellipsis: true
            },
            {
                colKey: 'small_img',
                title: '缩略图',
                width: 110,
                cell: 'smallimg',
                align: 'center'
            },
            {
                colKey: 'switch',
                title: '交互方式',
                width: 130,
                cell: 'mode',
                align: 'center'
            },
            {
                colKey: 'url',
                title: '跳转地址',
                minWidth: 300,
                cell: 'url',
                ellipsis: true
            },
            {
                colKey: 'createTime',
                title: '添加时间',
                minWidth: 170,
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
            components: { HxConfig: window.HXConfig },
            data: function () {
                return {
                    lateralList: [],
                    columns: columns,

                    visible: false,
                    showSecondDialog: false,

                    tableLoading: false,
                    detailLoading: false,
                    detailRequest: 0,
                    confirmLoading: false,

                    pagination: 0,
                    pageSize: 5,
                    pages: 1,
                    tableKey: 0,

                    isDragging: false,
                    deletingIds: {},
                    brokenImages: {},

                    uploadUrl: '',
                    uploadHeaders: {
                        Authorization: 'Bearer ' + (
                            localStorage.getItem('backJwt') || ''
                        )
                    },

                    param: this.createDefaultParam(),
                    HeziDiy: this.createDefaultDiy()
                };
            },

            computed: {
                dialogTitle: function () {
                    return this.detailLoading || this.param.id
                        ? '编辑侧边浮窗'
                        : '添加侧边浮窗';
                },

                directCount: function () {
                    return this.lateralList.filter(function (item) {
                        return Number(item.switch) === 1;
                    }).length;
                },

                popupCount: function () {
                    return this.lateralList.filter(function (item) {
                        return Number(item.switch) === 0;
                    }).length;
                },

                diyRoot: function () {
                    if (
                        !Array.isArray(this.HeziDiy) ||
                        !this.HeziDiy[0]
                    ) {
                        this.HeziDiy = this.createDefaultDiy();
                    }

                    return this.HeziDiy[0];
                }
            },

            methods: {
                createDefaultParam: function () {
                    return {
                        id: null,
                        title: '',
                        small_img: '',
                        url: '',
                        img: '',
                        contact: '',
                        html: '',
                        switch: 1,
                        small_img_list: [],
                        img_list: []
                    };
                },

                createDefaultDiy: function () {
                    return [{
                        columns: [],
                        online_service: []
                    }];
                },

                createEmptyContact: function () {
                    return {
                        img_icon: '',
                        contact_number: '',
                        link: '',
                        is_new_page: 0
                    };
                },

                createEmptyService: function () {
                    return {
                        img_headPortrait: '',
                        customer_name: '',
                        online_time: '',
                        online_time_number: '',
                        rest_time: '',
                        link: '',
                        is_new_page: 0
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

                    var code = response.data.code;

                    if (code === undefined || code === null || code === '') {
                        return true;
                    }

                    code = Number(code);

                    if (code === 1001) {
                        return false;
                    }

                    return (
                        code === 0 ||
                        code === 200 ||
                        code === 1000 ||
                        response.data.data !== undefined
                    );
                },

                cleanSortRows: function (rows) {
                    return (Array.isArray(rows) ? rows : []).map(function (row) {
                        return {
                            id: Number(row.id),
                            title: row.title || '',
                            small_img: row.small_img || '',
                            url: row.url || '',
                            img: row.img || '',
                            contact: row.contact || '',
                            html: row.html || '',
                            switch: Number(row.switch) === 0 ? 0 : 1
                        };
                    });
                },

                normalizeDiyData: function (raw) {
                    var parsed = raw;

                    if (typeof raw === 'string') {
                        var content = raw.trim();

                        if (!content) {
                            return this.createDefaultDiy();
                        }

                        parsed = JSON.parse(content);
                    }

                    if (
                        parsed &&
                        !Array.isArray(parsed) &&
                        typeof parsed === 'object'
                    ) {
                        parsed = [parsed];
                    }

                    if (
                        !Array.isArray(parsed) ||
                        !parsed[0] ||
                        typeof parsed[0] !== 'object'
                    ) {
                        return this.createDefaultDiy();
                    }

                    var rootData = parsed[0];

                    return [{
                        columns: Array.isArray(rootData.columns)
                            ? rootData.columns.map(function (item) {
                                return Object.assign(
                                    {
                                        img_icon: '',
                                        contact_number: '',
                                        link: '',
                                        is_new_page: 0
                                    },
                                    item || {},
                                    {
                                        is_new_page:
                                            Number(item && item.is_new_page) === 1
                                                ? 1
                                                : 0
                                    }
                                );
                            })
                            : [],

                        online_service: Array.isArray(rootData.online_service)
                            ? rootData.online_service.map(function (item) {
                                return Object.assign(
                                    {
                                        img_headPortrait: '',
                                        customer_name: '',
                                        online_time: '',
                                        online_time_number: '',
                                        rest_time: '',
                                        link: '',
                                        is_new_page: 0
                                    },
                                    item || {},
                                    {
                                        is_new_page:
                                            Number(item && item.is_new_page) === 1
                                                ? 1
                                                : 0
                                    }
                                );
                            })
                            : []
                    }];
                },

                normalizeUploadList: function (url) {
                    if (!url) {
                        return [];
                    }

                    return [{
                        name: String(url).split('/').pop() || 'image',
                        url: url
                    }];
                },

                markImageBroken: function (id) {
                    this.brokenImages[id] = true;
                },

                onDragSort: async function (event) {
                    if (this.isDragging) {
                        return;
                    }

                    var oldData =
                        event && Array.isArray(event.data)
                            ? event.data.slice()
                            : this.lateralList.slice();

                    var newData =
                        event && Array.isArray(event.newData)
                            ? event.newData.slice()
                            : this.lateralList.slice();

                    this.isDragging = true;
                    this.tableLoading = true;
                    this.lateralList = newData;

                    try {
                        var response = await updateSortOrderLateralSoft({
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

                        await this.getLaterals(
                            this.pages,
                            this.pageSize,
                            {
                                silent: true,
                                rebuildTable: true
                            }
                        );

                        this.$message.success('排序更新成功');
                    } catch (error) {
                        this.lateralList = oldData;
                        this.tableKey += 1;

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '排序更新失败，请稍后重试'
                        );

                        try {
                            await this.getLaterals(
                                this.pages,
                                this.pageSize,
                                {
                                    silent: true,
                                    rebuildTable: true
                                }
                            );
                        } catch (refreshError) {
                            // 已回滚本地数据。
                        }
                    } finally {
                        this.tableLoading = false;
                        this.isDragging = false;
                    }
                },

                getLaterals: async function (page, limit, options) {
                    var opts = options || {};
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 5;

                    if (!opts.silent) {
                        this.tableLoading = true;
                    }

                    try {
                        var response = await getLateral({
                            limit: currentLimit,
                            page: currentPage,
                            sort: 'desc'
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取侧边浮窗列表失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : Array.isArray(responseData)
                                ? responseData
                                : [];

                        this.lateralList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id),
                                switch:
                                    Number(item.switch) === 0
                                        ? 0
                                        : 1
                            });
                        });

                        this.pagination = Number(responseData.count);
                        if (!Number.isFinite(this.pagination)) {
                            this.pagination = this.lateralList.length;
                        }

                        this.pages = currentPage;
                        this.pageSize = currentLimit;
                        this.brokenImages = {};

                        if (opts.rebuildTable) {
                            this.tableKey += 1;
                        }
                    } catch (error) {
                        if (!opts.silent) {
                            this.lateralList = [];
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取侧边浮窗列表失败，请稍后重试'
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
                        await this.getLaterals(
                            this.pages,
                            this.pageSize,
                            { rebuildTable: true }
                        );

                        this.$message.success('列表已刷新');
                    } catch (error) {
                        // getLaterals 已提示。
                    }
                },

                validateParam: function () {
                    var title = String(this.param.title || '').trim();
                    var url = String(this.param.url || '').trim();

                    if (!title) {
                        this.$message.warning('请输入浮窗标题');
                        return false;
                    }

                    if (!this.param.small_img) {
                        this.$message.warning('请上传浮窗缩略图');
                        return false;
                    }

                    if (Number(this.param.switch) === 1 && !url) {
                        this.$message.warning('直接跳转模式必须填写跳转地址');
                        return false;
                    }

                    if (url && /\s/.test(url)) {
                        this.$message.warning('跳转地址不能包含空格');
                        return false;
                    }

                    if (
                        Number(this.param.switch) === 0 &&
                        String(this.param.html || '').trim()
                    ) {
                        try {
                            JSON.parse(this.param.html);
                        } catch (error) {
                            this.$message.warning(
                                '自定义 JSON 格式不正确，请修正后再保存'
                            );
                            return false;
                        }
                    }

                    return true;
                },

                updateLaterals: async function () {
                    if (
                        this.confirmLoading ||
                        !this.validateParam()
                    ) {
                        return;
                    }

                    this.confirmLoading = true;

                    try {
                        var payload = Object.assign({}, this.param, {
                            title: String(this.param.title || '').trim(),
                            url: String(this.param.url || '').trim(),
                            switch:
                                Number(this.param.switch) === 0
                                    ? 0
                                    : 1
                        });

                        delete payload.small_img_list;
                        delete payload.img_list;

                        var response = await addLateral(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存侧边浮窗失败'
                                )
                            );
                        }

                        var targetPage = payload.id ? this.pages : 1;

                        this.visible = false;
                        this.param = this.createDefaultParam();
                        this.HeziDiy = this.createDefaultDiy();

                        await this.getLaterals(
                            targetPage,
                            this.pageSize,
                            { rebuildTable: true }
                        );

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                payload.id ? '修改成功' : '添加成功'
                            )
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

                detailsLaterals: async function (id) {
                    if (this.detailLoading && this.visible) {
                        return;
                    }

                    this.visible = true;
                    this.detailLoading = true;
                    this.param = this.createDefaultParam();
                    var request = ++this.detailRequest;

                    try {
                        var response = await detailsLateral({ id: id });
                        if (!this.visible || this.detailRequest !== request) return;

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取侧边浮窗详情失败'
                                )
                            );
                        }

                        var item = this.getResponseData(response);

                        this.param = Object.assign(
                            this.createDefaultParam(),
                            item,
                            {
                                id: Number(item.id || id),
                                switch:
                                    Number(item.switch) === 0
                                        ? 0
                                        : 1,
                                small_img_list:
                                    this.normalizeUploadList(item.small_img),
                                img_list:
                                    this.normalizeUploadList(item.img)
                            }
                        );

                        try {
                            this.HeziDiy = this.normalizeDiyData(
                                this.param.html
                            );
                        } catch (jsonError) {
                            this.HeziDiy = this.createDefaultDiy();
                            this.$message.warning(
                                '当前 DIY JSON 无法解析，已保留原始文本'
                            );
                        }
                    } catch (error) {
                        if (this.visible && this.detailRequest === request) {
                            this.visible = false;
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取详情失败，请稍后重试'
                            );
                        }
                    } finally {
                        if (this.detailRequest === request) this.detailLoading = false;
                    }
                },

                delLaterals: async function (id) {
                    if (this.deletingIds[id]) {
                        return;
                    }

                    this.deletingIds[id] = true;
                    try {
                        var response = await delLateral({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除侧边浮窗失败'
                                )
                            );
                        }

                        var targetPage = this.pages;

                        if (
                            this.lateralList.length === 1 &&
                            targetPage > 1
                        ) {
                            targetPage -= 1;
                        }

                        await this.getLaterals(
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

                extractUploadUrl: function (event) {
                    var response =
                        event &&
                        event.file &&
                        event.file.response
                            ? event.file.response
                            : event && event.response
                                ? event.response
                                : {};

                    var data =
                        response && response.data
                            ? response.data
                            : {};

                    return data.url || response.url || '';
                },

                uploadSuccess: function (event) {
                    var url = this.extractUploadUrl(event);

                    if (!url) {
                        this.$message.error(
                            '上传成功，但接口未返回缩略图地址'
                        );
                        return;
                    }

                    this.param.small_img = url;
                    this.param.small_img_list = this.normalizeUploadList(url);
                    this.$message.success('缩略图上传成功');
                },

                uploadLargeSuccess: function (event) {
                    var url = this.extractUploadUrl(event);

                    if (!url) {
                        this.$message.error(
                            '上传成功，但接口未返回大图地址'
                        );
                        return;
                    }

                    this.param.img = url;
                    this.param.img_list = this.normalizeUploadList(url);
                    this.$message.success('弹窗大图上传成功');
                },

                removeUpload: function (type) {
                    if (type === 'small') {
                        this.param.small_img = '';
                        this.param.small_img_list = [];
                    } else {
                        this.param.img = '';
                        this.param.img_list = [];
                    }
                },

                openVisible: function () {
                    this.detailRequest++;
                    this.detailLoading = false;
                    this.param = this.createDefaultParam();
                    this.HeziDiy = this.createDefaultDiy();
                    this.visible = true;
                },

                beforeDialog: function () {
                    if (this.confirmLoading) {
                        return;
                    }

                    this.param = this.createDefaultParam();
                    this.HeziDiy = this.createDefaultDiy();
                    this.showSecondDialog = false;
                },

                openDiyEditor: function () {
                    try {
                        this.HeziDiy = this.normalizeDiyData(
                            this.param.html
                        );
                        this.showSecondDialog = true;
                    } catch (error) {
                        this.$message.error(
                            '当前自定义 JSON 格式不正确，无法进入 DIY 编辑器'
                        );
                    }
                },

                addNewColumn: function (name) {
                    if (name === 'columns') {
                        this.diyRoot.columns.push(
                            this.createEmptyContact()
                        );
                    } else if (name === 'online_service') {
                        this.diyRoot.online_service.push(
                            this.createEmptyService()
                        );
                    }
                },

                deleteNewColumn: function (index, name) {
                    if (name === 'columns') {
                        this.diyRoot.columns.splice(index, 1);
                    } else if (name === 'online_service') {
                        this.diyRoot.online_service.splice(index, 1);
                    }
                },

                saveDIY: function () {
                    this.param.html = JSON.stringify(
                        this.HeziDiy,
                        null,
                        2
                    );

                    this.showSecondDialog = false;
                    this.$message.success(
                        'DIY 内容已应用，请返回主弹窗保存'
                    );
                },

                formatJson: function () {
                    var content = String(this.param.html || '').trim();

                    if (!content) {
                        this.$message.warning('当前没有可格式化的 JSON');
                        return;
                    }

                    try {
                        this.param.html = JSON.stringify(
                            JSON.parse(content),
                            null,
                            2
                        );

                        this.$message.success('JSON 格式化完成');
                    } catch (error) {
                        this.$message.error('JSON 格式不正确，无法格式化');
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

                    this.getLaterals(
                        current,
                        size,
                        { rebuildTable: true }
                    );
                },

                indexs: function () {
                    window.location.href = 'index.htm';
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
                }
            },

            created: function () {
                this.buildUploadUrl();
                this.getLaterals(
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
            mountLateralManager
        );
    } else {
        mountLateralManager();
    }
})(window, document);
