"use client";

import { createElement } from "react";
import { EffortSlider, type EffortOptions } from "./ReasoningEffortSliderEngine.js";
export type { EffortValue, EffortOptions } from "./ReasoningEffortSliderEngine.js";

export function ReasoningEffortSlider(options: EffortOptions = {}) {
  return createElement(EffortSlider, options);
}
