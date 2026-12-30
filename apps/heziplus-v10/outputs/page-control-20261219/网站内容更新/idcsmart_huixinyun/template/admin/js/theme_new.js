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


    var themeKeys = [
        'head', 'banner', 'block', 'shop', 'cloudshop', 'scheme',
        'selectMy', 'foundation', 'news', 'footerCart', 'footer', 'cooperation', 'side'
    ];

    var trackMotions = new WeakMap();
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

    function paintTrack(track, motion) {
        var position = Math.max(.035, Math.min(.965, motion.position));
        var stretch = Math.min(.11, Math.abs(motion.velocity) * .055);
        track.style.setProperty('--theme-position', position * 100 + '%');
        track.style.setProperty('--theme-stretch-x', 1 + stretch);
        track.style.setProperty('--theme-stretch-y', 1 - stretch * .67);
    }

    function moveTrack(track, motion, time) {
        var elapsed = Math.min(.038, Math.max(0, (time - motion.frameTime) / 1000));
        motion.frameTime = time;
        while (elapsed > 0) {
            var step = Math.min(.008, elapsed);
            motion.velocity += ((motion.target - motion.position) * 230 - motion.velocity * 18.5) * step;
            motion.position += motion.velocity * step;
            elapsed -= step;
        }

        if (reducedMotion && reducedMotion.matches ||
            Math.abs(motion.target - motion.position) < .0007 && Math.abs(motion.velocity) < .012) {
            motion.position = motion.target;
            motion.velocity = 0;
            motion.frame = 0;
        } else {
            motion.frame = window.requestAnimationFrame(function (nextTime) { moveTrack(track, motion, nextTime); });
        }
        paintTrack(track, motion);
    }

    var themeMotion = {
        mounted: function (track, binding) {
            var motion = { position: binding.value.position, target: binding.value.position, velocity: 0, frame: 0, dragging: false };
            trackMotions.set(track, motion);
            paintTrack(track, motion);
        },
        updated: function (track, binding) {
            var value = binding.value;
            var motion = trackMotions.get(track);
            if (motion.target === value.position && motion.dragging === value.dragging) return;
            var time = performance.now();
            motion.target = value.position;

            if (value.dragging || reducedMotion && reducedMotion.matches) {
                window.cancelAnimationFrame(motion.frame);
                motion.frame = 0;
                var interval = Math.max(8, time - (motion.sampleTime || 0));
                var speed = value.dragging && motion.dragging && interval < 120
                    ? (value.position - motion.position) * 1000 / interval
                    : 0;
                motion.velocity = Math.max(-1.85, Math.min(1.85, speed));
                motion.position = value.position;
                motion.sampleTime = time;
                motion.dragging = value.dragging;
                paintTrack(track, motion);
                return;
            }

            // Keep the release velocity only while the gesture is still moving.
            if (motion.dragging) motion.velocity *= Math.max(0, 1 - (time - motion.sampleTime) / 125);
            motion.dragging = false;
            if (!motion.frame) {
                motion.frameTime = time;
                motion.frame = window.requestAnimationFrame(function (nextTime) { moveTrack(track, motion, nextTime); });
            }
        },
        beforeUnmount: function (track) {
            var motion = trackMotions.get(track);
            if (motion) window.cancelAnimationFrame(motion.frame);
            trackMotions.delete(track);
        }
    };

    function pointerPosition(drag, clientX) {
        var edge = .5 / drag.stops;
        return Math.max(edge, Math.min(1 - edge, (clientX - drag.left) / drag.width));
    }

    function mountThemeManager() {
        var root = document.querySelector('#content');

        if (!root || root.__themeVueMounted) {
            return;
        }

        root.__themeVueMounted = true;

        var getThemeRequest = window.getTheme;
        var updateThemeRequest = window.updateTheme;

        window.HuixinAdmin.mount(root, {
            directives: { themeMotion: themeMotion },
            data: function () {
                return {
                    sections: [],
                    memberTheme: {id:14, key:'memberCenter', name:'会员中心', description:'主题 1 为盒子云样式，切换时商品目录随主题调整布局。', member:true, maxStyles:1, itemin:0},
                    memberSaving: false, memberLoading: true, memberError: false,
                    loading: false,
                    saving: false,
                    savedSnapshot: '',
                    loadError: '',
                    saveError: '',
                    showSavedMessage: false,
                    pointerDrag: typeof window.PointerEvent === 'function',
                    drag: null,

                    definitions: [
                        {
                            id: 1,
                            name: '头部板块区域',
                            maxStyles: 2,
                            description: '控制首页顶部导航和首屏头部区域的展示样式。'
                        },
                        {
                            id: 2,
                            name: 'Banner 区域',
                            maxStyles: 2,
                            description: '控制首页主视觉轮播和焦点内容区域。'
                        },
                        {
                            id: 3,
                            name: '快捷方块区域',
                            maxStyles: 3,
                            description: '控制首页快捷入口方块的布局和视觉样式。'
                        },
                        {
                            id: 4,
                            name: '推荐商品区域',
                            maxStyles: 2,
                            description: '控制推荐云产品和营销商品的展示样式。'
                        },
                        {
                            id: 5,
                            name: '云市场区域',
                            maxStyles: 1,
                            description: '控制云市场标签及应用入口板块。'
                        },
                        {
                            id: 6,
                            name: '解决方案区域',
                            maxStyles: 1,
                            description: '控制行业解决方案和业务场景展示板块。'
                        },
                        {
                            id: 7,
                            name: '选择我们区域',
                            maxStyles: 2,
                            description: '控制企业优势、服务能力和信任背书板块。'
                        },
                        {
                            id: 8,
                            name: '基础设施区域',
                            maxStyles: 2,
                            description: '风格 1 显示平面地图，风格 2 显示可旋转的 3D 地球。两种风格共用数据中心位置和节点说明。'
                        },
                        {
                            id: 9,
                            name: '新闻板块区域',
                            maxStyles: 2,
                            description: '控制新闻资讯和公告内容板块。'
                        },
                        {
                            id: 10,
                            name: '底部卡片区域',
                            maxStyles: 1,
                            description: '控制首页靠近底部的推广卡片区域。'
                        },
                        {
                            id: 11,
                            name: '网站底部区域',
                            maxStyles: 2,
                            description: '控制网站底部导航、版权和联系方式布局。'
                        },
                        {
                            id: 12,
                            name: '合作伙伴区域',
                            maxStyles: 2,
                            description: '控制合作伙伴品牌展示区域。'
                        },
                        {
                            id: 13,
                            name: '侧边主题区域',
                            maxStyles: 1,
                            description: '控制前台侧边主题和快捷功能区域。'
                        }
                    ]
                };
            },

            computed: {
                sectionGroups: function () {
                    var sections = this.sections.slice().sort(function (left, right) { return left.id - right.id; });
                    var footer = [10, 11, 13];
                    return [
                        { area: 'entry', name: '页头与入口', items: sections.filter(function (item) { return item.id <= 3; }).concat(this.memberTheme) },
                        { area: 'content', name: '首页内容', items: sections.filter(function (item) { return item.id > 3 && !footer.includes(item.id); }) },
                        { area: 'footer', name: '页脚与侧边', items: sections.filter(function (item) { return footer.includes(item.id); }) }
                    ].filter(function (group) { return group.items.length > 0; });
                },

                hasUnsavedChanges: function () {
                    if (!this.savedSnapshot) {
                        return false;
                    }

                    return this.createSnapshot() !== this.savedSnapshot;
                }
            },

            methods: {
                async loadMember() {
                    this.memberLoading = true
                    this.memberError = false
                    try {
                        this.memberTheme.itemin = Number((await readThemePair()).client_url)
                    } catch (error) {
                        this.memberError = true
                    } finally {
                        this.memberLoading = false
                    }
                },
                async saveMember(next) {
                    if (this.memberLoading || this.memberSaving || this.memberError) return
                    this.memberSaving = true
                    const previous = this.memberTheme.itemin
                    this.memberTheme.itemin = next
                    try {
                        await changeTheme('client_url', next)
                        this.$message.success('会员中心主题已保存')
                    } catch (error) {
                        this.memberTheme.itemin = previous
                        this.$message.error('会员中心主题保存失败，请重试')
                    } finally {
                        this.memberSaving = false
                    }
                },
                sliderMotion: function (item) {
                    var dragging = Boolean(this.drag && this.drag.key === item.key && this.drag.moved);
                    return {
                        position: dragging ? this.drag.position : (item.itemin + .5) / (item.maxStyles + 1),
                        dragging: dragging
                    };
                },

                startSliderDrag: function (event, item) {
                    if (!event.isPrimary || event.button !== 0 || this.drag || this.loading) return;
                    var track = event.currentTarget;
                    var bounds = track.getBoundingClientRect();
                    if (!bounds.width) return;

                    track.setPointerCapture(event.pointerId);
                    this.drag = {
                        key: item.key, pointerId: event.pointerId, startX: event.clientX,
                        left: bounds.left, width: bounds.width, stops: item.maxStyles + 1,
                        moved: false, position: 0
                    };
                },

                moveSliderDrag: function (event) {
                    var drag = this.drag;
                    if (!drag || drag.pointerId !== event.pointerId) return;
                    if (!drag.moved && Math.abs(event.clientX - drag.startX) < 4) return;
                    drag.position = pointerPosition(drag, event.clientX);
                    drag.moved = true;
                },

                endSliderDrag: function (event, item, commit) {
                    var drag = this.drag;
                    if (!drag || drag.key !== item.key || drag.pointerId !== event.pointerId) return;
                    this.drag = null;
                    if (!commit || this.loading) return;

                    var value = Math.floor(pointerPosition(drag, event.clientX) * drag.stops);
                    var track = event.currentTarget.parentElement;
                    this.selectStyle(item, value);
                    this.$nextTick(function () {
                        var input = track.querySelectorAll('input[type="radio"]')[value];
                        if (input) input.focus({ preventScroll: true });
                    });
                },

                selectStyle: function (item, value) {
                    var next = Number(value);
                    if (this.loading || !this.savedSnapshot || !Number.isInteger(next) ||
                        next < 0 || next > item.maxStyles || item.itemin === next) return;

                    if (item.member) return this.saveMember(next);
                    item.itemin = next;
                    this.saveError = '';
                    this.saveTheme();
                },

                buildDefaultSections: function () {
                    return this.definitions.map(function (item) {
                        return {
                            id: item.id,
                            key: String(item.id),
                            itemin: 0,
                            name: item.name,
                            maxStyles: item.maxStyles,
                            description: item.description
                        };
                    });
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
                    if (!response || !response.data || typeof response.data !== 'object') {
                        return false;
                    }

                    var code = response.data.code;
                    if (code === undefined || code === null || code === '') code = response.data.status;

                    if (code === undefined || code === null || code === '') {
                        return true;
                    }

                    code = Number(code);

                    return code === 0 || code === 200 || code === 1000;
                },

                resolveDefinition: function (key, index) {
                    var numericKey = Number(key);

                    var matched = this.definitions.find(function (item) {
                        return item.id === numericKey || themeKeys[item.id - 1] === key;
                    });

                    return matched ||
                        this.definitions[index] || {
                            id: index + 1,
                            name: '首页板块 ' + (index + 1),
                            maxStyles: 1,
                            description: '接口返回的自定义首页板块。'
                        };
                },

                normalizeSections: function (source) {
                    var vm = this;
                    var entries = [];

                    if (Array.isArray(source)) {
                        entries = source.map(function (value, index) {
                            if (
                                value &&
                                typeof value === 'object' &&
                                value.key !== undefined
                            ) {
                                return [
                                    String(value.key),
                                    value.itemin !== undefined
                                        ? value.itemin
                                        : value.value
                                ];
                            }

                            return [String(index + 1), value];
                        });
                    } else if (
                        source &&
                        typeof source === 'object'
                    ) {
                        entries = Object.entries(source);
                    }

                    if (!entries.length) {
                        return this.buildDefaultSections();
                    }

                    return entries.map(function (entry, index) {
                        var key = entry[0];
                        var value = Number(entry[1]);
                        var definition = vm.resolveDefinition(key, index);
                        var normalizedValue = Number.isFinite(value)
                            ? value
                            : 0;

                        if (
                            normalizedValue < 0 ||
                            normalizedValue > definition.maxStyles
                        ) {
                            normalizedValue = 0;
                        }

                        return {
                            id: definition.id,
                            key: key,
                            itemin: normalizedValue,
                            name: definition.name,
                            maxStyles: definition.maxStyles,
                            description: definition.description
                        };
                    });
                },

                createSnapshot: function () {
                    return JSON.stringify(
                        this.sections.map(function (item) {
                            return {
                                key: item.key,
                                itemin: Number(item.itemin) || 0
                            };
                        })
                    );
                },

                setSavedSnapshot: function () {
                    this.savedSnapshot = this.createSnapshot();
                },

                getThemeConfig: async function (options) {
                    var opts = options || {};

                    if (typeof getThemeRequest !== 'function') {
                        throw new Error('未找到 getTheme 接口方法');
                    }

                    if (!opts.silent) {
                        this.loadError = '';
                        this.loading = true;
                    }

                    try {
                        var response = await getThemeRequest({
                            type: 'index'
                        });

                        if (
                            response &&
                            response.data &&
                            Number(response.data.code) === 1001
                        ) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取首页风格配置失败'
                                )
                            );
                        }

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '获取首页风格配置失败'
                                )
                            );
                        }

                        this.sections = this.normalizeSections(
                            this.getResponseData(response)
                        );

                        this.setSavedSnapshot();
                    } catch (error) {
                        if (!opts.silent) {
                            this.sections = [];
                            this.loadError = error && error.message
                                ? error.message
                                : '获取首页风格配置失败，请稍后重试';
                        }

                        throw error;
                    } finally {
                        if (!opts.silent) {
                            this.loading = false;
                        }
                    }
                },

                reloadTheme: async function () {
                    if (this.loading || this.saving) {
                        return;
                    }

                    try {
                        await this.getThemeConfig();
                    } catch (error) {
                        // 错误已在 getThemeConfig 中提示。
                    }
                },

                restoreSavedTheme: function () {
                    if (!this.savedSnapshot) {
                        return;
                    }

                    var savedItems = JSON.parse(this.savedSnapshot);
                    var savedMap = {};

                    savedItems.forEach(function (item) {
                        savedMap[item.key] = Number(item.itemin) || 0;
                    });

                    this.sections = this.sections.map(function (item) {
                        return Object.assign({}, item, {
                            itemin:
                                savedMap[item.key] !== undefined
                                    ? savedMap[item.key]
                                    : item.itemin
                        });
                    });

                    this.saveError = '';
                },

                buildBackendData: function () {
                    return this.sections.reduce(function (result, item) {
                        result[item.key] = Number(item.itemin) || 0;
                        return result;
                    }, {});
                },

                saveTheme: async function () {
                    if (
                        this.saving ||
                        this.loading ||
                        !this.hasUnsavedChanges
                    ) {
                        return;
                    }

                    this.showSavedMessage = false;
                    if (typeof updateThemeRequest !== 'function') {
                        this.saveError = '未找到 updateTheme 接口方法';
                        return;
                    }

                    this.saveError = '';
                    this.saving = true;
                    var submitted = this.createSnapshot();

                    try {
                        var payload = {
                            types: 'index',
                            data: this.buildBackendData()
                        };

                        var response = await updateThemeRequest(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(
                                    response,
                                    '保存首页风格配置失败'
                                )
                            );
                        }

                        this.savedSnapshot = submitted;
                        this.showSavedMessage = !this.hasUnsavedChanges;
                    } catch (error) {
                        if (this.createSnapshot() === submitted) {
                            this.saveError = error && error.message
                                ? error.message
                                : '保存首页风格配置失败，请稍后重试';
                        }
                    } finally {
                        this.saving = false;
                    }

                    // A later selection must be sent after the earlier request settles.
                    if (this.hasUnsavedChanges && this.createSnapshot() !== submitted) {
                        return this.saveTheme();
                    }
                }
            },

            created: function () {
                this.loadMember();
                this.getThemeConfig().catch(function () {
                    // Loading errors are presented by getThemeConfig and the retry state.
                });
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            mountThemeManager
        );
    } else {
        mountThemeManager();
    }
})(window, document);
