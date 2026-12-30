<script setup>
import { useI18n } from 'vue-i18n'
import { Alert as AAlert, Button as AButton } from '@arco-design/web-vue'
import { productDetailBackHref } from '../routes.js'
import messages from '../product-locales.js'
import ProductModulePage from './ProductModulePage.vue'

defineOptions({ inheritAttrs: false })
const { t } = useI18n({ useScope: 'local', messages })
const query = new URLSearchParams(location.search)
const id = query.get('id')
const backHref = productDetailBackHref(query)
</script>

<template>
    <ProductModulePage v-if="id" :host-id="id" />
    <section v-else class="product-detail ca-panel">
        <div class="detail-heading"><AButton type="text" :href="backHref">← {{ t('back') }}</AButton></div>
        <AAlert type="error">{{ t('missingId') }}</AAlert>
    </section>
</template>
