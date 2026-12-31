-- Sailor profile, boats and water bodies. Every row belongs to one auth user (RLS).

create table public.sailor_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  experience_level text not null default 'beginner'
    check (experience_level in ('beginner', 'intermediate', 'advanced')),
  max_wind_bft smallint not null default 3 check (max_wind_bft between 0 and 12),
  max_gust_bft smallint not null default 4 check (max_gust_bft between 0 and 12),
  updated_at timestamptz not null default now()
);

create table public.boats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  boat_type text not null default '' check (char_length(boat_type) <= 80),
  can_reef boolean not null default true,
  max_wind_bft smallint not null default 5 check (max_wind_bft between 0 and 12),
  created_at timestamptz not null default now()
);

create table public.water_bodies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  kind text not null default 'lake' check (kind in ('lake', 'sea')),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  offshore_from_deg smallint check (offshore_from_deg between 0 and 359),
  offshore_to_deg smallint check (offshore_to_deg between 0 and 359),
  offshore_max_bft smallint not null default 4 check (offshore_max_bft between 0 and 12),
  created_at timestamptz not null default now(),
  check ((offshore_from_deg is null) = (offshore_to_deg is null))
);

create index boats_user_id_idx on public.boats (user_id);
create index water_bodies_user_id_idx on public.water_bodies (user_id);

alter table public.sailor_profiles enable row level security;
alter table public.boats enable row level security;
alter table public.water_bodies enable row level security;

-- sailor_profiles
create policy "profiles_select_own" on public.sailor_profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "profiles_insert_own" on public.sailor_profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "profiles_update_own" on public.sailor_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "profiles_delete_own" on public.sailor_profiles for delete to authenticated using ((select auth.uid()) = user_id);

-- boats
create policy "boats_select_own" on public.boats for select to authenticated using ((select auth.uid()) = user_id);
create policy "boats_insert_own" on public.boats for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "boats_update_own" on public.boats for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "boats_delete_own" on public.boats for delete to authenticated using ((select auth.uid()) = user_id);

-- water_bodies
create policy "water_select_own" on public.water_bodies for select to authenticated using ((select auth.uid()) = user_id);
create policy "water_insert_own" on public.water_bodies for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "water_update_own" on public.water_bodies for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "water_delete_own" on public.water_bodies for delete to authenticated using ((select auth.uid()) = user_id);
