<script setup>
import SolutionPage from '@/components/solution/SolutionPage.vue'
import advantage1 from '@/static/img/solution/gamePlan/itemSolve1.png'
import advantage2 from '@/static/img/solution/gamePlan/itemSolve2.png'
import advantage3 from '@/static/img/solution/gamePlan/itemSolve3.png'
import advantage4 from '@/static/img/solution/gamePlan/itemSolve4.png'
import diagram from '@/static/img/solution/gamePlan/back.png'
import painPoint1 from '@/static/img/solution/gamePlan/itemNucleus1.png'
import painPoint2 from '@/static/img/solution/gamePlan/itemNucleus2.png'
import painPoint3 from '@/static/img/solution/gamePlan/itemNucleus3.png'
import painPoint4 from '@/static/img/solution/gamePlan/itemNucleus4.png'
</script>

<template>
    <SolutionPage
        section="game"
        :advantage-icons="[advantage1, advantage2, advantage3, advantage4]"
        :diagram="diagram"
        :pain-point-icons="[painPoint1, painPoint2, painPoint3, painPoint4]"
        static-pain-points
    />
</template>

<style>
#app {
    --solution-banner: url('../../static/img/solution/gamePlan/banner.png');
    --solution-mobile-banner: url('../../static/img/solution/gamePlan/mode_banner.png');
    --solution-shine: linear-gradient(to right, #b0cfff 0, #3fa6ff 10%, #949494 20%);
    --solution-icon-size: 4rem;
}
</style>
