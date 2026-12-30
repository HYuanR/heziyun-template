(function (window, document) {
  "use strict";

  var SHORTCUTS = [
    { name: "清除缓存", icon: "layers", href: "javascript:void(0)", action: "clear-cache" },
    { name: "系统设置", icon: "settings", href: "group_new.htm" },
    { name: "板块主题", icon: "template", href: "theme_new.htm" },
    { name: "访问统计", icon: "chart", href: "statistics_new.htm" }
  ];

  var CATEGORIES = [
    { id: "all", name: "全部模块" }, { id: "website", name: "网站管理" },
    { id: "content", name: "内容管理" }, { id: "marketing", name: "营销推广" },
    { id: "member", name: "会员中心" }, { id: "system", name: "系统工具" }
  ];

  function moduleItem(id, name, desc, href, category, icon) {
    return { id: id, name: name, desc: desc, href: href, category: category, icon: icon,
      searchText: (name + " " + desc).toLowerCase() };
  }

  var MODULES = [
    moduleItem("head", "头部导航管理", "管理网站头部导航的所有配置，支持添加、编辑、排序与删除导航项。", "head_new.htm", "website", "header-nav"),
    moduleItem("banner", "轮播图banner", "管理网站首页轮播图，支持添加、编辑、排序以及上下架。", "banner_new.htm", "website", "carousel"),
    moduleItem("block", "快捷方块管理", "管理网站首页快捷方块内容，支持自定义图标、标题及跳转链接。", "block_new.htm", "website", "grid"),
    moduleItem("shop", "商品管理", "管理网站商品信息与首页推荐商品，支持添加、编辑及排序。", "shop_new.htm", "website", "shop"),
    moduleItem("cloud-app", "云市场设置", "管理首页云市场模块数据与展示配置。", "cloud_app_new.htm", "website", "cloud"),
    moduleItem("cooperate", "合作伙伴管理", "管理合作伙伴信息、品牌标识和展示顺序。", "cooperate_new.htm", "website", "users"),
    moduleItem("map", "数据中心位置", "管理数据中心的地理位置、节点介绍和相关配置。", "map_new.htm", "website", "map"),
    moduleItem("group", "全局设置", "管理网站全局配置信息，包括 Logo、公司信息和基础参数。", "group_new.htm", "website", "settings"),
    moduleItem("friend", "友情链接管理", "管理友情链接内容，支持添加、编辑、排序及删除。", "friend_new.htm", "content", "link"),
    moduleItem("theme", "模板主题管理", "管理网站模板风格与主题配置，快速切换展示方案。", "theme_new.htm", "content", "template"),
    moduleItem("lateral", "侧边浮窗管理", "管理网站侧边浮窗内容与显示设置。", "lateral_new.htm", "content", "window"),
    moduleItem("seo", "SEO管理", "管理 SEO 相关设置，优化搜索引擎收录和页面排名。", "seo_new.htm", "marketing", "seo"),
    moduleItem("introduction", "产品介绍页管理", "管理产品介绍页面的内容、结构与展示配置。", "introduction_new.htm", "marketing", "page"),
    moduleItem("company", "公司介绍页管理", "管理公司介绍页面内容与相关展示配置。", "company_new.htm", "marketing", "building"),
    moduleItem("my", "联系我们管理", "管理会员中心联系我们组件的展示内容与联系方式。", "my_new.htm", "member", "phone"),
    moduleItem("level", "会员中心等级设置（第一版主题专属）", "管理会员中心等级规则、权益和基础设置。", "level_new.htm", "member", "level"),
    moduleItem("global-code", "全局代码设置", "管理网站全局代码，支持自定义统计、验证及扩展代码。", "global_code_new.htm", "system", "code"),
    moduleItem("statistics", "访问记录管理", "管理和查看客户访问记录，包括终端及访问来源信息。", "statistics_new.htm", "system", "history")
  ];

  function apiMessage(error, fallback) {
    if (error && error.response && error.response.data && error.response.data.message) return error.response.data.message;
    if (error && error.data && error.data.message) return error.data.message;
    return error && error.message ? error.message : fallback;
  }

  function boolValue(value) {
    if (typeof value !== "string") return Boolean(value);
    value = value.toLowerCase();
    return value === "1" || value === "true" || value === "yes";
  }

  function unwrap(response) {
    var data = response && response.data !== undefined ? response.data : response;
    if (data && data.data !== undefined) data = data.data;
    return data;
  }

  function versionData(response) {
    var data = unwrap(response) || {};
    if (typeof data === "string") data = { current: data };
    return {
      current: data.current || data.version || data.current_version || "--",
      latest: data.latest || data.latest_version || data.new_version || "",
      needUpdate: boolValue(data.needUpdate !== undefined ? data.needUpdate : (data.need_update !== undefined ? data.need_update : data.has_update)),
      updatedAt: data.updatedAt || data.updated_at || data.update_time || data.updated_time || "--",
      explanation: data.explanation || data.description || "",
      message: data.message || ""
    };
  }

  function licenseData(response) {
    var data = unwrap(response);
    if (data && typeof data === "object") return String(data.code || data.license || data.value || "");
    return data == null ? "" : String(data);
  }

  function callApi(name, args) {
    if (typeof window[name] !== "function") return Promise.reject(new Error(name + " 接口未加载"));
    try { return Promise.resolve(window[name].apply(window, args || [])); }
    catch (error) { return Promise.reject(error); }
  }

  function fallbackMessage(message, type) {
    var node = document.createElement("div");
    node.className = "hy-fallback-message is-" + (type || "success");
    node.textContent = message;
    document.body.appendChild(node);
    window.setTimeout(function () { node.classList.add("is-leaving"); }, 2200);
    window.setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 2500);
  }

  function mount() {
    var root = document.getElementById("content");
    if (!root || root.getAttribute("data-vue-mounted") === "1") return;
    if (!window.HuixinAdmin) { console.error("盒子云插件管理中心：组件库加载失败。"); return; }
    root.setAttribute("data-vue-mounted", "1");

    window.hyDashboardVm = window.HuixinAdmin.mount(root, {
      data: function () {
        return {
          pageReady: false,
          shortcuts: SHORTCUTS,
          categories: CATEGORIES,
          modules: MODULES,
          activeCategory: "all",
          query: "",
          checking: false,
          updating: false,
          downloadNode: "mainland",
          downloadNodes: [
            { label: "大陆节点", value: "mainland" },
            { label: "日本节点", value: "japan" }
          ],
          updateTimer: null,
          updateTaskStarted: false,
          updateProgressStarted: false,
          updateProgress: {
            status: "waiting",
            status_text: "等待更新",
            progress: 0,
            moment_size: 0,
            origin_size: 0,
            error: ""
          },
          licenseLoading: true,
          savingLicense: false,
          license: "",
          version: { current: "--", latest: "", needUpdate: false, updatedAt: "--", explanation: "", message: "" },
          updateDialogVisible: false,
          updateDialogState: "checking",
          updateError: "",
          licenseDialogVisible: false,
          licenseForm: { code: "" },
          licenseError: ""
        };
      },
      computed: {
        categoryCounts: function () {
          var counts = { all: this.modules.length }, i;
          for (i = 0; i < this.categories.length; i += 1) counts[this.categories[i].id] = counts[this.categories[i].id] || 0;
          for (i = 0; i < this.modules.length; i += 1) counts[this.modules[i].category] += 1;
          return counts;
        },
        filteredModules: function () {
          var category = this.activeCategory;
          var keyword = String(this.query || "").trim().toLowerCase();
          return this.modules.filter(function (item) {
            return (category === "all" || item.category === category) &&
              (!keyword || item.searchText.indexOf(keyword) !== -1);
          });
        },
        groupedModules: function () {
          var grouped = Object.create(null), result = [], i, item, category;
          for (i = 0; i < this.filteredModules.length; i += 1) {
            item = this.filteredModules[i];
            (grouped[item.category] || (grouped[item.category] = [])).push(item);
          }
          for (i = 0; i < this.categories.length; i += 1) {
            category = this.categories[i];
            if (category.id !== "all" && grouped[category.id] && grouped[category.id].length) {
              result.push({ id: category.id, name: category.name, items: grouped[category.id] });
            }
          }
          return result;
        },
        updateDialogTitle: function () {
          if (this.updateDialogState === "error") {
            return this.updateTaskStarted ? "更新失败" : "检查更新失败";
          }
          return {
            checking: "正在检查新版本", updating: "正在更新插件", available: "发现可用的新版本",
            latest: "当前已是最新版本", success: "更新完成"
          }[this.updateDialogState] || "检查更新";
        },
        updateDialogDescription: function () {
          return {
            checking: "正在连接更新服务器，请稍候。",
            updating: "正在下载并应用更新，请勿关闭或刷新当前页面。",
            available: "检测到可用更新，建议在业务低峰期执行。",
            latest: "当前版本无需更新，可以继续正常使用。",
            success: "插件已经更新成功，页面即将自动刷新。",
            error: this.updateError || "暂时无法获取版本信息，请稍后重试。"
          }[this.updateDialogState] || "";
        }
      },
      methods: {
        notify: function (message, type) {
          type = type || "success";
          if (this.$message && typeof this.$message[type] === "function") { this.$message[type](message); return; }
          var plugin = (window.TDesign && window.TDesign.MessagePlugin) || window.MessagePlugin;
          if (plugin && typeof plugin[type] === "function") { plugin[type](message); return; }
          fallbackMessage(message, type);
        },
        loadInitialData: function () {
          var vm = this;
          callApi("getUpdate").then(function (response) { vm.version = versionData(response); }).catch(function () {});
          callApi("abc").then(function (response) { vm.license = licenseData(response); }).catch(function (error) {
            vm.license = ""; vm.notify(apiMessage(error, "授权码读取失败"), "error");
          }).then(function () { vm.licenseLoading = false; });
        },
        checkUpdate: function () {
          var vm = this;
          if (vm.checking || vm.updating) return;
          vm.resetUpdateProgress();
          vm.updateDialogVisible = true;
          vm.updateDialogState = "checking";
          vm.updateError = "";
          vm.checking = true;
          callApi("getUpdate").then(function (response) {
            vm.version = versionData(response);
            vm.updateDialogState = vm.version.needUpdate ? "available" : "latest";
          }).catch(function (error) {
            vm.updateError = apiMessage(error, "版本信息获取失败，请稍后重试。");
            vm.updateDialogState = "error";
          }).then(function () { vm.checking = false; });
        },
        runUpdateAction: function () {
          var vm = this;
          if (vm.updating) return;

          vm.resetUpdateProgress();
          vm.updating = true;
          vm.updateTaskStarted = true;
          vm.updateDialogState = "updating";
          vm.updateError = "";

          // 先发起更新请求，再开始轮询，避免首次轮询读取到上次任务的终态。
          var updateRequest = callApi("runUpdate", [{ download_node: vm.downloadNode }]);
          vm.startUpdateProgressPolling();

          updateRequest.then(function (response) {
            var payload = response && response.data !== undefined ? response.data : response;
            return vm.loadUpdateProgress().then(function () {
              if (payload && Number(payload.code) === 1) {
                vm.updateProgress.status = "success";
                vm.updateProgress.status_text = payload.message || "更新完成";
                vm.updateProgress.progress = 100;
                vm.updateDialogState = "success";
                vm.notify(payload.message || "插件更新成功", "success");
                vm.stopUpdateProgressPolling();
                window.setTimeout(function () { window.location.href = "index.htm"; }, 1100);
                return;
              }

              var message = payload && payload.message ? payload.message : "更新失败，请稍后重试。";
              vm.updateProgress.status = "failed";
              vm.updateProgress.status_text = "更新失败";
              vm.updateProgress.error = message;
              vm.updateError = message;
              vm.updateDialogState = "error";
              vm.notify(message, "error");
              vm.stopUpdateProgressPolling();
            });
          }).catch(function (error) {
            vm.updateError = apiMessage(error, "更新失败，请稍后重试。");
            vm.updateProgress.status = "failed";
            vm.updateProgress.status_text = "更新失败";
            vm.updateProgress.error = vm.updateError;
            vm.updateDialogState = "error";
            vm.notify(vm.updateError, "error");
            vm.stopUpdateProgressPolling();
          }).then(function () {
            vm.updating = false;
          });
        },
        resetUpdateProgress: function () {
          this.stopUpdateProgressPolling();
          this.updateTaskStarted = false;
          this.updateProgressStarted = false;
          this.updateProgress = {
            status: "waiting",
            status_text: "等待更新",
            progress: 0,
            moment_size: 0,
            origin_size: 0,
            error: ""
          };
        },
        startUpdateProgressPolling: function () {
          var vm = this;
          vm.stopUpdateProgressPolling();
          vm.loadUpdateProgress();
          vm.updateTimer = window.setInterval(function () {
            vm.loadUpdateProgress();
          }, 800);
        },
        stopUpdateProgressPolling: function () {
          if (this.updateTimer) {
            window.clearInterval(this.updateTimer);
            this.updateTimer = null;
          }
        },
        loadUpdateProgress: function () {
          var vm = this;
          return callApi("getUpdateProgress").then(function (response) {
            var progress = unwrap(response);
            if (!progress || typeof progress !== "object") return;

            vm.updateProgress = {
              status: progress.status || "waiting",
              status_text: progress.status_text || "等待更新",
              progress: Math.max(0, Math.min(100, Number(progress.progress) || 0)),
              moment_size: Number(progress.moment_size) || 0,
              origin_size: Number(progress.origin_size) || 0,
              error: progress.error || ""
            };

            if (
              progress.status === "checking" ||
              progress.status === "downloading" ||
              progress.status === "downloaded" ||
              progress.status === "extracting" ||
              progress.status === "extracted"
            ) {
              vm.updateProgressStarted = true;
            }

            if (
              vm.updateProgressStarted &&
              (progress.status === "success" || progress.status === "failed")
            ) {
              vm.stopUpdateProgressPolling();
            }
          }).catch(function () {
            // 更新主请求负责最终错误提示，轮询偶发失败不打断更新。
          });
        },
        closeUpdateDialog: function () {
          if (!this.checking && !this.updating) {
            this.stopUpdateProgressPolling();
            this.updateDialogVisible = false;
          }
        },
        openLicenseDialog: function () {
          this.licenseForm.code = this.license || "";
          this.licenseError = "";
          this.licenseDialogVisible = true;
          this.focusLicenseInput();
        },
        closeLicenseDialog: function () {
          if (!this.savingLicense) this.licenseDialogVisible = false;
        },
        focusLicenseInput: function () {
          var vm = this;
          vm.$nextTick(function () {
            window.setTimeout(function () {
              var component = vm.$refs.licenseInput;
              if (component && typeof component.focus === "function") component.focus();
              else {
                var input = component && component.$el ? component.$el.querySelector("input") : null;
                if (input) { input.focus(); input.select(); }
              }
            }, 80);
          });
        },
        saveLicense: function () {
          var vm = this;
          if (vm.savingLicense) return;
          var code = String(vm.licenseForm.code || "").trim();
          if (!code) { vm.licenseError = "请输入授权码"; vm.focusLicenseInput(); return; }
          if (code.length < 6) { vm.licenseError = "授权码格式不正确"; vm.focusLicenseInput(); return; }
          vm.licenseError = "";
          vm.savingLicense = true;
          callApi("updateabc", [{ data: code }]).then(function (response) {
            vm.license = code;
            vm.licenseDialogVisible = false;
            vm.notify(response && response.data && response.data.message ? response.data.message : "授权码更新成功", "success");
            return callApi("abc").then(function (licenseResponse) { vm.license = licenseData(licenseResponse) || code; }).catch(function () {});
          }).catch(function (error) {
            vm.notify(apiMessage(error, "授权码更新失败"), "error");
          }).then(function () { vm.savingLicense = false; });
        },
        copyLicense: function () {
          var vm = this;
          if (!vm.license) { vm.openLicenseDialog(); return; }
          function legacyCopy() {
            var textarea = document.createElement("textarea");
            textarea.value = vm.license;
            textarea.setAttribute("readonly", "readonly");
            textarea.style.cssText = "position:fixed;left:-9999px;opacity:0";
            document.body.appendChild(textarea);
            textarea.select();
            var success = document.execCommand("copy");
            document.body.removeChild(textarea);
            return success ? Promise.resolve() : Promise.reject(new Error("copy failed"));
          }
          var task = navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(vm.license) : legacyCopy();
          Promise.resolve(task).then(function () { vm.notify("授权码已复制", "success"); })
            .catch(function () { vm.notify("复制失败，请手动复制", "error"); });
        },
        clearCache: function () {
          try {
            var keys = [], i;
            for (i = 0; i < window.localStorage.length; i += 1) keys.push(window.localStorage.key(i));
            for (i = 0; i < keys.length; i += 1) if (/huixinyun|hezzyun|template/i.test(keys[i] || "")) window.localStorage.removeItem(keys[i]);
            this.notify("前端缓存已清理", "success");
          } catch (error) { this.notify("缓存清理失败", "error"); }
        },
        handleShortcut: function (event, item) {
          if (!item.action) return;
          event.preventDefault();
          if (item.action === "clear-cache") this.clearCache();
        },
        clearFilters: function () { this.activeCategory = "all"; this.query = ""; },
        handleGlobalKeydown: function (event) {
          var active = document.activeElement, tagName = active && active.tagName ? active.tagName : "";
          if (event.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tagName)) {
            event.preventDefault();
            var search = this.$refs.moduleSearch;
            if (search && typeof search.focus === "function") search.focus();
            else if (search && search.$el) {
              var input = search.$el.querySelector("input");
              if (input) input.focus();
            }
          }
        }
      },
      created: function () { this.loadInitialData(); },
      mounted: function () {
        var vm = this;
        document.addEventListener("keydown", vm.handleGlobalKeydown, false);
        var raf = window.requestAnimationFrame || function (callback) { return window.setTimeout(callback, 16); };
        raf(function () { raf(function () { vm.pageReady = true; }); });
      },
      beforeUnmount: function () {
        document.removeEventListener("keydown", this.handleGlobalKeydown, false);
        this.stopUpdateProgressPolling();
      }
    });
  }

  if (document.readyState === "complete") {
    mount();
  } else {
    var oldOnload = window.onload;
    window.onload = function () {
      mount();
      if (typeof oldOnload === "function") oldOnload();
    };
  }
})(window, document);
