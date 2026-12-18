begin;
insert into auth.users (id) values ('785bc8d1-8591-40f0-a726-a285f49c6f10'), ('785bc8d1-8591-40f0-a726-a285f49c6f11');
insert into auth.sessions (id, user_id, created_at) values
 ('785bc8d1-8591-40f0-a726-a285f49c6f20','785bc8d1-8591-40f0-a726-a285f49c6f10',now()),
 ('785bc8d1-8591-40f0-a726-a285f49c6f21','785bc8d1-8591-40f0-a726-a285f49c6f11',now());
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"785bc8d1-8591-40f0-a726-a285f49c6f10","session_id":"785bc8d1-8591-40f0-a726-a285f49c6f20"}',true);
insert into public.atlas_profiles values (auth.uid(), 'Fixture A', '', '', '', '', '{}', '', '', '', false);
do $$
begin
  if (select display_name from public.atlas_profiles) is distinct from 'Fixture A' then raise exception 'Owner could not read'; end if;
  begin
    insert into public.atlas_profiles values ('785bc8d1-8591-40f0-a726-a285f49c6f11', 'Wrong owner', '', '', '', '', '{}', '', '', '', false);
    raise exception 'Cross-account insert allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims','{"sub":"785bc8d1-8591-40f0-a726-a285f49c6f11","session_id":"785bc8d1-8591-40f0-a726-a285f49c6f21"}',true);
insert into public.atlas_profiles values (auth.uid(), 'Fixture B', '', '', '', '', '{}', '', '', '', false);
do $$
begin
  if (select display_name from public.atlas_profiles) is distinct from 'Fixture B' then raise exception 'Wrong profile visibility'; end if;
  update public.atlas_profiles set display_name = 'Wrong editor' where user_id = '785bc8d1-8591-40f0-a726-a285f49c6f10';
  if found then raise exception 'Cross-account update allowed'; end if;
  update public.atlas_profiles set display_name = 'Edited B' where user_id = auth.uid();
  if not found then raise exception 'Owner update not allowed'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"785bc8d1-8591-40f0-a726-a285f49c6f10","session_id":"785bc8d1-8591-40f0-a726-a285f49c6f20"}',true);
do $$
begin
  if (select display_name from public.atlas_profiles) is distinct from 'Fixture A' then raise exception 'Account A changed or could read B'; end if;
end $$;
set local role anon;
do $$
begin
  begin
    perform 1 from public.atlas_profiles;
    raise exception 'Guest read allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
select 'Two account profiles isolated and guest access denied' as verification;
rollback;
