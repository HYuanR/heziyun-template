import { cloneVNode, computed, defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref, watch, withDirectives } from 'vue';
import {
    Button, Input, LayoutContent, Message, Modal, Option, Popconfirm, Progress, Radio,
    RadioGroup, Select, Spin, Switch, TabPane, Tabs, Textarea, Tooltip, TreeSelect, Upload
} from '@arco-design/web-vue';
import { IconArrowLeft } from '@arco-design/web-vue/es/icon';
import { tabSlider } from './arco-admin-slider.js';

const buttonStatus = { danger: 'danger', success: 'success' };

function AdminButton({ theme, variant, ...attrs }, { slots }) {
    return h(Button, {
        ...attrs,
        type: ['outline', 'text'].includes(variant) ? variant :
            theme && theme !== 'default' ? 'primary' : 'secondary',
        status: buttonStatus[theme]
    }, slots);
}

function AdminHomeBack() {
    return h(Button, {
        href: 'index.htm',
        type: 'outline',
        class: 'huixin-home-back',
        title: '返回插件首页',
        'aria-label': '返回插件首页'
    }, { icon: () => h(IconArrowLeft, { 'aria-hidden': 'true' }) });
}

function textField(Component, textarea) {
    return defineComponent({
        inheritAttrs: false,
        props: {
            modelValue: [String, Number],
            modelModifiers: Object,
            clearable: Boolean
        },
        emits: ['update:modelValue', 'blur'],
        setup(props, { attrs, slots, emit, expose }) {
            const field = ref();
            const draft = ref(null);
            expose({ focus: () => field.value?.focus() });
            // Keep spaces being typed while the parent receives the trimmed value.
            watch(() => props.modelValue, value => {
                if (draft.value !== null && draft.value.trim() !== String(value ?? '')) {
                    draft.value = null;
                }
            });

            return () => {
                const { id, maxlength, status, autosize, spellcheck, ...others } = attrs;
                const nativeAttrs = { id, spellcheck };
                for (const name of Object.keys(others)) {
                    if (name.startsWith('aria-')) {
                        nativeAttrs[name] = others[name];
                        delete others[name];
                    }
                }

                return h(Component, {
                    ...others,
                    ref: field,
                    modelValue: draft.value ?? (props.modelValue == null ? undefined : String(props.modelValue)),
                    'onUpdate:modelValue': value => {
                        if (props.modelModifiers?.trim) draft.value = value;
                        emit('update:modelValue', value);
                    },
                    onBlur: event => {
                        draft.value = null;
                        emit('blur', event);
                    },
                    [textarea ? 'textareaAttrs' : 'inputAttrs']: nativeAttrs,
                    allowClear: props.clearable,
                    maxLength: maxlength == null ? undefined : Number(maxlength),
                    error: status === 'error',
                    ...(textarea ? { autoSize: autosize } : {})
                }, slots);
            };
        }
    });
}

function InputAdornment({ append }, { slots }) {
    const field = slots.default?.().find(node => typeof node.type === 'object');
    return field && cloneVNode(field, { append });
}

const AdminDialog = defineComponent({
    inheritAttrs: false,
    props: {
        visible: Boolean,
        header: [String, Boolean],
        footer: { type: Boolean, default: true },
        width: [String, Number],
        theme: String,
        closeBtn: { type: Boolean, default: true },
        closeOnOverlayClick: { type: Boolean, default: true },
        closeOnEscKeydown: { type: Boolean, default: true },
        confirmBtn: String,
        cancelBtn: String
    },
    emits: ['update:visible', 'opened', 'close', 'confirm', 'cancel'],
    setup(props, { attrs, slots, emit }) {
        return () => {
            const customHeader = props.header === false;
            const namedDialog = props.visible && (!customHeader || attrs['aria-labelledby']);
            return h(Modal, {
                ...attrs,
                visible: props.visible,
                width: /^\d+$/.test(props.width) ? Number(props.width) : props.width,
                title: typeof props.header === 'string' ? props.header : undefined,
                hideTitle: customHeader,
                footer: props.footer,
                closable: props.closeBtn,
                maskClosable: props.closeOnOverlayClick,
                // Arco installs its Escape listener when opened. Dashboard dialogs can finish loading while open.
                escToClose: customHeader || props.closeOnEscKeydown,
                onBeforeCancel: () => !customHeader || props.closeOnEscKeydown,
                messageType: props.theme,
                okText: props.confirmBtn,
                cancelText: props.cancelBtn,
                role: namedDialog ? 'dialog' : undefined,
                'aria-modal': namedDialog ? 'true' : undefined,
                'aria-label': typeof props.header === 'string' ? props.header : undefined,
                'onUpdate:visible': value => emit('update:visible', value),
                onOpen: () => emit('opened'),
                onCancel: e => {
                    emit('cancel', { e });
                    emit('close', { e });
                },
                onBeforeOk: () => {
                    emit('confirm');
                    return false;
                }
            }, slots);
        };
    }
});

function AdminLoading({ loading, text, size, ...attrs }, { slots }) {
    if (loading === false && !slots.default) {
        return null;
    }
    return h(Spin, {
        ...attrs,
        loading: loading == null ? !slots.default : Boolean(loading),
        tip: text,
        size: size === 'small' ? 16 : undefined,
        class: [attrs.class, slots.default && 'huixin-loading-content']
    }, slots);
}

function AdminPopconfirm({ onConfirm, ...attrs }, { slots }) {
    return h(Popconfirm, {
        ...attrs,
        type: 'warning',
        okButtonProps: { status: 'danger' },
        onOk: onConfirm
    }, slots);
}

