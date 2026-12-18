import { createClient } from '@supabase/supabase-js';
import type { Profile } from '@/components/auth/profileData';

type ProfileRow = Profile & { user_id: string };
type Database = { public: { Tables: { atlas_profiles: {
  Row: ProfileRow;
  Insert: ProfileRow;
  Update: Partial<Profile>;
  Relationships: [];
} }; Views: Record<never, never>; Functions: { atlas_delete_account: { Args: { confirmation_email: string }; Returns: string } } } };

// Public project configuration. Privileged database credentials stay server-side.
let client: ReturnType<typeof createClient<Database>> | undefined;
export function getSupabase() {
  client ??= createClient<Database>(
  'https://tnoeriblyzotelwizlgz.supabase.co',
  'sb_publishable_vkefwiLFqnqvb93jWHKSDw_9EiRIxPI',
  { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true,
    storageKey: 'atlas-supabase-auth' } },
  );
  return client;
}

const deletionReturnKey = 'atlas-account-deletion-return';

export function restoreDeletionReturn() {
  if (!new URLSearchParams(location.search).has('code')) return;
  try {
    if (sessionStorage.getItem(deletionReturnKey) !== 'pending') return;
    sessionStorage.removeItem(deletionReturnKey);
    history.replaceState(history.state, '', location.pathname + location.search + '#account-deletion');
  } catch { /* Users can reopen account deletion from their profile. */ }
}

export function signInWithGoogle(forDeletion = false) {
  try {
    if (forDeletion) sessionStorage.setItem(deletionReturnKey, 'pending');
    else sessionStorage.removeItem(deletionReturnKey);
  } catch { /* OAuth can still return to the usual landing page. */ }
  const redirectTo = new URL(import.meta.env.BASE_URL, window.location.href).href;
  return getSupabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo, ...(forDeletion ? { queryParams: { prompt: 'select_account' } } : {}) } });
}
