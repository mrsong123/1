import { ref, shallowRef } from 'vue';
import { SessionHttpError } from '@kuaixietech/auth-vue';
import type { PageSize } from '../api/business';
import type { ProductInspection } from '../api/product-inspection';

export function createProductInspectionStore(read: (id: string, page: number, size: PageSize) => Promise<ProductInspection>) {
  return createInspectionStore(read);
}
export function createInspectionStore<T, Args extends unknown[]>(read: (...args: Args) => Promise<T>) {
  const result = shallowRef<T>();
  const pending = ref(false);
  const failure = ref<'failed' | 'denied' | ''>('');
  let revision = 0;
  function dispose() { revision++; result.value = undefined; pending.value = false; failure.value = ''; }
  async function load(...args: Args) {
    const current = ++revision;
    result.value = undefined; pending.value = true; failure.value = '';
    try { const data = await read(...args); if (current === revision) result.value = data; }
    catch (error) { if (current === revision) failure.value = error instanceof SessionHttpError && (error.status === 401 || error.status === 403) ? 'denied' : 'failed'; }
    finally { if (current === revision) pending.value = false; }
  }
  return { result, pending, failure, load, dispose };
}
