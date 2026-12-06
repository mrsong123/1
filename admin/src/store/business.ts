import { ref, shallowRef } from 'vue';
import { SessionHttpError } from '@kuaixietech/auth-vue';
import type { BusinessKind, PageSize, Row } from '../api/business';
type Page = { rows: Row[]; hasNext: boolean };
export function createBusinessStore(load: (kind: BusinessKind, page: number, size: PageSize) => Promise<Page>) {
  const result = shallowRef<Page>();
  const pending = ref(false);
  const failure = ref<'denied' | 'failed' | ''>('');
  let revision = 0;
  function dispose() { revision++; result.value = undefined; pending.value = false; failure.value = ''; }
  async function refresh(kind: BusinessKind, page: number, size: PageSize) {
    const current = ++revision;
    result.value = undefined;
    failure.value = '';
    pending.value = true;
    try {
      const value = await load(kind, page, size);
      if (revision === current) result.value = value;
    } catch (error) {
      if (revision === current) failure.value = error instanceof SessionHttpError && error.status === 403 ? 'denied' : 'failed';
    } finally {
      if (revision === current) pending.value = false;
    }
  }
  return { result, pending, failure, refresh, dispose };
}
