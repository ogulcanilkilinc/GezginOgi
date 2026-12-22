-- GezginOgi: arkadaşla ortak gezi planı. Yalnızca ekleme yapar; var olan tablolara dokunmaz.
create table if not exists public.gz_shared_trips (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  data jsonb not null check (pg_column_size(data) < 100000),
  updated_at timestamptz not null default now()
);

create table if not exists public.gz_trip_members (
  trip_id uuid not null references public.gz_shared_trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (trip_id, user_id)
);

create or replace function public.gz_is_trip_member(trip uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.gz_trip_members where trip_id = trip and user_id = auth.uid());
$$;

-- Davet kodunu bilen giriş yapmış kullanıcı geziye katılır; kod olmadan gezi görünmez.
create or replace function public.gz_join_trip(invite text)
returns uuid language plpgsql security definer set search_path = public as $$
declare found_id uuid;
begin
  if auth.uid() is null then raise exception 'giriş gerekli'; end if;
  select id into found_id from public.gz_shared_trips where code = lower(trim(invite));
  if found_id is null then return null; end if;
  insert into public.gz_trip_members (trip_id, user_id) values (found_id, auth.uid()) on conflict do nothing;
  return found_id;
end;
$$;

revoke execute on function public.gz_is_trip_member(uuid) from public, anon;
grant execute on function public.gz_is_trip_member(uuid) to authenticated;
revoke execute on function public.gz_join_trip(text) from public, anon;
grant execute on function public.gz_join_trip(text) to authenticated;

alter table public.gz_shared_trips enable row level security;
alter table public.gz_trip_members enable row level security;

revoke all on public.gz_shared_trips, public.gz_trip_members from anon, authenticated;
grant select, delete on public.gz_shared_trips to authenticated;
grant insert (data) on public.gz_shared_trips to authenticated;
grant update (data, updated_at) on public.gz_shared_trips to authenticated;
grant select, delete on public.gz_trip_members to authenticated;

create policy "ortak gezi okur" on public.gz_shared_trips for select to authenticated
  using (owner = (select auth.uid()) or public.gz_is_trip_member(id));
create policy "ortak gezi açar" on public.gz_shared_trips for insert to authenticated
  with check (owner = (select auth.uid()));
create policy "ortak gezi günceller" on public.gz_shared_trips for update to authenticated
  using (owner = (select auth.uid()) or public.gz_is_trip_member(id))
  with check (owner = (select auth.uid()) or public.gz_is_trip_member(id));
create policy "ortak geziyi sahibi siler" on public.gz_shared_trips for delete to authenticated
  using (owner = (select auth.uid()));
create policy "üyeliğini okur" on public.gz_trip_members for select to authenticated
  using (user_id = (select auth.uid()));
create policy "üyelikten ayrılır" on public.gz_trip_members for delete to authenticated
  using (user_id = (select auth.uid()));
