-- Extended fields for per-vehicle transaction monitoring and reporting.
-- Safe to re-run: uses IF NOT EXISTS / idempotent patterns.

alter table public.transactions
  add column if not exists currency text not null default 'PHP';

alter table public.transactions
  add column if not exists status_note text;

alter table public.transactions
  add column if not exists metadata jsonb not null default '{}'::jsonb;

alter table public.transactions
  add column if not exists failed_at timestamptz;

alter table public.transactions
  add column if not exists cancelled_at timestamptz;

-- Derived peso amount for SQL filters / charts (source of truth remains centavos).
do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'transactions'
      and column_name = 'amount_php'
  ) then
    alter table public.transactions
      add column amount_php numeric(14, 2)
      generated always as (
        round(amount_php_centavos::numeric / 100, 2)
      ) stored;
  end if;
end $$;

create index if not exists transactions_plate_created_at_idx
  on public.transactions (plate_number, created_at desc);

create index if not exists transactions_status_created_at_idx
  on public.transactions (status, created_at desc);

create or replace function public.touch_transactions_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists transactions_touch_updated_at on public.transactions;
create trigger transactions_touch_updated_at
  before update on public.transactions
  for each row
  execute procedure public.touch_transactions_updated_at();

comment on table public.transactions is
  'ParqPay parking checkout transactions per vehicle (plate); PayMongo session lifecycle.';

comment on column public.transactions.plate_number is
  'Normalized plate (see app/lib/plate).';

comment on column public.transactions.amount_php_centavos is
  'Amount in Philippine centavos (1 PHP = 100).';

comment on column public.transactions.amount_php is
  'Stored generated column: PHP amount for dashboards.';

comment on column public.transactions.paymongo_checkout_session_id is
  'PayMongo checkout session id; unique key for confirm / reconciliation.';

comment on column public.transactions.status is
  'pending | succeeded | failed | cancelled';

comment on column public.transactions.status_note is
  'Optional failure/cancel reason or PayMongo detail for operators.';

comment on column public.transactions.metadata is
  'Structured context (codes, plate snapshot, flow markers).';

comment on column public.transactions.completed_at is
  'Set when payment succeeds (aligned with status succeeded).';

comment on column public.transactions.failed_at is
  'When status becomes failed (e.g. webhook or manual update).';

comment on column public.transactions.cancelled_at is
  'When payer abandons checkout or status cancelled.';
