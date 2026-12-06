<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { Transport } from '@kuaixietech/design-core';
import { useI18n } from '@kuaixietech/i18n-vue';
import { fetchCoverage, filterPlan, listStatuses, planStatuses, totalsKeys } from '../../api/coverage';
import { coverageKey } from '../../i18n/coverage';
import { createCoverageStore } from '../../store/coverage';
const props = defineProps<{ transport: Transport }>();
const { t, state } = useI18n();
const { data, pending, failure, refresh, dispose } = createCoverageStore(() => fetchCoverage(props.transport));
const keyword = ref('');
const disposition = ref('');
const listDisposition = ref('');
const plan = computed(() => filterPlan(data.value?.plan ?? [], keyword.value, disposition.value));
const lists = computed(() => (data.value?.adminListKinds ?? []).filter(p => !listDisposition.value || p.disposition === listDisposition.value));
const number = (value: number) => new Intl.NumberFormat(state.value.locale).format(value);
onMounted(() => void refresh());
onBeforeUnmount(dispose);
</script>
<template>
  <main class="coverage">
    <header class="coverage-heading">
      <div><h1>{{ t('coverage.title') }}</h1><p>{{ t('coverage.source') }}</p></div>
      <button type="button" :disabled="pending" @click="refresh">{{ t('coverage.refresh') }}</button>
    </header>
    <p class="evidence">{{ t('coverage.evidence') }}</p>
    <p v-if="pending" role="status" class="coverage-card">{{ t('coverage.loading') }}</p>
    <p v-else-if="failure" role="alert" class="coverage-card error">{{ t(coverageKey(failure)) }}</p>
    <template v-else-if="data">
      <section class="metrics" :aria-label="t('coverage.source')">
        <div v-for="key in totalsKeys" :key="key" class="coverage-card metric">
          <span>{{ t(coverageKey(key)) }}</span><strong>{{ number(data.totals[key]) }}</strong>
        </div>
      </section>
      <section class="coverage-card">
        <div class="coverage-heading">
          <h2>{{ t('coverage.plan') }} · {{ number(plan.length) }} / {{ number(data.plan.length) }}</h2>
          <div class="filters">
            <input v-model="keyword" type="search" :aria-label="t('coverage.keyword')" :placeholder="t('coverage.keyword')" />
            <select v-model="disposition" :aria-label="t('coverage.disposition')">
              <option value="">{{ t('coverage.all') }}</option>
              <option v-for="value in planStatuses" :key="value" :value="value">{{ t(coverageKey(value)) }}</option>
            </select>
          </div>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th scope="col">{{ t('coverage.id') }}</th><th scope="col">{{ t('coverage.goal') }}</th><th scope="col">{{ t('coverage.disposition') }}</th><th scope="col">{{ t('coverage.frontend') }}</th></tr></thead>
            <tbody>
              <tr v-for="item in plan" :key="item.id"><th scope="row">{{ item.id }}</th><td>{{ item.goal }}</td><td><span class="tag">{{ t(coverageKey(item.disposition)) }}</span></td><td>{{ item.frontend }}</td></tr>
              <tr v-if="!plan.length"><td colspan="4">{{ t('coverage.empty') }}</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="coverage-card">
        <div class="coverage-heading">
          <h2>{{ t('coverage.lists') }} · {{ number(lists.length) }} / {{ number(data.adminListKinds.length) }}</h2>
          <select v-model="listDisposition" :aria-label="t('coverage.disposition')">
            <option value="">{{ t('coverage.all') }}</option>
            <option v-for="value in listStatuses" :key="value" :value="value">{{ t(coverageKey(value)) }}</option>
          </select>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th scope="col">{{ t('coverage.kind') }}</th><th scope="col">{{ t('coverage.disposition') }}</th></tr></thead>
            <tbody>
              <tr v-for="item in lists" :key="item.kind"><th scope="row">{{ item.kind }}</th><td><span class="tag">{{ t(coverageKey(item.disposition)) }}</span></td></tr>
              <tr v-if="!lists.length"><td colspan="2">{{ t('coverage.empty') }}</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </main>
