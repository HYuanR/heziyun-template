(function (window) {
    'use strict';

    var navigationChoices = {
        isJump: { label: '导航类型', labels: ['下拉菜单', '直接跳转'], values: [1, 0] },
        recommend: { label: '是否推荐', labels: ['不推荐', '推荐'], values: [0, 1] },
        style: { label: '子菜单样式', labels: ['样式一', '样式二'], values: [1, 2] }
    };

    var NavigationChoiceSlider = {
        props: {
            field: { type: String, required: true },
            modelValue: { type: Number, required: true },
            disabled: Boolean
        },
        emits: ['update:modelValue'],
        computed: {
            choice: function () {
                return navigationChoices[this.field];
            },
            selection: {
                get: function () {
                    return this.modelValue;
                },
                set: function (value) {
                    this.$emit('update:modelValue', value);
                }
            }
        },
        template: `<ha-radio-group
            v-model="selection" :disabled="disabled" :aria-label="choice.label"
            variant="default-filled">
            <ha-radio-button v-for="(value, index) in choice.values" :key="value" :value="value">
                {{ choice.labels[index] }}
            </ha-radio-button>
        </ha-radio-group>`
    };

    function mountHeadNavigationApp() {
        var mountElement = document.querySelector('.newscreat');

        if (!mountElement) {
            return;
        }


        var initialColumns = [
            {
                colKey: 'drag',
                title: '排序',
                width: 72,
                cell: 'drag-col',
                align: 'center'
            },
            {
                colKey: 'title',
                title: '导航标题',
                width: 180,
                ellipsis: true
            },
            {
                colKey: 'tips',
                title: '导航说明',
                width: 220,
                ellipsis: true
            },
            {
                colKey: 'typeid',
                title: '所属分类',
                width: 170,
                cell: 'category',
                ellipsis: true
            },
            {
                colKey: 'url',
                title: '跳转链接',
                width: 280,
                ellipsis: true
            },
            {
                colKey: 'op',
                title: '操作',
                width: 140,
                cell: 'op',
                fixed: 'right',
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
                title: '二级分类名称',
                width: 190,
                cell: 'title'
            },
            {
                colKey: 'types_title',
                title: '所属一级分类',
                width: 190,
                cell: 'types'
            },
            {
                colKey: 'recommend',
                title: '是否推荐',
                width: 150,
                cell: 'recommend'
            },
            {
                colKey: 'style',
                title: '子菜单样式',
                width: 170,
                cell: 'style'
            },
            {
                colKey: 'op',
                title: '操作',
                width: 170,
                cell: 'op',
                fixed: 'right',
                align: 'center'
            }
        ];

        var primaryTypeColumns = [
            {
                colKey: 'drag',
                title: '排序',
                width: 72,
                cell: 'drag-col',
                align: 'center'
            },
            {
                colKey: 'title',
                title: '一级分类名称',
                width: 190,
                cell: 'title'
            },
            {
                colKey: 'isJump',
                title: '导航类型',
                width: 190,
                cell: 'jump'
            },
            {
                colKey: 'recommend',
                title: '是否推荐',
                width: 150,
                cell: 'recommend'
            },
            {
                colKey: 'url',
                title: '跳转地址',
                width: 260,
                cell: 'url',
                ellipsis: true
            },
            {
                colKey: 'op',
                title: '操作',
                width: 170,
                cell: 'op',
                fixed: 'right',
                align: 'center'
            }
        ];

        window.HuixinAdmin.mount(mountElement, {
            components: { 'nav-choice-slider': NavigationChoiceSlider },
            data: function () {
                return {
                    pluginName: 'idcsmart_huixinyun',

                    columns: initialColumns,
                    columns1: typeColumns,
                    columns2: primaryTypeColumns,

                    shopData: [],
                    typeShopList: [],
                    headTypeNewList: [],
                    selectType: [],
                    allSecondaryTypes: [],
                    navigationSourceData: [],

                    listScope: 'primary',
                    selectedPrimaryType: '',
                    selectedSecondaryType: '',

                    mainTableKey: 0,
                    secondaryTableKey: 0,
                    primaryTableKey: 0,

                    visible: false,
                    typeVisible: false,
                    typeNewVisible: false,
                    categoryEditor: null,
                    categorySaving: false,
                    dialogMode: 'create',

                    mainTableLoading: false,
                    typeTableLoading: false,
                    primaryTableLoading: false,
                    editShopLoading: false,
                    confirmLoading: false,

                    sortLocks: {
                        navigation: false,
                        secondary: false,
                        primary: false
                    },

                    pagination: 0,
                    pages: 1,
                    pageSize: 10,

                    count: 0,
                    typePages: 1,
                    typePageSize: 5,

                    editShop: {
                        id: null,
                        title: '新导航',
                        tips: '',
                        url: '/',
                        typeid: '',
                        style: 1,
                        recommend: 0
                    }
                };
            },

            computed: {
                dialogTitle: function () {
                    return this.dialogMode === 'edit' ? '编辑导航' : '添加导航';
                },

                submitButtonText: function () {
                    return this.dialogMode === 'edit' ? '保存修改' : '创建导航';
                },

                categoryEditorTitle: function () {
                    if (!this.categoryEditor) {
                        return '';
                    }

                    return (this.categoryEditor.id ? '编辑' : '添加') + this.categoryEditor.levelName + '分类';
                },

                primaryFilterOptions: function () {
                    return this.headTypeNewList
                        .filter(function (item) {
                            return Boolean(item.id);
                        })
                        .map(function (item) {
                            return {
                                label: item.title,
                                value: Number(item.id)
                            };
                        });
                },

                secondaryFilterOptions: function () {
                    return this.allSecondaryTypes.map(function (item) {
                        return {
                            label: item.title,
                            value: Number(item.id)
                        };
                    });
                },

                activeFilterText: function () {
                    var primary = this.listScope === 'primary';
                    var options = primary ? this.primaryFilterOptions : this.secondaryFilterOptions;
                    var selected = primary ? this.selectedPrimaryType : this.selectedSecondaryType;
                    var option = options.find(item => this.sameId(item.value, selected));

                    if (!option) {
                        return primary ? '请选择一级分类' : '请选择二级分类';
                    }

                    return '当前：' + option.label + (primary ? ' 下的导航' : '');
                }
            },

            methods: {
                normalizeId: function (value) {
                    var numberValue = Number(value);
                    return Number.isNaN(numberValue) ? value : numberValue;
                },

                getResponseData: function (response) {
                    if (!response || !response.data) {
                        return null;
                    }

                    return response.data.data || null;
                },

                getResponseMessage: function (response, fallback) {
                    if (
                        response &&
                        response.data &&
                        (response.data.message || response.data.msg)
                    ) {
                        return response.data.message || response.data.msg;
                    }

                    return fallback;
                },

                sleep: function (milliseconds) {
                    return new Promise(function (resolve) {
                        window.setTimeout(resolve, milliseconds);
                    });
                },

                sameId: function (left, right) {
                    if (left === '' || left === null || left === undefined) {
                        return false;
                    }

                    if (right === '' || right === null || right === undefined) {
                        return false;
                    }

                    return String(left) === String(right);
                },

                getSecondaryPrimaryId: function (secondaryItem) {
                    if (!secondaryItem) {
                        return null;
                    }

                    var rawValue =
                        secondaryItem.types_id ||
                        secondaryItem.type_new_id ||
                        secondaryItem.parent_id ||
                        secondaryItem.types;

                    if (rawValue && typeof rawValue === 'object') {
                        rawValue = rawValue.id;
                    }

                    if (
                        rawValue !== undefined &&
                        rawValue !== null &&
                        rawValue !== '' &&
                        !Number.isNaN(Number(rawValue))
                    ) {
                        return Number(rawValue);
                    }

                    var rawTitle =
                        secondaryItem.types_title ||
                        secondaryItem.parent_title ||
                        rawValue;

                    var matchedPrimary = this.headTypeNewList.find(function (item) {
                        return String(item.title || '') === String(rawTitle || '');
                    });

                    return matchedPrimary ? Number(matchedPrimary.id) : null;
                },

                getNavigationSecondaryId: function (navigationItem) {
                    if (!navigationItem) {
                        return null;
                    }

                    var rawValue =
                        navigationItem.type_id ||
                        navigationItem.typeId ||
                        navigationItem.typeid_id ||
                        navigationItem.head_type_id ||
                        navigationItem.typeid;

                    if (
                        rawValue &&
                        typeof rawValue === 'object' &&
                        rawValue.id !== undefined
                    ) {
                        rawValue = rawValue.id;
                    }

                    if (
                        rawValue !== undefined &&
                        rawValue !== null &&
                        rawValue !== '' &&
                        !Number.isNaN(Number(rawValue))
                    ) {
                        return Number(rawValue);
                    }

                    var rawTitle =
                        navigationItem.type_title ||
                        navigationItem.typeid_title ||
                        navigationItem.category_title ||
                        rawValue;

                    var matchedSecondary = this.allSecondaryTypes.find(function (item) {
                        return String(item.title || '') === String(rawTitle || '');
                    });

                    return matchedSecondary ? Number(matchedSecondary.id) : null;
                },

                getNavigationCategoryName: function (navigationItem) {
                    var secondaryId = this.getNavigationSecondaryId(navigationItem);
                    var matchedSecondary = this.allSecondaryTypes.find(function (item) {
                        return String(item.id) === String(secondaryId);
                    });

                    if (matchedSecondary) {
                        return matchedSecondary.title;
                    }

                    var fallback =
                        navigationItem.type_title ||
                        navigationItem.typeid_title ||
                        navigationItem.category_title ||
                        navigationItem.typeid;

                    return fallback === null || fallback === undefined || fallback === ''
                        ? '未分类'
                        : String(fallback);
                },

                filterNavigationItems: function (items) {
                    var vm = this;
                    var source = Array.isArray(items) ? items : [];

                    if (this.listScope === 'secondary') {
                        if (!this.selectedSecondaryType) {
                            return [];
                        }

                        return source.filter(function (item) {
                            return vm.sameId(
                                vm.getNavigationSecondaryId(item),
                                vm.selectedSecondaryType
                            );
                        });
                    }

                    if (!this.selectedPrimaryType) {
                        return [];
                    }

                    var secondaryIds = new Set(this.allSecondaryTypes.filter(function (item) {
                        return vm.sameId(vm.getSecondaryPrimaryId(item), vm.selectedPrimaryType);
                    }).map(function (item) {
                        return String(item.id);
                    }));

                    return source.filter(function (item) {
                        return secondaryIds.has(String(vm.getNavigationSecondaryId(item)));
                    });
                },

                applyFilteredNavigationPage: function (page, limit) {
                    var currentPage = Math.max(Number(page) || 1, 1);
                    var currentLimit = Math.max(Number(limit) || 10, 1);
                    var filteredItems = this.filterNavigationItems(
                        this.navigationSourceData
                    );
                    var total = filteredItems.length;
                    var maxPage = Math.max(Math.ceil(total / currentLimit), 1);

                    if (currentPage > maxPage) {
                        currentPage = maxPage;
                    }

                    var startIndex = (currentPage - 1) * currentLimit;

                    this.shopData = filteredItems.slice(
                        startIndex,
                        startIndex + currentLimit
                    );
                    this.pagination = total;
                    this.pages = currentPage;
                    this.pageSize = currentLimit;
                    this.mainTableKey += 1;
                },

                fetchAllNavigationItems: async function () {
                    var page = 1;
                    var limit = 200;
                    var total = 0;
                    var result = [];
                    var safetyCounter = 0;

                    do {
                        var response = await getHead({
                            limit: limit,
                            page: page,
                            sort: 'desc',
                            _t: Date.now()
                        });

                        if (response?.data?.code != null && Number(response.data.code) !== 200) {
                            throw new Error(this.getResponseMessage(response, '获取导航列表失败'));
                        }

                        var responseData = this.getResponseData(response) || {};
                        var pageList = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        pageList.forEach(function (item) {
                            result.push(
                                Object.assign({}, item, {
                                    id: Number(item.id)
                                })
                            );
                        });

                        total = Number(responseData.count) || result.length;
                        page += 1;
                        safetyCounter += 1;

                        if (!pageList.length) {
                            break;
                        }
                    } while (result.length < total && safetyCounter < 100);

                    return result;
                },

                fetchAllSecondaryTypes: async function () {
                    var page = 1;
                    var limit = 200;
                    var total = 0;
                    var result = [];
                    var safetyCounter = 0;

                    do {
                        var response = await getHeadType({
                            page: page,
                            limit: limit,
                            sort: 'desc',
                            _t: Date.now()
                        });

                        var responseData = this.getResponseData(response) || {};
                        var pageList = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        pageList.forEach(function (item) {
                            result.push(
                                Object.assign({}, item, {
                                    id: Number(item.id)
                                })
                            );
                        });

                        total = Number(responseData.count) || result.length;
                        page += 1;
                        safetyCounter += 1;

                        if (!pageList.length) {
                            break;
                        }
                    } while (result.length < total && safetyCounter < 100);

                    return result;
                },

                ensureFilterDefaults: function () {
                    var primary = this.listScope === 'primary';
                    var options = primary ? this.primaryFilterOptions : this.secondaryFilterOptions;
                    var key = primary ? 'selectedPrimaryType' : 'selectedSecondaryType';

                    if (!options.some(item => this.sameId(item.value, this[key]))) {
                        this[key] = options[0]?.value || '';
                    }
                },

                onListScopeChange: function () {
                    this.ensureFilterDefaults();
                    this.applyFilteredNavigationPage(1, this.pageSize);
                },

                onCategoryFilterChange: function () {
                    this.applyFilteredNavigationPage(1, this.pageSize);
                },

                createDefaultNavigation: function () {
                    var type = this.selectedSecondaryType;
                    if (this.listScope === 'primary') {
                        var firstChild = this.allSecondaryTypes.find(item =>
                            this.sameId(this.getSecondaryPrimaryId(item), this.selectedPrimaryType)
                        );
                        type = firstChild ? firstChild.id : '';
                    }

                    return {
                        id: null,
                        title: '新导航',
                        tips: '',
                        url: '/',
                        typeid: type,
                        style: 1,
                        recommend: 0
                    };
                },

                resetNavigationForm: function () {
                    this.editShop = this.createDefaultNavigation();
                },

                validateNavigation: function () {
                    var title = String(this.editShop.title || '').trim();
                    var url = String(this.editShop.url || '').trim();

                    if (!title) {
                        this.$message.warning('请输入导航标题');
                        return false;
                    }

                    if (!this.editShop.typeid) {
                        this.$message.warning('请选择所属分类');
                        return false;
                    }

                    if (!url) {
                        this.$message.warning('请输入跳转地址');
                        return false;
                    }

                    if (/\s/.test(url)) {
                        this.$message.warning('跳转地址中不能包含空格');
                        return false;
                    }

                    return true;
                },

                buildNavigationPayload: function () {
                    return {
                        id: this.editShop.id || null,
                        title: String(this.editShop.title || '').trim(),
                        tips: String(this.editShop.tips || '').trim(),
                        url: String(this.editShop.url || '/').trim() || '/',
                        typeid: this.editShop.typeid,
                        style: this.editShop.style,
                        recommend: Number(this.editShop.recommend) === 1 ? 1 : 0
                    };
                },

                indexs: function () {
                    window.location.href = 'index.htm';
                },

                openCreateDialog: function () {
                    this.dialogMode = 'create';
                    this.resetNavigationForm();
                    this.visible = true;
                },

                closeVisible: function () {
                    this.editShopLoading = false;
                    this.confirmLoading = false;
                    this.resetNavigationForm();
                },

                openSecondaryTypeDialog: function () {
                    this.typeVisible = true;
                    this.getShopTypeList(this.typePages, this.typePageSize);
                },

                openPrimaryTypeDialog: function () {
                    this.typeNewVisible = true;
                    this.getHeadTypeNewList();
                },

                refreshAll: async function () {
                    await Promise.all([
                        this.getShopTypeList(
                            this.typePages,
                            this.typePageSize
                        ),
                        this.getHeadTypeNewList(),
                        this.selectTypes()
                    ]);

                    await this.getShopList(this.pages, this.pageSize);
                    this.$message.success('数据已刷新');
                },

                bootstrap: async function () {
                    try {
                        await Promise.all([
                            this.getShopTypeList(1, this.typePageSize),
                            this.getHeadTypeNewList(),
                            this.selectTypes()
                        ]);

                        await this.getShopList(1, this.pageSize);
                    } catch (error) {
                        // 每个请求内部已处理错误，这里仅避免未捕获的 Promise。
                    }
                },

                runSortRequest: async function (config) {
                    if (this.sortLocks[config.lockKey]) {
                        return;
                    }

                    var previousData = (
                        Array.isArray(config.oldData)
                            ? config.oldData
                            : this[config.listKey]
                    ).slice();
                    var nextData = Array.isArray(config.newData)
                        ? config.newData.slice()
                        : [];

                    if (!nextData.length || previousData.length !== nextData.length) {
                        this.$message.warning('排序数据不完整，请刷新后重试');
                        return;
                    }

                    this.sortLocks[config.lockKey] = true;
                    this[config.listKey] = nextData;

                    try {
                        var response = await config.request({
                            newData: nextData,
                            oldData: previousData
                        });

                        if (
                            response &&
                            response.data &&
                            response.data.code !== undefined &&
                            Number(response.data.code) !== 200
                        ) {
                            throw new Error(
                                response.data.message || '排序更新失败'
                            );
                        }

                        /*
                         * 排序接口会更新数据库中的 sort 值。
                         * 必须在每次成功后重新读取服务端数据，否则第二次拖拽仍会携带
                         * 第一次加载时的旧 sort 值，接口虽然返回成功，前台顺序却不会更新。
                         */
                        await this.sleep(80);

                        if (typeof config.reload === 'function') {
                            await config.reload();
                        }

                        if (config.tableKey) {
                            this[config.tableKey] += 1;
                        }

                        await this.$nextTick();
                        this.$message.success('排序更新成功');
                    } catch (error) {
                        this[config.listKey] = previousData;

                        if (config.tableKey) {
                            this[config.tableKey] += 1;
                        }

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '排序更新失败，请稍后重试'
                        );
                    } finally {
                        this.sortLocks[config.lockKey] = false;
                    }
                },

                onDragSort: function (event) {
                    return this.runSortRequest({
                        lockKey: 'navigation',
                        listKey: 'shopData',
                        tableKey: 'mainTableKey',
                        oldData: event.data,
                        newData: event.newData,
                        request: updateSortOrderHeadSoft,
                        reload: function () {
                            return this.getShopList(this.pages, this.pageSize);
                        }.bind(this)
                    });
                },

                onDragSort2: function (event) {
                    return this.runSortRequest({
                        lockKey: 'primary',
                        listKey: 'headTypeNewList',
                        tableKey: 'primaryTableKey',
                        oldData: event.data,
                        newData: event.newData,
                        request: updateSortOrderHeadTypeSoft,
                        reload: function () {
                            return Promise.all([
                                this.getHeadTypeNewList(),
                                this.selectTypes()
                            ]);
                        }.bind(this)
                    });
                },

                onDragSort3: function (event) {
                    return this.runSortRequest({
                        lockKey: 'secondary',
                        listKey: 'typeShopList',
                        tableKey: 'secondaryTableKey',
                        oldData: event.data,
                        newData: event.newData,
                        request: updateSortOrderHeadClassSoft,
                        reload: function () {
                            return Promise.all([
                                this.getShopTypeList(
                                    this.typePages,
                                    this.typePageSize
                                ),
                                this.selectTypes()
                            ]);
                        }.bind(this)
                    });
                },

                getShopList: async function (page, limit) {
                    var currentPage = Math.max(Number(page) || 1, 1);
                    var currentLimit = Math.max(Number(limit) || 10, 1);

                    this.mainTableLoading = true;

                    try {
                        this.navigationSourceData = await this.fetchAllNavigationItems();
                        this.ensureFilterDefaults();
                        this.applyFilteredNavigationPage(currentPage, currentLimit);
                    } catch (error) {
                        this.navigationSourceData = [];
                        this.shopData = [];
                        this.pagination = 0;
                        this.mainTableKey += 1;
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取导航列表失败，请稍后重试'
                        );
                    } finally {
                        this.mainTableLoading = false;
                    }
                },

                getShopTypeList: async function (page, limit) {
                    var currentPage = page || 1;
                    var currentLimit = limit || 5;

                    this.typeTableLoading = true;

                    try {
                        var response = await getHeadType({
                            page: currentPage,
                            limit: currentLimit,
                            sort: 'desc',
                            _t: Date.now()
                        });

                        var responseData = this.getResponseData(response) || {};
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.typeShopList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: item.id ? Number(item.id) : null,
                                recommend: Number(item.recommend) === 1 ? 1 : 0,
                                style: Number(item.style) === 2 ? 2 : 1
                            });
                        });

                        this.count = Number(responseData.count) || 0;
                        this.typePages = currentPage;
                        this.typePageSize = currentLimit;
                        this.secondaryTableKey += 1;
                    } catch (error) {
                        this.typeShopList = [];
                        this.secondaryTableKey += 1;
                        this.$message.error('获取二级分类失败，请稍后重试');
                    } finally {
                        this.typeTableLoading = false;
                    }
                },

                getHeadTypeNewList: async function () {
                    this.primaryTableLoading = true;

                    try {
                        var response = await getHeadTypeNewList({
                            sort: 'desc',
                            _t: Date.now()
                        });

                        var responseData = this.getResponseData(response) || {};
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.headTypeNewList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: item.id ? Number(item.id) : null,
                                isJump: Number(item.isJump) === 0 ? 0 : 1,
                                recommend: Number(item.recommend) === 1 ? 1 : 0,
                                url: item.url || '/'
                            });
                        });
                        this.primaryTableKey += 1;
                    } catch (error) {
                        this.headTypeNewList = [];
                        this.primaryTableKey += 1;
                        this.$message.error('获取一级分类失败，请稍后重试');
                    } finally {
                        this.primaryTableLoading = false;
                    }
                },

                selectTypes: async function () {
                    try {
                        var list = await this.fetchAllSecondaryTypes();

                        this.allSecondaryTypes = list;
                        this.selectType = list.map(function (item) {
                            return {
                                label: item.title,
                                value: Number(item.id)
                            };
                        });

                    } catch (error) {
                        this.allSecondaryTypes = [];
                        this.selectType = [];
                    }
                },

                addShops: async function () {
                    if (this.confirmLoading || !this.validateNavigation()) {
                        return;
                    }

                    this.confirmLoading = true;

                    try {
                        var response = await addHead(
                            this.buildNavigationPayload()
                        );

                        this.$message.success({
                            content:
                                this.getResponseData(response) ||
                                (this.dialogMode === 'edit'
                                    ? '导航修改成功'
                                    : '导航创建成功'),
                            duration: 2000
                        });

                        this.visible = false;
                        await this.getShopList(this.dialogMode === 'create' ? 1 : this.pages, this.pageSize);
                    } catch (error) {
                        this.$message.error(
                            this.dialogMode === 'edit'
                                ? '导航修改失败，请稍后重试'
                                : '导航创建失败，请稍后重试'
                        );
                    } finally {
                        this.confirmLoading = false;
                    }
                },

                details: async function (id) {
                    if (this.editShopLoading) {
                        return;
                    }

                    this.dialogMode = 'edit';
                    this.visible = true;
                    this.editShopLoading = true;

                    try {
                        var response = await detailsHead({ id: id });
                        var responseData = this.getResponseData(response) || {};

                        this.editShop = Object.assign(
                            {},
                            this.createDefaultNavigation(),
                            responseData,
                            {
                                id: responseData.id
                                    ? Number(responseData.id)
                                    : Number(id),
                                style: Number(responseData.style) === 2 ? 2 : 1,
                                recommend:
                                    Number(responseData.recommend) === 1
                                        ? 1
                                        : 0,
                                url: responseData.url || '/'
                            }
                        );
                    } catch (error) {
                        this.visible = false;
                        this.$message.error('获取导航详情失败，请稍后重试');
                    } finally {
                        this.editShopLoading = false;
                    }
                },

                page: function (event) {
                    this.applyFilteredNavigationPage(
                        event.current,
                        event.pageSize
                    );
                },

                typePage: function (event) {
                    this.getShopTypeList(event.current, event.pageSize);
                },

                delShops: async function (id) {
                    try {
                        await delHead({ id: id });

                        var nextPage =
                            this.shopData.length === 1 && this.pages > 1
                                ? this.pages - 1
                                : this.pages;

                        this.$message.success('导航删除成功');
                        await this.getShopList(nextPage, this.pageSize);
                    } catch (error) {
                        this.$message.error('导航删除失败，请稍后重试');
                    }
                },

                openCategoryEditor: function (level, row) {
                    var primary = level === 'primary';
                    var parent = this.selectedPrimaryType;
                    if (this.listScope === 'secondary') {
                        var selected = this.allSecondaryTypes.find(item => this.sameId(item.id, this.selectedSecondaryType));
                        parent = this.getSecondaryPrimaryId(selected);
                    }
                    this.categoryEditor = {
                        level: level,
                        levelName: primary ? '一级' : '二级',
                        id: row ? row.id : null,
                        title: row ? row.title : (primary ? '新一级分类' : '新二级分类'),
                        types: !primary && row ? this.getSecondaryPrimaryId(row) :
                            parent || this.primaryFilterOptions[0]?.value || '',
                        isJump: Number(row?.isJump) === 0 ? 0 : 1,
                        recommend: Number(row?.recommend) === 1 ? 1 : 0,
                        style: Number(row?.style) === 2 ? 2 : 1,
                        url: row?.url || '/'
                    };
                },

                closeCategoryEditor: function () {
                    if (!this.categorySaving) {
                        this.categoryEditor = null;
                    }
                },

                saveCategory: async function () {
                    var draft = this.categoryEditor;
                    if (!draft || this.categorySaving) {
                        return;
                    }

                    var primary = draft.level === 'primary';
                    var title = String(draft.title || '').trim();
                    var url = String(draft.url || '').trim() || '/';

                    if (!title) {
                        this.$message.warning('请输入' + draft.levelName + '分类名称');
                        return;
                    }
                    if (!primary && !draft.types) {
                        this.$message.warning('请选择所属一级分类');
                        return;
                    }
                    if (primary && /\s/.test(url)) {
                        this.$message.warning('跳转地址中不能包含空格');
                        return;
                    }

                    var payload = { id: draft.id, title: title, recommend: draft.recommend };
                    if (primary) {
                        Object.assign(payload, { isJump: draft.isJump, url: url });
                    } else {
                        Object.assign(payload, { types: draft.types, style: draft.style });
                    }

                    this.categorySaving = true;
                    try {
                        var response = primary ? await addHeadNewType(payload) : await addHeadType(payload);
                        var status = response?.data?.code ?? response?.data?.status;
                        if (status != null && Number(status) !== 200) {
                            throw new Error(this.getResponseMessage(response, draft.levelName + '分类保存失败'));
                        }

                        this.$message.success(draft.levelName + '分类' + (draft.id ? '修改成功' : '创建成功'));

                        var listPage = !primary && !draft.id ? 1 : this.typePages;
                        await Promise.all([
                            primary && this.getHeadTypeNewList(),
                            this.getShopTypeList(listPage, this.typePageSize),
                            this.selectTypes()
                        ]);
                        await this.getShopList(1, this.pageSize);
                        this.categoryEditor = null;
                    } catch (error) {
                        this.$message.error(error?.response?.data?.message || error?.message || '分类保存失败，请稍后重试');
                    } finally {
                        this.categorySaving = false;
                    }
                },

                delShopTypes: async function (id) {
                    try {
                        await delHeadType({ id: id });

                        var nextPage =
                            this.typeShopList.length === 1 &&
                            this.typePages > 1
                                ? this.typePages - 1
                                : this.typePages;

                        this.$message.success('二级分类删除成功');

                        await Promise.all([
                            this.getShopTypeList(
                                nextPage,
                                this.typePageSize
                            ),
                            this.selectTypes()
                        ]);

                        await this.getShopList(1, this.pageSize);
                    } catch (error) {
                        this.$message.error('二级分类删除失败，请稍后重试');
                    }
                },

                delTypeNew: async function (id) {
                    try {
                        await delHeadTypeNew({ id: id });
                        this.$message.success('一级分类删除成功');

                        await Promise.all([
                            this.getHeadTypeNewList(),
                            this.getShopTypeList(
                                this.typePages,
                                this.typePageSize
                            ),
                            this.selectTypes()
                        ]);

                        await this.getShopList(1, this.pageSize);
                    } catch (error) {
                        this.$message.error('一级分类删除失败，请稍后重试');
                    }
                }
            },

            created: function () {
                this.bootstrap();
            }
        });
    }

    function handleWindowLoad() {
        window.removeEventListener('load', handleWindowLoad);
        mountHeadNavigationApp();
    }

    if (document.readyState === 'complete') {
        mountHeadNavigationApp();
    } else {
        window.addEventListener('load', handleWindowLoad);
    }
})(window);
