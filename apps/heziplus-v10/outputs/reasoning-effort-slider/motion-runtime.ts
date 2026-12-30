import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { EffortSlider, type EffortOptions, type ThemeOptions } from "./ReasoningEffortSliderEngine.js";

export interface SliderInstance<T = EffortOptions> {
  update(options: T): void;
  destroy(): void;
}

function mount<T extends EffortOptions | ThemeOptions>(host: HTMLElement, initial: T): SliderInstance<T> {
  const root = createRoot(host);
  let disposed = false;
  function update(options: T) {
    if (!disposed) root.render(createElement(EffortSlider, options));
  }
  update(initial);
  return {
    update,
    destroy() {
      if (disposed) return;
      disposed = true;
      root.unmount();
    }
  };
}

export function mountReasoningEffortSlider(host: HTMLElement, options: EffortOptions = {}) {
  return mount(host, options);
}

export function mountThemeSlider(host: HTMLElement, options: ThemeOptions) {
  return mount(host, options);
}
