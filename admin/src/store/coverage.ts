import { ref, shallowRef } from 'vue';
import { SessionHttpError } from '@kuaixietech/auth-vue';
import type { Coverage } from '../api/coverage';

export function createCoverageStore(load: () => Promise<Coverage>) {
  const data = shallowRef<Coverage>();
  const pending = ref(false);
  const failure = ref<'denied' | 'failed' | ''>('');
  let revision = 0;
  function dispose() { revision++; pending.value = false; data.value = undefined; failure.value = ''; }
  async function refresh() {
    const current = ++revision;
    pending.value = true;
    failure.value = '';
    data.value = undefined;
    try {
      const result = await load();
      if (current === revision) data.value = result;
    } catch (error) {
      if (current === revision) failure.value = error instanceof SessionHttpError && error.status === 403 ? 'denied' : 'failed';
    } finally {
      if (current === revision) pending.value = false;
    }
  }
  return { data, pending, failure, refresh, dispose };
}
