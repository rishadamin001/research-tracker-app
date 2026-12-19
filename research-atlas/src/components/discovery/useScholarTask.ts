import { useCallback, useEffect, useRef, useState } from 'react';
import { useGuided } from '@/components/guided/context';
import { scholarError } from '@/lib/scholars';

export function useScholarTask<T>() {
  const active = useRef<AbortController>(null);
  const [data, setData] = useState<T>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const cancel = useCallback(() => { active.current?.abort(); }, []);
  useEffect(() => cancel, [cancel]);

  const run = useCallback(async (load: (signal: AbortSignal) => Promise<T>, keep = false) => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError('');
    if (!keep) setData(undefined);
    try {
      const result = await load(controller.signal);
      if (!controller.signal.aborted) setData(result);
    } catch (error) {
      if (!controller.signal.aborted) setError(scholarError(error));
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }, []);
  const reset = useCallback(() => { cancel(); setData(undefined); setError(''); setPending(false); }, [cancel]);
  const {bn}=useGuided();
  const message = !bn || !error ? error : /request limit/.test(error) ? 'সেবার অনুরোধসীমা শেষ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' : /offline/.test(error) ? 'ইন্টারনেট সংযোগ নেই। সংযোগ ফিরলে আবার চেষ্টা করুন। আগের ফলগুলো এখনো দেখতে পারবেন।' : 'তথ্য আনা যায়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
  return { data, pending, error:message, run, reset, cancel };
}
