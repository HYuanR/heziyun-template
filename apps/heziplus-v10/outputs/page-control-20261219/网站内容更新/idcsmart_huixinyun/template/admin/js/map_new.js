(function (window, undefined) {
    var old_onload = window.onload;

    function searchKey(text) {
        return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s.·,'’()（）-]/g, '');
    }

    // 两端使用同一个线性投影。经度从 −32.25° 开始，最右边 4° 与左侧重叠。
    function project(longitude, latitude) {
        return {
            x: (longitude + 32.25 + 360) % 360 / 364 * 100,
            y: (90 - latitude) / 180 * 100
        };
    }

    function geographic(point) {
        return {
            longitude: ((point.x * 3.64 + 147.75) % 360 - 180).toFixed(5),
            latitude: (90 - point.y * 1.8).toFixed(5)
        };
    }

    function validCoordinate(text, limit) {
        return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text) && Math.abs(Number(text)) <= limit;
    }

    function readCoordinates(input) {
        var values = input.trim().replace(/−/g, '-').split(/\s*[,，]\s*|\s+/);
        if (values.length !== 2 || !validCoordinate(values[0], 180) || !validCoordinate(values[1], 90)) return null;
        return project(Number(values[0]), Number(values[1]));
    }

    var locations = (window.HuixinMapLocations || []).map(function (row, id) {
        var [code, name, nameEn, aliases, city, cityEn, longitude, latitude] = row;
        var label = city && !name.endsWith(city) ? name + ' · ' + city : name;
        return {
            id, code, name, nameEn, cityEn, label,
            keys: [code, name, nameEn, city, cityEn, label, nameEn + cityEn]
                .concat(aliases.split(' ')).filter(Boolean).map(searchKey),
            ...project(longitude, latitude)
        };
    });
    var quickLocations = ['HK', 'SG', 'JP', 'US', 'DE'].map(function (code) {
        return locations.find(place => place.code === code);
    }).filter(Boolean);

    window.onload = function () {
        var help = document.getElementsByClassName('newscreat')[0];

        if (!help) {
            if (typeof old_onload === 'function') {
                old_onload();
            }
            return;
        }


        window.HuixinAdmin.mount(help, {
            components: { HxConfig: window.HXConfig },
            data: function () {
                return {
                    quickLocations: quickLocations,
                    countryQuery: '',
                    countryOpen: false,
                    activeLocation: 0,
                    locatedCountry: null,
                    isAdding: false,
                    position: null,
                    zoom: 1,
                    pan: null,
                    panning: false,
                    ignoreClick: false,
                    dataCenters: [],
                    deletingIds: {},
                    mapLoading: false,
                    submitLoading: false,
                    editorVisible: false,
                    manageDialogVisible: false,
                    draft: {},

                    pagination: {
                        defaultPageSize: 10,
                        total: 0,
                        defaultCurrent: 1,
                        showJumper: true
                    },

                    manageColumns: [
                        {
                            colKey: 'title',
                            title: '标题',
                            width: 150
                        },
                        {
                            colKey: 'tips',
                            title: '描述',
                            width: 240,
                            ellipsis: true
                        },
                        {
                            colKey: 'x',
                            title: 'X 坐标',
                            width: 90,
                            cell: function (h, context) {
                                return Number(context.row.x).toFixed(4);
                            }
                        },
                        {
                            colKey: 'y',
                            title: 'Y 坐标',
                            width: 90,
                            cell: function (h, context) {
                                return Number(context.row.y).toFixed(4);
                            }
                        },
                        {
                            colKey: 'position',
                            title: '方向',
                            width: 90,
                            cell: (h, context) => this.getDirectionText(context.row.position)
                        },
                        {
                            colKey: 'operation',
                            title: '操作',
                            width: 130,
                            fixed: 'right'
                        }
                    ]
                };
            },

            computed: {
                coordinateSearch: function () {
                    return /^[+−.\d-]/.test(this.countryQuery.trim());
                },

                countryMatches: function () {
                    if (this.coordinateSearch) {
                        var point = readCoordinates(this.countryQuery);
                        return point ? [{ id: 'coordinates', label: '经纬度定位', nameEn: this.coordinateText(point), ...point }] : [];
                    }
                    var query = searchKey(this.countryQuery);
                    if (!query) return locations;

                    // 精确名称和国家代码优先，同一国家内保持参考城市在前。
                    var exact = [], prefix = [], partial = [];
                    locations.forEach(function (place) {
                        if (place.keys.includes(query)) exact.push(place);
                        else if (place.keys.some(key => key.startsWith(query))) prefix.push(place);
                        else if (place.keys.some(key => key.includes(query))) partial.push(place);
                    });
                    return exact.length ? exact : prefix.concat(partial);
                },

                draftPoint: function () {
                    var source = this.draft;
                    if (!validCoordinate(source.longitude, 180) || !validCoordinate(source.latitude, 90)) return null;
                    var original = geographic(source);
                    var point = project(Number(source.longitude), Number(source.latitude));
                    // 仅修改标题时保留原点，尤其是跨过经度接缝的旧坐标。
                    function coordinate(axis, field) {
                        var changed = Number(original[field]) !== Number(source[field]);
                        if (!changed && source.id != null) return source[axis];
                        return Number((changed ? point[axis] : source[axis]).toFixed(4));
                    }
                    return {
                        x: coordinate('x', 'longitude'),
                        y: coordinate('y', 'latitude')
                    };
                }
            },

            mounted: function () {
                this.loadDataCenters(false);
            },

            methods: {
                openCountrySearch: function () {
                    this.countryOpen = true;
                    this.activeLocation = 0;
                    this.$refs.countryInput.select();
                },

                resetCountrySearch: function () {
                    this.locatedCountry = null;
                    this.countryOpen = true;
                    this.activeLocation = 0;
                    this.$nextTick(this.scrollToActiveLocation);
                },

                clearCountry: function () {
                    this.zoomMap(1);
                    this.countryQuery = '';
                    this.locatedCountry = null;
                    this.countryOpen = false;
                },

                scrollToActiveLocation: function () {
                    var option = document.getElementById('location-' + this.activeLocation);
                    if (option) option.scrollIntoView({ block: 'nearest' });
                },

                navigateCountries: function (event) {
                    if (event.isComposing || event.keyCode === 229) return;
                    if (event.key === 'Escape') {
                        this.$refs.countryInput.blur();
                        return;
                    }
                    var count = this.countryMatches.length;
                    if (!count) return;
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        this.locateCountry(this.countryMatches[this.activeLocation]);
                    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                        event.preventDefault();
                        var step = event.key === 'ArrowDown' ? 1 : -1;
                        this.activeLocation = (this.activeLocation + step + count) % count;
                        this.$nextTick(this.scrollToActiveLocation);
                    }
                },

                locateCountry: function (place) {
                    this.locatedCountry = place;
                    if (place.code) this.countryQuery = place.label;
                    this.countryOpen = false;
                    this.$refs.countryInput.blur();
                    var scale = this.$refs.workspace.clientWidth < 600 ? 4 : 2;
                    this.zoomMap(Math.max(this.zoom, place.code ? scale : scale * 2), place);
                    this.$nextTick(function () {
                        this.$refs.countryTarget?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                    });
                },

                coordinateText: function (point) {
                    var geo = geographic(point);
                    return '经度 ' + geo.longitude + '° · 纬度 ' + geo.latitude + '°';
                },

                addAtCountry: function () {
                    var place = this.locatedCountry;
                    var title = place.code ? place.label.replace(' · ', '') + '数据中心' : '';
                    this.openEditor({ x: place.x, y: place.y, title, tips: '', position: 1 });
                },

                zoomMap: function (next, point) {
                    var view = this.$refs.workspace;
                    var map = this.$refs.mapContainer;
                    if (!point && this.locatedCountry) {
                        var dx = this.locatedCountry.x / 100 * map.offsetWidth - view.scrollLeft;
                        var dy = this.locatedCountry.y / 100 * map.offsetHeight - view.scrollTop;
                        if (dx >= 0 && dx <= view.clientWidth && dy >= 0 && dy <= view.clientHeight) {
                            point = this.locatedCountry;
                        }
                    }
                    var x = point ? point.x / 100 : (view.scrollLeft + view.clientWidth / 2) / map.offsetWidth;
                    var y = point ? point.y / 100 : (view.scrollTop + view.clientHeight / 2) / map.offsetHeight;
                    this.zoom = Math.max(1, Math.min(next, 8));
                    this.position = null;
                    this.$nextTick(function () {
                        view.scrollLeft = x * map.offsetWidth - view.clientWidth / 2;
                        view.scrollTop = y * map.offsetHeight - view.clientHeight / 2;
                    });
                },

                handleMapKey: function (event) {
                    if (event.ctrlKey || event.altKey || event.metaKey) return;
                    var levels = { '+': this.zoom * 2, '=': this.zoom * 2, '-': this.zoom / 2, '0': 1 };
                    if (Object.prototype.hasOwnProperty.call(levels, event.key)) {
                        event.preventDefault();
                        this.zoomMap(levels[event.key]);
                    }
                },

                beginPan: function (event) {
                    this.ignoreClick = false;
                    if (event.button !== 0 || this.zoom === 1 || event.pointerType !== 'mouse'
                        || event.target.closest('.data-center-marker')) return;
                    var view = this.$refs.workspace;
                    this.pan = { x: event.clientX, y: event.clientY, left: view.scrollLeft, top: view.scrollTop };
                    event.currentTarget.setPointerCapture(event.pointerId);
                },

                moveOnMap: function (event) {
                    if (this.pan) {
                        var dx = event.clientX - this.pan.x;
                        var dy = event.clientY - this.pan.y;
                        if (!this.panning && Math.hypot(dx, dy) < 4) return;
                        this.panning = this.ignoreClick = true;
                        this.position = null;
                        this.$refs.workspace.scrollLeft = this.pan.left - dx;
                        this.$refs.workspace.scrollTop = this.pan.top - dy;
                    } else if (this.isAdding && !this.editorVisible && event.pointerType !== 'touch') {
                        this.position = this.pointFromEvent(event);
                    }
                },

                endPan: function () {
                    this.pan = null;
                    this.panning = false;
                },

                pointFromEvent: function (event) {
                    // 与图片和标记共用无边框图层，避免缩放、滚动和容器边框造成偏移。
                    var rect = this.$refs.mapContainer.getBoundingClientRect();
                    var percent = value => Math.min(100, Math.max(0, value * 100));
                    return {
                        x: percent((event.clientX - rect.left) / rect.width),
                        y: percent((event.clientY - rect.top) / rect.height)
                    };
                },

                startAddingDataCenter: function () {
                    this.manageDialogVisible = false;
                    this.position = null;
                    this.isAdding = true;
                },

                startAddingFromManage: function () {
                    this.manageDialogVisible = false;

                    this.$nextTick(function () {
                        this.startAddingDataCenter();
                    });
                },

                cancelAddingMode: function () {
                    this.isAdding = false;
                    this.position = null;
                    this.$message.info('已退出选点模式');
                },

                openManageDialog: function () {
                    this.manageDialogVisible = true;
                    this.isAdding = false;
                    this.position = null;
                },

                handleMapMouseLeave: function () {
                    if (!this.editorVisible) this.position = null;
                },

                handleMapClick: function (event) {
                    if (!this.isAdding || this.ignoreClick || this.editorVisible) return;
                    this.position = this.pointFromEvent(event);
                    this.openEditor({ ...this.position, title: '', tips: '', position: 1 });
                },

                openEditDialog: function (row) {
                    if (this.isAdding) return;
                    this.manageDialogVisible = false;
                    this.openEditor(row);
                },

                openEditor: function (node) {
                    this.draft = { ...node, ...geographic(node) };
                    this.editorVisible = true;
                },

                applyLocation: function () {
                    Object.assign(this.draft, geographic(this.locatedCountry));
                },

                closeEditor: function () {
                    this.position = null;
                    this.isAdding = false;
                    this.editorVisible = false;
                },

                saveDataCenter: async function () {
                    if (this.submitLoading || !this.draftPoint) return;
                    var draft = this.draft;
                    var title = draft.title.trim();
                    var tips = draft.tips.trim();
                    if (!title || !tips) {
                        this.$message.error(!title ? '请输入数据中心标题' : '请输入数据中心描述');
                        return;
                    }
                    var editing = draft.id != null;
                    var params = { title, tips, position: draft.position, ...this.draftPoint };
                    if (editing) params.id = draft.id;

                    var oldIds = new Set(this.dataCenters.map(row => row.id));
                    this.submitLoading = true;
                    try {
                        var res = await addMap(params);
                        if (Number(res?.data?.code) !== 200) {
                            this.$message.error(this.getResponseMessage(res, '保存失败'));
                            return;
                        }
                        this.closeEditor();
                        this.countryQuery = '';
                        this.locatedCountry = null;
                        if (!await this.loadDataCenters(true)) {
                            this.$message.error('已提交，请刷新页面核对保存结果');
                            return;
                        }
                        var saved = this.dataCenters.find(row => editing ? row.id === draft.id
                            : !oldIds.has(row.id) && row.title === title);
                        if (saved && (saved.x !== params.x || saved.y !== params.y)) {
                            this.$message.info('服务端保存的坐标已调整，实际位置为' + this.coordinateText(saved));
                        } else {
                            this.$message.success(editing ? '数据中心信息已更新' : '数据中心已添加');
                        }
                        if (saved && this.zoom > 1) this.zoomMap(this.zoom, saved);
                    } catch (error) {
                        console.error('保存数据中心失败:', error);
                        this.$message.error('保存数据中心时出错，请稍后重试');
                    } finally {
                        this.submitLoading = false;
                    }
                },

                removeDataCenter: async function (row) {
                    if (!row || !row.id || this.deletingIds[row.id]) {
                        return false;
                    }

                    this.deletingIds[row.id] = true;
                    try {
                        var res = await delMap({
                            id: row.id
                        });

                        if (res && res.data && Number(res.data.code) === 200) {
                            await this.loadDataCenters(true);
                            this.$message.success('数据中心已删除');
                            return true;
                        }

                        this.$message.error(this.getResponseMessage(res, '删除失败'));
                        return false;
                    } catch (error) {
                        console.error('删除数据中心失败:', error);
                        this.$message.error('删除数据中心时出错，请稍后重试');
                        return false;
                    } finally {
                        delete this.deletingIds[row.id];
                    }
                },

                loadDataCenters: async function (silent) {
                    this.mapLoading = true;

                    try {
                        var res = await getMap({ sort: 'desc' });

                        if (res && res.data && Number(res.data.code) === 200) {
                            var responseData = res.data.data || {};
                            var list = Array.isArray(responseData.list) ? responseData.list : [];

                            this.dataCenters = list.map(function (item) {
                                return {
                                    id: item.id,
                                    title: item.title || '',
                                    tips: item.tips || '',
                                    x: Number(item.x) || 0,
                                    y: Number(item.y) || 0,
                                    position: Number(item.position) || 1
                                };
                            });

                            this.pagination.total = this.dataCenters.length;
                            return true;
                        }

                        this.dataCenters = [];
                        this.pagination.total = 0;

                        if (!silent) {
                            this.$message.error(this.getResponseMessage(res, '加载数据中心失败'));
                        }

                        return false;
                    } catch (error) {
                        console.error('加载数据中心数据失败:', error);
                        this.dataCenters = [];
                        this.pagination.total = 0;

                        if (!silent) {
                            this.$message.error('数据中心数据加载失败');
                        }

                        return false;
                    } finally {
                        this.mapLoading = false;
                    }
                },

                getDirectionText: function (position) {
                    var map = {
                        1: '左上',
                        2: '右上',
                        3: '左下',
                        4: '右下'
                    };

                    return map[Number(position)] || '--';
                },

                getMarkerStyle: function (center) {
                    return {
                        left: center.x + '%',
                        top: center.y + '%'
                    };
                },

                formatCoordinate: function (value) {
                    var number = Number(value);
                    return Number.isFinite(number) ? number.toFixed(4) : '--';
                },

                getResponseMessage: function (res, fallback) {
                    if (res && res.data && res.data.msg) {
                        return res.data.msg;
                    }

                    if (res && res.msg) {
                        return res.msg;
                    }

                    return fallback;
                },

                handleDialogClose: function () {
                    this.deletingIds = {};
                }
            }
        });

        if (typeof old_onload === 'function') {
            old_onload();
        }
    };
})(window);
