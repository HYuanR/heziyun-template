# ReasoningEffortSlider

`dist/index.html` 可以直接双击预览。演示页下方的复制按钮只用于验证返回值。浏览器拒绝访问剪贴板时会显示可手动复制的值。滑块自身只显示标题、轨道和档位。

## 安装与运行

在解压后的源码目录使用 Node.js 20.19 或更高版本。

```sh
npm ci
npm run check
npm run build
npm run demo
```

打开终端输出的本机地址。用 Ctrl+C 停止演示。构建产物 `dist/reasoning-effort.js` 已包含 React、React DOM、Radix Slider、GSAP、组件样式和绘制逻辑，可独立加载。后台无需执行 npm。组件不会请求远程素材或接口。

将四个核心文件复制到已有 React 项目时，实际运行依赖可用下列命令安装。

```sh
npm install react react-dom gsap@3.12.7 @radix-ui/react-slider@1.4.7
npm install -D @types/react @types/react-dom typescript
```

原需求给出的完整安装命令如下。图标、进度条和其他 UI 库没有参与实现，本包的锁文件只安装组件及构建验证所需依赖。

```sh
npm install react react-dom gsap@3.12.7 deep-agent-base-ui@npm:@base-ui/react@1.8.0 deep-agent-lucide@npm:lucide-react@1.43.0 @fortawesome/fontawesome-svg-core@6.7.2 @fortawesome/free-solid-svg-icons@6.7.2 @fortawesome/react-fontawesome@0.2.6 @radix-ui/react-slider@1.4.7 react-circular-progressbar@2.2.0 clsx tailwind-merge
```

## 文件与接口

- `ReasoningEffortSlider.tsx` 为 React 入口。直接渲染同一棵 React 组件树。
- `ReasoningEffortSliderEngine.js` 包含 EffortSlider、Radix 手势、样式、createEffortMotion 与 createEffortField。按提供的尺寸和参数独立编写。未取得 Deep Agent 原版文件，未指定的色值、星点分布和缓动曲线为本实现选择。字体继承宿主。
- `ReasoningEffortSliderEngine.d.ts` 定义选项与值类型。
- `motion-runtime.ts` 管理非 React 宿主中的 React 根实例。其余入口都调用该模块。请在构建时为 React 和 React DOM 保留真实依赖，尤其要检查 Preact 项目是否把它们重定向到了 compat。
- `App.tsx`、`demo.tsx`、`index.html` 和 `build.mjs` 提供运行示例和离线构建。

| 选项 | 行为 |
| --- | --- |
| `value` | `simple`、`medium`、`deep`。省略时内部维护值，默认中度。传入时由宿主控制，宿主接受新值后需回传，保持或回传原值即可拒绝或回滚。 |
| `onValueChange(value)` | 点击、键盘或拖动结束提交不同档位时触发一次。外部赋值、取消和拖动预览不触发。 |
| `disabled` | 禁用并中止正在进行的手势。 |
| `height` | 数字表示像素，也接受 CSS 长度。作为场景最小高度，内容垂直居中，保留完整的标题、轨道和标签。 |
| `reducedMotion` | 布尔值可覆盖系统偏好。省略时实时跟随系统。 |

滑块根元素同时冒泡派发 `thinking-change`，通过 `event.detail.value` 读取 UI 值。回调和事件任选一种处理保存，以免重复提交。模型参数由调用方映射。每个实例独立维护预览和动画。挂载后才建立观察器和监听器。运行时 `update` 接收整份新选项。原生调用方需要在移除容器前调用 `destroy()`。

## React

```tsx
import { ReasoningEffortSlider } from "./ReasoningEffortSlider";

export default function App() {
  return <ReasoningEffortSlider />;
}
```

## Vue 3

```vue
<script setup lang="ts">
import { ref } from "vue";
import { ReasoningEffortSlider } from "./Vue";
import type { EffortValue } from "./ReasoningEffortSliderEngine.js";
const value = ref<EffortValue>("medium");
function change(next: EffortValue) { value.value = next; }
</script>
<template>
  <ReasoningEffortSlider :options="{ value, onValueChange: change }" />
</template>
```

## Svelte 5

```svelte
<script lang="ts">
  import ReasoningEffortSlider from "./Svelte.svelte";
  import type { EffortValue } from "./ReasoningEffortSliderEngine.js";
  let value: EffortValue = "medium";
  function change(next: EffortValue) { value = next; }
</script>
<ReasoningEffortSlider options={{ value, onValueChange: change }} />
```

## Solid

```tsx
import { createSignal } from "solid-js";
import { ReasoningEffortSlider } from "./Solid";
import type { EffortValue } from "./ReasoningEffortSliderEngine.js";
export default function App() {
  const [value, set] = createSignal<EffortValue>("medium");
  return <ReasoningEffortSlider value={value()} onValueChange={set} />;
}
```

## Preact

```tsx
/** @jsxImportSource preact */
import { useState } from "preact/hooks";
import { ReasoningEffortSlider } from "./Preact";
import type { EffortValue } from "./ReasoningEffortSliderEngine.js";
export default function App() {
  const [value, set] = useState<EffortValue>("medium");
  return <ReasoningEffortSlider value={value} onValueChange={set} />;
}
```

## Vanilla

可从 `./Vanilla` 导入 `mountReasoningEffortSlider`，或在普通 HTML 中直接引用已构建的脚本。

```html
<div id="effort"></div>
<script src="./dist/reasoning-effort.js"></script>
<script>
  const host = document.getElementById("effort");
  const options = {
    value: "medium",
    onValueChange(value) {
      options.value = value;
      slider.update({ ...options });
    }
  };
  const slider = HuixinEffort.mountReasoningEffortSlider(host, options);
  window.addEventListener("pagehide", event => {
    if (!event.persisted) slider.destroy();
  });
</script>
```

## 模板主题管理

后台包按原 admin 目录保留四个文件路径。页面 `theme_new.html` 对应 `theme_new.htm` 路由。脚本 `js/theme_new.js` 的 Vue 指令通过 `HuixinEffort.mountThemeSlider` 接入同一个 React 核心，标题与帮助提示由已有页面提供。此适配器使用后台原有的数字档位、关闭、风格、地图和购物车主题文案，原来的接口与自动保存流程继续处理提交。后台适配事件值为数字，独立推理组件为三个字符串。重新构建后，将 `dist/reasoning-effort.js` 同步到后台的 `assets/reasoning-effort.js`，部署时同步更新模板引用的缓存版本。
