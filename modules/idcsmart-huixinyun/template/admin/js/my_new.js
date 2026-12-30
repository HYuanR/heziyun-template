(function (window, document) {
    'use strict';

    function mountMySettings() {
        var root = document.getElementsByClassName('group')[0];

        if (!root || root.__myVueMounted) {
            return;
        }

        root.__myVueMounted = true;

        window.HuixinAdmin.mount(root, {
            data: function () {
                return {
                    formData: this.createDefaultData(),

                    loading: false,
                    saving: false,

                    savedSnapshot: '',
                    imageFiles: [],
                    imageBroken: false,

                    uploadUrl: '',
                    uploadHeaders: {
                        Authorization: 'Bearer ' + (
                            localStorage.getItem('backJwt') || ''
                        )
                    }
                };
            },

            computed: {
                hasUnsavedChanges: function () {
                    if (!this.savedSnapshot) {
                        return false;
                    }

                    return this.createSnapshot() !== this.savedSnapshot;
                }
            },

            methods: {
                createDefaultData: function () {
                    return {
                        introduce: '',
                        tips1: '',
                        tips2: '',
                        tips3: '',
                        commitment: '',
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

                createSnapshot: function () {
                    return JSON.stringify(this.formData);
                },

                setSavedSnapshot: function () {
                    this.savedSnapshot = this.createSnapshot();
                },

                normalizeUploadList: function (url) {
                    if (!url) {
                        return [];
                    }

                    return [{
                        name: String(url).split('/').pop() || 'qrcode',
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

                getGroups: async function () {
                    this.loading = true;

                    try {
                        var response = await getMy();

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取页面配置失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);

                        this.formData = Object.assign(
                            this.createDefaultData(),
                            responseData || {}
                        );

                        this.imageFiles =
                            this.normalizeUploadList(
                                this.formData.img
                            );

                        this.imageBroken = false;
                        this.setSavedSnapshot();
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取页面配置失败，请稍后重试'
                        );
                    } finally {
                        this.loading = false;
                    }
                },

                updateGroups: async function () {
                    if (
                        this.loading ||
                        this.saving ||
                        !this.hasUnsavedChanges
                    ) {
                        return;
                    }

                    this.saving = true;

                    try {
                        var payload = Object.assign({}, this.formData);

                        var response = await updateMy(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存页面配置失败'
                                )
                            );
                        }

                        this.setSavedSnapshot();

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                '页面配置保存成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存页面配置失败，请稍后重试'
                        );
                    } finally {
                        this.saving = false;
                    }
                },

                restoreSavedData: function () {
                    if (!this.savedSnapshot) {
                        return;
                    }

                    this.formData = Object.assign(
                        this.createDefaultData(),
                        JSON.parse(this.savedSnapshot)
                    );

                    this.imageFiles =
                        this.normalizeUploadList(
                            this.formData.img
                        );

                    this.imageBroken = false;
                    this.$message.success('已撤销未保存修改');
                },

                uploadSuccess: function (event) {
                    var url = this.extractUploadUrl(event);

                    if (!url) {
                        this.$message.error(
                            '上传成功，但接口没有返回图片地址'
                        );
                        return;
                    }

                    this.formData.img = url;
                    this.imageFiles = this.normalizeUploadList(url);
                    this.imageBroken = false;

                    this.$message.success('二维码图片上传成功');
                },

                removeImage: function () {
                    this.formData.img = '';
                    this.imageFiles = [];
                    this.imageBroken = false;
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

                isIndex: function () {
                    window.location.href = 'index.htm';
                }
            },

            created: function () {
                this.buildUploadUrl();
                this.getGroups();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountMySettings
        );
    } else {
        mountMySettings();
    }
})(window, document);
