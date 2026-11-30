import { useEffect, useRef, useState } from 'react';
import { api, challengeSchema, loginSchema, type Account } from '@/lib/api/client';

type Identity = {
  initialize(options: {
    client_id: string;
    nonce: string;
    auto_select: false;
    callback: (result: { credential: string }) => void;
  }): void;
  renderButton(
    target: HTMLElement,
    options: { type: 'standard'; theme: 'outline'; size: 'large'; text: 'signin_with' },
  ): void;
};
declare global {
  interface Window {
    google?: { accounts?: { id?: Identity } };
  }
}

let library: Promise<Identity> | undefined;
function loadGoogle() {
  const existing = window.google?.accounts?.id;
  if (existing) return Promise.resolve(existing);
  if (!library)
    library = new Promise<Identity>((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        library = undefined;
        reject(new Error('Google sign-in could not load. Check your connection and try again.'));
      };
      const timer = window.setTimeout(fail, 15000);
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => {
        const id = window.google?.accounts?.id;
        if (id) {
          clearTimeout(timer);
          resolve(id);
        } else fail();
      };
      script.onerror = fail;
      document.head.append(script);
    });
  return library;
}

export function GoogleSignIn({
  clientId,
  signedIn,
}: {
  clientId: string;
  signedIn: (account: Account, csrf: string) => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    const target = mount.current!;
    setLoading(true);
    setError('');
    async function prepare() {
      const [google, challenge] = await Promise.all([
        loadGoogle(),
        api('/auth/csrf', challengeSchema, { signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;
      google.initialize({
        client_id: clientId,
        nonce: challenge.nonce,
        auto_select: false,
        callback: async (result) => {
          if (controller.signal.aborted) return;
          try {
            const signed = await api('/auth/google', loginSchema, {
              method: 'POST',
              body: { credential: result.credential },
              csrf: challenge.csrf,
              signal: controller.signal,
            });
            if (!controller.signal.aborted) signedIn(signed.user, signed.csrf);
          } catch (err) {
            if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Sign-in failed.');
          }
        },
      });
      google.renderButton(target, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with' });
      setLoading(false);
    }
    prepare().catch((err) => {
      if (!controller.signal.aborted)
        setError(err instanceof Error ? err.message : 'Could not start sign-in.');
    });
    return () => {
      controller.abort();
      target.replaceChildren();
    };
  }, [clientId, signedIn, attempt]);
  return (
    <>
      {loading && !error && <p role="status">Loading Google sign-in…</p>}
      <div ref={mount} hidden={Boolean(error)} />
      {error && (
        <div role="alert">
          <p>{error}</p>
          <button className="button secondary" onClick={() => retry((n) => n + 1)}>
            Try sign-in again
          </button>
        </div>
      )}
    </>
  );
}
