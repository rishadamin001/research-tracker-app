import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, FolderOpen, LogOut, Settings, Shield, UserRound } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { signInWithGoogle, getSupabase } from '@/lib/auth/supabase';
import { AccountAvatar } from './AccountAvatar';
import type { useAtlasSession } from './useAtlasSession';
import './profile.css';

type AccountDestination = 'account-profile' | 'projects' | 'preferences' | 'privacy';
type Props = ReturnType<typeof useAtlasSession> & {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  navigate: (destination: AccountDestination) => void;
};

export function SupabaseAccount({ user, loading, open, onOpen, onClose, navigate }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  useEffect(() => {
    if (!open || !user) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) onClose();
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, user, onClose]);

  async function login() {
    setBusy(true);
    setError('');
    try {
      const { error } = await signInWithGoogle();
      if (error) throw error;
    } catch {
      setError('Google sign-in could not start. Check your connection and try again.');
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError('');
    try {
      const { error } = await getSupabase().auth.signOut({ scope: 'local' });
      if (error) throw error;
      onClose();
      requestAnimationFrame(() => trigger.current?.focus());
    } catch { setError('Sign-out could not finish. Please reconnect and try again.'); }
    finally { setBusy(false); }
  }

  return <div className="atlas-account" ref={root} onKeyDown={event => {
    if (event.key === 'Escape' && user && open) {
      onClose();
      trigger.current?.focus();
    }
  }}>
    {user ? <>
      <button ref={trigger} type="button" className="button secondary small atlas-account-trigger" aria-label="Your account"
        aria-expanded={open} aria-controls={panelId} onClick={open ? onClose : onOpen}>
        <AccountAvatar key={user.id} user={user} /><ChevronDown size={14} aria-hidden="true" />
      </button>
      <div id={panelId} className="atlas-account-dropdown" hidden={!open}>
        {([
          ['account-profile', 'My Profile', UserRound],
          ['projects', 'My Projects', FolderOpen],
          ['preferences', 'Preferences', Settings],
          ['privacy', 'Privacy', Shield],
        ] as const).map(([destination, label, Icon]) => <button key={destination} type="button" className="nav-item"
          onClick={() => { onClose(); navigate(destination); }}><Icon size={16} aria-hidden="true" />{label}</button>)}
        <button type="button" className="nav-item" disabled={busy} onClick={() => void logout()}>
          <LogOut size={16} aria-hidden="true" />Sign out
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    </> : <>
      <button ref={trigger} type="button" className="button secondary small" aria-haspopup="dialog" onClick={onOpen}>
        <UserRound size={16} aria-hidden="true" />Sign in
      </button>
      {open && <AtlasDialog title="Sign in to Research Atlas" sheet onClose={onClose}>
        {loading ? <p role="status">Checking your session…</p> : <>
          <p>Sign in with Google to keep a private profile across devices. Your research stays in this browser.</p>
          <div className="button-row"><button className="button" disabled={busy} onClick={() => void login()}>Sign in with Google</button>
            <button className="button secondary" onClick={onClose}>Continue without an account</button></div>
        </>}
        {error && <p role="alert">{error}</p>}
      </AtlasDialog>}
    </>}
  </div>;
}