function AdminRadioGroup({ value, modelValue, variant, slider = true, ...attrs }, { slots }) {
    const group = h(RadioGroup, {
        ...attrs,
        modelValue: modelValue ?? value,
        type: variant ? 'button' : 'radio',
        role: 'radiogroup'
    }, slots);
    return variant && slider
        ? withDirectives(group, [[tabSlider, '.arco-radio-button.arco-radio-checked']])
        : group;
}

function RadioButton(attrs, { slots }) {
    return h(Radio, { ...attrs, type: 'button' }, slots);
}

function AdminTabs({ value, ...attrs }, { slots }) {
    return h(Tabs, {
        ...attrs,
        class: ['huixin-sliding-tabs', attrs.class],
        activeKey: value,
        type: 'line'
    }, slots);
}

function AdminSelect({ filterable, ...attrs }, { slots }) {
    return h(Select, { ...attrs, allowSearch: filterable === '' || filterable === true }, slots);
}

function AdminTreeSelect({ clearable, ...attrs }, { slots }) {
    return h(TreeSelect, {
        ...attrs,
        fieldNames: { key: 'value', title: 'label' },
        allowClear: clearable === '' || clearable === true
    }, slots);
}

function AdminSwitch({ value, ...attrs }, { slots }) {
    return h(Switch, { ...attrs, modelValue: value }, slots);
}

function AdminTooltip({ placement, ...attrs }, { slots }) {
    return h(Tooltip, { ...attrs, position: placement }, slots);
}

const AdminMessage = defineComponent({
    props: {
        theme: { type: String, default: 'info' },
        placement: String,
        duration: Number
    },
    emits: ['duration-end'],
    setup(props, { slots, emit }) {
        let message;
        onMounted(() => {
            const showMessage = Message[props.theme] ?? Message.info;
            message = showMessage({
                content: slots.default,
                position: props.placement,
                duration: props.duration,
                onClose: () => emit('duration-end')
            });
        });
        onBeforeUnmount(() => {
            message?.close();
        });
        return () => null;
    }
});

const AdminUpload = defineComponent({
    inheritAttrs: false,
    props: {
        modelValue: Array,
        theme: String,
        max: Number,
        draggable: Boolean,
        beforeUpload: Function,
        sizeLimit: Object,
        abridgeName: Array
    },
    emits: ['update:modelValue', 'success', 'fail', 'remove'],
    setup(props, { attrs, slots, emit }) {
        const customFiles = ref([]);
        const files = computed(() => props.modelValue?.map(file =>
            file.status === 'success' ? { ...file, status: 'done' } : file
        ));
        const sizeUnits = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 };

        const beforeUpload = file => {
            const limit = props.sizeLimit;
            if (limit && file.size > limit.size * sizeUnits[limit.unit ?? 'KB']) {
                Message.warning(`文件大小不能超过 ${limit.size} ${limit.unit ?? 'KB'}`);
                return false;
            }
            return props.beforeUpload ? props.beforeUpload(file) : true;
        };
        const result = (event, file) => {
            emit(event, { file, response: file.response });
            if (props.theme === 'custom') {
                nextTick(() => { customFiles.value = []; });
            }
        };

        return () => {
            const custom = props.theme === 'custom';
            const picture = props.theme === 'image';
            const { 'auto-upload': autoUpload, ...others } = attrs;
            let uploadButton = slots.default;
            if (!uploadButton && (picture || props.draggable)) {
                uploadButton = () => h(Button, {
                    type: 'outline',
                    class: picture ? 'arco-upload-picture-card' : 'arco-upload-drag'
                }, picture ? '上传图片' : '选择文件或拖到此处');
            }

            return h(Upload, {
                ...others,
                autoUpload: autoUpload ?? true,
                listType: picture ? 'picture-card' : 'text',
                showFileList: !custom,
                draggable: props.draggable,
                limit: props.max,
                fileList: custom ? customFiles.value : files.value,
                responseUrlKey: file => file.response?.data?.url || file.response?.url || file.url,
                onBeforeUpload: beforeUpload,
                onBeforeRemove: file => {
                    emit('remove', { file });
                    return true;
                },
                'onUpdate:fileList': list => {
                    if (custom) customFiles.value = list;
                    if (props.modelValue !== undefined) emit('update:modelValue', list);
                },
                onSuccess: file => result('success', file),
                onError: file => result('fail', file)
            }, { 'upload-button': uploadButton });
        };
    }
});

export default function registerComponents(app) {
    const components = {
        'ha-content': LayoutContent,
        'ha-button': AdminButton,
        'ha-home-back': AdminHomeBack,
        'ha-input': textField(Input, false),
        'ha-textarea': textField(Textarea, true),
        'ha-input-adornment': InputAdornment,
        'ha-dialog': AdminDialog,
        'ha-loading': AdminLoading,
        'ha-progress': Progress,
        'ha-popconfirm': AdminPopconfirm,
        'ha-radio-group': AdminRadioGroup,
        'ha-radio': Radio,
        'ha-radio-button': RadioButton,
        'ha-tabs': AdminTabs,
        'ha-tab-panel': TabPane,
        'ha-option': Option,
        'ha-select': AdminSelect,
        'ha-tree-select': AdminTreeSelect,
        'ha-switch': AdminSwitch,
        'ha-tooltip': AdminTooltip,
        'ha-message': AdminMessage,
        'ha-upload': AdminUpload
    };
    for (const [name, component] of Object.entries(components)) {
        app.component(name, component);
    }
    app.directive('tab-slider', tabSlider);
    app.use(Message);
}
