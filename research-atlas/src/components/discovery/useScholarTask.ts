import { useCallback, useEffect, useRef, useState } from 'react';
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
  return { data, pending, error, run, reset, cancel };
}
