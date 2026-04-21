create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  plate_number text not null,
  parking_code text not null,
  amount_php_centavos integer not null,
  paymongo_checkout_session_id text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'succeeded', 'failed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists transactions_plate_number_idx
  on public.transactions (plate_number);

create index if not exists transactions_created_at_idx
  on public.transactions (created_at desc);

alter table public.transactions enable row level security;
