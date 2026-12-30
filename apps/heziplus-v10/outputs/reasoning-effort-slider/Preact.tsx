/** @jsxImportSource preact */
import { useLayoutEffect, useRef } from "preact/hooks";
import { mountReasoningEffortSlider, type SliderInstance } from "./motion-runtime";
import type { EffortOptions } from "./ReasoningEffortSliderEngine.js";

export function ReasoningEffortSlider(options: EffortOptions) {
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<SliderInstance>();
  useLayoutEffect(() => {
    instance.current = mountReasoningEffortSlider(host.current!, options);
    return () => instance.current?.destroy();
  }, []);
  useLayoutEffect(() => instance.current?.update(options));
  return <div ref={host} />;
}
