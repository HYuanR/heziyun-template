<script setup>
import SolutionPage from '@/components/solution/SolutionPage.vue'
import advantage1 from '@/static/img/solution/finance/itemSolve1.png'
import advantage2 from '@/static/img/solution/finance/itemSolve2.png'
import advantage3 from '@/static/img/solution/finance/itemSolve3.png'
import advantage4 from '@/static/img/solution/finance/itemSolve4.png'
import diagram from '@/static/img/solution/finance/back.png'
import painPointIcons from '@/static/img/solution/painPointIcons.js'
</script>

<template>
    <SolutionPage
        section="finance"
        :advantage-icons="[advantage1, advantage2, advantage3, advantage4]"
        :diagram="diagram"
        :pain-point-icons="painPointIcons"
    />
</template>

<style>
#app {
    --solution-banner: url('../../static/img/solution/finance/banner.png');
    --solution-mobile-banner: url('../../static/img/solution/finance/mode_banner.png');
    --solution-shine: linear-gradient(to right, #d67a00 0, #ffd0a6 10%, #949494 20%);
}
</style>
