<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { Transport } from '@kuaixietech/design-core';
import { useI18n } from '@kuaixietech/i18n-vue';
import { fetchSkuAllocations, type AllocationKind } from '../../api/product-inspection';
import { pageSizes, type PageSize } from '../../api/business';
import { createInspectionStore } from '../../store/product-inspection';
const props = defineProps<{ transport: Transport; productId: string; skuId: string; skuName: string; locked: boolean }>();
const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();
const kind = ref<AllocationKind>('region'); const page = ref(1); const size = ref<PageSize>(20);
const { result, pending, failure, load, dispose } = createInspectionStore((allocationKind: AllocationKind, p: number, s: PageSize) => fetchSkuAllocations(props.transport, props.productId, props.skuId, allocationKind, p, s));
function refresh() { return load(kind.value, page.value, size.value); }
function switchKind(value: AllocationKind) { if (kind.value === value) return; kind.value = value; page.value = 1; void refresh(); }
function move(delta: number) { page.value += delta; void refresh(); }
function resize() { page.value = 1; void refresh(); }
onMounted(() => void refresh()); onBeforeUnmount(dispose);
</script>
<template>
  <section class="allocations">
    <header class="allocation-heading"><div><h3>{{ t('business.skuDetails') }}</h3><p>{{ skuName }} · {{ skuId }}</p></div><button :disabled="locked" type="button" @click="emit('close')">{{ t('business.close') }}</button></header>
    <div class="allocation-heading"><div class="buttons"><button :aria-pressed="kind === 'region'" :disabled="locked" type="button" @click="switchKind('region')">{{ t('business.regionAllocation') }}</button><button :aria-pressed="kind === 'channel'" :disabled="locked" type="button" @click="switchKind('channel')">{{ t('business.channelAllocation') }}</button></div><div class="buttons"><button :disabled="pending || locked" type="button" @click="refresh">{{ t('coverage.refresh') }}</button><label>{{ t('business.size') }} <select v-model="size" :disabled="pending || locked" @change="resize"><option v-for="n in pageSizes" :key="n" :value="n">{{ n }}</option></select></label></div></div>
    <p>{{ t('business.allocationSeparate') }}</p>
    <p v-if="pending" role="status">{{ t('business.loading') }}</p>
    <p v-else-if="failure" role="alert" class="error">{{ t('business.' + failure) }}</p>
    <template v-else-if="result">
      <div class="allocation-scroll"><table><thead><tr><th>{{ t(kind === 'region' ? 'business.regionCode' : 'business.channelCode') }}</th><th>{{ t('business.stock') }}</th><th>{{ t('business.id') }}</th></tr></thead><tbody><tr v-for="row in result.rows" :key="row.id"><td>{{ row.allocation_code }}</td><td>{{ row.stock }}</td><td>{{ row.id }}</td></tr><tr v-if="!result.rows.length"><td colspan="3">{{ t(page === 1 ? 'business.noAllocations' : 'business.empty') }}</td></tr></tbody></table></div>
      <footer class="allocation-heading"><p>{{ t('business.page') }} {{ page }}</p><div class="buttons"><button :disabled="page <= 1 || locked" type="button" @click="move(-1)">{{ t('business.previous') }}</button><button :disabled="!result.hasNext || locked" type="button" @click="move(1)">{{ t('business.next') }}</button></div></footer>
    </template>
  </section>
</template>
<style scoped>
.allocations{display:grid;gap:12px;padding:16px;border:1px solid var(--border-color,#E8EEF5);border-radius:12px;min-width:0}.allocation-heading,.buttons{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.allocation-heading{justify-content:space-between}h3,p{margin:0}h3{font-size:var(--kx-font-heading,14px)}p,label{font-size:var(--kx-font-body,12px);color:var(--text-muted,#64748B);overflow-wrap:anywhere}.error{color:var(--brand-red,#B42318)}button,select{min-height:44px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:var(--brand-primary,#0055B8);padding:8px 12px;font:inherit;max-width:100%}button{cursor:pointer}button[aria-pressed='true']{background:var(--brand-primary,#0055B8);color:#fff}button:disabled{opacity:.55;cursor:not-allowed}.allocation-scroll{overflow:auto}table{width:100%;border-collapse:collapse;text-align:start;font-size:var(--kx-font-subheading,14px)}td,th{padding:12px;min-width:100px;overflow-wrap:anywhere;border-bottom:1px solid var(--border-color,#E8EEF5)}thead{background:var(--bg-page,#F5F8FC)}
</style>
