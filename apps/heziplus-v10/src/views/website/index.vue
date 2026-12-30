<script setup>
import SolutionPage from '@/components/solution/SolutionPage.vue'
import advantage1 from '@/static/img/solution/website/itemSolve1.png'
import advantage2 from '@/static/img/solution/website/itemSolve2.png'
import advantage3 from '@/static/img/solution/website/itemSolve3.png'
import advantage4 from '@/static/img/solution/website/itemSolve4.png'
import diagram from '@/static/img/solution/gamePlan/back.png'
import painPointIcons from '@/static/img/solution/painPointIcons.js'
</script>

<template>
    <SolutionPage
        section="website"
        :advantage-icons="[advantage1, advantage2, advantage3, advantage4]"
        :diagram="diagram"
        :pain-point-icons="painPointIcons"
    />
</template>

<style>
#app {
    --solution-banner: url('../../static/img/solution/website/banner.png');
    --solution-mobile-banner: url('../../static/img/solution/website/mode_banner.png');
    --solution-shine: linear-gradient(to right, #d6c200 0, #ffdba6 10%, #949494 20%);
    --solution-shine-end: 340px;
}
</style>
