(function (window, document) {
    'use strict';

    function mountCompanyManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__companyVueMounted) {
            return;
        }

        root.__companyVueMounted = true;

        window.HuixinAdmin.mount(root, {
            components: { HxConfig: window.HXConfig },
            data: function () {
                return {
                    activeTab: 1,

                    companyBase: this.createDefaultBase(),
                    savedBaseSnapshot: '',

                    timeData: [],
                    certData: [],

                    timeCount: 0,
                    certCount: 0,

                    timePages: 1,
                    timePageSize: 10,
                    certPages: 1,
                    certPageSize: 10,

                    baseLoading: false,
                    baseSaving: false,
                    timeLoading: false,
                    certLoading: false,
                    timeSubmitting: false,
                    certSubmitting: false,

                    timeVisible: false,
                    certVisible: false,

                    timeParam: this.createDefaultTime(),
                    certParam: this.createDefaultCert(),

                    deletingTimeIds: {},
                    deletingCertIds: {},
                    brokenCertImages: {},

                    baseImageFiles: [],
                    certImageFiles: [],
                    baseImageBroken: false,

                    uploadUrl: '',
                    uploadHeaders: {
                        Authorization: 'Bearer ' + (
                            localStorage.getItem('backJwt') || ''
                        )
                    },

                    loadedTabs: {
                        1: true,
                        2: false,
                        3: false
                    },

                    timeColumns: [
                        {
                            colKey: 'id',
                            title: '编号',
                            width: 90,
                            align: 'center'
                        },
                        {
                            colKey: 'date',
                            title: '所属日期',
                            width: 160
                        },
                        {
                            colKey: 'title',
                            title: '荣誉标题',
                            minWidth: 220,
                            cell: 'title',
                            ellipsis: true
                        },
                        {
                            colKey: 'tips',
                            title: '荣誉介绍',
                            minWidth: 320,
                            cell: 'tips',
                            ellipsis: true
                        },
                        {
                            colKey: 'op',
                            title: '操作',
                            width: 140,
                            cell: 'op',
                            align: 'center'
                        }
                    ],

                    certColumns: [
                        {
                            colKey: 'id',
                            title: '编号',
                            width: 90,
                            align: 'center'
                        },
                        {
                            colKey: 'title',
                            title: '荣誉标题',
                            minWidth: 220,
                            cell: 'title',
                            ellipsis: true
                        },
                        {
                            colKey: 'tips',
                            title: '荣誉介绍',
                            minWidth: 300,
                            cell: 'tips',
                            ellipsis: true
                        },
                        {
                            colKey: 'img',
                            title: '资质图片',
                            width: 130,
                            cell: 'image',
                            align: 'center'
                        },
                        {
                            colKey: 'op',
                            title: '操作',
                            width: 140,
                            cell: 'op',
                            align: 'center'
                        }
                    ]
                };
            },

            computed: {
                baseChanged: function () {
                    if (!this.savedBaseSnapshot) {
                        return false;
                    }

                    return this.createBaseSnapshot() !==
                        this.savedBaseSnapshot;
                },

                timeDialogTitle: function () {
                    return this.timeParam.id
                        ? '编辑发展历程'
                        : '添加发展历程';
                },

                certDialogTitle: function () {
                    return this.certParam.id
                        ? '编辑荣誉资质'
                        : '添加荣誉资质';
                }
            },

            methods: {
                createDefaultBase: function () {
                    return {
                        title: '',
                        tips: '',
                        param_tit1: '',
                        param_tips1: '',
                        param_tit2: '',
                        param_tips2: '',
                        param_tit3: '',
                        param_tips3: '',
                        param_tit4: '',
                        param_tips4: '',
                        img: ''
                    };
                },

                createDefaultTime: function () {
                    return {
                        id: null,
                        date: '',
                        title: '',
                        tips: ''
                    };
                },

                createDefaultCert: function () {
                    return {
                        id: null,
                        title: '',
                        tips: '',
                        img: ''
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

                normalizeUploadList: function (url) {
                    if (!url) {
                        return [];
                    }

                    return [{
                        name: String(url).split('/').pop() || 'image',
                        url: url
                    }];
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

                createBaseSnapshot: function () {
                    return JSON.stringify(this.companyBase);
                },

                setBaseSnapshot: function () {
                    this.savedBaseSnapshot = this.createBaseSnapshot();
                },

                getCompanyBases: async function () {
                    this.baseLoading = true;

                    try {
                        var response = await getCompanyBase();

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取公司基本信息失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);

                        this.companyBase = Object.assign(
                            this.createDefaultBase(),
                            responseData || {}
                        );

                        this.baseImageFiles =
                            this.normalizeUploadList(
                                this.companyBase.img
                            );

                        this.baseImageBroken = false;
                        this.setBaseSnapshot();
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取公司基本信息失败，请稍后重试'
                        );
                    } finally {
                        this.baseLoading = false;
                    }
                },

                updateCompanyBases: async function () {
                    if (
                        this.baseSaving ||
                        this.baseLoading ||
                        !this.baseChanged
                    ) {
                        return;
                    }

                    this.baseSaving = true;

                    try {
                        var response = await updateCompanyBase(
                            Object.assign({}, this.companyBase)
                        );

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存公司基本信息失败'
                                )
                            );
                        }

                        this.setBaseSnapshot();

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                '公司基本信息保存成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存失败，请稍后重试'
                        );
                    } finally {
                        this.baseSaving = false;
                    }
                },

                restoreCompanyBase: function () {
                    if (!this.savedBaseSnapshot) {
                        return;
                    }

                    this.companyBase = Object.assign(
                        this.createDefaultBase(),
                        JSON.parse(this.savedBaseSnapshot)
                    );

                    this.baseImageFiles =
                        this.normalizeUploadList(
                            this.companyBase.img
                        );

                    this.baseImageBroken = false;
                    this.$message.success('已撤销未保存修改');
                },

                getCompanyTimes: async function (page, limit) {
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 10;

                    this.timeLoading = true;

                    try {
                        var response = await getCompanyTime({
                            page: currentPage,
                            limit: currentLimit,
                            sort: 'desc'
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取发展历程失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.timeData = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id)
                            });
                        });

                        this.timeCount = Number(responseData.count);
                        if (!Number.isFinite(this.timeCount)) {
                            this.timeCount = this.timeData.length;
                        }

                        this.timePages = currentPage;
                        this.timePageSize = currentLimit;
                        this.loadedTabs[2] = true;
                    } catch (error) {
                        this.timeData = [];
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取发展历程失败，请稍后重试'
                        );
                    } finally {
                        this.timeLoading = false;
                    }
                },

                getCompanyCerts: async function (page, limit) {
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 10;

                    this.certLoading = true;

                    try {
                        var response = await getCompanyCert({
                            page: currentPage,
                            limit: currentLimit,
                            sort: 'desc'
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取荣誉资质失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.certData = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id)
                            });
                        });

                        this.certCount = Number(responseData.count);
                        if (!Number.isFinite(this.certCount)) {
                            this.certCount = this.certData.length;
                        }

                        this.certPages = currentPage;
                        this.certPageSize = currentLimit;
                        this.brokenCertImages = {};
                        this.loadedTabs[3] = true;
                    } catch (error) {
                        this.certData = [];
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取荣誉资质失败，请稍后重试'
                        );
                    } finally {
                        this.certLoading = false;
                    }
                },

                validateTimeForm: function () {
                    if (!String(this.timeParam.date || '').trim()) {
                        this.$message.warning('请输入所属日期');
                        return false;
                    }

                    if (!String(this.timeParam.title || '').trim()) {
                        this.$message.warning('请输入荣誉标题');
                        return false;
                    }

                    return true;
                },

                validateCertForm: function () {
                    if (!String(this.certParam.title || '').trim()) {
                        this.$message.warning('请输入荣誉资质标题');
                        return false;
                    }

                    if (!String(this.certParam.img || '').trim()) {
                        this.$message.warning('请上传荣誉资质图片');
                        return false;
                    }

                    return true;
                },

                addCompanyTimes: async function () {
                    if (
                        this.timeSubmitting ||
                        !this.validateTimeForm()
                    ) {
                        return;
                    }

                    this.timeSubmitting = true;

                    try {
                        var payload = {
                            id: this.timeParam.id || undefined,
                            date: String(this.timeParam.date || '').trim(),
                            title: String(this.timeParam.title || '').trim(),
                            tips: String(this.timeParam.tips || '').trim()
                        };

                        var response = await addCompanyTime(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存发展历程失败'
                                )
                            );
                        }

                        var targetPage = payload.id
                            ? this.timePages
                            : 1;

                        this.timeVisible = false;
                        this.timeParam = this.createDefaultTime();

                        await this.getCompanyTimes(
                            targetPage,
                            this.timePageSize
                        );

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                payload.id
                                    ? '发展历程修改成功'
                                    : '发展历程添加成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存发展历程失败，请稍后重试'
                        );
                    } finally {
                        this.timeSubmitting = false;
                    }
                },

                addCompanyCerts: async function () {
                    if (
                        this.certSubmitting ||
                        !this.validateCertForm()
                    ) {
                        return;
                    }

                    this.certSubmitting = true;

                    try {
                        var payload = {
                            id: this.certParam.id || undefined,
                            title: String(this.certParam.title || '').trim(),
                            tips: String(this.certParam.tips || '').trim(),
                            img: String(this.certParam.img || '').trim()
                        };

                        var response = await addCompanyCert(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存荣誉资质失败'
                                )
                            );
                        }

                        var targetPage = payload.id
                            ? this.certPages
                            : 1;

                        this.certVisible = false;
                        this.certParam = this.createDefaultCert();
                        this.certImageFiles = [];

                        await this.getCompanyCerts(
                            targetPage,
                            this.certPageSize
                        );

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                payload.id
                                    ? '荣誉资质修改成功'
                                    : '荣誉资质添加成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存荣誉资质失败，请稍后重试'
                        );
                    } finally {
                        this.certSubmitting = false;
                    }
                },

                delCompanyTimes: async function (id) {
                    if (this.deletingTimeIds[id]) {
                        return;
                    }

                    this.deletingTimeIds[id] = true;
                    try {
                        var response = await delCompanyTime({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除发展历程失败'
                                )
                            );
                        }

                        var targetPage = this.timePages;

                        if (
                            this.timeData.length === 1 &&
                            targetPage > 1
                        ) {
                            targetPage -= 1;
                        }

                        await this.getCompanyTimes(
                            targetPage,
                            this.timePageSize
                        );

                        this.$message.success('发展历程删除成功');
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '删除失败，请稍后重试'
                        );
                    } finally {
                        delete this.deletingTimeIds[id];
                    }
                },

                delCompanyCerts: async function (id) {
                    if (this.deletingCertIds[id]) {
                        return;
                    }

                    this.deletingCertIds[id] = true;
                    try {
                        var response = await delCompanyCert({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '删除荣誉资质失败'
                                )
                            );
                        }

                        var targetPage = this.certPages;

                        if (
                            this.certData.length === 1 &&
                            targetPage > 1
                        ) {
                            targetPage -= 1;
                        }

                        await this.getCompanyCerts(
                            targetPage,
                            this.certPageSize
                        );

                        this.$message.success('荣誉资质删除成功');
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '删除失败，请稍后重试'
                        );
                    } finally {
                        delete this.deletingCertIds[id];
                    }
                },

                openTimeDialog: function () {
                    this.timeParam = this.createDefaultTime();
                    this.timeVisible = true;
                },

                openCertDialog: function () {
                    this.certParam = this.createDefaultCert();
                    this.certImageFiles = [];
                    this.certVisible = true;
                },

                editorTimeParams: function (row) {
                    this.timeParam = Object.assign(
                        this.createDefaultTime(),
                        row || {}
                    );
                    this.timeVisible = true;
                },

                editorCertParams: function (row) {
                    this.certParam = Object.assign(
                        this.createDefaultCert(),
                        row || {}
                    );

                    this.certImageFiles =
                        this.normalizeUploadList(
                            this.certParam.img
                        );

                    this.certVisible = true;
                },

                closeTimePop: function () {
                    if (this.timeSubmitting) {
                        return;
                    }

                    this.timeParam = this.createDefaultTime();
                },

                closeCertPop: function () {
                    if (this.certSubmitting) {
                        return;
                    }

                    this.certParam = this.createDefaultCert();
                    this.certImageFiles = [];
                },

                page: function (event) {
                    var current =
                        event && event.current
                            ? Number(event.current)
                            : 1;

                    var size =
                        event && event.pageSize
                            ? Number(event.pageSize)
                            : this.timePageSize;

                    this.getCompanyTimes(current, size);
                },

                pageCert: function (event) {
                    var current =
                        event && event.current
                            ? Number(event.current)
                            : 1;

                    var size =
                        event && event.pageSize
                            ? Number(event.pageSize)
                            : this.certPageSize;

                    this.getCompanyCerts(current, size);
                },

                changeTabs: function (value) {
                    var tab = Number(value);
                    this.activeTab = tab;

                    if (tab === 2 && !this.loadedTabs[2]) {
                        this.getCompanyTimes(
                            this.timePages,
                            this.timePageSize
                        );
                    }

                    if (tab === 3 && !this.loadedTabs[3]) {
                        this.getCompanyCerts(
                            this.certPages,
                            this.certPageSize
                        );
                    }
                },

                refreshTimeList: function () {
                    this.getCompanyTimes(
                        this.timePages,
                        this.timePageSize
                    );
                },

                refreshCertList: function () {
                    this.getCompanyCerts(
                        this.certPages,
                        this.certPageSize
                    );
                },

                uploadSuccess: function (event) {
                    var url = this.extractUploadUrl(event);

                    if (!url) {
                        this.$message.error(
                            '上传成功，但接口没有返回图片地址'
                        );
                        return;
                    }

                    this.companyBase.img = url;
                    this.baseImageFiles = this.normalizeUploadList(url);
                    this.baseImageBroken = false;
                    this.$message.success('公司环境图片上传成功');
                },

                uploadSuccessCert: function (event) {
                    var url = this.extractUploadUrl(event);

                    if (!url) {
                        this.$message.error(
                            '上传成功，但接口没有返回图片地址'
                        );
                        return;
                    }

                    this.certParam.img = url;
                    this.certImageFiles = this.normalizeUploadList(url);
                    this.$message.success('荣誉资质图片上传成功');
                },

                removeBaseImage: function () {
                    this.companyBase.img = '';
                    this.baseImageFiles = [];
                    this.baseImageBroken = false;
                },

                removeCertImage: function () {
                    this.certParam.img = '';
                    this.certImageFiles = [];
                },

                markCertImageBroken: function (id) {
                    this.brokenCertImages[id] = true;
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

                goIndex: function () {
                    window.location.href = 'index.htm';
                }
            },

            created: function () {
                this.buildUploadUrl();
                this.getCompanyBases();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountCompanyManager
        );
    } else {
        mountCompanyManager();
    }
})(window, document);
