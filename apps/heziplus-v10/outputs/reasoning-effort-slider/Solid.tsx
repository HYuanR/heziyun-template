import { createComponent, createEffect, onCleanup, onMount } from "solid-js";
import { Dynamic } from "solid-js/web";
import { mountReasoningEffortSlider } from "./motion-runtime";
import type { EffortOptions } from "./ReasoningEffortSliderEngine.js";

export function ReasoningEffortSlider(props: EffortOptions) {
  let host!: HTMLDivElement;
  onMount(() => {
    const instance = mountReasoningEffortSlider(host, { ...props });
    createEffect(() => instance.update({ ...props }));
    onCleanup(() => instance.destroy());
  });
  return createComponent(Dynamic<"div">, {
    component: "div",
    ref: (element: HTMLDivElement) => { host = element; }
  });
}
