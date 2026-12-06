<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { Transport } from '@kuaixietech/design-core';
import { useI18n } from '@kuaixietech/i18n-vue';
import { cny } from '@suixinggou/shared';
import { pageSizes, type PageSize } from '../../api/business';
import { allocationState, fetchProductInspection, inventoryThreshold } from '../../api/product-inspection';
import { createProductInspectionStore } from '../../store/product-inspection';
import SkuAllocations from './SkuAllocations.vue';

const props = defineProps<{ transport: Transport; id: string; locked: boolean }>();
const { t } = useI18n();
const { result, pending, failure, load, dispose } = createProductInspectionStore((id, page, size) => fetchProductInspection(props.transport, id, page, size));
const page = ref(1); const size = ref<PageSize>(20);
const allocatedSku = ref<{ id: string; name: string }>();
function refresh() { allocatedSku.value = undefined; return load(props.id, page.value, size.value); }
function move(delta: number) { page.value += delta; void refresh(); }
function resize() { page.value = 1; void refresh(); }
onMounted(() => void refresh()); onBeforeUnmount(dispose);
</script>
<template>
  <section class="inspection">
    <header class="inspection-heading"><div><h3>{{ t('business.productInspection') }}</h3><p>{{ t('business.productInspectionNote') }}</p></div><button type="button" :disabled="pending || locked" @click="refresh">{{ t('coverage.refresh') }}</button></header>
    <p v-if="pending" role="status">{{ t('business.loading') }}</p>
    <p v-else-if="failure" class="error" role="alert">{{ t('business.' + failure) }}</p>
    <template v-else-if="result">
      <div class="inspection-statistics">
        <div><span>{{ t('business.stock') }}</span><strong>{{ result.product.stock }}</strong></div>
        <div><span>{{ t('business.held_stock') }}</span><strong>{{ result.product.held_stock }}</strong></div>
        <div><span>{{ t('business.booked_stock') }}</span><strong>{{ result.product.booked_stock }}</strong></div>
        <div><span>{{ t('business.stock_warn') }}</span><strong>{{ result.product.stock_warn }}</strong></div>
      </div>
      <p>{{ t('business.stockSemantics') }}</p>
      <p :class="{ error: inventoryThreshold(result.product) === 'thresholdReached' }" role="status">{{ t('business.stockThreshold.' + inventoryThreshold(result.product)) }}</p>
      <dl><div><dt>{{ t('business.name') }}</dt><dd>{{ result.product.name }}</dd></div><div><dt>{{ t('business.status') }}</dt><dd>{{ result.product.status }}</dd></div><div><dt>{{ t('business.price') }}</dt><dd>{{ cny(result.product.price) }}</dd></div><div><dt>{{ t('business.spu_code') }}</dt><dd>{{ result.product.spu_code ?? '—' }}</dd></div><div><dt>{{ t('business.categoryName') }}</dt><dd>{{ result.product.category_name ?? '—' }} · {{ result.product.category_id ?? '—' }}</dd></div><div><dt>{{ t('business.ship_mode') }}</dt><dd>{{ result.product.ship_mode }}</dd></div><div><dt>{{ t('business.stock_count_mode') }}</dt><dd>{{ result.product.stock_count_mode }}</dd></div><div><dt>{{ t('business.deleted_flag') }}</dt><dd>{{ t(result.product.deleted_flag ? 'business.deletedProduct' : 'business.normalProduct') }}</dd></div><div><dt>{{ t('business.updated_at') }}</dt><dd>{{ result.product.updated_at ?? '—' }}</dd></div></dl>
      <div class="inspection-heading"><h3>{{ t('business.skuInventory') }}</h3><label>{{ t('business.size') }} <select v-model="size" :disabled="pending || locked" @change="resize"><option v-for="n in pageSizes" :key="n" :value="n">{{ n }}</option></select></label></div>
      <div class="inspection-scroll"><table>
        <thead><tr><th>{{ t('business.sku_code') }}</th><th>{{ t('business.spec_values_json') }}</th><th>{{ t('business.price') }}</th><th>{{ t('business.stock') }}</th><th>{{ t('business.status') }}</th><th>{{ t('business.sales_count') }}</th><th>{{ t('business.region_stock') }}</th><th>{{ t('business.channel_stock') }}</th><th>{{ t('business.skuDetails') }}</th></tr></thead>
        <tbody><tr v-for="sku in result.skus" :key="sku.id"><td>{{ sku.sku_code ?? '—' }}<small>{{ sku.id }}</small></td><td>{{ sku.spec_values_json }}</td><td>{{ cny(sku.price) }}</td><td>{{ sku.stock }}</td><td>{{ sku.status }}</td><td>{{ sku.sales_count }}</td><td>{{ sku.region_stock }} / {{ sku.region_count }}<small :class="{ error: allocationState(sku, 'region') === 'mismatch' }">{{ t('business.allocation.' + allocationState(sku, 'region')) }}</small></td><td>{{ sku.channel_stock }} / {{ sku.channel_count }}<small :class="{ error: allocationState(sku, 'channel') === 'mismatch' }">{{ t('business.allocation.' + allocationState(sku, 'channel')) }}</small></td><td><button type="button" :disabled="locked" @click="allocatedSku = { id: sku.id, name: sku.sku_code ?? sku.id }">{{ t('business.skuDetails') }}</button></td></tr><tr v-if="!result.skus.length"><td colspan="9">{{ t(page === 1 ? 'business.noSkus' : 'business.empty') }}</td></tr></tbody>
      </table></div>
      <footer class="inspection-heading"><p>{{ t('business.page') }} {{ page }}</p><div class="inspection-actions"><button type="button" :disabled="page <= 1 || pending || locked" @click="move(-1)">{{ t('business.previous') }}</button><button type="button" :disabled="!result.hasNext || pending || locked" @click="move(1)">{{ t('business.next') }}</button></div></footer>
      <SkuAllocations v-if="allocatedSku" :key="allocatedSku.id" :transport="props.transport" :product-id="props.id" :sku-id="allocatedSku.id" :sku-name="allocatedSku.name" :locked="locked" @close="allocatedSku = undefined" />
    </template>
  </section>