</template>
<style scoped>
.coverage { padding: 24px; background: var(--bg-page, #F5F8FC); color: var(--text-primary, #25313B); min-height: 80vh; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-content: start; }
.coverage-heading { display: flex; justify-content: space-between; flex-wrap: wrap; align-items: center; gap: 12px; }
h1, h2 { color: var(--text-heading, #0F172A); margin: 0; }
h1 { font-size:var(--kx-font-heading,14px); } h2 { font-size:var(--kx-font-heading,14px); } p { margin: 0; line-height: 1.6; }
.coverage-heading p { color: var(--text-muted, #64748B); margin-top: 4px; font-size:var(--kx-font-subheading,14px); }
.coverage-card { background: #fff; border: 1px solid var(--border-color, #E8EEF5); border-radius: 12px; padding: 16px; min-width: 0; }
.metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 184px), 1fr)); gap: 12px; }
.metric { display: flex; flex-direction: column; gap: 8px; font-size:var(--kx-font-subheading,14px); color: var(--text-muted, #64748B); }
.metric strong { color: var(--brand-deep-blue, #063B80); font-size:var(--kx-font-heading,14px); font-variant-numeric: tabular-nums; }
.evidence { color: #92400e; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: 12px 16px; font-size:var(--kx-font-subheading,14px); font-weight: 600; }
.error { color: var(--brand-red, #B42318); }
.filters { display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
button, input, select { font: inherit; padding: 8px 12px; border: 1px solid #cbd5e1; background: #fff; color: #25313b; border-radius: 8px; min-height: 44px; max-width: 100%; }
button { background: var(--brand-primary, #0055B8); color: #fff; border-color: transparent; cursor: pointer; }
button:disabled { opacity: .55; cursor: not-allowed; }
.table-scroll { overflow-x: auto; margin-top: 16px; }
table { border-collapse: collapse; width: 100%; font-size:var(--kx-font-subheading,14px); text-align: left; }
td, th { padding: 12px; border-bottom: 1px solid var(--border-color, #E8EEF5); vertical-align: top; overflow-wrap: anywhere; }
thead { background: var(--bg-page, #F5F8FC); }
th[scope='row'] { white-space: nowrap; font-weight: 600; }
td:nth-child(2) { min-width: 180px; } td:nth-child(3) { min-width: 144px; } td:nth-child(4) { min-width: 144px; }
.tag { display: inline-block; color: var(--brand-deep-blue, #063B80); background: #eef5ff; padding: 4px 8px; border-radius: 4px; line-height: 1.4; }
@media (max-width: 767px) { .coverage { padding: 16px; } h1 { font-size:var(--kx-font-heading,14px); } .filters { width: 100%; } .filters input, .filters select { flex: 1 1 100%; width: 100%; } }
</style>
<style scoped>.coverage{max-width:1560px;margin:auto}.coverage>header{padding:28px 32px;border-radius:20px;background:radial-gradient(ellipse at right,var(--brand-primary,#0055B8),transparent 65%),var(--brand-deep-blue,#063B80);color:#fff;box-shadow:0 10px 30px #063b8018}.coverage>header h1,.coverage>header p{color:white}.coverage>header button{background:var(--brand-orange,#ff8a00);color:#0f172a;font-weight:700}.coverage-card{border-radius:16px;box-shadow:0 5px 20px #063b8008}.metric{border-top:3px solid var(--brand-primary,#0055b8)}.metric:nth-child(3n+2){border-top-color:var(--brand-sky-blue,#00aeef)}.metric:nth-child(3n){border-top-color:var(--brand-red,#b42318)}.metric strong{font-size:var(--kx-font-heading,14px)}.evidence{border-left:4px solid var(--brand-orange,#ff8a00)}.coverage th{background:#f5f8fc;color:var(--brand-deep-blue,#063b80)}.coverage tbody tr:hover{background:#f5f8fc}@media(max-width:680px){.coverage{padding:12px}.coverage>header{padding:20px}.coverage>header h1{font-size:var(--kx-font-heading,14px)}}</style>
