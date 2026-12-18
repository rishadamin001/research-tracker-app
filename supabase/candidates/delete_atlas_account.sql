-- Check the live session behind the verified JWT before accessing private profiles.
create function public.atlas_has_live_session() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.sessions
    where id = (auth.jwt() ->> 'session_id')::uuid
      and user_id = auth.uid()
      and (not_after is null or not_after > statement_timestamp())
  );
$$;
revoke all on function public.atlas_has_live_session() from public, anon, authenticated;
grant execute on function public.atlas_has_live_session() to authenticated;

create policy "Require live profile session" on public.atlas_profiles
  as restrictive for all to authenticated
  using ((select public.atlas_has_live_session()))
  with check ((select public.atlas_has_live_session()));

-- Supabase verifies the JWT before applying the authenticated PostgREST role.
-- The email is confirmation only. The subject always comes from the JWT.
create function public.atlas_delete_account(confirmation_email text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  subject uuid := auth.uid();
  claims jsonb := auth.jwt();
  cutoff timestamptz := statement_timestamp() - interval '5 minutes';
begin
  if subject is null or claims ->> 'client_id' is not null
    or not public.atlas_has_live_session() then return 'invalid_session'; end if;

  -- Lock this live session through the cascade. Never accept third-party client sessions.
  perform 1 from auth.sessions
    where id = (claims ->> 'session_id')::uuid and user_id = subject
      and oauth_client_id is null and (not_after is null or not_after > clock_timestamp())
    for update;
  if not found then return 'invalid_session'; end if;

  if not exists (
    select 1 from auth.sessions
    where id = (claims ->> 'session_id')::uuid and user_id = subject and created_at between cutoff and statement_timestamp()
  ) or not exists (
    select 1 from jsonb_array_elements(coalesce(claims -> 'amr', '[]'::jsonb)) as method
    where method ->> 'method' = 'oauth'
      and case when jsonb_typeof(method -> 'timestamp') = 'number'
        then (method ->> 'timestamp')::numeric between extract(epoch from cutoff) and extract(epoch from statement_timestamp()) + 1
        else false end
  ) or not exists (
    select 1 from auth.identities where user_id = subject and provider = 'google' and last_sign_in_at between cutoff and statement_timestamp()
  ) then return 'reauth_required'; end if;

  if confirmation_email is null or length(confirmation_email) > 254 then return 'confirmation_mismatch'; end if;

  -- This single statement cascades to private profiles and Auth dependents. A
  -- failed cascade rolls back the deletion. The confirmation never selects a user.
  delete from auth.users where id = subject and email_confirmed_at is not null
    and lower(email) = lower(btrim(confirmation_email));
  if not found then return 'confirmation_mismatch'; end if;
  return 'deleted';
end;
$$;
revoke all on function public.atlas_delete_account(text) from public, anon, authenticated;
grant execute on function public.atlas_delete_account(text) to authenticated;
