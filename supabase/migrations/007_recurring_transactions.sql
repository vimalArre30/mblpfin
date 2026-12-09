-- ============================================================
-- Migration 007: Recurring Transactions
--
-- Adds:
--   recurring_transactions        — template table (one row per recurring rule)
--   recurring_transaction_labels  — join table for labels on templates
--   transactions.recurring_id     — FK back to the template that spawned a tx
-- ============================================================


-- ── 1. RECURRING_TRANSACTIONS ────────────────────────────────

create table if not exists recurring_transactions (
  id             uuid           primary key default gen_random_uuid(),
  user_id        uuid           not null references auth.users on delete cascade,
  wallet_id      uuid           references wallets(id) on delete set null,
  category_id    uuid           references categories(id) on delete set null,
  amount         numeric(12, 2) not null check (amount > 0),
  entry_type     text           not null default 'expense'
                                  check (entry_type in ('income', 'expense')),
  description    text           not null default '',
  note           text,
  -- day of month this recurs on (1–28, capped to avoid Feb edge cases)
  day_of_month   integer        not null check (day_of_month between 1 and 28),
  -- stored as first-of-month dates e.g. 2026-07-01
  start_month    date           not null,
  end_month      date,          -- null = indefinite
  is_active      boolean        not null default true,
  created_at     timestamptz    not null default now(),
  updated_at     timestamptz    not null default now()
);

alter table recurring_transactions enable row level security;

create policy "recurring_transactions: users manage own rows"
  on recurring_transactions for all
  using  (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Index for the cron job — finds all templates due today efficiently
create index if not exists idx_recurring_transactions_cron
  on recurring_transactions (day_of_month, is_active)
  where is_active = true;


-- ── 2. RECURRING_TRANSACTION_LABELS ──────────────────────────

create table if not exists recurring_transaction_labels (
  id             uuid primary key default gen_random_uuid(),
  recurring_id   uuid not null references recurring_transactions(id) on delete cascade,
  label_id       uuid not null references labels(id) on delete cascade,
  unique(recurring_id, label_id)
);

alter table recurring_transaction_labels enable row level security;

create policy "recurring_transaction_labels: users manage own rows"
  on recurring_transaction_labels for all
  using (
    exists (
      select 1 from recurring_transactions rt
      where rt.id = recurring_id
        and rt.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from recurring_transactions rt
      where rt.id = recurring_id
        and rt.user_id = auth.uid()
    )
  );


-- ── 3. ADD recurring_id TO TRANSACTIONS ──────────────────────

alter table transactions
  add column if not exists recurring_id uuid
    references recurring_transactions(id) on delete set null;

-- Index so we can quickly check "was this template already run this month?"
create index if not exists idx_transactions_recurring_id
  on transactions (recurring_id, date)
  where recurring_id is not null;
