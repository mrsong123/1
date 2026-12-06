<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Transport } from '@kuaixietech/design-core';
import { useI18n } from '@kuaixietech/i18n-vue';
import { categoryCreate, executeCategory, fetchCategories, type CategoryNode } from '../../api/category';
import { categoryErrorKey } from '../../i18n/business';
import { createCategoryStore } from '../../store/category';

const props = defineProps<{ transport: Transport }>();
const emit = defineEmits<{ busy: [value: boolean] }>();
const { t } = useI18n();
const store = createCategoryStore(() => fetchCategories(props.transport), command => executeCategory(props.transport, command));
const { nodes, loading, failure, phase, rejection } = store;
const query = ref('');
const selectedId = ref('');
const selected = computed(() => nodes.value.find(node => node.id === selectedId.value));
const editor = ref<'root' | 'child' | 'stop' | ''>('');
const name = ref('');
const validation = ref(false);
const unavailable = computed(() => loading.value || Boolean(failure.value) || ['pending', 'uncertain', 'denied'].includes(phase.value));
const visible = computed(() => {
  const normalized = query.value.trim().toLocaleLowerCase();
  return normalized ? nodes.value.filter(node => [node.path, node.id, node.region].some(value => value?.toLocaleLowerCase().includes(normalized))) : nodes.value;
});
watch(phase, value => emit('busy', value === 'pending'));
function closeEditor() { editor.value = ''; name.value = ''; validation.value = false; }
function pick(node: CategoryNode) { if (unavailable.value) return; selectedId.value = node.id; closeEditor(); }
function openEditor(value: 'root' | 'child' | 'stop') { if (unavailable.value) return; closeEditor(); editor.value = value; }
async function refresh() { closeEditor(); selectedId.value = ''; await store.reload(); }
async function save() {
  if (unavailable.value) return;
  if (editor.value === 'stop') {
    if (selected.value?.active && await store.submit({ type: 'deactivate', id: selected.value.id })) { closeEditor(); selectedId.value = ''; }
    return;
  }
  if (editor.value === 'child' && !selected.value) return;
  if (editor.value !== 'root' && editor.value !== 'child') return;
  try {
    const command = categoryCreate(name.value, editor.value === 'child' ? selected.value : undefined);
    validation.value = false;
    if (await store.submit(command)) { closeEditor(); selectedId.value = ''; }
  } catch { validation.value = true; }
}
onMounted(() => void refresh());
onBeforeUnmount(() => { store.dispose(); emit('busy', false); });
</script>
<template>
  <section class="category-manager">
    <header class="category-heading">
      <div><h2>{{ t('business.categories') }}</h2><p>{{ t('business.categoryScope') }}</p></div>
      <div class="category-buttons">
        <button type="button" :disabled="unavailable" @click="openEditor('root')">{{ t('business.categoryRoot') }}</button>
        <button type="button" class="secondary" :disabled="loading || phase === 'pending'" @click="refresh">{{ t('coverage.refresh') }}</button>
      </div>
    </header>
    <p v-if="phase === 'success'" role="status" class="notice success">{{ t('business.categorySuccess') }}</p>
    <p v-if="phase === 'uncertain' || phase === 'denied'" role="alert" class="notice error">{{ t('business.category' + (phase === 'uncertain' ? 'Uncertain' : 'Denied')) }}</p>
    <p v-if="phase === 'rejected' && rejection" role="alert" class="notice error">{{ t(categoryErrorKey(rejection.slice(4))) }}</p>
    <p v-if="loading" role="status">{{ t('business.loading') }}</p>
    <p v-else-if="failure" role="alert" class="notice error">{{ t('business.' + failure) }}</p>
    <template v-else>
      <label class="category-search"><span>{{ t('business.categorySearch') }}</span><input v-model="query" type="search" :disabled="unavailable" :aria-label="t('business.categorySearch')" /></label>
      <div class="category-layout">
        <div class="category-list" :aria-label="t('business.categories')">
          <p v-if="!visible.length">{{ t('business.empty') }}</p>
          <button v-for="node in visible" :key="node.id" type="button" class="category-node" :aria-pressed="selectedId === node.id" :disabled="unavailable" :style="{ paddingInlineStart: (12 + node.depth * 18) + 'px' }" @click="pick(node)">
            <span><strong>{{ query.trim() ? node.path : node.name }}</strong><small>{{ t('business.level') }} {{ node.level }} · {{ node.id }}</small></span>
            <span class="category-badge" :class="{ disabled: !node.available }">{{ t(!node.valid ? 'business.categoryInvalidTree' : node.available ? 'business.enabledValue' : 'business.categoryUnavailable') }}</span>
          </button>
        </div>
        <div class="category-panel">
          <template v-if="selected">
            <h3>{{ selected.path }}</h3>
            <dl><div><dt>{{ t('business.id') }}</dt><dd>{{ selected.id }}</dd></div><div><dt>{{ t('business.parent_id') }}</dt><dd>{{ selected.parentId ?? '—' }}</dd></div><div><dt>{{ t('business.region') }}</dt><dd>{{ selected.region ?? '—' }}</dd></div><div><dt>{{ t('business.active') }}</dt><dd>{{ t(selected.active ? 'business.enabledValue' : 'business.disabledValue') }}</dd></div></dl>
            <div class="category-buttons">
              <button v-if="selected.available && selected.level < 3" :disabled="unavailable" type="button" @click="openEditor('child')">{{ t('business.categoryChild') }}</button>
              <button v-if="selected.active" :disabled="unavailable" class="danger" type="button" @click="openEditor('stop')">{{ t('business.categoryStop') }}</button>
            </div>
          </template>
          <p v-else-if="!editor">{{ t('business.categorySelect') }}</p>
          <form v-if="editor" class="category-form" @submit.prevent="save">
            <h3>{{ t(editor === 'root' ? 'business.categoryRoot' : editor === 'child' ? 'business.categoryChild' : 'business.categoryStop') }}</h3>
            <p v-if="editor === 'stop'" class="error">{{ t('business.categoryStopConfirm') }} · {{ selected?.path }}</p>
            <template v-else>
              <p>{{ t('business.level') }} {{ editor === 'root' ? 1 : (selected?.level ?? 0) + 1 }}<span v-if="editor === 'child'"> · {{ selected?.path }}</span></p>
              <label><span>{{ t('business.categoryName') }}</span><input v-model="name" :disabled="unavailable" maxlength="64" required /></label>
              <p v-if="validation" class="error" role="alert">{{ t(categoryErrorKey('BAD_NAME')) }}</p>
            </template>
            <div class="category-buttons">
              <button type="submit" :class="{ danger: editor === 'stop' }" :disabled="unavailable || (editor !== 'stop' && !name.trim())">{{ t(phase === 'pending' ? 'business.categoryPending' : 'business.categoryConfirm') }}</button>
              <button type="button" class="secondary" :disabled="phase === 'pending'" @click="closeEditor">{{ t('business.categoryCancel') }}</button>
            </div>
          </form>
        </div>
      </div>
    </template>
  </section>