</template>
<style scoped>
.inspection { margin-top: 16px; display: grid; gap: 16px; padding: 16px; border: 1px solid var(--border-color, #E8EEF5); border-radius: 12px; min-width: 0; }
.inspection-heading,.inspection-actions{display:flex; align-items:center; flex-wrap:wrap; gap:12px}.inspection-heading{justify-content:space-between}
h3,p{margin:0} h3{font-size:var(--kx-font-heading,14px)}p,dt,small{font-size:var(--kx-font-body,12px);color:var(--text-muted,#64748B);line-height:1.6}.error{color:var(--brand-red,#B42318)}
button,select{min-height:44px;max-width:100%;border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;background:#fff;color:var(--brand-primary,#0055B8);font:inherit}button{cursor:pointer}button:disabled{opacity:.55;cursor:not-allowed}
.inspection-statistics,dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:12px;margin:0}.inspection-statistics div,dl div{background:var(--bg-page,#F5F8FC);border:1px solid var(--border-color,#E8EEF5);border-radius:8px;padding:12px;min-width:0}.inspection-statistics span{color:var(--text-muted,#64748B);font-size:var(--kx-font-body,12px);display:block}.inspection-statistics strong{font-size:var(--kx-font-heading,14px);color:var(--text-heading,#0F172A)}dd{margin:4px 0 0;overflow-wrap:anywhere}
.inspection-scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;text-align:left;font-size:var(--kx-font-subheading,14px)}td,th{padding:12px;min-width:105px;vertical-align:top;border-bottom:1px solid var(--border-color,#E8EEF5);overflow-wrap:anywhere}thead{background:var(--bg-page,#F5F8FC)}small{display:block}
@media(max-width:767px){.inspection{padding:12px}.inspection-statistics{grid-template-columns:repeat(auto-fit,minmax(min(100%,120px),1fr))}}
</style>
