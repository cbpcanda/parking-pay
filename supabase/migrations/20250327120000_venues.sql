-- Parking venues (tenants) and per-venue pricing. Links transactions to a venue.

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

-- Optional rules: match parking code (exact or prefix). Higher sort_order wins first.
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

alter table public.transactions
  add column if not exists venue_id uuid references public.venues (id) on delete set null;

create index if not exists transactions_venue_id_idx
  on public.transactions (venue_id);

create index if not exists transactions_venue_created_idx
  on public.transactions (venue_id, created_at desc);

alter table public.venues enable row level security;
alter table public.venue_parking_rates enable row level security;