</template>
<style scoped>
.category-manager { display: grid; gap: 16px; padding-top: 16px; }
.category-heading, .category-buttons { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }.category-heading { justify-content: space-between; }
h2, h3, p { margin: 0; } h2 { font-size:var(--kx-font-heading,14px); } h3 { font-size:var(--kx-font-heading,14px); overflow-wrap: anywhere; } p, dt, small { color: var(--text-muted, #64748B); font-size:var(--kx-font-subheading,14px); line-height: 1.6; }
button, input { min-height: 44px; max-width: 100%; padding: 8px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font: inherit; background: #fff; }
button { background: var(--brand-primary, #0055B8); border-color: transparent; color: #fff; cursor: pointer; } button:disabled { opacity: .55; cursor: not-allowed; }
.secondary { background: #fff; color: var(--brand-primary, #0055B8); border-color: #cbd5e1; }.danger { background: var(--brand-red, #B42318); }
.category-search, .category-form label { display: grid; gap: 6px; font-size:var(--kx-font-subheading,14px); }.category-search { max-width: 480px; }
.category-layout { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 16px; align-items: start; }
.category-list, .category-panel { border: 1px solid var(--border-color, #E8EEF5); border-radius: 12px; padding: 12px; min-width: 0; display: grid; gap: 8px; }
.category-list { max-height: 600px; overflow: auto; }.category-node { display: flex; gap: 12px; justify-content: space-between; text-align: start; align-items: center; width: 100%; background: #fff; color: var(--text-primary, #25313B); border-color: var(--border-color, #E8EEF5); overflow-wrap: anywhere; }
.category-node[aria-pressed='true'] { border-color: var(--brand-primary, #0055B8); background: var(--bg-page, #F5F8FC); }.category-node span:first-child { display: grid; gap: 3px; min-width: 0; }.category-node small { font-size:var(--kx-font-body,12px); }
.category-badge { border-radius: 8px; background: var(--bg-page, #F5F8FC); color: var(--brand-primary, #0055B8); padding: 4px 8px; font-size:var(--kx-font-body,12px); }.category-badge.disabled { color: var(--text-muted, #64748B); }
dl { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,120px),1fr)); gap: 12px; margin: 8px 0; }dd { margin: 4px 0 0; overflow-wrap: anywhere; }
.category-form { display: grid; gap: 12px; padding-top: 16px; border-top: 1px solid var(--border-color, #E8EEF5); }
.notice { border: 1px solid var(--border-color, #E8EEF5); border-radius: 8px; padding: 12px; }.error { color: var(--brand-red, #B42318); }.success { color: var(--brand-primary, #0055B8); }
@media (max-width: 767px) { .category-layout { grid-template-columns: minmax(0, 1fr); }.category-list { max-height: 400px; }.category-search { max-width: none; } }
</style>
