import { ref, shallowRef } from 'vue';
import { SessionHttpError } from '@kuaixietech/auth-vue';
import { canonicalRequestKey, type forceProductOffShelf } from '../api/business';

type Attempt = { id: string; key: string };
type Phase = 'idle' | 'confirm' | 'pending' | 'success' | 'conflict' | 'rejected' | 'uncertain' | 'denied';
type Execute = (id: string, key: string) => ReturnType<typeof forceProductOffShelf>;
export function createProductActionStore(execute: Execute, nextKey: () => string = () => globalThis.crypto.randomUUID()) {
  const phase = ref<Phase>('idle');
  const attempt = shallowRef<Attempt>();
  let revision = 0;
  function reset() { revision++; attempt.value = undefined; phase.value = 'idle'; }
  function begin(id: string) {
    if (['confirm', 'pending', 'uncertain'].includes(phase.value)) return;
    reset();
    try {
      const key = nextKey();
      if (!id.trim() || id.length > 36 || !canonicalRequestKey(key)) throw new Error('PRODUCT_REQUEST_INVALID');
      attempt.value = { id, key };
      phase.value = 'confirm';
    } catch { phase.value = 'rejected'; }
  }
  async function submit(): Promise<boolean> {
    if (!attempt.value || !['confirm', 'uncertain'].includes(phase.value)) return false;
    const current = ++revision;
    const { id, key } = attempt.value;
    phase.value = 'pending';
    try {
      const result = await execute(id, key);
      if (current !== revision) return false;
      if (result === 'OK') phase.value = 'success';
      else if (result === 'ERR:NO_ROW' || result === 'ERR:REQUEST_KEY_CONFLICT') phase.value = 'conflict';
      else phase.value = 'rejected';
    } catch (error) {
      if (current !== revision) return false;
      phase.value = error instanceof SessionHttpError && (error.status === 401 || error.status === 403) ? 'denied' : 'uncertain';
    }
    if (phase.value !== 'uncertain') attempt.value = undefined;
    return phase.value === 'success';
  }
  return { phase, attempt, begin, submit, reset };
}
