<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import type { Transport } from '@kuaixietech/design-core';
import { useI18n } from '@kuaixietech/i18n-vue';
import { businessColumns, businessGroups, businessFieldLabel, businessFlagLabel, displayCell, fetchBusinessPage, filterBusinessRows, forceProductOffShelf, pageSizes, type BusinessKind, type PageSize, type Row } from '../../api/business';
import { createBusinessStore } from '../../store/business';
import { createProductActionStore } from '../../store/product-action';
import CategoryManager from './CategoryManager.vue';
import ProductInspection from './ProductInspection.vue';
const props = defineProps<{ transport: Transport }>();
const { t } = useI18n();
const kind = ref<BusinessKind>('products');
const page = ref(1);
const size = ref<PageSize>(20);
const keyword = ref('');
const selected = shallowRef<Row>();
const { result, pending, failure, refresh: load, dispose } = createBusinessStore((k, p, s) => fetchBusinessPage(props.transport, k, p, s));
const action = createProductActionStore((id, key) => forceProductOffShelf(props.transport, id, key));
const { phase } = action;
const categoryBusy = ref(false);
const actionLocked = computed(() => categoryBusy.value || ['confirm', 'pending', 'uncertain'].includes(phase.value));
const columns = computed(() => businessColumns[kind.value]);
const rows = computed(() => filterBusinessRows(result.value?.rows ?? [], kind.value, keyword.value));
const label = (key: string) => t('business.' + businessFieldLabel(kind.value, key));
const cell = (row: Row, key: string) => columns.value.flags?.includes(key) && typeof row[key] === 'boolean'
  ? t('business.' + businessFlagLabel(key, row[key])) : displayCell(row, kind.value, key);
function refresh() { action.reset(); selected.value = undefined; return load(kind.value, page.value, size.value); }
function selectRow(row: Row) { action.reset(); selected.value = row; }
async function submitOffShelf() {
  const success = await action.submit();
  if (success) { selected.value = undefined; await load(kind.value, page.value, size.value); }
}
function switchKind(value: BusinessKind) {
  if (kind.value === value) return;
  kind.value = value; page.value = 1; keyword.value = '';
  if (value === 'categories') { action.reset(); selected.value = undefined; dispose(); }
  else void refresh();
}
function changeSize() { page.value = 1; keyword.value = ''; void refresh(); }
function move(delta: number) { page.value += delta; keyword.value = ''; void refresh(); }
onMounted(() => void refresh());
onBeforeUnmount(() => { action.reset(); dispose(); });
</script>
<template>
  <main class="records">
    <header class="record-heading">
      <div><h1>{{ t('business.title') }}</h1><p>{{ t('business.description') }}</p></div>
      <button v-if="kind !== 'categories'" type="button" :disabled="pending || actionLocked" @click="refresh">{{ t('coverage.refresh') }}</button>
    </header>
    <p v-if="['success','conflict','rejected','denied'].includes(phase)" :role="phase === 'success' ? 'status' : 'alert'" class="record-card" :class="{ 'record-error': phase !== 'success' }">{{ t('business.offShelf' + phase.charAt(0).toUpperCase() + phase.slice(1)) }}</p>
    <section class="record-card">
      <nav class="record-tabs" :aria-label="t('business.title')">
        <div v-for="group in businessGroups" :key="group.key" class="record-group">
          <span>{{ t('business.' + group.key) }}</span>
          <div class="record-group-buttons"><button v-for="value in group.kinds" :key="value" type="button" :disabled="actionLocked" :aria-pressed="kind === value" @click="switchKind(value)">{{ t('business.' + value) }}</button></div>
        </div>
      </nav>
      <CategoryManager v-if="kind === 'categories'" :transport="props.transport" @busy="categoryBusy = $event" />
      <template v-else>
      <div class="record-heading controls">
        <h2>{{ t('business.' + kind) }}</h2>
        <div class="record-filters">
          <input v-model="keyword" type="search" :disabled="actionLocked" :placeholder="t('business.filter')" :aria-label="t('business.filter')" />
          <label>{{ t('business.size') }} <select v-model="size" :disabled="actionLocked" @change="changeSize"><option v-for="n in pageSizes" :key="n" :value="n">{{ n }}</option></select></label>
        </div>
      </div>
      <p v-if="pending" role="status">{{ t('business.loading') }}</p>
      <p v-else-if="failure" role="alert" class="record-error">{{ t('business.' + failure) }}</p>
      <template v-else-if="result">
        <div class="table-scroll">
          <table>
            <thead><tr><th v-for="key in columns.list" :key="key" scope="col">{{ label(key) }}</th><th scope="col">{{ t('business.detail') }}</th></tr></thead>
            <tbody>
              <tr v-for="row in rows" :key="String(row.id)">
                <td v-for="key in columns.list" :key="key">{{ cell(row, key) }}</td>
                <td><button type="button" class="secondary" :disabled="actionLocked" @click="selectRow(row)">{{ t('business.detail') }}</button></td>
              </tr>
              <tr v-if="!rows.length"><td :colspan="columns.list.length + 1">{{ t(keyword.trim() ? 'coverage.empty' : 'business.empty') }}</td></tr>
            </tbody>
          </table>
        </div>
        <footer class="record-heading controls">
          <p>{{ t('business.page') }} {{ page }} · {{ rows.length }} / {{ result.rows.length }}</p>
          <div class="record-filters">
            <button type="button" class="secondary" :disabled="page <= 1 || actionLocked" @click="move(-1)">{{ t('business.previous') }}</button>
            <button type="button" class="secondary" :disabled="!result.hasNext || actionLocked" @click="move(1)">{{ t('business.next') }}</button>
          </div>
        </footer>
        <p class="note">{{ t('business.statusNote') }}</p>
      </template>
      </template>
    </section>
    <section v-if="selected" class="record-card" aria-live="polite">
      <header class="record-heading"><h2>{{ t('business.details') }}</h2><button type="button" class="secondary" :disabled="actionLocked" @click="selected = undefined; action.reset()">{{ t('business.close') }}</button></header>
      <dl class="details">
        <div v-for="key in [...columns.list, ...columns.detail]" :key="key"><dt>{{ label(key) }}</dt><dd>{{ cell(selected, key) }}</dd></div>
      </dl>
      <ProductInspection v-if="kind === 'products'" :key="String(selected.id)" :id="String(selected.id)" :transport="props.transport" :locked="actionLocked" />
      <div v-if="kind === 'products' && selected.status === 'on'" class="product-operation">
        <button v-if="phase === 'idle'" type="button" class="danger" @click="action.begin(String(selected.id))">{{ t('business.offShelf') }}</button>
        <template v-if="actionLocked">
          <p class="record-error" role="status">{{ t('business.offShelf' + (phase === 'confirm' ? 'Confirm' : phase === 'pending' ? 'Pending' : 'Uncertain')) }} · {{ selected.name }}</p>
          <button type="button" class="danger" :disabled="phase === 'pending'" @click="submitOffShelf">{{ t(phase === 'uncertain' ? 'business.offShelfRetry' : 'business.offShelfConfirmButton') }}</button>
          <button type="button" class="secondary" :disabled="phase === 'pending'" @click="refresh">{{ t('business.offShelfCancel') }}</button>
        </template>
      </div>
    </section>
  </main>
