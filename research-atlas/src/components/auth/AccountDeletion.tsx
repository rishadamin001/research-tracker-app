import { PrivacyContact } from '@/components/settings/PrivacyContact';
import { useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabase, signInWithGoogle } from '@/lib/auth/supabase';

export function AccountDeletion({ user, loading, enabled }: { user: User | null; loading: boolean; enabled: boolean }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState('');

  async function authenticate() {
    setError('');
    setBusy(true);
    try {
      const result = await signInWithGoogle(true);
      if (result.error) throw result.error;
    } catch {
      setError('Google sign-in could not start. Try again when connected.');
      setBusy(false);
    }
  }

  async function remove(event: FormEvent) {
    event.preventDefault();
    if (!user?.email || email.trim().toLowerCase() !== user.email.toLowerCase() || busy) return;
    setError('');
    setBusy(true);
    try {
      const client = getSupabase();
      const { data, error: failure } = await client.rpc('atlas_delete_account', { confirmation_email: email.trim() });
      if (failure) throw failure;
      if (data === 'deleted') {
        setDeleted(true);
        setEmail('');
        await client.auth.signOut({ scope: 'local' });
      } else if (data === 'confirmation_mismatch') {
        setError('The confirmed email does not match the signed-in account.');
      } else {
        setError('Sign in again with Google, then complete deletion within five minutes.');
      }
    } catch {
      setError('The result could not be confirmed. Check your connection. If the account still exists, sign in and try again.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="page-heading"><h1>Delete your Research Atlas account</h1></div>
    <section className="panel" aria-label="Online account deletion">
      <p>Delete your online Research Atlas account, private profile and account sessions. Your Google account stays active.</p>
      {deleted ? <p role="status">Your online Research Atlas account and profile were deleted.</p>
        : loading ? <p role="status">Checking account…</p>
        : enabled ? <>
          <p>Use the Google account you registered with. Confirm deletion within five minutes of signing in.</p>
          <button type="button" className="button secondary" disabled={busy} onClick={() => void authenticate()}>{user ? 'Sign in again with Google' : 'Sign in with Google to delete your account'}</button>
          {user?.email && <form onSubmit={event => void remove(event)}>
            <label className="field"><span>Type your account email ({user.email})</span>
              <input type="email" autoComplete="off" maxLength={254} required value={email} onChange={event => setEmail(event.target.value)} /></label>
            <button type="submit" className="button danger" disabled={busy || email.trim().toLowerCase() !== user.email.toLowerCase()}>Permanently delete online account</button>
          </form>}
        </> : <p><a href="https://rishadamin001.github.io/research-tracker-app/#account-deletion">Open the public Research Atlas account page</a></p>}
      {error && <p role="alert">{error}</p>}
      <PrivacyContact forDeletion />
    </section>
    <section className="panel"><h2>Research stored on this device</h2>
      <p>Account deletion leaves your projects, manuscripts, PDFs, Reader notes and downloaded files on this device. You can remove local projects and recovery snapshots in <a href="#projects">My projects</a>. To remove all site data, use this browser’s site-data settings. Delete downloaded files separately.</p>
      <a href="#privacy">Privacy &amp; data</a>
    </section>
  </>;
}
