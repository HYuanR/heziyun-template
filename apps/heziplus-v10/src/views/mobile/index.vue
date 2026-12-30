<script setup>
import SolutionPage from '@/components/solution/SolutionPage.vue'
import advantage1 from '@/static/img/solution/mobile/itemSolve1.png'
import advantage2 from '@/static/img/solution/mobile/itemSolve2.png'
import advantage3 from '@/static/img/solution/mobile/itemSolve3.png'
import advantage4 from '@/static/img/solution/mobile/itemSolve4.png'
import diagram from '@/static/img/solution/mobile/back.png'
import painPointIcons from '@/static/img/solution/painPointIcons.js'
</script>

<template>
    <SolutionPage
        section="mobile"
        :advantage-icons="[advantage1, advantage2, advantage3, advantage4]"
        :diagram="diagram"
        :pain-point-icons="painPointIcons"
    />
</template>

<style>
#app {
    --solution-banner: url('../../static/img/solution/mobile/banner.png');
    --solution-mobile-banner: var(--solution-banner);
    --solution-shine: linear-gradient(to right, #31d600 0, #a6ffb5 10%, #949494 20%);
}
</style>
