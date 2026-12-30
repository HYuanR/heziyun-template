<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button as AButton, ColorPicker as AColorPicker, Drawer as ADrawer, Message, Popover as APopover, Radio as ARadio, RadioGroup as ARadioGroup } from '@arco-design/web-vue'
import { IconCheck, IconClose, IconMoon, IconSun } from '@arco-design/web-vue/es/icon'
import { appearance, appearanceStatus, colorText, resetAppearance } from '../appearance.js'
import { theme, setTheme } from '@/theme/index.js'
import messages from '../locales.js'

const props = defineProps({ visible: Boolean })
const emit = defineEmits(['update:visible'])
const { t } = useI18n({ useScope: 'local', messages })
const root = ref(null)
const closeButton = ref(null)
const activeColor = ref('')
const visibility = computed({ get: () => props.visible, set: value => emit('update:visible', value) })
const failed = computed(() => appearanceStatus.failed || theme.failed)
const presets = computed(() => [
    { value: 'light', id: 'light', label: t('light'), header: '#ffffff', aside: '#ffffff' },
    { value: 'darkAside', id: 'dark-aside', label: t('darkAside'), header: '#ffffff', aside: '#202020' },
    { value: 'blueHeader', id: 'blue-header', label: t('blueHeader'), header: '#0052d9', aside: '#ffffff' },
])
const selectedPreset = computed(() => presets.value.find(item => item.header === appearance.headerColor.toLowerCase() && item.aside === appearance.asideColor.toLowerCase())?.value || '')
const fields = [{ key: 'headerColor', label: 'appearanceUi.headerTitle', hint: 'appearanceUi.headerHint' }, { key: 'asideColor', label: 'appearanceUi.asideTitle', hint: 'appearanceUi.asideHint' }]
// The original settings normalize to opaque HEX. Preserve its seven HEX colors and three theme colors.
const colors = ['#ffffff', '#202020', '#0052d9', '#ff4500', '#ff8c00', '#ffd700', '#90ee90', '#00ced1', '#1e90ff', '#c71585']
let previousFocus

function applyPreset(value) {
    const preset = presets.value.find(item => item.value === value)
    if (preset) { appearance.headerColor = preset.header; appearance.asideColor = preset.aside }
}
function setColor(key, value) {
    if (fields.some(field => field.key === key) && /^#[\da-f]{6}$/i.test(value)) appearance[key] = value.toLowerCase()
}
function showColor(key, visible) {
    if (visible) activeColor.value = key
    else if (activeColor.value === key) activeColor.value = ''
    if (visible) nextTick(() => document.querySelector(`.appearance-color-popup--${key} .arco-color-picker-input-hex input`)?.focus())
}
function closeColor() {
    const key = activeColor.value
    activeColor.value = ''
    nextTick(() => root.value?.querySelector(`[data-color-key="${key}"]`)?.focus())
}
async function reset() { setTheme('light'); resetAppearance(); await nextTick(); if (!failed.value) Message.success(t('appearanceUi.resetSuccess')) }
function radioKeyboard(event, values, current, select) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const currentIndex = values.indexOf(current), direction = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? values.length - 1 : (currentIndex + direction + values.length) % values.length
    const target = event.currentTarget
    select(values[index]); nextTick(() => target.querySelectorAll('input[type=radio]')[index]?.focus())
}
function keyboard(event) {
    if (!props.visible) return
    if (event.key === 'Escape') {
        event.preventDefault(); event.stopPropagation()
        if (activeColor.value) closeColor()
        else visibility.value = false
        return
    }
    if (event.key !== 'Tab') return
    const scope = activeColor.value ? document.querySelector(`.appearance-color-popup--${activeColor.value}`) : root.value
    const targets = [...(scope?.querySelectorAll('button,input,select,textarea,a[href],[tabindex]') || [])].filter(node => !node.disabled && node.tabIndex >= 0 && node.getClientRects().length)
    const index = targets.indexOf(document.activeElement)
    if (!targets.length) { event.preventDefault(); root.value?.focus() }
    else if (event.shiftKey && index <= 0) { event.preventDefault(); targets[targets.length - 1].focus() }
    else if (!event.shiftKey && (index === targets.length - 1 || index === -1)) { event.preventDefault(); targets[0].focus() }
}
watch(() => props.visible, visible => {
    if (visible) { previousFocus = document.activeElement; document.addEventListener('keydown', keyboard, true) }
    else { activeColor.value = ''; document.removeEventListener('keydown', keyboard, true); previousFocus?.focus?.() }
}, { immediate: true })
onBeforeUnmount(() => document.removeEventListener('keydown', keyboard, true))
</script>

