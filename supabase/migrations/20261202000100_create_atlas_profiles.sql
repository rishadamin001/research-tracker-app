create table public.atlas_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) <= 100),
  university text not null check (char_length(university) <= 150),
  department text not null check (char_length(department) <= 150),
  discipline text not null check (char_length(discipline) <= 100),
  experience text not null check (experience in ('', 'Getting started', 'Some experience', 'Experienced')),
  interests text[] not null check (
    cardinality(interests) <= 12 and array_position(interests, null) is null
    and char_length(array_to_string(interests, '')) <= 600
  ),
  goals text not null check (char_length(goals) <= 1000),
  biography text not null check (char_length(biography) <= 1000),
  orcid text not null check (orcid = '' or orcid ~ '^[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{3}[0-9X]$'),
  show_activity boolean not null
);

alter table public.atlas_profiles enable row level security;
revoke all on public.atlas_profiles from public, anon, authenticated;
grant select, insert on public.atlas_profiles to authenticated;
grant update (display_name, university, department, discipline, experience, interests, goals, biography, orcid, show_activity)
  on public.atlas_profiles to authenticated;

create policy "Read own profile" on public.atlas_profiles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Create own profile" on public.atlas_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Edit own profile" on public.atlas_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
