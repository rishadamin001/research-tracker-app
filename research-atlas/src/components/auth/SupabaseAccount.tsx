import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { UserRound } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { signInWithGoogle, getSupabase } from '@/lib/auth/supabase';

type Props = { open: boolean; onOpen: () => void; onClose: () => void };
export function SupabaseAccount({ open, onOpen, onClose }: Props) {
  const [supabase] = useState(getSupabase);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) { setUser(session?.user ?? null); setLoading(false); }
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      if (error) setError('Sign-in could not be completed. Please try again.');
      setLoading(false);
    }).catch(() => { if (active) { setLoading(false); setError('Account connection unavailable. Your local workspace is available.'); } });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [supabase]);
  async function login() {
    setBusy(true); setError('');
    try {
      const { error } = await signInWithGoogle();
      if (error) throw error;
    } catch {
      setError('Google sign-in could not start. Check your connection and try again.');
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true); setError('');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      setUser(null);
    } catch { setError('Sign-out could not finish. Please reconnect and try again.'); }
    finally { setBusy(false); }
  }
  return <>
    <button className="button secondary small" aria-haspopup="dialog" onClick={onOpen}><UserRound size={16}/>{user ? 'Your account' : 'Sign in'}</button>
    {open && <AtlasDialog title={user ? 'Your account' : 'Sign in to Research Atlas'} sheet onClose={onClose}>
      {loading ? <p role="status">Checking your session…</p> : user ? <>
        <p><strong>{user.user_metadata.full_name ?? user.email}</strong><br/>{user.email}</p>
        <p>Your research is saved in this browser. Online project storage is currently unavailable.</p>
        <button className="button secondary" disabled={busy} onClick={() => void logout()}>Sign out</button>
      </> : <>
        <p>Use your Google account to sign in. Your projects stay in this browser. Online project storage is currently unavailable.</p>
        <button className="button" disabled={busy} onClick={() => void login()}>Sign in with Google</button>
        <button className="button secondary" onClick={onClose}>Continue without an account</button>
      </>}
      {error && <p role="alert">{error}</p>}
    </AtlasDialog>}
  </>;
}
