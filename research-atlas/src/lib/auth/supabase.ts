import { createClient } from '@supabase/supabase-js';
import type { Profile } from '@/components/auth/profileData';

type ProfileRow = Profile & { user_id: string };
type Database = { public: { Tables: { atlas_profiles: {
  Row: ProfileRow;
  Insert: ProfileRow;
  Update: Partial<Profile>;
  Relationships: [];
} }; Views: Record<never, never>; Functions: Record<never, never> } };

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

export function signInWithGoogle() {
  const redirectTo = new URL(import.meta.env.BASE_URL, window.location.href).href;
  return getSupabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
}
