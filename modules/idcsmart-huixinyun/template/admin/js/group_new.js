(function (window, document) {
    'use strict';
async function readThemePair() {
    const { data } = await window.indexSetTheme()
    const pair = data.data
    if (Number(data.status ?? data.code) !== 200 || !pair ||
        !['client_url','cart_url'].every(k => ['0','1'].includes(String(pair[k])))) {
        throw new Error('无法读取主题设置，请重试')
    }
    return { client_url:String(pair.client_url), cart_url:String(pair.cart_url) }
}
async function changeTheme(field, value) {
    const pair = await readThemePair()
    if (pair[field] === String(value)) return
    pair[field] = String(value)
    const { data } = await window.saveSetTheme(pair)
    if (Number(data.status ?? data.code) !== 200) throw new Error(data.msg || '主题保存失败，请重试')
}


    function mountGroupManager() {
        var root = document.getElementsByClassName('group')[0];

        if (!root || root.__groupVueMounted) {
            return;
        }

        root.__groupVueMounted = true;

        window.HuixinAdmin.mount(root, {
            components: { HxConfig: window.HXConfig },
            data: function () {
                return {
                    data: this.createDefaultGroup(),
                    otherNum: this.createDefaultOtherParams(),

                    loading: false,
                    saving: false,
                    activeTab: ({"authCommon":"4","authLogin":"4","authRegist":"4","authForget":"4","authOauth":"4","homeCard":"6","siteBrand":"8"})[new URLSearchParams(location.search).get('area')] || '1',

                    uploadUrl: '',
                    pluginName: 'idcsmart_huixinyun',
                    uploadHeaders: {
                        Authorization: 'Bearer ' + (
                            localStorage.getItem('backJwt') || ''
                        )
                    },

                    savedSnapshot: '',

                    setTheme: { cart_url: null }, savedCart: null
                };
            },

            computed: {
                activeTabLabel: function () {
                    var labels = {
                        '1': '基本信息',
                        '2': '联系方式',
                        '3': '备案信息',
                        '4': '登录注册',
                        '5': '版权信息',
                        '6': '底部卡片',
                        '8': '品牌素材'
                    };

                    return labels[this.activeTab] || '基本信息';
                },

                hasUnsavedChanges: function () {
                    if (!this.savedSnapshot) {
                        return false;
                    }

                    return (this.savedCart !== null && this.savedCart !== this.setTheme.cart_url) || this.createSnapshot() !== this.savedSnapshot;
                }
            },

            methods: {
                createDefaultGroup: function () {
                    return {
                        webname: '',
                        groupname: '',
                        map_param1: '',
                        map_param2: '',
                        map_param3: '',
                        map_param4: '',
                        is_client: 0,

                        qq: '',
                        phone: '',

                        icp: '',
                        police: '',
                        telecommunication: '',

                        login_tit: '',
                        login_tips: '',
                        login_urlname: '',
                        login_url: '',

                        copyright: '',

                        card_title: '',
                        card_tips: '',
                        card_btnname: '',
                        card_btnurl: '',
                        card_img: '',
                        card_align: 1,

                        logo1: '',
                        logo: '',
                        wx: ''
                    };
                },

                createDefaultOtherParams: function () {
                    return {
                        single: 0,
                        animation_status: 0
                    };
                },

                createSnapshot: function () {
                    return JSON.stringify({
                        data: this.data,
                        otherNum: this.otherNum
                    });
                },

                setSavedSnapshot: function () {
                    this.savedSnapshot = this.createSnapshot();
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

                normalizeGroupData: function (source) {
                    var data = Object.assign(
                        this.createDefaultGroup(),
                        source || {}
                    );

                    delete data.client_url; delete data.cart_url;
                    data.is_client = Number(data.is_client) || 0;
                    data.card_align = Number(data.card_align) || 1;

                    return data;
                },

                normalizeOtherParams: function (source) {
                    var data = Object.assign(
                        this.createDefaultOtherParams(),
                        source || {}
                    );

                    data.single = Number(data.single) === 1 ? 1 : 0;
                    data.animation_status =
                        Number(data.animation_status) === 1 ? 1 : 0;

                    return data;
                },

                handleTabChange: function (newValue) {
                    this.activeTab = String(newValue);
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
                            '上传成功，但接口未返回媒体地址'
                        );
                        return;
                    }

                    this.data.card_img = url;
                    this.$message.success('媒体文件上传成功');
                },

                uploadFail: function () {
                    this.$message.error(
                        '媒体文件上传失败，请检查文件格式或登录状态'
                    );
                },

                async getSetTheme() {
                    try {
                        const pair = await readThemePair()
                        this.savedCart = this.setTheme.cart_url = Number(pair.cart_url)
                    } catch (error) {
                        this.$message.error('读取购物车主题失败，请刷新后重试')
                    }
                },

                async saveSetThemes() {
                    const choice = this.setTheme.cart_url
                    if (this.savedCart === null || this.savedCart === choice) return
                    await changeTheme('cart_url', choice)
                    this.savedCart = choice
                },

                getGroupOtherParams: async function (options) {
                    var opts = options || {};

                    try {
                        var response = await getGroupOtherParam();

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取扩展配置失败'
                                )
                            );
                        }

                        this.otherNum = this.normalizeOtherParams(
                            this.getResponseData(response)
                        );
                    } catch (error) {
                        if (!opts.silent) {
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取扩展配置失败，请稍后重试'
                            );
                        }

                        throw error;
                    }
                },

                getGroups: async function (options) {
                    var opts = options || {};

                    try {
                        var response = await getGroup();

                        if (
                            response &&
                            response.data &&
                            Number(response.data.code) === 1001
                        ) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取站点配置失败'
                                )
                            );
                        }

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取站点配置失败'
                                )
                            );
                        }

                        this.data = this.normalizeGroupData(
                            this.getResponseData(response)
                        );
                    } catch (error) {
                        if (!opts.silent) {
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取站点配置失败，请稍后重试'
                            );
                        }

                        throw error;
                    }
                },

                loadSettings: async function (showSuccess) {
                    if (this.loading) {
                        return;
                    }

                    this.loading = true;

                    try {
                        await Promise.all([
                            this.getGroups({ silent: true }),
                            this.getGroupOtherParams({ silent: true })
                        ]);

                        this.setSavedSnapshot();

                        if (showSuccess) {
                            this.$message.success('配置已重新加载');
                        }
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '加载配置失败，请稍后重试'
                        );
                    } finally {
                        this.loading = false;
                    }
                },

                reloadSettings: function () {
                    this.loadSettings(true);
                },

                isIndex: function () {
                    window.location.href = 'index.htm';
                },

                validateSettings: function () {
                    var loginUrl = String(this.data.login_url || '').trim();
                    var cardUrl = String(this.data.card_btnurl || '').trim();

                    if (loginUrl && /\s/.test(loginUrl)) {
                        this.$message.warning('登录注册跳转地址不能包含空格');
                        this.activeTab = '4';
                        return false;
                    }

                    if (cardUrl && /\s/.test(cardUrl)) {
                        this.$message.warning('底部卡片按钮链接不能包含空格');
                        this.activeTab = '6';
                        return false;
                    }

                    return true;
                },

                updateGroups: async function () {
                    if (
                        this.saving ||
                        !this.validateSettings()
                    ) {
                        return;
                    }

                    this.saving = true;

                    try {
                        var groupResponse = await updateGroup(this.data);

                        if (!this.isSuccessResponse(groupResponse)) {
                            throw new Error(
                                this.getResponseMessage(
                                    groupResponse,
                                    '保存站点配置失败'
                                )
                            );
                        }

                        var otherResponse = await updateGroupOtherParam(
                            this.otherNum
                        );

                        if (!this.isSuccessResponse(otherResponse)) {
                            throw new Error(
                                this.getResponseMessage(
                                    otherResponse,
                                    '站点配置已保存，但扩展配置保存失败'
                                )
                            );
                        }

                        await this.saveSetThemes();
                        this.setSavedSnapshot();

                        this.$message.success(
                            this.getResponseMessage(
                                groupResponse,
                                '所有设置保存成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存设置失败，请稍后重试'
                        );
                    } finally {
                        this.saving = false;
                    }
                },

                uploadImg: function (file, type) {
                    if (!file) {
                        return false;
                    }

                    if (!file.type || file.type.indexOf('image/') !== 0) {
                        this.$message.error('请选择有效的图片文件');
                        return false;
                    }

                    if (file.size > 5 * 1024 * 1024) {
                        this.$message.error('图片大小不能超过 5MB');
                        return false;
                    }

                    var reader = new FileReader();
                    var vm = this;

                    reader.onload = function (loadEvent) {
                        var result =
                            loadEvent &&
                            loadEvent.target
                                ? loadEvent.target.result
                                : '';

                        if (type === 0) {
                            vm.data.logo1 = result;
                        } else if (type === 1) {
                            vm.data.logo = result;
                        } else if (type === 2) {
                            vm.data.wx = result;
                        }
                    };

                    reader.onerror = function () {
                        vm.$message.error('图片读取失败，请重新选择');
                    };

                    reader.readAsDataURL(file);
                    // Read locally, then submit the data URL with the existing save request.
                    return false;
                },

                removeImage: function (type) {
                    if (type === 0) {
                        this.data.logo1 = '';
                    } else if (type === 1) {
                        this.data.logo = '';
                    } else if (type === 2) {
                        this.data.wx = '';
                    }
                },

                isVideoUrl: function (url) {
                    var cleanUrl = String(url || '')
                        .split('?')[0]
                        .split('#')[0]
                        .toLowerCase();

                    return /\.(mp4|webm|ogg|mov|m4v|avi|mkv)$/.test(
                        cleanUrl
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

                bootstrap: function () {
                    this.buildUploadUrl();
                    this.loadSettings(false);
                }
            },

            created: function () {
                this.bootstrap();

                this.getSetTheme()
            },

            beforeUnmount: function () {
                // 当前页面不注册全局事件，不需要额外清理。
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountGroupManager
        );
    } else {
        mountGroupManager();
    }
})(window, document);
