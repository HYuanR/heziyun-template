import type { ReactElement } from "react";

export type EffortValue = "simple" | "medium" | "deep";

export interface EffortOptions<T extends string | number = EffortValue> {
  value?: T;
  onValueChange?: (value: T) => void;
  disabled?: boolean;
  height?: number | string;
  reducedMotion?: boolean;
}

export interface ThemeOptions extends EffortOptions<number> {
  value: number;
  items: { value: number; label: string }[];
  labelledBy: string;
}

export function EffortSlider(props: EffortOptions | ThemeOptions): ReactElement;
