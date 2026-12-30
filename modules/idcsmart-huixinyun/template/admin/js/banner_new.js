(function (window, document) {
    'use strict';

    function mountBannerManager() {
        var root = document.getElementsByClassName('newscreat')[0];

        if (!root || root.__bannerVueMounted) {
            return;
        }

        root.__bannerVueMounted = true;

        /*
         * 轻量 VS Code 风格编辑器。
         * CodeMirror 加载失败时会自动退化为原生 textarea，不阻塞表单使用。
         */
        var miniCodeEditor = {
            emits: ['update:modelValue', 'save'],
            props: {
                modelValue: {
                    type: String,
                    default: ''
                },
                filename: {
                    type: String,
                    default: 'snippet.html'
                },
                placeholder: {
                    type: String,
                    default: ''
                },
                height: {
                    type: Number,
                    default: 150
                }
            },

            data: function () {
                return {
                    resizeObserver: null,
                    lineCount: 1,
                    cursorLine: 1,
                    cursorColumn: 1,
                    hasFocus: false,
                    isFullscreen: false
                };
            },

            computed: {
                editorBodyStyle: function () {
                    return {
                        height: this.isFullscreen
                            ? 'calc(100vh - 90px)'
                            : Math.max(110, Number(this.height) || 150) + 'px'
                    };
                }
            },

            watch: {
                modelValue: function (nextValue) {
                    var content = String(nextValue || '');

                    if (this.editor && this.editor.getValue() !== content) {
                        var cursor = this.editor.getCursor();
                        this.editor.setValue(content);
                        this.editor.setCursor(cursor);
                        this.updateEditorStatus();
                    }
                }
            },

            mounted: function () {
                this.initEditor();
            },

            beforeUnmount: function () {
                if (this.resizeObserver) {
                    this.resizeObserver.disconnect();
                    this.resizeObserver = null;
                }

                if (this.editor) {
                    this.editor.toTextArea();
                    this.editor = null;
                }
            },

            methods: {
                initEditor: function () {
                    var vm = this;
                    var textarea = this.$refs.textarea;

                    if (!textarea || !window.CodeMirror) {
                        return;
                    }

                    // CodeMirror keeps mutable DOM and selection state outside Vue's reactive data.
                    this.editor = window.CodeMirror.fromTextArea(textarea, {
                        value: String(this.modelValue || ''),
                        mode: 'htmlmixed',
                        theme: 'material-darker',
                        lineNumbers: true,
                        lineWrapping: true,
                        matchBrackets: true,
                        autoCloseBrackets: true,
                        styleActiveLine: true,
                        indentUnit: 2,
                        tabSize: 2,
                        indentWithTabs: false,
                        scrollbarStyle: 'native',
                        placeholder: this.placeholder,
                        extraKeys: {
                            Tab: function (cm) {
                                if (cm.somethingSelected()) {
                                    cm.indentSelection('add');
                                } else {
                                    cm.replaceSelection('  ', 'end', '+input');
                                }
                            },
                            'Shift-Tab': 'indentLess',
                            'Ctrl-S': function () {
                                vm.$emit('save');
                            },
                            'Cmd-S': function () {
                                vm.$emit('save');
                            },
                            F11: function () {
                                vm.toggleFullscreen();
                            },
                            Esc: function () {
                                if (vm.isFullscreen) {
                                    vm.toggleFullscreen(false);
                                }
                            }
                        }
                    });

                    this.editor.setValue(String(this.modelValue || ''));

                    this.editor.on('change', function (cm) {
                        var nextValue = cm.getValue();

                        if (nextValue !== vm.modelValue) {
                            vm.$emit('update:modelValue', nextValue);
                        }

                        vm.updateEditorStatus();
                    });

                    this.editor.on('cursorActivity', function () {
                        vm.updateEditorStatus();
                    });

                    this.editor.on('focus', function () {
                        vm.hasFocus = true;
                    });

                    this.editor.on('blur', function () {
                        vm.hasFocus = false;
                    });

                    if (window.ResizeObserver) {
                        this.resizeObserver = new window.ResizeObserver(function () {
                            vm.refreshEditor();
                        });
                        this.resizeObserver.observe(this.$el);
                    }

                    this.updateEditorStatus();
                    this.refreshEditor();
                },

                handleFallbackInput: function (event) {
                    var nextValue = event && event.target
                        ? event.target.value
                        : '';

                    this.$emit('update:modelValue', nextValue);
                    this.lineCount = String(nextValue || '').split(/\r?\n/).length;
                },

                updateEditorStatus: function () {
                    if (!this.editor) {
                        return;
                    }

                    var cursor = this.editor.getCursor();
                    this.lineCount = this.editor.lineCount();
                    this.cursorLine = cursor.line + 1;
                    this.cursorColumn = cursor.ch + 1;
                },

                refreshEditor: function () {
                    var vm = this;

                    if (!this.editor) {
                        return;
                    }

                    this.$nextTick(function () {
                        window.setTimeout(function () {
                            if (vm.editor) {
                                vm.editor.refresh();
                            }
                        }, 0);
                    });
                },

                focusEditor: function () {
                    if (this.editor) {
                        this.editor.focus();
                    } else if (this.$refs.textarea) {
                        this.$refs.textarea.focus();
                    }
                },

                toggleFullscreen: function (forceValue) {
                    this.isFullscreen = typeof forceValue === 'boolean'
                        ? forceValue
                        : !this.isFullscreen;

                    this.refreshEditor();
                    this.focusEditor();
                }
            },

            template: [
                '<div class="mini-code-editor"',
                ' :class="{ \'is-focused\': hasFocus, \'is-fullscreen\': isFullscreen }">',
                    '<div class="mini-code-toolbar">',
                        '<div class="mini-code-file">',
                            '<span class="mini-code-file-icon">&lt;/&gt;</span>',
                            '<span class="mini-code-file-name">{{ filename }}</span>',
                            '<span class="mini-code-dirty-dot" title="内容会随表单一起保存"></span>',
                        '</div>',
                        '<div class="mini-code-actions">',
                            '<span class="mini-code-language">HTML / CSS</span>',
                            '<ha-button html-type="button" theme="default" variant="outline" size="small" class="mini-code-action"',
                            ' @click="toggleFullscreen()"',
                            ' :title="isFullscreen ? \'退出全屏（Esc）\' : \'全屏编辑（F11）\'">',
                                '{{ isFullscreen ? \'收起\' : \'展开\' }}',
                            '</ha-button>',
                        '</div>',
                    '</div>',
                    '<div class="mini-code-body" :style="editorBodyStyle" @click="focusEditor">',
                        '<textarea ref="textarea"',
                        ' class="mini-code-fallback"',
                        ' :value="modelValue"',
                        ' :placeholder="placeholder"',
                        ' @input="handleFallbackInput"></textarea>',
                    '</div>',
                    '<div class="mini-code-statusbar">',
                        '<div>行 {{ cursorLine }}，列 {{ cursorColumn }}</div>',
                        '<div>{{ lineCount }} 行 · 空格: 2 · UTF-8</div>',
                    '</div>',
                '</div>'
            ].join('')
        };

        var hasDisplaySettings = Boolean(window.HXOriginal && window.HXOriginal.mixin);
        var columns = [
            {
                colKey: 'drag',
                title: '排序',
                width: 72,
                cell: 'drag-col',
                align: 'center'
            },
            {
                colKey: 'img',
                title: '轮播媒体',
                width: 220,
                cell: 'img'
            },
            {
                colKey: 'title',
                title: '样式预览',
                width: 140,
                cell: 'title',
                align: 'center'
            },
            {
                colKey: 'url',
                title: '跳转链接',
                minWidth: 260,
                cell: 'url',
                ellipsis: true
            },
            {
                colKey: 'time',
                title: '添加时间',
                width: 180,
                cell: 'time'
            },
            {
                colKey: 'hxstate',
                title: '前台展示',
                width: 126,
                cell: 'hxstate',
                align: 'center'
            },
            {
                colKey: 'op',
                title: '操作',
                width: hasDisplaySettings ? 232 : 150,
                fixed: 'right',
                cell: 'op',
                align: 'center'
            }
        ];

        if (!hasDisplaySettings) columns = columns.filter(function (column) { return column.colKey !== 'hxstate'; });

        window.HuixinAdmin.mount(root, {
            mixins: hasDisplaySettings ? [window.HXOriginal.mixin('banner')] : [],
            components: { HxConfig: window.HXConfig, 'mini-code-editor': miniCodeEditor },
            data: function () {
                return {
                    bannerList: [],
                    columns: columns,
                    hasDisplaySettings: hasDisplaySettings,

                    visible: false,
                    tableLoading: false,
                    detailLoading: false,
                    confirmLoading: false,

                    pagination: 0,
                    pageSize: 5,
                    pages: 1,

                    tableKey: 0,
                    isDragging: false,
                    deletingIds: {},

                    newBanner: this.createDefaultBanner(),
                    bannerSamples: {
                        title: [],
                        small: [],
                        details: []
                    },
                    sampleLoading: false,
                    sampleDialogVisible: false,
                    sampleDialogField: 'title',
                    samplePage: 1,
                    samplePageSize: 6,
                    selectedSampleRefs: this.createDefaultSampleRefs(),
                    listPreviewVisible: false,
                    listPreviewBanner: {},
                    previewTextSyncHandlers: {},
                    inlinePreviewEditing: {
                        title: false,
                        small: false,
                        details: false
                    },
                    inlinePreviewSources: {
                        title: '',
                        small: '',
                        details: ''
                    },
                    previewTextEndTimers: {},

                    pluginName: 'idcsmart_huixinyun',
                    uploadUrl: '',
                    uploadHeaders: {
                        Authorization: 'Bearer ' + (localStorage.getItem('backJwt') || '')
                    },
                    autoUpload: true,
                    display: 'file',
                    abridgeName: [10, 8]
                };
            },

            computed: {
                dialogTitle: function () {
                    return this.newBanner.id ? '编辑轮播图' : '添加轮播图';
                },

                sampleDialogSamples: function () {
                    return this.bannerSamples[this.sampleDialogField] || [];
                },

                samplePageCount: function () {
                    return Math.max(1, Math.ceil(this.sampleDialogSamples.length / this.samplePageSize));
                },

                sampleDialogPageSamples: function () {
                    var start = (this.samplePage - 1) * this.samplePageSize;

                    return this.sampleDialogSamples.slice(
                        start,
                        start + this.samplePageSize
                    );
                },

                sampleDialogTitle: function () {
                    var labels = {
                        title: '标题样板库',
                        small: '顶部小标签样板库',
                        details: '轮播图描述样板库'
                    };

                    return labels[this.sampleDialogField] || '轮播图样板库';
                },

                sampleDialogPreviewText: function () {
                    var labels = {
                        title: '标题预览',
                        small: '标签预览',
                        details: '详情预览'
                    };

                    return labels[this.sampleDialogField] || '样式预览';
                },

                imageCount: function () {
                    var vm = this;
                    return this.bannerList.filter(function (item) {
                        return vm.isImage(item.img);
                    }).length;
                },

                videoCount: function () {
                    var vm = this;
                    return this.bannerList.filter(function (item) {
                        return vm.isVideo(item.img);
                    }).length;
                }
            },

            methods: {
                createDefaultBanner: function () {
                    return {
                        id: null,
                        title: '新轮播图',
                        small: '',
                        details: '',
                        url: '/',
                        img: ''
                    };
                },

                createDefaultSampleRefs: function () {
                    return {
                        title: { path: '', content: '' },
                        small: { path: '', content: '' },
                        details: { path: '', content: '' }
                    };
                },

                resetSelectedSampleRefs: function () {
                    this.selectedSampleRefs = this.createDefaultSampleRefs();
                },

                loadBannerSamples: async function (options) {
                    var opts = options || {};

                    if (this.sampleLoading) {
                        return;
                    }

                    this.sampleLoading = true;

                    try {
                        var response = await getBannerSamples();

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(response, '读取预设样板失败')
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var fields = ['title', 'small', 'details'];
                        var normalizedSamples = {};

                        fields.forEach(function (field) {
                            normalizedSamples[field] = Array.isArray(responseData[field])
                                ? responseData[field]
                                    .filter(function (sample) {
                                        return sample
                                            && typeof sample.file === 'string'
                                            && typeof sample.content === 'string';
                                    })
                                    .map(function (sample) {
                                        var label = sample.content.match(/^\s*<!--\s*样板[：:]\s*([^<>\r\n]+?)\s*-->/);
                                        var isOriginalTitle = field === 'title' && sample.file === 'demo.html';
                                        return Object.assign({}, sample, {
                                            name: label ? label[1] : (isOriginalTitle ? '年中活动 · 经典标题' : sample.file),
                                            path: typeof sample.path === 'string'
                                                ? sample.path
                                                : '/plugins/addon/idcsmart_huixinyun/'
                                                    + 'sample/index/banner/'
                                                    + field + '/'
                                                    + sample.file
                                        });
                                    })
                                    .sort(function (a, b) {
                                        return a.file.localeCompare(b.file, 'en', { numeric: true });
                                    })
                                : [];
                        });

                        this.bannerSamples = normalizedSamples;

                        this.samplePage = Math.min(this.samplePage, this.samplePageCount);
                    } catch (error) {
                        this.bannerSamples = {
                            title: [],
                            small: [],
                            details: []
                        };

                        if (!opts.silent) {
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '读取预设样板失败，请稍后重试'
                            );
                        }
                    } finally {
                        this.sampleLoading = false;
                    }
                },

                openSampleDialog: function (field) {
                    var allowedFields = ['title', 'small', 'details'];

                    if (allowedFields.indexOf(field) === -1) {
                        return;
                    }

                    this.sampleDialogField = field;
                    this.samplePage = 1;
                    this.sampleDialogVisible = true;
                },

                closeSampleDialog: function () {
                    this.sampleDialogVisible = false;
                    this.samplePage = 1;
                },

                openListStylePreview: function (banner) {
                    this.listPreviewBanner = Object.assign({}, banner || {});
                    this.listPreviewVisible = true;
                },

                closeListStylePreview: function () {
                    this.listPreviewVisible = false;
                    this.listPreviewBanner = {};
                },

                onSamplePageChange: function (page) {
                    this.samplePage = Math.min(Math.max(page, 1), this.samplePageCount);
                    this.$nextTick(function () {
                        var grid = this.$refs.samplePageGrid;
                        if (grid) {
                            grid.closest('.arco-modal-body').scrollTop = 0;
                            grid.focus({ preventScroll: true });
                        }
                    });
                },

                chooseBannerSample: function (sample) {
                    var field = this.sampleDialogField;
                    var allowedFields = ['title', 'small', 'details'];

                    if (
                        allowedFields.indexOf(field) === -1
                        || !sample
                        || typeof sample.content !== 'string'
                    ) {
                        this.$message.warning('当前样板不可用');
                        return;
                    }

                    this.newBanner[field] = sample.content;
                    this.selectedSampleRefs[field] = {
                        path: sample.path,
                        content: sample.content
                    };
                    this.sampleDialogVisible = false;
                    this.samplePage = 1;
                    this.$message.success('已应用样板：' + sample.name);
                },

                /**
                 * 判断字段内容是否包含可预览的 HTML 或 CSS。
                 * 普通文本不会显示预览区域。
                 */
                shouldShowCodePreview: function (value) {
                    var content = String(value || '').trim();

                    if (!content) {
                        return false;
                    }

                    var hasHtmlTag = /<\/?[a-z][a-z0-9-]*(?:\s[^<>]*?)?\/?>/i.test(content);
                    var hasStyleTag = /<style\b[^>]*>[\s\S]*?<\/style>/i.test(content);
                    var hasCssRule = /(?:^|})\s*(?:[#.][a-z_-][\w-]*|[a-z][\w-]*|\[[^\]]+\]|:[a-z-]+|[a-z][\w-]*\s+[#.][\w-]+)[^{]*\{[^{}]*:[^{}]*\}/im.test(content);
                    var hasInlineStyle = /\sstyle\s*=\s*(?:"[^"]*"|'[^']*')/i.test(content);

                    return hasHtmlTag || hasStyleTag || hasCssRule || hasInlineStyle;
                },

                /**
                 * 删除预览内容中的可执行或高风险标签。
                 * iframe 的 sandbox 与 CSP 仍是主要隔离层。
                 */
                sanitizePreviewContent: function (value) {
    return String(value || '')
        // 删除注释
        .replace(/<!--[\s\S]*?-->/g, '')

        // 删除完整 script 标签及内容
        .replace(
            /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,
            ''
        )

        // 删除残留、未闭合、自闭合 script 标签
        .replace(
            /<\/?script\b[^>]*>/gi,
            ''
        )

        // 删除高风险嵌入标签
        .replace(
            /<(iframe|object|embed|applet)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
            ''
        )
        .replace(
            /<\/?(iframe|object|embed|applet)\b[^>]*>/gi,
            ''
        )

        // 删除可能加载外部资源或修改文档环境的标签
        .replace(/<link\b[^>]*>/gi, '')
        .replace(/<base\b[^>]*>/gi, '')
        .replace(/<meta\b[^>]*>/gi, '')

        // 删除 HTML 事件
        .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
        .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '')
        .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')

        // 删除危险协议和旧版 CSS 表达式
        .replace(/javascript\s*:/gi, '')
        .replace(/vbscript\s*:/gi, '')
        .replace(/data\s*:\s*text\/html/gi, '')
        .replace(/expression\s*\(/gi, '');
},

                /**
                 * 从 CSS 的第一个选择器中提取可用于演示的 class、id 或标签。
                 */
                getCssPreviewTarget: function (cssText) {
                    var firstRule = String(cssText || '').match(
                        /(?:^|})\s*([^@{}][^{]*)\{/
                    );

                    var selector = firstRule && firstRule[1]
                        ? firstRule[1].split(',')[0].trim()
                        : '';

                    var classMatch = selector.match(/\.([a-z_-][\w-]*)/i);
                    if (classMatch) {
                        return {
                            tag: 'div',
                            attribute: 'class="' + classMatch[1] + '"'
                        };
                    }

                    var idMatch = selector.match(/#([a-z_-][\w-]*)/i);
                    if (idMatch) {
                        return {
                            tag: 'div',
                            attribute: 'id="' + idMatch[1] + '"'
                        };
                    }

                    var tagMatch = selector.match(/^(h1|h2|h3|p|span|strong|em|button|a|div|section|article|label)\b/i);
                    if (tagMatch) {
                        return {
                            tag: tagMatch[1].toLowerCase(),
                            attribute: ''
                        };
                    }

                    return {
                        tag: 'div',
                        attribute: 'class="preview-sample"'
                    };
                },

                /**
                 * 生成隔离的 iframe 文档。
                 *
                 * 支持：
                 * 1. HTML；
                 * 2. <style>CSS</style> + HTML；
                 * 3. 只有 CSS 规则的内容。
                 */
                buildPreviewDocument: function (value, sampleText, sampleCard) {
                    var content = this.sanitizePreviewContent(value);
                    var label = String(sampleText || '样式预览');
                    var hasHtmlTag = /<\/?[a-z][a-z0-9-]*(?:\s[^<>]*?)?\/?>/i.test(content);
                    var hasRenderableHtml = /<(?!\/?(?:style|html|head|body|title)\b)[a-z][a-z0-9-]*(?:\s[^<>]*?)?\/?>/i.test(content);
                    var hasStyleTag = /<style\b[^>]*>[\s\S]*?<\/style>/i.test(content);
                    var hasCssRule = /(?:^|})\s*(?:[#.][a-z_-][\w-]*|[a-z][\w-]*|\[[^\]]+\]|:[a-z-]+|[a-z][\w-]*\s+[#.][\w-]+)[^{]*\{[^{}]*:[^{}]*\}/im.test(content);
                    var bodyContent = content;

                    /*
                     * 只输入 CSS，或只输入 style 标签时，自动创建一个演示元素。
                     */
                    if (!hasRenderableHtml && (hasCssRule || hasStyleTag)) {
                        var cssText = content;
                        var styleContents = [];
                        var styleMatchRegExp = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
                        var styleMatch = null;

                        while ((styleMatch = styleMatchRegExp.exec(content)) !== null) {
                            styleContents.push(styleMatch[1]);
                        }

                        if (styleContents.length) {
                            cssText = styleContents.join('\n');
                        }

                        var target = this.getCssPreviewTarget(cssText);
                        var attributeText = target.attribute
                            ? ' ' + target.attribute
                            : '';

                        bodyContent =
                            '<style>' + cssText + '</style>' +
                            '<' + target.tag + attributeText + '>' +
                            label +
                            '</' + target.tag + '>';
                    }

                    /*
                     * 有可展示 HTML 但 CSS 未放入 style 标签时，尝试把末尾 CSS 规则提取出来。
                     * 推荐的稳定写法仍然是：<style>...</style> + HTML。
                     */
                    if (hasRenderableHtml && hasCssRule && !hasStyleTag) {
                        var cssBlocks = [];
                        var htmlContent = bodyContent.replace(
                            /(^|[\r\n])\s*((?:[#.][a-z_-][\w-]*|[a-z][\w-]*|\[[^\]]+\]|:[a-z-]+)[^{]*\{[^{}]*:[^{}]*\})\s*(?=$|[\r\n])/gim,
                            function (match, prefix, cssBlock) {
                                cssBlocks.push(cssBlock);
                                return prefix;
                            }
                        );

                        if (cssBlocks.length) {
                            bodyContent =
                                '<style>' + cssBlocks.join('\n') + '</style>' +
                                htmlContent;
                        }
                    }

                    return [
                        '<!DOCTYPE html>',
                        '<html lang="zh-CN">',
                        '<head>',
                        '<meta charset="UTF-8">',
                        '<meta name="viewport" content="width=device-width, initial-scale=1">',
                        '<meta http-equiv="Content-Security-Policy" content="',
                        "default-src 'none'; ",
                        "script-src 'none'; ",
                        "style-src 'unsafe-inline'; ",
                        "img-src data: blob: https: http:; ",
                        "font-src data: https: http:; ",
                        "media-src data: blob: https: http:; ",
                        "connect-src 'none'; ",
                        "frame-src 'none'; ",
                        "object-src 'none'; ",
                        "form-action 'none'; ",
                        "base-uri 'none';",
                        '">',
                        '<style>',
                        '*{box-sizing:border-box;}',
                        'html,body{width:100%;min-height:100%;margin:0;}',
                        'body{display:flex;align-items:center;justify-content:center;',
                        'padding:22px;overflow:auto;color:#17233d;',
                        'font-family:"PingFang SC","Microsoft YaHei",Arial,sans-serif;',
                        'background:#fff;}',
                        sampleCard ? 'body{min-height:100vh;background:#f8faff;}' : '',
                        'img,video,svg{max-width:100%;height:auto;}',
                        '.preview-sample{display:inline-flex;align-items:center;',
                        'padding:9px 16px;color:#246bfd;background:#edf3ff;',
                        'border:1px solid #cddcff;border-radius:4px;}',
                        '</style>',
                        '</head>',
                        '<body>',
                        bodyContent,
                        '</body>',
                        '</html>'
                    ].join('');
                },

                getEditingPreviewDocument: function (field, value, sampleText) {
                    if (
                        this.inlinePreviewEditing[field]
                        && this.inlinePreviewSources[field]
                    ) {
                        return this.inlinePreviewSources[field];
                    }

                    return this.buildPreviewDocument(value, sampleText);
                },

                beginInlinePreviewEditing: function (field, iframe) {
                    if (this.previewTextEndTimers[field]) {
                        window.clearTimeout(this.previewTextEndTimers[field]);
                        this.previewTextEndTimers[field] = null;
                    }

                    if (!this.inlinePreviewEditing[field]) {
                        this.inlinePreviewSources[field] = iframe.getAttribute('srcdoc') || iframe.srcdoc || '';
                        this.inlinePreviewEditing[field] = true;
                    }
                },

                scheduleInlinePreviewEnd: function (field) {
                    var vm = this;

                    if (this.previewTextEndTimers[field]) {
                        window.clearTimeout(this.previewTextEndTimers[field]);
                    }

                    /*
                     * 延迟结束预览编辑，保证从 iframe 点击保存按钮时，
                     * click 事件先完成，不会被 srcdoc 刷新打断。
                     */
                    this.previewTextEndTimers[field] = window.setTimeout(function () {
                        vm.inlinePreviewEditing[field] = false;
                        vm.inlinePreviewSources[field] = '';
                        vm.previewTextEndTimers[field] = null;
                    }, 180);
                },

                resetInlinePreviewEditing: function () {
                    var vm = this;

                    Object.keys(this.previewTextEndTimers || {}).forEach(function (field) {
                        if (vm.previewTextEndTimers[field]) {
                            window.clearTimeout(vm.previewTextEndTimers[field]);
                        }
                    });

                    this.previewTextEndTimers = {};
                    this.inlinePreviewEditing = {
                        title: false,
                        small: false,
                        details: false
                    };
                    this.inlinePreviewSources = {
                        title: '',
                        small: '',
                        details: ''
                    };
                },

                /**
                 * 允许在编辑弹窗的预览 iframe 中直接修改文字。
                 * 每次输入立即回写，保存不再依赖 iframe 失焦事件。
                 */
                bindPreviewTextEditing: function (event, field) {
                    var allowedFields = ['title', 'small', 'details'];
                    var iframe = event && event.currentTarget;

                    if (
                        allowedFields.indexOf(field) === -1
                        || !iframe
                        || !iframe.contentDocument
                    ) {
                        return;
                    }

                    var vm = this;
                    var previewDocument = iframe.contentDocument;
                    var previewWindow = iframe.contentWindow;
                    var body = previewDocument.body;

                    if (!body || body.__previewTextEditingBound) {
                        return;
                    }

                    body.__previewTextEditingBound = true;
                    body.__previewTextDirty = false;

                    var editingStyle = previewDocument.createElement('style');
                    editingStyle.textContent = [
                        '[data-preview-text-editable="true"]{',
                        'cursor:text;',
                        'outline:1px dashed transparent;',
                        'outline-offset:3px;',
                        'transition:outline-color .15s ease,background-color .15s ease;',
                        '}',
                        '[data-preview-text-editable="true"]:hover{',
                        'outline-color:#79a3ff;',
                        'background-color:rgba(36,107,253,.06);',
                        '}',
                        '[data-preview-text-editable="true"]:focus{',
                        'outline:2px solid #246bfd;',
                        'background-color:rgba(36,107,253,.08);',
                        '}'
                    ].join('');
                    previewDocument.head.appendChild(editingStyle);

                    var elements = [body].concat(
                        Array.prototype.slice.call(
                            body.querySelectorAll('*:not(style):not(script)')
                        )
                    );

                    elements.forEach(function (element) {
                        var tagName = element.tagName.toLowerCase();

                        if (
                            ['img', 'video', 'audio', 'svg', 'path', 'use', 'br', 'hr']
                                .indexOf(tagName) !== -1
                        ) {
                            return;
                        }

                        var hasDirectText = Array.prototype.some.call(
                            element.childNodes,
                            function (node) {
                                return node.nodeType === 3
                                    && String(node.nodeValue || '').trim() !== '';
                            }
                        );

                        if (!hasDirectText) {
                            return;
                        }

                        element.setAttribute('contenteditable', 'true');
                        element.setAttribute('spellcheck', 'false');
                        element.setAttribute('data-preview-text-editable', 'true');
                    });

                    var syncEditedContent = function () {
                        if (!body.__previewTextDirty) {
                            return false;
                        }

                        var clonedBody = body.cloneNode(true);
                        var editableElements = clonedBody.querySelectorAll(
                            '[data-preview-text-editable="true"]'
                        );

                        Array.prototype.forEach.call(editableElements, function (element) {
                            element.removeAttribute('contenteditable');
                            element.removeAttribute('spellcheck');
                            element.removeAttribute('data-preview-text-editable');
                        });

                        var nextContent = clonedBody.innerHTML.trim();
                        body.__previewTextDirty = false;

                        if (
                            nextContent
                            && nextContent !== String(vm.newBanner[field] || '').trim()
                        ) {
                            vm.newBanner[field] = nextContent;
                            return true;
                        }

                        return false;
                    };

                    this.previewTextSyncHandlers[field] = syncEditedContent;

                    body.addEventListener('input', function (inputEvent) {
                        var target = inputEvent.target;

                        if (
                            target
                            && target.getAttribute('data-preview-text-editable') === 'true'
                        ) {
                            vm.beginInlinePreviewEditing(field, iframe);
                            body.__previewTextDirty = true;
                            syncEditedContent();
                        }
                    });

                    body.addEventListener('paste', function (pasteEvent) {
                        var target = pasteEvent.target;

                        if (
                            !target
                            || target.getAttribute('data-preview-text-editable') !== 'true'
                        ) {
                            return;
                        }

                        pasteEvent.preventDefault();
                        var clipboard = pasteEvent.clipboardData
                            || (previewWindow && previewWindow.clipboardData);
                        var text = clipboard ? clipboard.getData('text/plain') : '';

                        previewDocument.execCommand('insertText', false, text);
                    });

                    body.addEventListener('keydown', function (keyEvent) {
                        var target = keyEvent.target;

                        if (
                            field !== 'details'
                            && keyEvent.key === 'Enter'
                            && target
                            && target.getAttribute('data-preview-text-editable') === 'true'
                        ) {
                            keyEvent.preventDefault();
                            target.blur();
                        }
                    });

                    body.addEventListener('focusout', function (focusEvent) {
                        var nextTarget = focusEvent.relatedTarget;

                        if (
                            nextTarget
                            && nextTarget.getAttribute
                            && nextTarget.getAttribute('data-preview-text-editable') === 'true'
                        ) {
                            return;
                        }

                        vm.scheduleInlinePreviewEnd(field);
                    });

                    if (previewWindow) {
                        previewWindow.addEventListener('blur', function () {
                            vm.scheduleInlinePreviewEnd(field);
                        });
                    }
                },

                flushPreviewTextEditing: function () {
                    var handlers = this.previewTextSyncHandlers || {};

                    ['title', 'small', 'details'].forEach(function (field) {
                        if (typeof handlers[field] === 'function') {
                            handlers[field]();
                        }
                    });
                },

                preparePreviewSave: function () {
                    /*
                     * mousedown/touchstart 早于按钮 click 和 iframe 失焦，
                     * 先静默回写，避免 iframe 刷新吞掉本次保存点击。
                     */
                    this.flushPreviewTextEditing();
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

                    if (response.data.code === undefined || response.data.code === null) {
                        return true;
                    }

                    return Number(response.data.code) === 200;
                },

                normalizeMediaUrl: function (url) {
                    return String(url || '')
                        .split('#')[0]
                        .split('?')[0]
                        .trim()
                        .toLowerCase();
                },

                isImage: function (url) {
                    return /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/.test(
                        this.normalizeMediaUrl(url)
                    );
                },

                isVideo: function (url) {
                    return /\.(mp4|webm|ogg|mov|avi|mkv|m4v)$/.test(
                        this.normalizeMediaUrl(url)
                    );
                },

                playPreview: function (event) {
                    var video = event && event.currentTarget;

                    if (video && typeof video.play === 'function') {
                        var playPromise = video.play();

                        if (playPromise && typeof playPromise.catch === 'function') {
                            playPromise.catch(function () {
                                // 浏览器阻止自动播放时不影响正常使用。
                            });
                        }
                    }
                },

                pausePreview: function (event) {
                    var video = event && event.currentTarget;

                    if (video && typeof video.pause === 'function') {
                        video.pause();
                        video.currentTime = 0;
                    }
                },

                sanitizeSortList: function (list) {
                    return (Array.isArray(list) ? list : []).map(function (item) {
                        return {
                            id: Number(item.id),
                            title: item.title || '',
                            small: item.small || '',
                            details: item.details || '',
                            url: item.url || '',
                            img: item.img || '',
                            time: item.time || ''
                        };
                    });
                },

                onDragSort: async function (event) {
                    if (this.isDragging) {
                        return;
                    }

                    var oldData = event && Array.isArray(event.data)
                        ? event.data.slice()
                        : this.bannerList.slice();

                    var newData = event && Array.isArray(event.newData)
                        ? event.newData.slice()
                        : this.bannerList.slice();

                    this.isDragging = true;
                    this.tableLoading = true;
                    this.bannerList = newData;

                    try {
                        var response = await updateSortOrderBanner({
                            newData: this.sanitizeSortList(newData),
                            oldData: this.sanitizeSortList(oldData)
                        });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(response, '排序更新失败')
                            );
                        }

                        // 必须等待服务端列表重新返回，再重建表格拖拽实例。
                        await this.getBanner(this.pages, this.pageSize, {
                            silent: true,
                            rebuildTable: true
                        });

                        this.$message.success('排序更新成功');
                    } catch (error) {
                        this.bannerList = oldData;
                        this.tableKey += 1;

                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '排序更新失败，请稍后重试'
                        );

                        await this.getBanner(this.pages, this.pageSize, {
                            silent: true,
                            rebuildTable: true
                        });
                    } finally {
                        this.tableLoading = false;
                        this.isDragging = false;
                    }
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

                    var data = response && response.data ? response.data : {};
                    var url = data.url || response.url || '';

                    if (!url) {
                        this.$message.error('上传成功，但接口未返回文件地址');
                        return;
                    }

                    this.newBanner.img = url;
                    this.$message.success('素材上传成功');
                },

                uploadFail: function () {
                    this.$message.error('素材上传失败，请检查文件格式或登录状态');
                },

                indexs: function () {
                    window.location.href = 'index.htm';
                },

                openVisible: function () {
                    this.newBanner = this.createDefaultBanner();
                    this.resetSelectedSampleRefs();
                    this.resetInlinePreviewEditing();
                    this.previewTextSyncHandlers = {};
                    this.visible = true;
                },

                closeVisible: function () {
                    if (this.confirmLoading) {
                        return;
                    }

                    this.newBanner = this.createDefaultBanner();
                    this.resetSelectedSampleRefs();
                    this.resetInlinePreviewEditing();
                    this.sampleDialogVisible = false;
                    this.previewTextSyncHandlers = {};
                },

                validateBanner: function () {
                    var title = String(this.newBanner.title || '').trim();
                    var media = String(this.newBanner.img || '').trim();
                    var url = String(this.newBanner.url || '').trim();

                    if (!title) {
                        this.$message.warning('请输入轮播图标题');
                        return false;
                    }

                    if (!media) {
                        this.$message.warning('请上传图片或视频，或填写媒体地址');
                        return false;
                    }

                    if (!this.isImage(media) && !this.isVideo(media)) {
                        this.$message.warning('媒体地址格式无法识别，请检查文件后缀');
                        return false;
                    }

                    if (url && /\s/.test(url)) {
                        this.$message.warning('跳转链接不能包含空格');
                        return false;
                    }

                    return true;
                },

                getBanner: async function (page, limit, options) {
                    var opts = options || {};
                    var currentPage = Number(page) || 1;
                    var currentLimit = Number(limit) || 5;

                    if (!opts.silent) {
                        this.tableLoading = true;
                    }

                    try {
                        var response = await getBannerList({
                            limit: currentLimit,
                            page: currentPage,
                            sort: 'desc'
                        });

                        if (
                            response &&
                            response.data &&
                            Number(response.data.code) === 1001
                        ) {
                            throw new Error(
                                this.getResponseMessage(response, '获取轮播图列表失败')
                            );
                        }

                        var responseData = this.getResponseData(response);
                        var list = Array.isArray(responseData.list)
                            ? responseData.list
                            : [];

                        this.bannerList = list.map(function (item) {
                            return Object.assign({}, item, {
                                id: Number(item.id)
                            });
                        });

                        this.pagination = Number(responseData.count) || 0;
                        this.pages = currentPage;
                        this.pageSize = currentLimit;

                        if (opts.rebuildTable) {
                            this.tableKey += 1;
                        }
                    } catch (error) {
                        this.bannerList = [];

                        if (!opts.silent) {
                            this.$message.error(
                                error && error.message
                                    ? error.message
                                    : '获取轮播图列表失败，请稍后重试'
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
                    await this.getBanner(this.pages, this.pageSize, {
                        rebuildTable: true
                    });

                    this.$message.success('列表已刷新');
                },

                getBannerStorageValue: function (field) {
                    return String(this.newBanner[field] || '').trim();
                },

                addBanners: async function () {
                    if (this.confirmLoading) {
                        return;
                    }

                    this.flushPreviewTextEditing();

                    if (!this.validateBanner()) {
                        return;
                    }

                    this.confirmLoading = true;

                    try {
                        var payload = {
                            id: this.newBanner.id || null,
                            title: this.getBannerStorageValue('title'),
                            small: this.getBannerStorageValue('small'),
                            details: this.getBannerStorageValue('details'),
                            url: String(this.newBanner.url || '').trim(),
                            img: String(this.newBanner.img || '').trim()
                        };

                        var response = await addBanner(payload);

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(response, '保存轮播图失败')
                            );
                        }

                        this.$message.success(
                            this.getResponseMessage(
                                response,
                                payload.id ? '修改成功' : '添加成功'
                            )
                        );

                        this.visible = false;
                        this.newBanner = this.createDefaultBanner();
                        this.resetInlinePreviewEditing();

                        await this.getBanner(
                            payload.id ? this.pages : 1,
                            this.pageSize,
                            { rebuildTable: true }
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

                details: async function (id) {
                    if (this.detailLoading) {
                        return;
                    }

                    this.detailLoading = true;
                    this.visible = true;
                    this.newBanner = this.createDefaultBanner();
                    this.resetSelectedSampleRefs();
                    this.resetInlinePreviewEditing();
                    this.previewTextSyncHandlers = {};

                    try {
                        var response = await detailsBanner({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(response, '获取轮播图详情失败')
                            );
                        }

                        var detail = this.getResponseData(response);

                        this.newBanner = Object.assign(
                            this.createDefaultBanner(),
                            detail,
                            {
                                id: Number(detail.id || id),
                                url: detail.url || '/',
                                img: detail.img || ''
                            }
                        );

                        ['title', 'small', 'details'].forEach(function (field) {
                            var path = detail[field + '_sample_path'] || '';

                            if (path) {
                                this.selectedSampleRefs[field] = {
                                    path: path,
                                    content: String(detail[field] || '')
                                };
                            }
                        }, this);
                    } catch (error) {
                        this.visible = false;
                        this.$message.error(
                            error && error.message
                                ? error.message
                                : '获取详情失败，请稍后重试'
                        );
                    } finally {
                        this.detailLoading = false;
                    }
                },

                page: function (event) {
                    var current = event && event.current
                        ? Number(event.current)
                        : 1;

                    var size = event && event.pageSize
                        ? Number(event.pageSize)
                        : this.pageSize;

                    this.getBanner(current, size, {
                        rebuildTable: true
                    });
                },

                deletes: async function (id) {
                    if (this.deletingIds[id]) {
                        return;
                    }

                    this.deletingIds[id] = true;
                    try {
                        var response = await delBanner({ id: id });

                        if (!this.isSuccessResponse(response)) {
                            throw new Error(
                                this.getResponseMessage(response, '删除轮播图失败')
                            );
                        }

                        var targetPage = this.pages;

                        if (this.bannerList.length === 1 && targetPage > 1) {
                            targetPage -= 1;
                        }

                        await this.getBanner(targetPage, this.pageSize, {
                            rebuildTable: true
                        });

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

                buildUploadUrl: function () {
                    var segments = window.location.pathname
                        .split('/')
                        .filter(Boolean);

                    var pathPart = segments[0] || '';
                    var prefix = pathPart ? '/' + pathPart : '';

                    this.uploadUrl =
                        window.location.origin +
                        prefix +
                        '/v1/huixin/upload';
                },

                bootstrap: function () {
                    this.buildUploadUrl();
                    this.loadBannerSamples();
                    this.getBanner(1, this.pageSize, {
                        rebuildTable: true
                    });
                }
            },

            created: function () {
                this.bootstrap();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountBannerManager);
    } else {
        mountBannerManager();
    }
})(window, document);
