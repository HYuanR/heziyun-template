(function (window, document) {
    'use strict';

    function createMainParam() {
        return {
            id: null,
            file: '',
            title: '',
            keywords: '',
            description: '',
            tips: '',
            btn_name: '',
            btn_url: '',
            banner: '',
            region: '',
            recommend: 1,
            advantage: 1,
            functios: 1,
            scene: 1,
            compare: 1,
            sound: 1,
            myCustomer: 1,
            Introduction: 1
        };
    }

    function createAdvantageParam() {
        return {
            id: null,
            ico: '',
            title: '',
            content: '',
            main: ''
        };
    }

    function createSceneParam() {
        return {
            id: null,
            ico: '',
            title: '',
            content: '',
            main: ''
        };
    }

    function createFunctionBlockParam() {
        return {
            id: null,
            main: '',
            title: ''
        };
    }

    function createFunctionItemParam() {
        return {
            id: null,
            ico: '',
            title: '',
            content: '',
            main: ''
        };
    }

    function createCommentParam() {
        return {
            id: null,
            main: '',
            message: ''
        };
    }

    function createCompareParam() {
        return {
            id: null,
            main: '',
            item: '',
            other: '',
            my: ''
        };
    }

    function createProcessParam() {
        return {
            id: null,
            main: '',
            title: '',
            content: '',
            url: ''
        };
    }

    function createModuleState() {
        return {
            list: [],
            total: 0,
            page: 1,
            pageSize: 5,
            loading: false,
            loaded: false
        };
    }

    function mountIntroductionManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__introductionVueMounted) {
            return;
        }

        root.__introductionVueMounted = true;

        var apiRegistry = {
            main: {
                list: window.getIntroduction,
                save: window.addIntroduction,
                detail: window.detailsIntroduction,
                remove: window.delIntroduction,
                paramKey: 'mainParam',
                visibleKey: 'mainVisible',
                fileKey: 'mainFile',
                imageField: 'banner'
            },
            advantage: {
                list: window.getIntroductionAdvantage,
                save: window.addIntroductionAdvantage,
                detail: window.detailsIntroductionAdvantage,
                remove: window.delIntroductionAdvantage,
                paramKey: 'advantageParam',
                visibleKey: 'advantageVisible',
                fileKey: 'advantageFile',
                imageField: 'ico'
            },
            functionBlock: {
                list: window.getIntroductionFunctionBlock,
                save: window.addIntroductionFunctionBlock,
                detail: window.detailsIntroductionFunctionBlock,
                remove: window.delIntroductionFunctionBlock,
                paramKey: 'functionBlockParam',
                visibleKey: 'functionBlockVisible'
            },
            functionItem: {
                list: window.getIntroductionFunctionItem,
                save: window.addIntroductionFunctionItem,
                detail: window.detailsIntroductionFunctionItem,
                remove: window.delIntroductionFunctionItem,
                paramKey: 'functionItemParam',
                visibleKey: 'functionItemsVisible',
                fileKey: 'functionItemFile',
                imageField: 'ico'
            },
            scene: {
                list: window.getIntroductionScenes,
                save: window.addIntroductionScenes,
                detail: window.detailsIntroductionScenes,
                remove: window.delIntroductionScenes,
                paramKey: 'sceneParam',
                visibleKey: 'sceneVisible',
                fileKey: 'sceneFile',
                imageField: 'ico'
            },
            comment: {
                list: window.getIntroductionComment,
                save: window.addIntroductionComment,
                detail: window.detailsIntroductionComment,
                remove: window.delIntroductionComment,
                paramKey: 'commentParam',
                visibleKey: 'commentVisible'
            },
            compare: {
                list: window.getIntroductionCompare,
                save: window.addIntroductionCompare,
                detail: window.detailsIntroductionCompare,
                remove: window.delIntroductionCompare,
                paramKey: 'compareParam',
                visibleKey: 'compareVisible'
            },
            process: {
                list: window.getIntroductionProcess,
                save: window.addIntroductionProcess,
                detail: window.detailsIntroductionProcess,
                remove: window.delIntroductionProcess,
                paramKey: 'processParam',
                visibleKey: 'processVisible'
            }
        };

        var tableColumns = {
            main: [
                { colKey: 'id', title: '编号', width: 78, align: 'center' },
                { colKey: 'file', title: '页面地址', minWidth: 180, ellipsis: true },
                { colKey: 'title', title: '页面标题', minWidth: 220, ellipsis: true },
                { colKey: 'btn_name', title: '按钮名称', minWidth: 140, ellipsis: true },
                { colKey: 'banner', title: 'Banner', width: 120, cell: 'media', align: 'center' },
                { colKey: 'op', title: '操作', width: 140, cell: 'op', align: 'center' }
            ],
            advantage: [
                { colKey: 'id', title: '编号', width: 78, align: 'center' },
                { colKey: 'ico', title: '图标', width: 110, cell: 'media', align: 'center' },
                { colKey: 'main', title: '所属页面', minWidth: 150, ellipsis: true },
                { colKey: 'title', title: '推荐标题', minWidth: 200, ellipsis: true },
                { colKey: 'content', title: '推荐内容', minWidth: 280, ellipsis: true },
                { colKey: 'op', title: '操作', width: 140, cell: 'op', align: 'center' }
            ],
            functionBlock: [
                { colKey: 'id', title: '编号', width: 78, align: 'center' },
                { colKey: 'main', title: '所属页面', minWidth: 180, ellipsis: true },
                { colKey: 'title', title: '板块标题', minWidth: 360, ellipsis: true },
                { colKey: 'op', title: '操作', width: 140, cell: 'op', align: 'center' }
            ],
            functionItem: [
                { colKey: 'id', title: '编号', width: 78, align: 'center' },
                { colKey: 'ico', title: '图标', width: 110, cell: 'media', align: 'center' },
                { colKey: 'main', title: '所属板块', minWidth: 170, ellipsis: true },
                { colKey: 'title', title: '功能标题', minWidth: 200, ellipsis: true },
                { colKey: 'content', title: '功能内容', minWidth: 300, ellipsis: true },
                { colKey: 'op', title: '操作', width: 140, cell: 'op', align: 'center' }
            ],
            scene: [
                { colKey: 'id', title: '编号', width: 78, align: 'center' },
                { colKey: 'ico', title: '图标', width: 110, cell: 'media', align: 'center' },
                { colKey: 'main', title: '所属页面', minWidth: 160, ellipsis: true },
                { colKey: 'title', title: '场景标题', minWidth: 200, ellipsis: true },
                { colKey: 'content', title: '场景内容', minWidth: 300, ellipsis: true },
                { colKey: 'op', title: '操作', width: 140, cell: 'op', align: 'center' }
            ],
            comment: [
                { colKey: 'id', title: '编号', width: 78, align: 'center' },
                { colKey: 'main', title: '所属页面', minWidth: 180, ellipsis: true },
                { colKey: 'message', title: '客户评价', minWidth: 520, ellipsis: true },
                { colKey: 'op', title: '操作', width: 140, cell: 'op', align: 'center' }
            ],
            compare: [
                { colKey: 'id', title: '编号', width: 78, align: 'center' },
                { colKey: 'main', title: '所属页面', minWidth: 150, ellipsis: true },
                { colKey: 'item', title: '对比项目', minWidth: 160, ellipsis: true },
                { colKey: 'other', title: '其他优势', minWidth: 260, ellipsis: true },
                { colKey: 'my', title: '我们的优势', minWidth: 260, ellipsis: true },
                { colKey: 'op', title: '操作', width: 140, cell: 'op', align: 'center' }
            ],
            process: [
                { colKey: 'id', title: '编号', width: 78, align: 'center' },
                { colKey: 'main', title: '所属页面', minWidth: 160, ellipsis: true },
                { colKey: 'title', title: '入门标题', minWidth: 200, ellipsis: true },
                { colKey: 'content', title: '入门内容', minWidth: 300, ellipsis: true },
                { colKey: 'url', title: '跳转链接', minWidth: 260, cell: 'link', ellipsis: true },
                { colKey: 'op', title: '操作', width: 140, cell: 'op', align: 'center' }
            ]
        };

        window.HuixinAdmin.mount(root, {
            data: function () {
                return {
                    activeModule: 'main',
                    functionMode: 1,

                    modules: [
                        {
                            key: 'main',
                            name: '页面主体',
                            description: '主视觉与基础信息',
                            mark: '主',
                            tone: 'blue'
                        },
                        {
                            key: 'advantage',
                            name: '产品推荐',
                            description: '卖点与优势卡片',
                            mark: '荐',
                            tone: 'cyan'
                        },
                        {
                            key: 'function',
                            name: '产品功能',
                            description: '功能主体与子项',
                            mark: '功',
                            tone: 'purple'
                        },
                        {
                            key: 'scene',
                            name: '应用场景',
                            description: '行业与业务场景',
                            mark: '场',
                            tone: 'orange'
                        },
                        {
                            key: 'comment',
                            name: '客户之声',
                            description: '评价与案例反馈',
                            mark: '声',
                            tone: 'green'
                        },
                        {
                            key: 'compare',
                            name: '产品对比',
                            description: '差异与优势对比',
                            mark: '比',
                            tone: 'red'
                        },
                        {
                            key: 'process',
                            name: '快速入门',
                            description: '步骤与使用指引',
                            mark: '入',
                            tone: 'indigo'
                        },
                        {
                            key: 'other',
                            name: '其他板块',
                            description: '后续扩展预留',
                            mark: '其',
                            tone: 'gray'
                        }
                    ],

                    moduleStates: {
                        main: createModuleState(),
                        advantage: createModuleState(),
                        functionBlock: createModuleState(),
                        functionItem: createModuleState(),
                        scene: createModuleState(),
                        comment: createModuleState(),
                        compare: createModuleState(),
                        process: createModuleState()
                    },

                    tableColumns: tableColumns,

                    mainVisible: false,
                    advantageVisible: false,
                    functionBlockVisible: false,
                    functionItemsVisible: false,
                    sceneVisible: false,
                    commentVisible: false,
                    compareVisible: false,
                    processVisible: false,

                    dialogLoading: {
                        main: false,
                        advantage: false,
                        functionBlock: false,
                        functionItem: false,
                        scene: false,
                        comment: false,
                        compare: false,
                        process: false
                    },

                    submitLoading: {
                        main: false,
                        advantage: false,
                        functionBlock: false,
                        functionItem: false,
                        scene: false,
                        comment: false,
                        compare: false,
                        process: false
                    },

                    deletingIds: {},
                    brokenMedia: {},

                    mainParam: createMainParam(),
                    advantageParam: createAdvantageParam(),
                    functionBlockParam: createFunctionBlockParam(),
                    functionItemParam: createFunctionItemParam(),
                    sceneParam: createSceneParam(),
                    commentParam: createCommentParam(),
                    compareParam: createCompareParam(),
                    processParam: createProcessParam(),

                    mainFile: [],
                    advantageFile: [],
                    functionItemFile: [],
                    sceneFile: [],

                    uploadUrl: '',
                    uploadHeaders: {
                        Authorization: 'Bearer ' + (
                            localStorage.getItem('backJwt') || ''
                        )
                    },
                    sizeLimit: {
                        size: 500,
                        unit: 'MB'
                    },
                    abridgeName: [6, 6]
                };
            },

            computed: {
                currentListKey: function () {
                    if (this.activeModule === 'function') {
                        return Number(this.functionMode) === 2
                            ? 'functionItem'
                            : 'functionBlock';
                    }

                    return this.activeModule;
                },

                currentState: function () {
                    return this.moduleStates[this.currentListKey] || {
                        list: [],
                        total: 0,
                        page: 1,
                        pageSize: 5,
                        loading: false,
                        loaded: true
                    };
                },

                currentData: function () {
                    return this.currentState.list || [];
                },

                currentColumns: function () {
                    return this.tableColumns[this.currentListKey] || [];
                },

                currentModuleMeta: function () {
                    var active = this.activeModule;
                    return this.modules.find(function (item) {
                        return item.key === active;
                    }) || this.modules[0];
                },

                currentTitle: function () {
                    if (this.activeModule === 'function') {
                        return Number(this.functionMode) === 2
                            ? '产品功能子项'
                            : '产品功能主体';
                    }

                    return this.currentModuleMeta.name;
                },

                currentSubtitle: function () {
                    if (this.activeModule === 'function') {
                        return Number(this.functionMode) === 2
                            ? '维护功能板块下的具体功能、说明和图标。'
                            : '维护介绍页中的功能分组和板块标题。';
                    }

                    var descriptions = {
                        main: '维护介绍页主视觉、SEO 信息和行动按钮。',
                        advantage: '维护产品卖点、推荐理由和优势卡片。',
                        scene: '维护产品适用的行业和业务场景。',
                        comment: '维护客户评价、使用体验和案例反馈。',
                        compare: '维护产品与其他方案之间的差异对比。',
                        process: '维护新手步骤、使用指引和跳转入口。',
                        other: '该模块用于后续功能扩展。'
                    };

                    return descriptions[this.activeModule] || '';
                },

                currentActionText: function () {
                    var labels = {
                        main: '添加页面主体',
                        advantage: '添加产品推荐',
                        functionBlock: '添加功能主体',
                        functionItem: '添加功能子项',
                        scene: '添加应用场景',
                        comment: '添加客户之声',
                        compare: '添加产品对比',
                        process: '添加快速入门'
                    };

                    return labels[this.currentListKey] || '添加内容';
                }
            },

            methods: {
                getApiConfig: function (key) {
                    return apiRegistry[key] || null;
                },

                getDefaultParam: function (key) {
                    var factories = {
                        main: createMainParam,
                        advantage: createAdvantageParam,
                        functionBlock: createFunctionBlockParam,
                        functionItem: createFunctionItemParam,
                        scene: createSceneParam,
                        comment: createCommentParam,
                        compare: createCompareParam,
                        process: createProcessParam
                    };

                    return factories[key] ? factories[key]() : {};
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

                getModuleCount: function (key) {
                    if (key === 'other') {
                        return '待';
                    }

                    if (key === 'function') {
                        var blockState = this.moduleStates.functionBlock;
                        var itemState = this.moduleStates.functionItem;

                        if (blockState.loaded && itemState.loaded) {
                            return blockState.total + itemState.total;
                        }

                        if (blockState.loaded) {
                            return blockState.total + '+';
                        }

                        if (itemState.loaded) {
                            return itemState.total + '+';
                        }

                        return '—';
                    }

                    var state = this.moduleStates[key];
                    return state && state.loaded ? state.total : '—';
                },

                changeModule: function (key) {
                    this.activeModule = key;
                    this.ensureCurrentLoaded();
                },

                changeFunctionMode: function (value) {
                    this.functionMode = Number(value) === 2 ? 2 : 1;
                    this.ensureCurrentLoaded();
                },

                ensureCurrentLoaded: function () {
                    var vm = this;

                    this.$nextTick(function () {
                        var key = vm.currentListKey;
                        var state = vm.moduleStates[key];

                        if (state && !state.loaded && !state.loading) {
                            vm.loadList(key, 1, state.pageSize);
                        }
                    });
                },

                loadList: async function (key, page, limit, options) {
                    var config = this.getApiConfig(key);
                    var state = this.moduleStates[key];
                    var opts = options || {};
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 5;

                    if (!config || typeof config.list !== 'function') {
                        this.$message.error('未找到当前模块的列表接口');
                        return false;
                    }

                    state.loading = true;

                    try {
                        var response = await config.list({
                            page: currentPage,
                            limit: currentLimit,
                            sort: 'desc'
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取列表失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : Array.isArray(responseData)
                                ? responseData
                                : [];

                        state.list = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id)
                            });
                        });

                        state.total = Number(responseData.count);
                        if (!Number.isFinite(state.total)) {
                            state.total = state.list.length;
                        }

                        state.page = currentPage;
                        state.pageSize = currentLimit;
                        state.loaded = true;
                        this.brokenMedia = {};

                        return true;
                    } catch (error) {
                        if (!opts.silent) {
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取列表失败，请稍后重试'
                            );
                        }

                        return false;
                    } finally {
                        state.loading = false;
                    }
                },

                refreshCurrent: async function () {
                    if (this.activeModule === 'other') {
                        return;
                    }

                    var state = this.currentState;
                    var success = await this.loadList(
                        this.currentListKey,
                        state.page,
                        state.pageSize
                    );

                    if (success) {
                        this.$message.success('当前模块已刷新');
                    }
                },

                currentPageChange: function (event) {
                    var current = event && event.current
                        ? Number(event.current)
                        : 1;
                    var pageSize = event && event.pageSize
                        ? Number(event.pageSize)
                        : this.currentState.pageSize;

                    this.loadList(
                        this.currentListKey,
                        current,
                        pageSize
                    );
                },

                resetRecord: function (key) {
                    var config = this.getApiConfig(key);

                    if (!config) {
                        return;
                    }

                    this[config.paramKey] = this.getDefaultParam(key);

                    if (config.fileKey) {
                        this[config.fileKey] = [];
                    }
                },

                openCreate: function () {
                    var key = this.currentListKey;
                    var config = this.getApiConfig(key);

                    if (!config) {
                        return;
                    }

                    this.resetRecord(key);
                    this[config.visibleKey] = true;
                },

                openDetail: async function (id) {
                    var key = this.currentListKey;
                    var config = this.getApiConfig(key);

                    if (
                        !config ||
                        typeof config.detail !== 'function' ||
                        this.dialogLoading[key]
                    ) {
                        return;
                    }

                    this.resetRecord(key);
                    this[config.visibleKey] = true;
                    this.dialogLoading[key] = true;

                    try {
                        var response = await config.detail({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取详情失败'
                                )
                            );
                        }

                        var item = this.getResponseData(response);

                        this[config.paramKey] = Object.assign(
                            this.getDefaultParam(key),
                            item,
                            { id: Number(item.id || id) }
                        );

                        if (config.fileKey && config.imageField) {
                            this[config.fileKey] = this.createUploadList(
                                item[config.imageField]
                            );
                        }
                    } catch (error) {
                        this[config.visibleKey] = false;
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取详情失败，请稍后重试'
                        );
                    } finally {
                        this.dialogLoading[key] = false;
                    }
                },

                validateRecord: function (key) {
                    var param = this[this.getApiConfig(key).paramKey];
                    var requiredMap = {
                        main: [
                            ['file', '请输入页面地址'],
                            ['title', '请输入页面标题']
                        ],
                        advantage: [
                            ['main', '请输入所属页面'],
                            ['title', '请输入推荐标题']
                        ],
                        functionBlock: [
                            ['main', '请输入所属页面'],
                            ['title', '请输入板块标题']
                        ],
                        functionItem: [
                            ['main', '请输入所属板块'],
                            ['title', '请输入功能标题']
                        ],
                        scene: [
                            ['main', '请输入所属页面'],
                            ['title', '请输入场景标题']
                        ],
                        comment: [
                            ['main', '请输入所属页面'],
                            ['message', '请输入评论内容']
                        ],
                        compare: [
                            ['main', '请输入所属页面'],
                            ['item', '请输入对比项目']
                        ],
                        process: [
                            ['main', '请输入所属页面'],
                            ['title', '请输入入门标题']
                        ]
                    };

                    var rules = requiredMap[key] || [];

                    for (var index = 0; index < rules.length; index += 1) {
                        var field = rules[index][0];
                        var message = rules[index][1];

                        if (!String(param[field] || '').trim()) {
                            this.$message.warning(message);
                            return false;
                        }
                    }

                    var urls = [];

                    if (key === 'main' && param.btn_url) {
                        urls.push(param.btn_url);
                    }

                    if (key === 'process' && param.url) {
                        urls.push(param.url);
                    }

                    if (urls.some(function (url) { return /\s/.test(url); })) {
                        this.$message.warning('跳转地址不能包含空格');
                        return false;
                    }

                    return true;
                },

                saveRecord: async function (key) {
                    var config = this.getApiConfig(key);

                    if (
                        !config ||
                        typeof config.save !== 'function' ||
                        this.submitLoading[key] ||
                        !this.validateRecord(key)
                    ) {
                        return;
                    }

                    var param = this[config.paramKey];
                    var isEdit = Boolean(param.id);
                    var state = this.moduleStates[key];

                    this.submitLoading[key] = true;

                    try {
                        var payload = Object.assign({}, param);
                        var response = await config.save(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存失败'
                                )
                            );
                        }

                        this[config.visibleKey] = false;
                        this.resetRecord(key);

                        await this.loadList(
                            key,
                            isEdit ? state.page : 1,
                            state.pageSize,
                            { silent: true }
                        );

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                isEdit ? '修改成功' : '添加成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存失败，请稍后重试'
                        );
                    } finally {
                        this.submitLoading[key] = false;
                    }
                },

                deleteRecord: async function (id) {
                    var key = this.currentListKey;
                    var config = this.getApiConfig(key);
                    var state = this.moduleStates[key];
                    var deleteKey = key + '-' + id;

                    if (
                        !config ||
                        typeof config.remove !== 'function' ||
                        this.deletingIds[deleteKey]
                    ) {
                        return;
                    }

                    this.deletingIds[deleteKey] = true;
                    try {
                        var response = await config.remove({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除失败'
                                )
                            );
                        }

                        var targetPage = state.page;

                        if (state.list.length === 1 && targetPage > 1) {
                            targetPage -= 1;
                        }

                        await this.loadList(
                            key,
                            targetPage,
                            state.pageSize,
                            { silent: true }
                        );

                        this.$message.success('删除成功');
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '删除失败，请稍后重试'
                        );
                    } finally {
                        delete this.deletingIds[deleteKey];
                    }
                },

                isDeleting: function (id) {
                    return Boolean(
                        this.deletingIds[this.currentListKey + '-' + id]
                    );
                },

                closeDialog: function (key) {
                    if (this.submitLoading[key]) {
                        return;
                    }

                    this.resetRecord(key);
                },

                createUploadList: function (url) {
                    if (!url) {
                        return [];
                    }

                    return [{
                        name: String(url).split('/').pop() || 'image',
                        url: url
                    }];
                },

                extractUploadUrl: function (event) {
                    var response = event && event.file && event.file.response
                        ? event.file.response
                        : event && event.response
                            ? event.response
                            : {};
                    var data = response && response.data
                        ? response.data
                        : {};

                    return data.url || response.url || '';
                },

                handleUploadSuccess: function (key, event) {
                    var config = this.getApiConfig(key);
                    var url = this.extractUploadUrl(event);

                    if (!config || !url) {
                        this.$message.error('上传成功，但接口未返回图片地址');
                        return;
                    }

                    this[config.paramKey][config.imageField] = url;
                    this[config.fileKey] = this.createUploadList(url);
                    this.$message.success('图片上传成功');
                },

                removeUpload: function (key) {
                    var config = this.getApiConfig(key);

                    if (!config || !config.imageField) {
                        return;
                    }

                    this[config.paramKey][config.imageField] = '';
                    this[config.fileKey] = [];
                },

                handleFail: function (event) {
                    var file = event && event.file ? event.file : {};
                    this.$message.error(
                        '文件 ' + (file.name || '') + ' 上传失败'
                    );
                },

                getMediaUrl: function (row) {
                    var config = this.getApiConfig(this.currentListKey);

                    if (!config || !config.imageField) {
                        return '';
                    }

                    return row[config.imageField] || '';
                },

                getRowTitle: function (row) {
                    return row.title || row.file || '图片';
                },

                getMediaKey: function (id) {
                    return this.currentListKey + '-' + id;
                },

                markMediaBroken: function (id) {
                    this.brokenMedia[this.getMediaKey(id)] = true;
                },

                isMediaBroken: function (id) {
                    return Boolean(
                        this.brokenMedia[this.getMediaKey(id)]
                    );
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

                goPluginHome: function () {
                    window.location.href = 'index.htm';
                }
            },

            created: function () {
                this.buildUploadUrl();
                this.loadList('main', 1, 5);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountIntroductionManager
        );
    } else {
        mountIntroductionManager();
    }
})(window, document);
