import { useCallback, useEffect, useRef, useState } from 'react';
import { AccountError, api, projectList, type OnlineProject } from '@/lib/api/client';

export function useCloudSession(owner: string, onExpired: () => void) {
  const [list, setList] = useState<OnlineProject[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [verifiedList, setVerifiedList] = useState(false);
  const lifetime = useRef(new AbortController());
  const pending = useRef(false);
  const refresh = useCallback(
    async (signal: AbortSignal) => {
      const rows = await api('/projects', projectList, { owner, signal });
      if (!signal.aborted) {
        setList(rows);
        setVerifiedList(true);
      }
    },
    [owner],
  );
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    refresh(controller.signal).catch((err) => {
      if (controller.signal.aborted) return;
      setMessage(err instanceof Error ? err.message : 'Online projects could not be loaded.');
      if (err instanceof AccountError && err.code === 'AUTH_REQUIRED') onExpired();
    });
    return () => controller.abort();
  }, [refresh, onExpired]);
  async function act(work: (signal: AbortSignal) => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage('');
    const signal = lifetime.current.signal;
    try {
      await work(signal);
    } catch (e) {
      if (signal.aborted) return;
      if (
        e instanceof AccountError &&
        (e.code === 'AUTH_REQUIRED' || e.code === 'ACCOUNT_CHANGED' || e.code === 'CSRF')
      )
        onExpired();
      setMessage(e instanceof Error ? e.message : 'The online operation could not be confirmed.');
    } finally {
      pending.current = false;
      if (!signal.aborted) setBusy(false);
    }
  }
  return { list, verifiedList, message, setMessage, busy, act, refresh };
}
