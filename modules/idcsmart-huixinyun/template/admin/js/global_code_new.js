(function (window, document) {
    'use strict';

    function mountGlobalCodeManager() {
        var root = document.getElementsByClassName('global_code')[0];

        if (!root || root.__globalCodeVueMounted) {
            return;
        }

        root.__globalCodeVueMounted = true;

        window.HuixinAdmin.mount(root, {
            data: function () {
                return {
                    activeTab: 'animation',

                    formData: this.createDefaultData(),
                    savedData: this.createDefaultData(),

                    loading: false,
                    saving: false
                };
            },

            computed: {
                animationChanged: function () {
                    return String(
                        this.formData.global_animation || ''
                    ) !== String(
                        this.savedData.global_animation || ''
                    );
                },

                statisticsChanged: function () {
                    return String(
                        this.formData.statistics_code || ''
                    ) !== String(
                        this.savedData.statistics_code || ''
                    );
                },

                hasAnyChanges: function () {
                    return (
                        this.animationChanged ||
                        this.statisticsChanged
                    );
                },

                animationStats: function () {
                    return this.getCodeStats(
                        this.formData.global_animation
                    );
                },

                statisticsStats: function () {
                    return this.getCodeStats(
                        this.formData.statistics_code
                    );
                }
            },

            methods: {
                createDefaultData: function () {
                    return {
                        global_animation: '',
                        statistics_code: ''
                    };
                },

                cloneData: function (data) {
                    return Object.assign(
                        this.createDefaultData(),
                        data || {}
                    );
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

                    if (
                        code === undefined ||
                        code === null ||
                        code === ''
                    ) {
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

                getCodeStats: function (value) {
                    var code = String(value || '');

                    return {
                        lines: code
                            ? code.split(/\r\n|\r|\n/).length
                            : 0,
                        characters: code.length
                    };
                },

                getGlobalCodes: async function () {
                    this.loading = true;

                    try {
                        var response = await getGlobalCode();

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取全局代码失败'
                                )
                            );
                        }

                        var responseData =
                            this.getResponseData(response);

                        this.formData =
                            this.cloneData(responseData);

                        this.savedData =
                            this.cloneData(responseData);
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取全局代码失败，请稍后重试'
                        );
                    } finally {
                        this.loading = false;
                    }
                },

                updateGlobalCodes: async function () {
                    if (
                        this.loading ||
                        this.saving ||
                        !this.hasAnyChanges
                    ) {
                        return;
                    }

                    this.saving = true;

                    try {
                        var payload =
                            this.cloneData(this.formData);

                        var response =
                            await updateGlobalCode(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存全局代码失败'
                                )
                            );
                        }

                        this.formData = this.cloneData(payload);
                        this.savedData = this.cloneData(payload);

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                '全局代码保存成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存全局代码失败，请稍后重试'
                        );
                    } finally {
                        this.saving = false;
                    }
                },

                restoreCurrentTab: function () {
                    if (this.activeTab === 'animation') {
                        this.formData.global_animation =
                            this.savedData.global_animation || '';
                    } else {
                        this.formData.statistics_code =
                            this.savedData.statistics_code || '';
                    }

                    this.$message.success('已恢复当前区域的已保存内容');
                },

                reloadData: function () {
                    if (this.hasAnyChanges) {
                        this.$message.warning(
                            '请先保存或撤销当前修改，再重新加载'
                        );
                        return;
                    }

                    this.getGlobalCodes();
                },

                changeTab: function (value) {
                    this.activeTab = value;
                },

                goIndex: function () {
                    window.location.href = 'index.htm';
                }
            },

            created: function () {
                this.getGlobalCodes();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountGlobalCodeManager
        );
    } else {
        mountGlobalCodeManager();
    }
})(window, document);
