(function (window, undefined) {
    var old_onload = window.onload;
    window.onload = function () {
        const help = document.getElementsByClassName("news_editor")[0];

        // Vue 实例化
        window.HuixinAdmin.mount(help, {
            data() {
                return {
                    content: '',
                    submitting: false,
                    page: 1,
                    limit: 1000,
                    typeList: [],
                    param: {
                        content: ""  // 提前初始化 content
                      },
                    newsLabelList: []
                };
            },
            methods: {
                getContent() {
                    this.content = this.editor.getContent();
                    console.log(this.editor.getContent())
                },

                async getNewsTypes(page = 1, limit = 5) {
                    const res = await getNewsType({
                        page,
                        limit
                    })

                    this.typeList = res.data.data.list

                    this.count = res.data.data.count
                    // console.log(res)
                },

                async getNewsLabelList(page = 1, limit = 1000) {
                    const res = await getNewsLabel({
                        page,
                        limit
                    })

                    this.newsLabelList = res.data.data.list
                    // this.labelCount = res.data.data.count
                    // console.log(res)
                },

                async addNewss() {
                    if (this.submitting) return;
                    this.submitting = true;
                    try {
                        const editor = window.tinymce && window.tinymce.get('editor');
                        const res = await addNews({
                            id: this.param.id,
                            title: this.param.title,
                            keyword: this.param.keyword,
                            sketch: this.param.sketch,
                            content: editor ? editor.getContent() : this.param.content,
                            type: this.param.type,
                            label: this.param.label,
                        });
                        const result = res && res.data;
                        const code = result && (result.code === undefined ? result.status : result.code);
                        if (!result || (code != null && ![0, 200, 1000].includes(Number(code)))) {
                            throw new Error(result && result.message || '新闻提交失败');
                        }
                        this.$message.success('操作成功');
                    } catch (error) {
                        this.$message.error(error.message || '新闻提交失败');
                    } finally {
                        this.submitting = false;
                    }
                },

                

                async detailsNewss(id) {
                    const res = await detailsNews({id});
                    this.param = res.data.data.list;
                    
                    // 确保编辑器已初始化后再设置内容
                    if (window.tinymce && tinymce.get('editor')) {
                      tinymce.get('editor').setContent(this.param.content || '');
                    }
                }
            },

            mounted() {
                const urlParams = new URLSearchParams(window.location.search);
                if(urlParams.get('id')){
                    this.detailsNewss(urlParams.get('id'))
                }

                if (!window.tinymce) return;
                tinymce.init({
                    selector: '#editor',
                    height: 300,
                    language: 'zh_CN',
                    plugins: 'image code codesample advlist lists', // 添加了image插件
                    toolbar: 'undo redo | blocks | bold italic | alignleft aligncenter alignright alignjustify | indent outdent | codesample code | image', // 添加了image按钮
                    // 启用图片上传选项
                    images_upload_url: '/upload', // 你的图片上传接口
                    images_upload_handler: function (blobInfo, success, failure) {
                        // 自定义上传逻辑（如果不想用默认的images_upload_url）
                    },
                    setup: (editor) => {
                        editor.on('init', () => {
                            if (this.param.content) {
                                editor.setContent(this.param.content);
                            }
                        });

                        editor.on('change keyup', () => {
                            this.param.content = editor.getContent();
                        });
                    }
                });
              },

            created() {
                this.getNewsTypes(),
                this.getNewsLabelList()
            },
        });

        // 如果有原来的 onload 事件，执行它
        if (typeof old_onload === "function") {
            old_onload();
        }
    };
})(window);
