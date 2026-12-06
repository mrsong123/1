import { ref, shallowRef } from 'vue';
import { SessionHttpError } from '@kuaixietech/auth-vue';
import { categoryTree, type Category, type CategoryCommand, type CategoryNode, type CategoryResult } from '../api/category';

export function createCategoryStore(read: () => Promise<Category[]>, write: (command: CategoryCommand) => Promise<CategoryResult>) {
  const nodes = shallowRef<CategoryNode[]>([]);
  const loading = ref(false);
  const failure = ref<'denied' | 'failed' | ''>('');
  const phase = ref<'idle' | 'pending' | 'success' | 'rejected' | 'uncertain' | 'denied'>('idle');
  const rejection = ref<CategoryResult>();
  let revision = 0;
  function dispose() { revision++; nodes.value = []; loading.value = false; phase.value = 'idle'; rejection.value = undefined; failure.value = ''; }
  async function reload(preserveSuccess = false) {
    if (phase.value === 'pending') return;
    const current = ++revision;
    if (!preserveSuccess) { phase.value = 'idle'; rejection.value = undefined; }
    nodes.value = []; failure.value = ''; loading.value = true;
    try { const next = categoryTree(await read()); if (revision === current) nodes.value = next; }
    catch (error) { if (revision === current) failure.value = error instanceof SessionHttpError && (error.status === 401 || error.status === 403) ? 'denied' : 'failed'; }
    finally { if (revision === current) loading.value = false; }
  }
  async function submit(command: CategoryCommand): Promise<boolean> {
    if (loading.value || failure.value || phase.value === 'pending' || phase.value === 'uncertain' || phase.value === 'denied') return false;
    const current = ++revision;
    rejection.value = undefined; phase.value = 'pending';
    try {
      const response = await write(command);
      if (revision !== current) return false;
      if (response !== 'OK') { rejection.value = response; phase.value = 'rejected'; return false; }
      phase.value = 'success'; await reload(true); return phase.value === 'success';
    } catch (error) {
      if (revision !== current) return false;
      phase.value = error instanceof SessionHttpError && (error.status === 401 || error.status === 403) ? 'denied' : 'uncertain';
      return false;
    }
  }
  return { nodes, loading, failure, phase, rejection, reload, submit, dispose };
}
