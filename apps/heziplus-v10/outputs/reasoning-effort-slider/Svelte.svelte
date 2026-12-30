<script lang="ts">
  import { mountReasoningEffortSlider } from "./motion-runtime";
  import type { EffortOptions } from "./ReasoningEffortSliderEngine.js";

  export let options: EffortOptions = {};
</script>

<div use:mountReasoningEffortSlider={options}></div>