</template>
<style scoped>
.records { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 16px; padding: 24px; min-height: 80vh; background: var(--bg-page, #F5F8FC); color: var(--text-primary, #25313B); }
.record-heading, .record-filters, .record-tabs { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
.record-heading { justify-content: space-between; }
.record-card { min-width: 0; background: #fff; padding: 16px; border: 1px solid var(--border-color, #E8EEF5); border-radius: 12px; }
h1, h2, p { margin: 0; } h1, h2 { color: var(--text-heading, #0F172A); } h1 { font-size:var(--kx-font-heading,14px); } h2 { font-size:var(--kx-font-heading,14px); }
p, dt { font-size:var(--kx-font-subheading,14px); color: var(--text-muted, #64748B); line-height: 1.6; } .record-heading p { margin-top: 4px; }
button, input, select { max-width: 100%; min-height: 44px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 12px; font: inherit; color: #25313b; background: #fff; }
button { cursor: pointer; background: var(--brand-primary, #0055B8); color: #fff; border-color: transparent; }
button.secondary, .record-tabs button { background: #fff; color: var(--brand-primary, #0055B8); border-color: #cbd5e1; }
.record-tabs button[aria-pressed='true'] { background: var(--brand-primary, #0055B8); color: #fff; }
button:disabled { opacity: .5; cursor: not-allowed; }
.record-tabs { border-bottom: 1px solid var(--border-color, #E8EEF5); padding-bottom: 16px; }
.record-group { display: grid; gap: 8px; min-width: 0; }
.record-group > span { color: var(--text-muted, #64748B); font-size:var(--kx-font-body,12px); font-weight: 600; }
.record-group-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.controls { padding: 16px 0; }
.record-filters label { font-size:var(--kx-font-subheading,14px); }
.table-scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size:var(--kx-font-subheading,14px); text-align: left; }
td, th { padding: 12px; border-bottom: 1px solid var(--border-color, #E8EEF5); min-width: 112px; overflow-wrap: anywhere; vertical-align: top; }
thead { background: var(--bg-page, #F5F8FC); } td:first-child { min-width: 160px; }
.record-error { color: var(--brand-red, #B42318); } .note { font-size:var(--kx-font-body,12px); }
.product-operation { margin-top: 16px; padding: 16px; border: 1px solid var(--border-color, #E8EEF5); border-radius: 8px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.product-operation p { flex-basis: 100%; }
button.danger { background: var(--brand-red, #B42318); color: #fff; }
.details { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 16px; margin: 16px 0 0; }
.details div { border: 1px solid var(--border-color, #E8EEF5); border-radius: 8px; padding: 12px; min-width: 0; }
dd { margin: 4px 0 0; overflow-wrap: anywhere; font-size:var(--kx-font-subheading,14px); }
@media (max-width: 767px) { .records { padding: 16px; } h1 { font-size:var(--kx-font-heading,14px); } .record-filters { width: 100%; } .record-filters input { width: 100%; } }
</style>
