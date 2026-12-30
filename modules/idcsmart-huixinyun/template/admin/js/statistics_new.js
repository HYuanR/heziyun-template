(function (window, document) {
    'use strict';

    var chartScriptPromise;

    function loadChartScript() {
        if (window.echarts) {
            return Promise.resolve();
        }

        if (!chartScriptPromise) {
            var script = document.createElement('script');
            script.src = '/plugins/addon/idcsmart_huixinyun/template/admin/js/echarts.min_new.js';

            chartScriptPromise = new Promise(function (resolve, reject) {
                function fail() {
                    reject(new Error('ECharts 未正确加载'));
                }

                script.onload = function () {
                    if (window.echarts) {
                        resolve();
                    } else {
                        fail();
                    }
                };
                script.onerror = fail;
                document.head.appendChild(script);
            }).catch(function (error) {
                script.remove();
                chartScriptPromise = null;
                throw error;
            });
        }

        return chartScriptPromise;
    }

    function mountStatisticsManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__statisticsVueMounted) {
            return;
        }

        root.__statisticsVueMounted = true;

        var columns = [
            {
                colKey: 'id',
                title: '编号',
                width: 82,
                cell: 'id',
                align: 'center'
            },
            {
                colKey: 'page',
                title: '访问页面',
                minWidth: 190,
                cell: 'page'
            },
            {
                colKey: 'ip',
                title: '请求 IP',
                width: 145,
                ellipsis: true
            },
            {
                colKey: 'address',
                title: '访问地区',
                minWidth: 230,
                cell: 'address'
            },
            {
                colKey: 'user',
                title: '访问用户',
                width: 125,
                cell: 'user',
                align: 'center'
            },
            {
                colKey: 'client',
                title: '终端环境',
                minWidth: 190,
                cell: 'client'
            },
            {
                colKey: 'create_time',
                title: '访问时间',
                width: 180,
                cell: 'time'
            },
            {
                colKey: 'op',
                title: '操作',
                width: 105,
                cell: 'op',
                align: 'center'
            }
        ];

        window.HuixinAdmin.mount(root, {
            data: function () {
                return {
                    columns: columns,

                    currentPage: 1,
                    visitFilter: '',
                    pageSize: 10,
                    visitList: [],
                    count: 0,

                    loading: false,

                    settingsVisible: false,
                    settingsLoading: false,
                    settingsSaving: false,
                    statisticsSet: this.createDefaultSettings(),
                    settingsDraft: this.createDefaultSettings(),

                    quota: null,
                    quotaLoading: false,

                    uaVisible: false,
                    analyzingUa: '',
                    uaDetail: {},
                    uaDetailList: [],
                    uaColumns: [
                        {
                            colKey: 'label',
                            title: '字段',
                            width: 190
                        },
                        {
                            colKey: 'value',
                            title: '识别结果'
                        }
                    ],

                    mapVisible: false,
                    mapRendering: false,
                    provinceIpCount: {},
                    chinaMapPromise: null,
                    chinaMapNameSet: {},
                    mapResizeHandler: null,

                    flagErrors: {},
                    routePrefix: ''
                };
            },

            computed: {
                filteredVisits: function () {
                    const q = this.visitFilter.trim().toLowerCase();
                    if (!q) return this.visitList;
                    return this.visitList.filter(x => [x.page, x.page_name, x.browser, x.system].join(' ').toLowerCase().includes(q));
                },
                currentPageCount: function () {
                    return this.visitList.length;
                },

                currentPageUserCount: function () {
                    return this.visitList.filter(function (item) {
                        return (
                            item.user !== undefined &&
                            item.user !== null &&
                            Number(item.user) !== 0
                        );
                    }).length;
                },

                provinceCount: function () {
                    return Object.keys(
                        this.provinceIpCount || {}
                    ).filter(function (key) {
                        return Number(
                            this.provinceIpCount[key] || 0
                        ) > 0;
                    }, this).length;
                },

                statisticsEnabled: function () {
                    return Number(this.statisticsSet.status) === 1;
                },

                storageLabel: function () {
                    return Number(
                        this.statisticsSet.storage_set
                    ) === 1
                        ? '数据库存储'
                        : '缓存存储';
                },

                provinceRankList: function () {
                    return this.getProvinceMapData()
                        .slice()
                        .sort(function (a, b) {
                            return Number(b.value) - Number(a.value);
                        });
                },

                provinceVisitTotal: function () {
                    return this.provinceRankList.reduce(
                        function (total, item) {
                            return total + Number(item.value || 0);
                        },
                        0
                    );
                }
            },

            methods: {
                createDefaultSettings: function () {
                    return {
                        status: 0,
                        storage_set: 0,
                        single_ip_num: '',
                        cache_retain_num: ''
                    };
                },

                cloneSettings: function (data) {
                    return Object.assign(
                        this.createDefaultSettings(),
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

                normalizeVisitRow: function (item, index) {
                    var row = Object.assign({}, item || {});

                    row._rowKey = row.id
                        ? 'id-' + row.id
                        : [
                            row.page || 'page',
                            row.ip || 'ip',
                            row.create_time || 'time',
                            index
                        ].join('-');

                    return row;
                },

                getStatisticsListData: async function () {
                    this.loading = true;

                    try {
                        var response = await getStatisticsList({
                            page: this.currentPage,
                            limit: this.pageSize,
                            sort: 'desc'
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取访问记录失败'
                                )
                            );
                        }

                        var responseData =
                            this.getResponseData(response);

                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.visitList = list.map(
                            this.normalizeVisitRow
                        );

                        this.count = Number(responseData.count);
                        if (!Number.isFinite(this.count)) {
                            this.count = this.visitList.length;
                        }

                        this.provinceIpCount =
                            responseData.province_ip_count || {};

                        this.flagErrors = {};

                        if (this.mapVisible) {
                            this.renderProvinceMap();
                        }

                        return true;
                    } catch (error) {
                        this.visitList = [];

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取访问记录失败，请稍后重试'
                        );

                        return false;
                    } finally {
                        this.loading = false;
                    }
                },

                getStatisticsSettings: async function (silent) {
                    if (!silent) {
                        this.settingsLoading = true;
                    }

                    try {
                        var response = await getStatisticsSet();

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取访问统计设置失败'
                                )
                            );
                        }

                        var responseData =
                            this.getResponseData(response);

                        this.statisticsSet =
                            this.cloneSettings(responseData);

                        this.settingsDraft =
                            this.cloneSettings(responseData);

                        return true;
                    } catch (error) {
                        if (!silent) {
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取访问统计设置失败'
                            );
                        }

                        return false;
                    } finally {
                        if (!silent) {
                            this.settingsLoading = false;
                        }
                    }
                },

                validateSettings: function () {
                    var singleIp = Number(
                        String(
                            this.settingsDraft.single_ip_num
                        ).trim()
                    );

                    var cacheRetain = Number(
                        String(
                            this.settingsDraft.cache_retain_num
                        ).trim()
                    );

                    if (
                        !Number.isInteger(singleIp) ||
                        singleIp < 1
                    ) {
                        this.$message.warning(
                            '相同 IP 存储数量必须是大于 0 的整数'
                        );
                        return false;
                    }

                    if (
                        !Number.isInteger(cacheRetain) ||
                        cacheRetain < 1
                    ) {
                        this.$message.warning(
                            '缓存保留条数必须是大于 0 的整数'
                        );
                        return false;
                    }

                    if (
                        Number(this.settingsDraft.storage_set) === 0 &&
                        cacheRetain > 5000
                    ) {
                        this.$message.warning(
                            '缓存保留条数建议控制在 5000 条以内'
                        );
                    }

                    return true;
                },

                updateStatisticsSettings: async function () {
                    if (
                        this.settingsSaving ||
                        !this.validateSettings()
                    ) {
                        return;
                    }

                    this.settingsSaving = true;

                    try {
                        var payload =
                            this.cloneSettings(this.settingsDraft);

                        payload.status =
                            Number(payload.status) === 1 ? 1 : 0;

                        payload.storage_set =
                            Number(payload.storage_set) === 1 ? 1 : 0;

                        payload.single_ip_num =
                            Number(payload.single_ip_num);

                        payload.cache_retain_num =
                            Number(payload.cache_retain_num);

                        var response =
                            await updateStatisticsSet(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存访问统计设置失败'
                                )
                            );
                        }

                        this.statisticsSet =
                            this.cloneSettings(payload);

                        this.settingsDraft =
                            this.cloneSettings(payload);

                        this.settingsVisible = false;

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                '访问统计设置保存成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存访问统计设置失败，请稍后重试'
                        );
                    } finally {
                        this.settingsSaving = false;
                    }
                },

                openSettings: async function () {
                    this.settingsVisible = true;
                    this.settingsDraft =
                        this.cloneSettings(this.statisticsSet);

                    await this.getStatisticsSettings(false);
                },

                closeSettings: function () {
                    if (this.settingsSaving) {
                        return;
                    }

                    this.settingsDraft =
                        this.cloneSettings(this.statisticsSet);
                },

                getQuotas: async function () {
                    if (this.quotaLoading) {
                        return;
                    }

                    this.quotaLoading = true;

                    try {
                        var response = await getQuota();

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取 IP 库额度失败'
                                )
                            );
                        }

                        var responseData =
                            this.getResponseData(response);

                        this.quota =
                            responseData.quota !== undefined
                                ? Number(responseData.quota)
                                : null;

                        this.$message.success('额度获取成功');
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取额度失败，请稍后重试'
                        );
                    } finally {
                        this.quotaLoading = false;
                    }
                },

                analyzeUa: async function (ua) {
                    if (!ua || this.analyzingUa) {
                        return;
                    }

                    this.analyzingUa = ua;

                    try {
                        var response = await uaAnalysis({ ua: ua });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    'UA 分析失败'
                                )
                            );
                        }

                        var responseData =
                            this.getResponseData(response);

                        this.uaDetail = responseData || {};
                        this.uaDetailList =
                            this.formatUaDetail(responseData || {});
                        this.uaVisible = true;
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : 'UA 分析失败，请稍后重试'
                        );
                    } finally {
                        this.analyzingUa = '';
                    }
                },

                formatUaDetail: function (data) {
                    var fieldMap = {
                        ua: '原始 UA',
                        browser_name: '浏览器',
                        browser_version: '浏览器版本',
                        engine_name: '浏览器内核',
                        os_name: '操作系统',
                        os_version: '系统版本',
                        device_brand: '设备品牌',
                        device_model: '设备型号',
                        device_type: '设备类型',
                        camouflage: '是否伪装 UA',
                        cached: '是否缓存',
                        'browser.type': '浏览器类型',
                        'browser.family': '浏览器家族',
                        'browser.channel': '浏览器渠道',
                        'browser.mode': '浏览器模式',
                        'browser.stock': '是否系统自带浏览器',
                        'browser.hidden': '浏览器是否隐藏',
                        'engine.name': '内核名称',
                        'engine.alias': '内核别名',
                        'engine.version': '内核版本',
                        'os.name': '系统名称',
                        'os.alias': '系统别名',
                        'os.family': '系统家族',
                        'os.edition': '系统版本类型',
                        'os.hidden': '系统是否隐藏',
                        'device.manufacturer': '设备厂商',
                        'device.model': '设备模型',
                        'device.series': '设备系列',
                        'device.carrier': '运营商',
                        'device.identifier': '设备标识',
                        'device.flag': '设备标记',
                        'device.type': '设备类型',
                        'device.subtype': '设备子类型',
                        'device.identified': '是否识别设备',
                        'device.generic': '是否通用设备',
                        'device.hidden': '设备是否隐藏'
                    };

                    var result = [];
                    var self = this;

                    Object.keys(fieldMap).forEach(function (key) {
                        result.push({
                            key: key,
                            label: fieldMap[key],
                            value: self.formatUaValue(
                                self.getDeepValue(data, key)
                            )
                        });
                    });

                    return result;
                },

                formatUaValue: function (value) {
                    var self = this;

                    if (
                        value === undefined ||
                        value === null ||
                        value === '' ||
                        (
                            Array.isArray(value) &&
                            value.length === 0
                        )
                    ) {
                        return '--';
                    }

                    if (value === true) {
                        return '是';
                    }

                    if (value === false) {
                        return '否';
                    }

                    if (Array.isArray(value)) {
                        var arrayValues = value.map(function (item) {
                            return self.formatUaValue(item);
                        }).filter(function (item) {
                            return item !== '--';
                        });

                        return arrayValues.length
                            ? arrayValues.join(', ')
                            : '--';
                    }

                    if (typeof value === 'object') {
                        var fields = [
                            'name',
                            'alias',
                            'value',
                            'family',
                            'type',
                            'version',
                            'manufacturer',
                            'model'
                        ];

                        for (var i = 0; i < fields.length; i += 1) {
                            var field = fields[i];

                            if (
                                value[field] !== undefined &&
                                value[field] !== null &&
                                value[field] !== ''
                            ) {
                                return this.formatUaValue(
                                    value[field]
                                );
                            }
                        }

                        var objectValues =
                            Object.keys(value).map(function (key) {
                                return self.formatUaValue(value[key]);
                            }).filter(function (item) {
                                return item !== '--';
                            });

                        return objectValues.length
                            ? objectValues.join(' / ')
                            : '--';
                    }

                    return String(value);
                },

                getDeepValue: function (object, path) {
                    return path.split('.').reduce(
                        function (result, key) {
                            if (
                                result &&
                                result[key] !== undefined
                            ) {
                                return result[key];
                            }

                            return undefined;
                        },
                        object
                    );
                },

                changePage: function (event) {
                    this.currentPage =
                        event && event.current
                            ? Number(event.current)
                            : 1;

                    this.pageSize =
                        event && event.pageSize
                            ? Number(event.pageSize)
                            : this.pageSize;

                    this.getStatisticsListData();
                },

                refreshList: async function () {
                    var success =
                        await this.getStatisticsListData();

                    if (success) {
                        this.$message.success('访问统计数据已刷新');
                    }
                },

                hasUser: function (user) {
                    return (
                        user !== undefined &&
                        user !== null &&
                        Number(user) !== 0
                    );
                },

                userUrls: function (user) {
                    var url =
                        window.location.origin +
                        this.routePrefix +
                        '/client_detail.htm?id=' +
                        encodeURIComponent(user);

                    window.open(
                        url,
                        '_blank',
                        'noopener,noreferrer'
                    );
                },

                getCountryFlag: function (iso) {
                    var code = String(iso || '')
                        .trim()
                        .toUpperCase()
                        .replace(/[^A-Z0-9_-]/g, '');

                    return code 
                        ? '/upload/common/country/' + code + '.png'
                        : '';
                },

                getIsoText: function (iso) {
                    var text = String(iso || '--').toUpperCase();
                    return text || '--';
                },

                markFlagError: function (rowKey) {
                    this.flagErrors[rowKey] = true;
                },

                formatNumber: function (value) {
                    var number = Number(value || 0);

                    if (!Number.isFinite(number)) {
                        return '0';
                    }

                    return number.toLocaleString('zh-CN');
                },

                openProvinceMap: function () {
                    this.mapVisible = true;
                    this.renderProvinceMap();
                },

                getProvinceMapData: function () {
                    var source = this.provinceIpCount || {};
                    var result = {};
                    var self = this;

                    Object.keys(source).forEach(function (rawName) {
                        var name =
                            self.resolveMapProvinceName(rawName);

                        if (!name) {
                            return;
                        }

                        result[name] =
                            Number(result[name] || 0) +
                            Number(source[rawName] || 0);
                    });

                    return Object.keys(result).map(function (name) {
                        return {
                            name: name,
                            value: result[name]
                        };
                    });
                },

                resolveMapProvinceName: function (rawName) {
                    if (!rawName) {
                        return '';
                    }

                    var name = String(rawName)
                        .replace(/\s+/g, '')
                        .replace(/^中国/, '');

                    var shortNameMap = {
                        '北京市': '北京',
                        '北京': '北京',
                        '天津市': '天津',
                        '天津': '天津',
                        '河北省': '河北',
                        '河北': '河北',
                        '山西省': '山西',
                        '山西': '山西',
                        '内蒙古自治区': '内蒙古',
                        '内蒙古': '内蒙古',
                        '辽宁省': '辽宁',
                        '辽宁': '辽宁',
                        '吉林省': '吉林',
                        '吉林': '吉林',
                        '黑龙江省': '黑龙江',
                        '黑龙江': '黑龙江',
                        '上海市': '上海',
                        '上海': '上海',
                        '江苏省': '江苏',
                        '江苏': '江苏',
                        '浙江省': '浙江',
                        '浙江': '浙江',
                        '安徽省': '安徽',
                        '安徽': '安徽',
                        '福建省': '福建',
                        '福建': '福建',
                        '江西省': '江西',
                        '江西': '江西',
                        '山东省': '山东',
                        '山东': '山东',
                        '河南省': '河南',
                        '河南': '河南',
                        '湖北省': '湖北',
                        '湖北': '湖北',
                        '湖南省': '湖南',
                        '湖南': '湖南',
                        '广东省': '广东',
                        '广东': '广东',
                        '广西壮族自治区': '广西',
                        '广西': '广西',
                        '海南省': '海南',
                        '海南': '海南',
                        '重庆市': '重庆',
                        '重庆': '重庆',
                        '四川省': '四川',
                        '四川': '四川',
                        '贵州省': '贵州',
                        '贵州': '贵州',
                        '云南省': '云南',
                        '云南': '云南',
                        '西藏自治区': '西藏',
                        '西藏': '西藏',
                        '陕西省': '陕西',
                        '陕西': '陕西',
                        '甘肃省': '甘肃',
                        '甘肃': '甘肃',
                        '青海省': '青海',
                        '青海': '青海',
                        '宁夏回族自治区': '宁夏',
                        '宁夏': '宁夏',
                        '新疆维吾尔自治区': '新疆',
                        '新疆': '新疆',
                        '台湾省': '台湾',
                        '台湾': '台湾',
                        '香港特别行政区': '香港',
                        '香港': '香港',
                        '澳门特别行政区': '澳门',
                        '澳门': '澳门'
                    };

                    var fullNameMap = {
                        '北京': '北京市',
                        '天津': '天津市',
                        '河北': '河北省',
                        '山西': '山西省',
                        '内蒙古': '内蒙古自治区',
                        '辽宁': '辽宁省',
                        '吉林': '吉林省',
                        '黑龙江': '黑龙江省',
                        '上海': '上海市',
                        '江苏': '江苏省',
                        '浙江': '浙江省',
                        '安徽': '安徽省',
                        '福建': '福建省',
                        '江西': '江西省',
                        '山东': '山东省',
                        '河南': '河南省',
                        '湖北': '湖北省',
                        '湖南': '湖南省',
                        '广东': '广东省',
                        '广西': '广西壮族自治区',
                        '海南': '海南省',
                        '重庆': '重庆市',
                        '四川': '四川省',
                        '贵州': '贵州省',
                        '云南': '云南省',
                        '西藏': '西藏自治区',
                        '陕西': '陕西省',
                        '甘肃': '甘肃省',
                        '青海': '青海省',
                        '宁夏': '宁夏回族自治区',
                        '新疆': '新疆维吾尔自治区',
                        '台湾': '台湾省',
                        '香港': '香港特别行政区',
                        '澳门': '澳门特别行政区'
                    };

                    var shortName = shortNameMap[name] || '';

                    if (!shortName) {
                        return '';
                    }

                    if (this.chinaMapNameSet[shortName]) {
                        return shortName;
                    }

                    var fullName = fullNameMap[shortName];

                    if (
                        fullName &&
                        this.chinaMapNameSet[fullName]
                    ) {
                        return fullName;
                    }

                    return shortName;
                },

                captureChinaMapNames: function (geoJson) {
                    var source =
                        geoJson && geoJson.features
                            ? geoJson
                            : geoJson && geoJson.geoJSON
                                ? geoJson.geoJSON
                                : geoJson && geoJson.geoJson
                                    ? geoJson.geoJson
                                    : null;

                    var nameSet = {};

                    if (
                        source &&
                        Array.isArray(source.features)
                    ) {
                        source.features.forEach(function (feature) {
                            var name =
                                feature &&
                                feature.properties
                                    ? feature.properties.name
                                    : '';

                            if (name) {
                                nameSet[name] = true;
                            }
                        });
                    }

                    this.chinaMapNameSet = nameSet;
                },

                ensureChinaMapRegistered: async function () {
                    if (
                        !window.echarts ||
                        !window.echarts.registerMap
                    ) {
                        return false;
                    }

                    var existingMap =
                        window.echarts.getMap
                            ? window.echarts.getMap('china')
                            : null;

                    if (existingMap) {
                        this.captureChinaMapNames(existingMap);
                        return true;
                    }

                    if (this.chinaMapPromise) {
                        return this.chinaMapPromise;
                    }

                    var self = this;

                    this.chinaMapPromise = (async function () {
                        try {
                            var response = await fetch(
                                '/plugins/addon/idcsmart_huixinyun/china.json'
                            );

                            if (!response.ok) {
                                return false;
                            }

                            var geoJson = await response.json();

                            window.echarts.registerMap(
                                'china',
                                geoJson
                            );

                            self.captureChinaMapNames(geoJson);

                            return Boolean(
                                !window.echarts.getMap ||
                                window.echarts.getMap('china')
                            );
                        } catch (error) {
                            return false;
                        } finally {
                            self.chinaMapPromise = null;
                        }
                    })();

                    return this.chinaMapPromise;
                },

                renderProvinceMap: function () {
                    var self = this;

                    this.$nextTick(function () {
                        self.renderProvinceMapInner();
                    });
                },

                renderProvinceMapInner: async function () {
                    if (!this.mapVisible || this.mapRendering) {
                        return;
                    }

                    this.mapRendering = true;

                    try {
                        await loadChartScript();
                        if (!this.mapVisible) {
                            return;
                        }
                        var mapReady =
                            await this.ensureChinaMapRegistered();

                        if (!mapReady) {
                            throw new Error(
                                '中国地图数据加载失败，请检查 china.json'
                            );
                        }

                        var element = this.$refs.provinceMap;
                        if (!this.mapVisible || !element) {
                            return;
                        }

                        if (!this.mapChart) {
                            this.mapChart =
                                window.echarts.init(element);
                        }

                        var visitData =
                            this.getProvinceMapData();

                        var values = visitData.map(function (item) {
                            return Number(item.value || 0);
                        });

                        var maxValue = values.length
                            ? Math.max.apply(null, values)
                            : 0;

                        this.mapChart.setOption(
                            {
                                backgroundColor: 'transparent',

                                tooltip: {
                                    trigger: 'item',
                                    borderWidth: 0,
                                    backgroundColor:
                                        'rgba(23, 35, 61, 0.92)',
                                    textStyle: {
                                        color: '#ffffff'
                                    },
                                    formatter: function (params) {
                                        return (
                                            '<div class="map-tooltip">' +
                                            '<strong>' +
                                            (params.name || '--') +
                                            '</strong>' +
                                            '<span>访问量：' +
                                            Number(params.value || 0) +
                                            '</span>' +
                                            '</div>'
                                        );
                                    }
                                },

                                visualMap: {
                                    show: true,
                                    min: 0,
                                    max: maxValue > 0
                                        ? maxValue
                                        : 10,
                                    left: 18,
                                    bottom: 12,
                                    itemWidth: 11,
                                    itemHeight: 90,
                                    text: ['高', '低'],
                                    textStyle: {
                                        color: '#86909c',
                                        fontSize: 11
                                    },
                                    inRange: {
                                        color: [
                                            '#eef4ff',
                                            '#a8c8ff',
                                            '#4e8cff',
                                            '#246bfd'
                                        ]
                                    },
                                    calculable: false
                                },

                                series: [
                                    {
                                        name: '访问量',
                                        type: 'map',
                                        map: 'china',
                                        roam: false,
                                        layoutCenter: ['50%', '51%'],
                                        layoutSize: '96%',
                                        data: visitData,
                                        label: {
                                            show: false,
                                            color: '#4e5969',
                                            fontSize: 10
                                        },
                                        itemStyle: {
                                            areaColor: '#eef4ff',
                                            borderColor: '#ffffff',
                                            borderWidth: 1
                                        },
                                        emphasis: {
                                            label: {
                                                show: true,
                                                color: '#17233d'
                                            },
                                            itemStyle: {
                                                areaColor: '#7aa7ff'
                                            }
                                        }
                                    }
                                ]
                            },
                            true
                        );

                        this.mapChart.resize();
                    } catch (error) {
                        if (this.mapVisible) {
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '地图加载失败'
                            );
                        }
                    } finally {
                        this.mapRendering = false;
                    }
                },

                handleMapResize: function () {
                    if (!this.mapChart || !this.mapVisible || this.mapResizeFrame) {
                        return;
                    }

                    var self = this;
                    this.mapResizeFrame = window.requestAnimationFrame(function () {
                        self.mapResizeFrame = 0;
                        if (self.mapChart && self.mapVisible) {
                            self.mapChart.resize();
                        }
                    });
                },

                copyText: async function (text) {
                    var value = String(text || '');

                    if (!value) {
                        return;
                    }

                    try {
                        if (
                            navigator.clipboard &&
                            navigator.clipboard.writeText
                        ) {
                            await navigator.clipboard.writeText(value);
                        } else {
                            var textarea =
                                document.createElement('textarea');

                            textarea.value = value;
                            textarea.style.position = 'fixed';
                            textarea.style.opacity = '0';

                            document.body.appendChild(textarea);
                            textarea.select();
                            document.execCommand('copy');
                            document.body.removeChild(textarea);
                        }

                        this.$message.success('已复制原始 UA');
                    } catch (error) {
                        this.$message.error('复制失败，请手动复制');
                    }
                },

                buildRoutePrefix: function () {
                    var pathPart = window.location.pathname
                        .split('/')
                        .filter(Boolean)[0] || '';

                    this.routePrefix =
                        pathPart ? '/' + pathPart : '';
                },

                goIndex: function () {
                    window.location.href = 'index.htm';
                }
            },

            created: function () {
                this.buildRoutePrefix();
                // The chart owns mutable canvas state outside Vue's reactive data.
                this.mapChart = null;
                this.mapResizeFrame = 0;

                this.mapResizeHandler =
                    this.handleMapResize.bind(this);

                window.addEventListener(
                    'resize',
                    this.mapResizeHandler
                );

                this.getStatisticsListData();
                this.getStatisticsSettings(true);
            },

            beforeUnmount: function () {
                if (this.mapResizeFrame) {
                    window.cancelAnimationFrame(this.mapResizeFrame);
                }
                if (this.mapResizeHandler) {
                    window.removeEventListener(
                        'resize',
                        this.mapResizeHandler
                    );
                }

                if (this.mapChart) {
                    this.mapChart.dispose();
                    this.mapChart = null;
                }
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountStatisticsManager
        );
    } else {
        mountStatisticsManager();
    }
})(window, document);
