<script setup>
import { Spin as ASpin } from '@arco-design/web-vue'
</script>

<template>
    <div class="client-page-loading" role="status">
        <ASpin :size="28" aria-hidden="true" />
        <span><slot /></span>
    </div>
</template>
