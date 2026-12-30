(function (window, document) {
    'use strict';

    function mountLevelManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__levelVueMounted) {
            return;
        }

        root.__levelVueMounted = true;

        var columns = [
            // {
            //     colKey: 'id',
            //     title: '编号',
            //     width: 90,
            //     align: 'center'
            // },
            {
                colKey: 'leve',
                title: '会员等级',
                minWidth: 220,
                cell: 'level'
            },
            {
                colKey: 'money',
                title: '消费门槛',
                minWidth: 220,
                cell: 'money'
            },
            {
                colKey: 'Instructions',
                title: '等级介绍',
                minWidth: 360,
                cell: 'instructions',
                ellipsis: true
            },
            {
                colKey: 'status',
                title: '状态',
                width: 120,
                cell: 'status',
                align: 'center'
            },
            {
                colKey: 'op',
                title: '操作',
                width: 180,
                cell: 'op',
                align: 'center'
            }
        ];

        window.HuixinAdmin.mount(root, {
            data: function () {
                return {
                    levelList: [],
                    columns: columns,
                    tableLoading: false
                };
            },

            computed: {
                editingCount: function () {
                    return this.levelList.filter(function (item) {
                        return Boolean(item.editing);
                    }).length;
                }
            },

            methods: {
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

                normalizeRow: function (item) {
                    var row = Object.assign({}, item || {});

                    row.id = Number(row.id);
                    row.leve = row.leve || '';
                    row.money =
                        row.money === null || row.money === undefined
                            ? ''
                            : String(row.money);
                    row.Instructions = row.Instructions || '';
                    row.editing = false;
                    row.saving = false;
                    row.originalData = null;

                    return row;
                },

                getVipLevelList: async function () {
                    this.tableLoading = true;

                    try {
                        var response = await getVipLevel({ sort: 'desc' });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取会员等级失败'
                                )
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : Array.isArray(responseData)
                                ? responseData
                                : [];

                        this.levelList = list
                            .map(this.normalizeRow)
                            .sort(function (a, b) {
                                return Number(b.id) - Number(a.id);
                            });
                    } catch (error) {
                        this.levelList = [];

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取会员等级失败，请稍后重试'
                        );
                    } finally {
                        this.tableLoading = false;
                    }
                },

                refreshList: async function () {
                    if (this.editingCount > 0) {
                        this.$message.warning(
                            '请先保存或取消当前正在编辑的等级'
                        );
                        return;
                    }

                    await this.getVipLevelList();

                    if (this.levelList.length) {
                        this.$message.success('会员等级列表已刷新');
                    }
                },

                enableEdit: function (row) {
                    if (this.hasOtherEditingRow(row.id)) {
                        this.$message.warning(
                            '请先保存或取消其他正在编辑的等级'
                        );
                        return;
                    }

                    row.originalData = {
                        money: row.money,
                        Instructions: row.Instructions
                    };

                    row.editing = true;
                    this.$nextTick(function () {
                        var input = this.$el.querySelector('.money-field input');
                        if (input) input.focus();
                    });
                },

                cancelEdit: function (row) {
                    if (row.saving) {
                        return;
                    }

                    if (row.originalData) {
                        row.money = row.originalData.money;
                        row.Instructions =
                            row.originalData.Instructions;
                    }

                    row.originalData = null;
                    row.editing = false;
                },

                normalizeMoney: function (row) {
                    var text = String(row.money || '')
                        .replace(/,/g, '')
                        .trim();

                    if (!text) {
                        row.money = '';
                        return;
                    }

                    var number = Number(text);

                    if (!Number.isFinite(number)) {
                        return;
                    }

                    row.money = String(
                        Math.round(number * 100) / 100
                    );
                },

                validateRow: function (row) {
                    var moneyText = String(row.money || '')
                        .replace(/,/g, '')
                        .trim();

                    if (!moneyText) {
                        this.$message.warning('请输入消费门槛');
                        return false;
                    }

                    var money = Number(moneyText);

                    if (!Number.isFinite(money)) {
                        this.$message.warning(
                            '消费门槛必须是有效数字'
                        );
                        return false;
                    }

                    if (money < 0) {
                        this.$message.warning(
                            '消费门槛不能小于 0'
                        );
                        return false;
                    }

                    if (
                        !String(row.Instructions || '').trim()
                    ) {
                        this.$message.warning('请输入等级介绍');
                        return false;
                    }

                    return true;
                },

                saveRow: async function (row) {
                    if (
                        row.saving ||
                        !this.validateRow(row)
                    ) {
                        return;
                    }

                    row.saving = true;

                    try {
                        var payload = {
                            id: row.id,
                            money: Number(
                                String(row.money).replace(/,/g, '')
                            ),
                            leve: row.leve,
                            Instructions: String(
                                row.Instructions || ''
                            ).trim()
                        };

                        var response = await addVipLevel(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存会员等级失败'
                                )
                            );
                        }

                        row.money = String(payload.money);
                        row.Instructions = payload.Instructions;
                        row.originalData = null;
                        row.editing = false;

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                '会员等级保存成功'
                            )
                        );
                    } catch (error) {
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '保存会员等级失败，请稍后重试'
                        );
                    } finally {
                        row.saving = false;
                    }
                },

                hasOtherEditingRow: function (id) {
                    return this.levelList.some(function (item) {
                        return (
                            item.id !== id &&
                            Boolean(item.editing)
                        );
                    });
                },

                formatMoney: function (value) {
                    var number = Number(
                        String(value || 0).replace(/,/g, '')
                    );

                    if (!Number.isFinite(number)) {
                        return '0.00';
                    }

                    return number.toLocaleString(
                        'zh-CN',
                        {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        }
                    );
                },

                getLevelMark: function (row) {
                    var name = String(row.leve || '').trim();

                    if (name) {
                        return name.charAt(0).toUpperCase();
                    }

                    return String(row.id || '-');
                },

                goIndex: function () {
                    window.location.href = 'index.htm';
                }
            },

            created: function () {
                this.getVipLevelList();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountLevelManager
        );
    } else {
        mountLevelManager();
    }
})(window, document);
