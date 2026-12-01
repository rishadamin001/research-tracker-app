import { createClient } from '@supabase/supabase-js';

// Public project configuration. Privileged database credentials stay server-side.
export const supabase = createClient(
  'https://tnoeriblyzotelwizlgz.supabase.co',
  'sb_publishable_vkefwiLFqnqvb93jWHKSDw_9EiRIxPI',
  { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true,
    storageKey: 'atlas-supabase-auth' } },
);

export function signInWithGoogle() {
  const redirectTo = new URL(import.meta.env.BASE_URL, window.location.href).href;
  return supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
}