<template>
    <ADrawer v-model:visible="visibility" class="client-settings appearance-settings-layer" placement="right" :width="360" :header="false" :footer="false" :esc-to-close="false" :drawer-style="{ maxWidth: '100vw', background: 'var(--color-bg-2, #fff)', borderRadius: 0 }" :body-style="{ padding: 0, height: '100%', overflow: 'hidden' }" @open="closeButton?.$el?.focus()">
        <section ref="root" class="appearance-settings" role="dialog" aria-modal="true" :aria-label="t('settings')" tabindex="-1">
            <header class="appearance-settings__header"><div><h2>{{ t('settings') }}</h2><p>{{ t('appearance') }}</p></div><AButton ref="closeButton" class="appearance-settings__close" type="text" :aria-label="t('appearanceUi.close')" @click="visibility = false"><IconClose /></AButton></header>
            <div class="appearance-settings__body">
                <section class="appearance-section">
                    <h3>{{ t('appearanceUi.themeTitle') }}</h3><p class="appearance-section__hint">{{ t('appearanceUi.themeHint') }}</p>
                    <ARadioGroup class="appearance-theme-modes" :model-value="theme.mode" role="radiogroup" :aria-label="t('appearanceUi.themeTitle')" @change="setTheme" @keydown="radioKeyboard($event, ['light', 'dark'], theme.mode, setTheme)">
                        <ARadio v-for="mode in ['light', 'dark']" :key="mode" :value="mode" :data-theme-mode="mode" class="appearance-theme-mode" :class="{ 'is-active': theme.mode === mode }">
                            <template #radio="{ checked }"><span class="appearance-theme-mode__preview" :class="`is-${mode}`" aria-hidden="true"><span /><span /><IconCheck v-if="checked" /></span><span><IconSun v-if="mode === 'light'" /><IconMoon v-else />{{ t(mode === 'light' ? 'appearanceUi.themeLight' : 'appearanceUi.themeDark') }}</span></template>
                        </ARadio>
                    </ARadioGroup>
                </section>
                <section class="appearance-section">
                    <h3>{{ t('appearanceUi.colorsTitle') }}</h3>
                    <ARadioGroup class="appearance-presets" :model-value="selectedPreset" role="radiogroup" :aria-label="t('presets')" @change="applyPreset" @keydown="radioKeyboard($event, presets.map(item => item.value), selectedPreset, applyPreset)">
                        <ARadio v-for="preset in presets" :key="preset.value" :value="preset.value" :data-color-preset="preset.id" class="appearance-preset" :class="{ 'is-active': selectedPreset === preset.value }">
                            <template #radio="{ checked }"><span class="appearance-preset__preview" :style="{ '--preset-header': preset.header, '--preset-aside': preset.aside }" aria-hidden="true"><IconCheck v-if="checked" /></span><span>{{ preset.label }}</span></template>
                        </ARadio>
                    </ARadioGroup>
                    <div v-for="field in fields" :key="field.key" class="appearance-color-row">
                        <div><h4>{{ t(field.label) }}</h4><p>{{ t(field.hint) }}</p></div>
                        <APopover :popup-visible="activeColor === field.key" trigger="click" position="bottom" :title="t(field.label)" :content-class="['appearance-color-popup', `appearance-color-popup--${field.key}`]" @popup-visible-change="showColor(field.key, $event)">
                            <AButton class="appearance-color-trigger" :data-color-key="field.key" :aria-label="t('appearanceUi.chooseColor', { name: t(field.label) })" :aria-expanded="activeColor === field.key"><span>{{ appearance[field.key] }}</span><span class="appearance-color-swatch" :style="{ background: appearance[field.key] }" aria-hidden="true" /></AButton>
                            <template #content><div class="appearance-color-content" role="dialog" :aria-label="t('appearanceUi.chooseColor', { name: t(field.label) })"><AColorPicker :model-value="appearance[field.key]" hide-trigger disabled-alpha format="hex" @update:model-value="setColor(field.key, $event)" /><p class="appearance-color-content__label">{{ t('appearanceUi.presetColors') }}</p><div class="appearance-color-presets"><AButton v-for="color in colors" :key="color" :style="{ background: color, color: colorText(color) }" :aria-label="t('appearanceUi.useColor', { color })" :aria-pressed="appearance[field.key].toLowerCase() === color" @click="setColor(field.key, color)"><IconCheck v-if="appearance[field.key].toLowerCase() === color" /></AButton></div><AButton class="appearance-color-done" long @click="closeColor">{{ t('appearanceUi.done') }}</AButton></div></template>
                        </APopover>
                    </div>
                </section>
                <section class="appearance-section">
                    <h3>{{ t('appearanceUi.menuTitle') }}</h3><p class="appearance-section__hint">{{ t('appearanceUi.menuHint') }}</p>
                    <div class="appearance-menu-modes" role="group" :aria-label="t('appearanceUi.menuTitle')">
                        <AButton v-for="mode in ['dropdown', 'expanded']" :key="mode" :data-menu-mode="mode" class="appearance-menu-mode" :class="{ 'is-active': appearance.menuMode === mode }" :aria-pressed="appearance.menuMode === mode" @click="appearance.menuMode = mode">
                            <span class="appearance-menu-mode__icon" aria-hidden="true"><svg v-if="mode === 'dropdown'" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter"><rect x="3.5" y="3.5" width="21" height="6" /><path d="M7 6.5h8m4-1 1.5 1.5L22 5.5M5.5 12.5h17v12h-17zM9 16.5h10M9 20.5h7" /></svg><svg v-else viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter"><rect x="3.5" y="3.5" width="21" height="21" /><path d="M7 7.5h13M7 11v10M7 14h3M7 21h3M13 14h7M13 21h7" /></svg></span>
                            <span class="appearance-menu-mode__copy"><strong>{{ t(mode === 'dropdown' ? 'appearanceUi.dropdownTitle' : 'appearanceUi.expandedTitle') }}</strong><span>{{ t(mode === 'dropdown' ? 'appearanceUi.dropdownHint' : 'appearanceUi.expandedHint') }}</span></span><span class="appearance-menu-mode__check" aria-hidden="true"><IconCheck /></span>
                        </AButton>
                    </div>
                </section>
                <section class="appearance-section"><h3>{{ t('density') }}</h3><p class="appearance-section__hint">{{ t('appearanceUi.densityHint') }}</p><ARadioGroup v-model="appearance.density" class="appearance-density" type="button" size="mini" role="radiogroup" :aria-label="t('density')" @keydown="radioKeyboard($event, ['standard', 'compact'], appearance.density, value => appearance.density = value)"><ARadio value="standard" data-density="standard">{{ t('standard') }}</ARadio><ARadio value="compact" data-density="compact">{{ t('compact') }}</ARadio></ARadioGroup></section>
            </div>
            <footer class="appearance-settings__footer"><p role="status" :class="{ 'is-warning': failed }">{{ failed ? t('unsaved') : t('saved') }}</p><AButton long @click="reset">{{ t('appearanceUi.reset') }}</AButton></footer>
        </section>
    </ADrawer>
