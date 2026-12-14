import { useCallback, useEffect, useRef, useState } from 'react';
import { UserRound } from 'lucide-react';
import { z } from 'zod';
import { api, AccountError, challengeSchema, configSchema, userSchema, type Account } from '@/lib/api/client';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { GoogleSignIn } from './GoogleSignIn';
import { CloudWorkspace } from '../cloud/CloudWorkspace';
import type { Project } from '@/lib/model';

type State =
  | { kind: 'loading' | 'unavailable' | 'offline' }
  | { kind: 'guest' | 'expired'; clientId: string }
  | { kind: 'signed'; clientId: string; user: Account; csrf: string };
export type AccountAccessProps = {
  projects: Project[];
  canRestore: boolean;
  applySync?: (before: Project, after: Project) => Promise<void>;
  restore: (p: Project) => Project;
  onClose: () => void;
  open: boolean;
  onOpen: () => void;
};

export function AccountAccess({ projects, canRestore, applySync, restore, onClose, open, onOpen }: AccountAccessProps) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [notice, setNotice] = useState('');
  const channel = useRef<BroadcastChannel | null>(null);
  const identity = useRef('');
  const generation = useRef(0);
  const [confirm, setConfirm] = useState('');
  const refresh = useCallback(async () => {
    const ticket = ++generation.current;
    const publish = (value: State) => {
      if (ticket === generation.current) setState(value);
    };
    if (!navigator.onLine) {
      publish({ kind: 'offline' });
      return;
    }
    try {
      const cfg = await api('/config', configSchema);
      if (!cfg.accountsEnabled || !cfg.googleClientId) {
        publish({ kind: 'unavailable' });
        return;
      }
      const clientId = cfg.googleClientId;
      try {
        const user = await api('/auth/me', userSchema);
        const { csrf } = await api('/auth/csrf', challengeSchema, { owner: user.id });
        if (ticket === generation.current) {
          identity.current = user.id;
          publish({ kind: 'signed', clientId, user, csrf });
        }
      } catch (e) {
        if (!(e instanceof AccountError) || e.code !== 'AUTH_REQUIRED') throw e;
        if (ticket === generation.current) {
          const expired = Boolean(identity.current);
          identity.current = '';
          publish({ kind: expired ? 'expired' : 'guest', clientId });
        }
      }
    } catch {
      publish({ kind: navigator.onLine ? 'unavailable' : 'offline' });
    }
  }, []);
  useEffect(() => {
    function invalidate() {
      ++generation.current;
      setConfirm('');
      setNotice('');
      setState({ kind: 'loading' });
      void refresh();
    }
    function visibility() {
      // A Google account chooser may temporarily cover the page during login.
      if (!identity.current) return;
      if (document.hidden) {
        ++generation.current;
        setState({ kind: 'loading' });
        setNotice('');
      } else invalidate();
    }
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('atlas-account-session');
      channel.current.onmessage = invalidate;
    }
    void refresh();
    window.addEventListener('online', invalidate);
    window.addEventListener('offline', invalidate);
    window.addEventListener('pageshow', invalidate);
    document.addEventListener('visibilitychange', visibility);
    const activeGeneration = generation;
    return () => {
      ++activeGeneration.current;
      channel.current?.close();
      window.removeEventListener('online', invalidate);
      window.removeEventListener('offline', invalidate);
      window.removeEventListener('pageshow', invalidate);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [refresh]);
  const signedIn = useCallback((user: Account, csrf: string) => {
    ++generation.current;
    setConfirm('');
    identity.current = user.id;
    setState((previous) =>
      'clientId' in previous ? { kind: 'signed', user, csrf, clientId: previous.clientId } : previous,
    );
    channel.current?.postMessage('changed');
  }, []);
  const [busy, setBusy] = useState(false);
  function close() {
    setConfirm('');
    setNotice('');
    onClose();
  }
  async function exit(action: 'logout' | 'logout-all' | 'delete') {
    if (state.kind !== 'signed' || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const deleting = action === 'delete';
      await api(deleting ? '/account' : '/auth/' + action, z.null(), {
        method: deleting ? 'DELETE' : 'POST',
        csrf: state.csrf,
        owner: state.user.id,
        body: deleting ? { confirmation: confirm } : undefined,
      });
      ++generation.current;
      identity.current = '';
      channel.current?.postMessage('changed');
      setConfirm('');
      setState({ kind: 'guest', clientId: state.clientId });
      onClose();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'The change could not be confirmed.');
      if (e instanceof AccountError && ['AUTH_REQUIRED', 'ACCOUNT_CHANGED', 'CSRF'].includes(e.code)) void refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="button secondary small" aria-haspopup="dialog" onClick={onOpen}>
        <UserRound size={16} />
        {state.kind === 'signed' ? state.user.name : 'Sign in'}
      </button>
      {open && (
        <AtlasDialog
          title={state.kind === 'signed' ? 'Your account' : 'Keep your research across devices'}
          sheet
          onClose={close}
        >
          {state.kind === 'signed' ? (
            <>
              <p>
                <strong>{state.user.name}</strong>
                <br />
                {state.user.email}
              </p>
              <CloudWorkspace
                key={state.user.id}
                user={state.user}
                csrf={state.csrf}
                projects={projects}
                applySync={applySync}
                canRestore={canRestore}
                restore={restore}
                onUser={(user) =>
                  setState((previous) =>
                    previous.kind === 'signed' && previous.user.id === user.id
                      ? { ...previous, user }
                      : previous,
                  )
                }
                onExpired={refresh}
              />
              <div className="button-row">
                <button className="button secondary" disabled={busy} onClick={() => void exit('logout')}>
                  Sign out
                </button>
                <button className="text-button" disabled={busy} onClick={() => void exit('logout-all')}>
                  Sign out on all devices
                </button>
              </div>
              <details>
                <summary>Delete account</summary>
                <p>
                  This removes your online projects and account. Copies you saved on this device stay here.
                  Sign in again if your last sign-in was more than five minutes ago.
                </p>
                <label>
                  Type DELETE to confirm
                  <input value={confirm} autoComplete="off" onChange={(e) => setConfirm(e.target.value)} />
                </label>
                <button
                  className="button secondary"
                  disabled={confirm !== 'DELETE' || busy}
                  onClick={() => void exit('delete')}
                >
                  Delete my online account
                </button>
              </details>
            </>
          ) : (
            <>
              <p>
                Sign in with Google to back up selected projects online. Google supplies your identity. You
                choose which projects to share with the Atlas server.
              </p>
              {state.kind === 'loading' && <p role="status">Checking account availability…</p>}
              {(state.kind === 'offline' || state.kind === 'unavailable') && (
                <>
                  <p role="status">
                    {state.kind === 'offline' ? 'You are offline.' : 'Online accounts are unavailable.'} Your
                    local workspace is available.
                  </p>
                  <button className="text-button" onClick={refresh}>
                    Check again
                  </button>
                </>
              )}
              {(state.kind === 'guest' || state.kind === 'expired') && (
                <>
                  {state.kind === 'expired' && <p>Your session expired. Your local edits are still here.</p>}
                  <GoogleSignIn clientId={state.clientId} signedIn={signedIn} />
                </>
              )}
              <button className="button secondary" onClick={close}>
                Continue without an account
              </button>
            </>
          )}
          {notice && <p role="alert">{notice}</p>}
        </AtlasDialog>
      )}
    </>
  );
}
