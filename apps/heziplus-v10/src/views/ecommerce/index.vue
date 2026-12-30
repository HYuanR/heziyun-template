<script setup>
import SolutionPage from '@/components/solution/SolutionPage.vue'
import advantage1 from '@/static/img/solution/ecommerce/itemSolve1.png'
import advantage2 from '@/static/img/solution/ecommerce/itemSolve2.png'
import advantage3 from '@/static/img/solution/ecommerce/itemSolve3.png'
import advantage4 from '@/static/img/solution/ecommerce/itemSolve4.png'
import diagram from '@/static/img/solution/ecommerce/back.png'
import painPointIcons from '@/static/img/solution/painPointIcons.js'
</script>

<template>
    <SolutionPage
        section="ecommerce"
        :advantage-icons="[advantage1, advantage2, advantage3, advantage4]"
        :diagram="diagram"
        :pain-point-icons="painPointIcons"
    />
</template>

<style>
#app {
    --solution-banner: url('../../static/img/solution/ecommerce/banner.png');
    --solution-mobile-banner: url('../../static/img/solution/ecommerce/mode_banner.png');
    --solution-shine: linear-gradient(to right, #ffa6c3 0, #d60017 10%, #949494 20%);
    --solution-icon-size: 4rem;
}
</style>