</template>

<style scoped>
.appearance-settings{height:100%;display:flex;flex-direction:column;background:var(--color-bg-2,#fff);color:var(--color-text-1,#1f2937);font:400 13px/1.5 Arial,'PingFang SC','Microsoft YaHei',sans-serif;outline:none}.appearance-settings :deep(*),.appearance-color-content :deep(*){box-sizing:border-box;border-radius:0}.appearance-settings__header{flex-shrink:0;min-height:72px;padding:16px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--color-border-2,#eee)}.appearance-settings__header h2{margin:0;font-size:16px;line-height:24px;font-weight:600}.appearance-settings__header p{margin:2px 0 0;font-size:12.5px;line-height:18px;color:var(--color-text-3,#9ca3af)}.appearance-settings__close.arco-btn{width:32px;height:32px;flex:none;padding:0;color:var(--color-text-2,#6b7280)}.appearance-settings__close svg{width:18px;height:18px}.appearance-settings__body{flex:1;min-height:0;overflow-y:auto;padding:6px 20px 20px;overscroll-behavior:contain}.appearance-section{padding:20px 0;border-bottom:1px solid var(--color-border-2,#eee)}.appearance-section:last-child{border:0}.appearance-section h3{margin:0;font-size:14.5px;line-height:22px;font-weight:600}.appearance-section__hint{margin:3px 0 0;font-size:12.5px;line-height:18px;color:var(--color-text-2,#6b7280)}
.appearance-presets,.appearance-theme-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}.appearance-theme-modes{grid-template-columns:repeat(2,minmax(0,1fr))}.appearance-preset.arco-radio,.appearance-theme-mode.arco-radio{position:relative;display:block;min-width:0;margin:0;padding:6px;border:1px solid var(--color-border-3,#dcdfe6);background:var(--color-bg-2,#fff);font-size:12.5px;line-height:20px;text-align:center;cursor:pointer;transition:background-color var(--client-motion-feedback,180ms ease),border-color var(--client-motion-feedback,180ms ease),color var(--client-motion-feedback,180ms ease)}.appearance-preset:not(.is-active):hover,.appearance-theme-mode:not(.is-active):hover{background-color:var(--client-hover-bg,#f8f9fc)}.appearance-preset.is-active,.appearance-theme-mode.is-active{border-color:#0052d9;color:#0052d9;background:var(--color-primary-light-1,#f3f7ff)}.appearance-preset:focus-within,.appearance-theme-mode:focus-within{border-color:#0052d9;background:var(--color-primary-light-1,#f3f7ff)}.appearance-preset__preview{position:relative;display:block;height:40px;margin-bottom:4px;border:1px solid #dcdfe6;background:linear-gradient(var(--preset-header),var(--preset-header)) top/100% 8px no-repeat,linear-gradient(var(--preset-aside),var(--preset-aside)) left/12px 100% no-repeat,#f5f7fa;pointer-events:none}.appearance-preset__preview>svg,.appearance-theme-mode__preview>svg{position:absolute;right:0;bottom:0;width:15px;height:15px;padding:2px;background:#0052d9;color:#fff}.appearance-theme-mode__preview{position:relative;display:block;height:48px;margin-bottom:5px;border:1px solid #dcdfe6;background:#f5f7fa}.appearance-theme-mode__preview>span:first-child{position:absolute;left:0;right:0;top:0;height:9px;background:#fff;border-bottom:1px solid #e5e7eb}.appearance-theme-mode__preview>span:nth-child(2){position:absolute;left:0;top:9px;bottom:0;width:18px;background:#fff;border-right:1px solid #e5e7eb}.appearance-theme-mode__preview.is-dark{background:#282b32;border-color:#4b505b}.appearance-theme-mode__preview.is-dark>span{background:#171a21;border-color:#4b505b}.appearance-theme-mode>span:last-child{display:flex;align-items:center;justify-content:center;gap:5px}.appearance-theme-mode>span:last-child>svg{width:14px;height:14px}
.appearance-color-row{min-height:64px;display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid var(--color-border-1,#f3f4f6)}.appearance-color-row:last-child{border:0}.appearance-color-row>div:first-child{min-width:0}.appearance-color-row h4{margin:0;font-size:13.5px;line-height:20px;font-weight:400}.appearance-color-row p{margin:2px 0 0;font-size:11.5px;line-height:17px;color:var(--color-text-3,#9ca3af)}.appearance-color-trigger.arco-btn{flex-shrink:0;min-width:112px;height:34px;display:flex;align-items:center;gap:8px;padding:3px 4px 3px 8px;border:1px solid var(--color-border-3,#dcdfe6);background:var(--color-bg-2,#fff)}.appearance-color-trigger>span:first-child{min-width:64px;font:11px Consolas,Monaco,monospace;text-transform:uppercase;color:var(--color-text-2,#6b7280);text-align:right}.appearance-color-swatch{display:block;width:26px;height:26px;flex-shrink:0;border:1px solid #0000001f}.appearance-color-trigger:hover,.appearance-color-trigger:focus-visible{border-color:#0052d9;background:var(--color-primary-light-1,#f8faff)}
.appearance-menu-modes{display:flex;flex-direction:column;gap:10px;margin-top:14px}.appearance-menu-mode.arco-btn{position:relative;display:flex;align-items:center;justify-content:flex-start;width:100%;height:auto;min-height:72px;padding:12px 38px 12px 12px;gap:12px;border:1px solid var(--color-border-2,#e5e7eb);background:var(--color-bg-2,#fff);text-align:left;white-space:normal}.appearance-menu-mode:hover,.appearance-menu-mode:focus-visible{border-color:#b9c7e7;background-color:var(--client-hover-bg,#f8f9fc)}.appearance-menu-mode.is-active{border-color:#0052d9;background:var(--color-primary-light-1,#f3f7ff)}.appearance-menu-mode__icon{display:flex;align-items:center;justify-content:center;flex-shrink:0;width:42px;height:42px;padding:7px;background:var(--color-fill-2,#f3f4f6);color:var(--color-text-2,#7c8798)}.appearance-menu-mode__icon svg{display:block;width:28px;height:28px;flex-shrink:0}.is-active>.appearance-menu-mode__icon{background:var(--color-primary-light-2,#e8f0ff);color:#0052d9}.appearance-menu-mode__copy{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere}.appearance-menu-mode__copy strong{font-size:13.5px;line-height:20px;font-weight:600;color:var(--color-text-1,#374151)}.appearance-menu-mode__copy>span{margin-top:2px;font-size:11.5px;line-height:17px;color:var(--color-text-3,#9ca3af)}.appearance-menu-mode__check{position:absolute;top:50%;right:12px;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;width:18px;height:18px;border:1px solid var(--color-border-3,#d1d5db);color:transparent}.appearance-menu-mode__check svg{width:12px;height:12px}.is-active>.appearance-menu-mode__check{border-color:#0052d9;background:#0052d9;color:#fff}
.appearance-density{display:inline-flex;max-width:100%;margin-top:10px}
.appearance-density :deep(.arco-radio-button){flex:1;margin:0;min-width:64px;font-size:12.5px;line-height:18px;text-align:center}
.appearance-density :deep(.arco-radio-button-content){width:100%;padding:4px 11px}
.appearance-density :deep(.arco-radio-button:focus-within){color:var(--settings-primary);box-shadow:inset 0 0 0 1px var(--settings-primary)}
.appearance-density :deep(.arco-radio-button:not(.arco-radio-checked):hover){background-color:var(--client-hover-bg,#f8f9fc)}
.appearance-settings__footer{flex-shrink:0;display:grid;gap:4px;padding:6px 20px;border-top:1px solid var(--color-border-2,#eee);background:var(--color-bg-2,#fff)}.appearance-settings__footer p{margin:0;color:var(--color-text-2,#6b7280);font-size:11.5px;line-height:16px;overflow-wrap:anywhere}.appearance-settings__footer p.is-warning{color:var(--color-warning-light-4,#8a5c12)}.appearance-settings__footer>.arco-btn{height:30px;padding:0 12px;font-size:13.5px;line-height:28px;border:1px solid var(--color-border-3,#dcdfe6);background:var(--color-bg-2,#fff);color:var(--color-text-2,#4b5563)}.appearance-settings__footer>.arco-btn:hover,.appearance-settings__footer>.arco-btn:focus-visible{color:#0052d9;border-color:#9db8ef;background:var(--color-primary-light-1,#f5f8ff)}
.appearance-color-content{width:260px;max-width:calc(100vw - 56px);color:var(--color-text-1,#1f2937);font-size:12.5px}.appearance-color-content :deep(.arco-color-picker-panel){width:100%;border:0}.appearance-color-content__label{margin:10px 0 6px;font-size:12.5px}.appearance-color-presets{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}.appearance-color-presets>.arco-btn{min-width:0;height:26px;padding:2px;border:1px solid #00000026;color:#fff;text-shadow:0 1px 2px #000}.appearance-color-presets>.arco-btn:focus-visible,.appearance-color-presets>.arco-btn[aria-pressed=true]{border:2px solid #0052d9}.appearance-color-done{margin-top:12px;font-size:12.5px}.appearance-settings :deep(:focus-visible),.appearance-color-content :deep(:focus-visible){outline:none;box-shadow:none}.appearance-settings :deep(.arco-radio-target){cursor:pointer}
:global(.appearance-color-popup){border-radius:0}:global(.appearance-color-popup .arco-popover-title){font-size:13.5px}:global(.appearance-settings-layer .arco-drawer){border-radius:0}
.appearance-settings,.appearance-color-content{--settings-primary:var(--hz-primary,#0052d9)}.appearance-preset.is-active,.appearance-theme-mode.is-active{color:var(--settings-primary)}.appearance-preset.is-active,.appearance-theme-mode.is-active,.appearance-preset:focus-within,.appearance-theme-mode:focus-within,.appearance-menu-mode.is-active,.appearance-color-trigger:hover,.appearance-color-trigger:focus-visible,.appearance-color-presets>.arco-btn:focus-visible,.appearance-color-presets>.arco-btn[aria-pressed=true]{border-color:var(--settings-primary)}.is-active>.appearance-menu-mode__icon,.appearance-settings__footer>.arco-btn:hover,.appearance-settings__footer>.arco-btn:focus-visible{color:var(--settings-primary)}.appearance-settings__footer p.is-warning{color:var(--settings-warning,#8a5c12)}:global(html[data-theme='dark'] .appearance-settings){--settings-warning:#f1c36a}
@media(max-width:390px){.appearance-settings__header{padding-left:16px;padding-right:16px}.appearance-settings__body{padding-left:16px;padding-right:16px}.appearance-settings__footer{padding-left:16px;padding-right:16px}.appearance-color-row{gap:10px}}
@media(prefers-reduced-motion:reduce){.appearance-settings :deep(*),.appearance-color-content :deep(*){transition:none!important;animation:none!important}}
</style>
