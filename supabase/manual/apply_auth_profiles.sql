-- Run this in Supabase Dashboard → SQL Editor → New query → Run.
-- Safe to run more than once (drops policies before recreating).
-- Creates profiles, venues, venue_parking_rates, and wires transactions.venue_id when present.

-- 1) Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  organization_name text,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_onboarding_idx
  on public.profiles (onboarding_completed_at);

comment on table public.profiles is 'App profile per auth user; onboarding tracks first-time setup.';

-- 2) Venues + per-venue pricing (matches migration 20250327120000_venues.sql)
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (
      slug ~ '^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$'
      and length(slug) between 2 and 64
    ),
  name text not null,
  default_amount_php_centavos integer not null
    check (default_amount_php_centavos > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists venues_slug_idx on public.venues (slug);

comment on table public.venues is 'Parking operator / lot; public pay URL is /p/{slug}.';

create table if not exists public.venue_parking_rates (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  match_type text not null
    check (match_type in ('exact', 'prefix')),
  code_key text not null,
  amount_php_centavos integer not null
    check (amount_php_centavos > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (venue_id, match_type, code_key)
);

create index if not exists venue_parking_rates_venue_idx
  on public.venue_parking_rates (venue_id, sort_order desc);

comment on table public.venue_parking_rates is
  'Per-code pricing for a venue. code_key stored uppercase; prefix matches longest sort_order first.';

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'transactions'
  ) then
    execute
      'alter table public.transactions add column if not exists venue_id uuid references public.venues (id) on delete set null';
    execute 'create index if not exists transactions_venue_id_idx on public.transactions (venue_id)';
    execute
      'create index if not exists transactions_venue_created_idx on public.transactions (venue_id, created_at desc)';
  end if;
end $$;

-- 3) Venue ownership (owner_id on public.venues)
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'venues'
  ) then
    execute 'alter table public.venues add column if not exists owner_id uuid references auth.users (id) on delete cascade';
    execute 'create index if not exists venues_owner_id_idx on public.venues (owner_id)';
    execute 'comment on column public.venues.owner_id is ''Parking operator (null = legacy / service-managed only).''';
  end if;
end $$;

-- 4) Signup → profile row
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute procedure public.handle_new_user();

-- 5) RLS — profiles
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;

create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

-- 6) RLS — venues
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'venues'
  ) then
    execute 'alter table public.venues enable row level security';

    execute 'drop policy if exists "venues_select_own" on public.venues';
    execute 'drop policy if exists "venues_insert_own" on public.venues';
    execute 'drop policy if exists "venues_update_own" on public.venues';
    execute 'drop policy if exists "venues_delete_own" on public.venues';

    execute $p$
      create policy "venues_select_own"
        on public.venues for select
        to authenticated
        using (owner_id = auth.uid())
    $p$;

    execute $p$
      create policy "venues_insert_own"
        on public.venues for insert
        to authenticated
        with check (owner_id = auth.uid())
    $p$;

    execute $p$
      create policy "venues_update_own"
        on public.venues for update
        to authenticated
        using (owner_id = auth.uid())
        with check (owner_id = auth.uid())
    $p$;

    execute $p$
      create policy "venues_delete_own"
        on public.venues for delete
        to authenticated
        using (owner_id = auth.uid())
    $p$;
  end if;
end $$;

-- 7) RLS — venue_parking_rates
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'venue_parking_rates'
  ) then
    execute 'alter table public.venue_parking_rates enable row level security';

    execute 'drop policy if exists "venue_rates_select" on public.venue_parking_rates';
    execute 'drop policy if exists "venue_rates_insert" on public.venue_parking_rates';
    execute 'drop policy if exists "venue_rates_update" on public.venue_parking_rates';
    execute 'drop policy if exists "venue_rates_delete" on public.venue_parking_rates';

    execute $p$
      create policy "venue_rates_select"
        on public.venue_parking_rates for select
        to authenticated
        using (
          venue_id in (select id from public.venues where owner_id = auth.uid())
        )
    $p$;

    execute $p$
      create policy "venue_rates_insert"
        on public.venue_parking_rates for insert
        to authenticated
        with check (
          venue_id in (select id from public.venues where owner_id = auth.uid())
        )
    $p$;

    execute $p$
      create policy "venue_rates_update"
        on public.venue_parking_rates for update
        to authenticated
        using (
          venue_id in (select id from public.venues where owner_id = auth.uid())
        )
        with check (
          venue_id in (select id from public.venues where owner_id = auth.uid())
        )
    $p$;

    execute $p$
      create policy "venue_rates_delete"
        on public.venue_parking_rates for delete
        to authenticated
        using (
          venue_id in (select id from public.venues where owner_id = auth.uid())
        )
    $p$;
  end if;
end $$;

-- 8) RLS — transactions (read rows for own venues; venue_id added in step 2 when transactions exists)
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'transactions'
  ) then
    execute 'drop policy if exists "transactions_select_own_venues" on public.transactions';

    execute $p$
      create policy "transactions_select_own_venues"
        on public.transactions for select
        to authenticated
        using (
          venue_id is not null
          and venue_id in (select id from public.venues where owner_id = auth.uid())
        )
    $p$;
  end if;
end $$;
