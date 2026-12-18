begin;
insert into auth.users (id, email, email_confirmed_at) values
 ('cdf5726a-d15a-4522-af9d-22b17f058130', 'delete-a@example.test', now()),
 ('cdf5726a-d15a-4522-af9d-22b17f058131', 'delete-b@example.test', now());
insert into auth.identities (user_id, provider, provider_id, identity_data, last_sign_in_at) values
 ('cdf5726a-d15a-4522-af9d-22b17f058130', 'google', 'atlas-delete-test-a', '{"sub":"atlas-delete-test-a"}', now());
insert into auth.sessions (id, user_id, created_at, not_after) values
 ('cdf5726a-d15a-4522-af9d-22b17f058132', 'cdf5726a-d15a-4522-af9d-22b17f058130', now(), null),
 ('cdf5726a-d15a-4522-af9d-22b17f058133', 'cdf5726a-d15a-4522-af9d-22b17f058130', now()-interval '1 hour', null),
 ('cdf5726a-d15a-4522-af9d-22b17f058134', 'cdf5726a-d15a-4522-af9d-22b17f058131', now(), null),
 ('cdf5726a-d15a-4522-af9d-22b17f058135', 'cdf5726a-d15a-4522-af9d-22b17f058130', now(), now()-interval '1 minute');
insert into auth.refresh_tokens (token, user_id, session_id, revoked) values
 ('atlas-account-delete-test-refresh', 'cdf5726a-d15a-4522-af9d-22b17f058130', 'cdf5726a-d15a-4522-af9d-22b17f058132', false);
insert into public.atlas_profiles values
 ('cdf5726a-d15a-4522-af9d-22b17f058130', 'Delete fixture', '', '', '', '', '{}', '', '', '', false),
 ('cdf5726a-d15a-4522-af9d-22b17f058131', 'Other fixture', '', '', '', '', '{}', '', '', '', false);

update auth.identities set last_sign_in_at = now()-interval '1 hour' where provider_id='atlas-delete-test-a';
-- Force a dependent-row failure and ensure the root deletion is atomic.
create temporary table atlas_test_context (recent jsonb);
insert into atlas_test_context values (
 jsonb_build_object('sub','cdf5726a-d15a-4522-af9d-22b17f058130',
 'session_id','cdf5726a-d15a-4522-af9d-22b17f058132',
 'amr',jsonb_build_array(jsonb_build_object('method','oauth','timestamp',floor(extract(epoch from now())))))
);
grant select on atlas_test_context to authenticated;
create function pg_temp.reject_delete() returns trigger language plpgsql as $$
begin raise check_violation using message = 'synthetic cascade failure'; end;
$$;
create trigger atlas_test_reject before delete on public.atlas_profiles for each row execute function pg_temp.reject_delete();

set local role anon;
do $$ begin
  begin
    perform public.atlas_delete_account('delete-a@example.test');
    raise exception 'Guest could invoke deletion';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims', (select recent::text from atlas_test_context), true);
do $$
declare recent jsonb := (select t.recent from atlas_test_context t);
begin
  if public.atlas_delete_account('delete-a@example.test') <> 'reauth_required' then raise exception 'Old Google identity accepted'; end if;
end $$;
reset role;
update auth.identities set last_sign_in_at = now() where provider_id='atlas-delete-test-a';
set local role authenticated;
do $$
declare recent jsonb := (select t.recent from atlas_test_context t);
begin
  if public.atlas_delete_account('delete-b@example.test') <> 'confirmation_mismatch' then raise exception 'Other account email accepted'; end if;
  perform set_config('request.jwt.claims', (recent || '{"client_id":"third-party-client"}'::jsonb)::text, true);
  if public.atlas_delete_account('delete-a@example.test') <> 'invalid_session' then raise exception 'Third-party client accepted'; end if;
  perform set_config('request.jwt.claims', (recent || '{"session_id":"cdf5726a-d15a-4522-af9d-22b17f058134"}'::jsonb)::text, true);
  if public.atlas_delete_account('delete-a@example.test') <> 'invalid_session' then raise exception 'Mismatched session accepted'; end if;
  perform set_config('request.jwt.claims', (recent || '{"session_id":"cdf5726a-d15a-4522-af9d-22b17f058135"}'::jsonb)::text, true);
  if public.atlas_delete_account('delete-a@example.test') <> 'invalid_session' then raise exception 'Expired session accepted'; end if;
  perform set_config('request.jwt.claims', (recent || '{"session_id":"cdf5726a-d15a-4522-af9d-22b17f058133"}'::jsonb)::text, true);
  if public.atlas_delete_account('delete-a@example.test') <> 'reauth_required' then raise exception 'Old session accepted'; end if;
  perform set_config('request.jwt.claims', (recent - 'amr')::text, true);
  if public.atlas_delete_account('delete-a@example.test') <> 'reauth_required' then raise exception 'Absent OAuth proof accepted'; end if;
  perform set_config('request.jwt.claims', recent::text, true);
  begin
    perform public.atlas_delete_account('delete-a@example.test');
    raise exception 'Synthetic cascade failure ignored';
  exception when check_violation then null;
  end;
  if (select display_name from public.atlas_profiles) is distinct from 'Delete fixture' or not public.atlas_has_live_session()
    then raise exception 'Failed delete removed data or session'; end if;
end $$;
reset role;
drop trigger atlas_test_reject on public.atlas_profiles;

set local role authenticated;
do $$
begin
  if public.atlas_delete_account('delete-a@example.test') <> 'deleted' then raise exception 'Retry did not delete account'; end if;
  if public.atlas_has_live_session() or exists (select 1 from public.atlas_profiles) then raise exception 'Stale token still has access'; end if;
  begin
    insert into public.atlas_profiles values (auth.uid(), 'Stale write', '', '', '', '', '{}', '', '', '', false);
    raise exception 'Stale token can recreate a profile';
  exception when insufficient_privilege then null;
  end;
  if public.atlas_delete_account('delete-a@example.test') <> 'invalid_session' then raise exception 'Stale token can request deletion'; end if;
end $$;
reset role;
do $$
begin
  if exists (select 1 from auth.users where id = 'cdf5726a-d15a-4522-af9d-22b17f058130')
    or exists (select 1 from auth.sessions where user_id = 'cdf5726a-d15a-4522-af9d-22b17f058130')
    or exists (select 1 from auth.refresh_tokens where token = 'atlas-account-delete-test-refresh')
    or exists (select 1 from public.atlas_profiles where user_id = 'cdf5726a-d15a-4522-af9d-22b17f058130')
    or (select display_name from public.atlas_profiles where user_id = 'cdf5726a-d15a-4522-af9d-22b17f058131') is distinct from 'Other fixture'
  then raise exception 'Expected cascade and unrelated account isolation'; end if;
end $$;
select 'Account deletion authorization, rollback, recovery and isolation passed' as verification;
rollback;
