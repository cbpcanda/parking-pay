-- User profiles, venue ownership, and RLS for operator dashboards.
-- Public pay flows continue to use the service role on the server.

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

alter table public.venues
  add column if not exists owner_id uuid references auth.users (id) on delete cascade;

create index if not exists venues_owner_id_idx on public.venues (owner_id);

comment on column public.venues.owner_id is 'Parking operator (null = legacy / service-managed only).';

-- Auto-create profile when a user signs up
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

alter table public.profiles enable row level security;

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

-- Venues: operators manage only their rows (public pay reads use service role).
alter table public.venues enable row level security;

create policy "venues_select_own"
  on public.venues for select
  to authenticated
  using (owner_id = auth.uid());

create policy "venues_insert_own"
  on public.venues for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "venues_update_own"
  on public.venues for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "venues_delete_own"
  on public.venues for delete
  to authenticated
  using (owner_id = auth.uid());

-- Rates: scoped to venues the user owns
alter table public.venue_parking_rates enable row level security;

create policy "venue_rates_select"
  on public.venue_parking_rates for select
  to authenticated
  using (
    venue_id in (select id from public.venues where owner_id = auth.uid())
  );

create policy "venue_rates_insert"
  on public.venue_parking_rates for insert
  to authenticated
  with check (
    venue_id in (select id from public.venues where owner_id = auth.uid())
  );

create policy "venue_rates_update"
  on public.venue_parking_rates for update
  to authenticated
  using (
    venue_id in (select id from public.venues where owner_id = auth.uid())
  )
  with check (
    venue_id in (select id from public.venues where owner_id = auth.uid())
  );

create policy "venue_rates_delete"
  on public.venue_parking_rates for delete
  to authenticated
  using (
    venue_id in (select id from public.venues where owner_id = auth.uid())
  );

-- Transactions: operators see payments for their venues only (insert stays service role).
create policy "transactions_select_own_venues"
  on public.transactions for select
  to authenticated
  using (
    venue_id is not null
    and venue_id in (select id from public.venues where owner_id = auth.uid())
  );
