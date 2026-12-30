import { defineComponent, h, onBeforeUnmount, onMounted, ref, watchEffect, type PropType } from "vue";
import { mountReasoningEffortSlider, type SliderInstance } from "./motion-runtime";
import type { EffortOptions } from "./ReasoningEffortSliderEngine.js";

export const ReasoningEffortSlider = defineComponent({
  name: "ReasoningEffortSlider",
  props: { options: { type: Object as PropType<EffortOptions>, default: () => ({}) } },
  setup(props) {
    const host = ref<HTMLElement>();
    let instance: SliderInstance | undefined;
    onMounted(() => {
      instance = mountReasoningEffortSlider(host.value!, props.options);
      watchEffect(() => instance?.update({ ...props.options }));
    });
    onBeforeUnmount(() => instance?.destroy());
    return () => h("div", { ref: host });
  }
});
