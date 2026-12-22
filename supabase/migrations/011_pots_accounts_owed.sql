-- ============================================================
-- Migration 011: pots, accounts and what's owed
-- Spec: "08 - Wallets and accounts - how it works" (67 items) and section 6b of
-- "06 - New UI Build Checklist". Item numbers from 08 are in brackets.
--
-- ADDITIVE ONLY. No existing row is changed, so every wallet balance, total
-- and export is identical before and after this migration (59). Run
-- 011_pots_accounts_owed_dryrun.sql before and after to prove it.
-- Rollback: 011_pots_accounts_owed_rollback.sql.
-- Apply to STAGING first.
--
-- Model
--   * wallets.kind = 'pot'     : money waiting for a job (Everyday, Farm, ...)
--     wallets.kind = 'person'  : a person, a loan or a chit. One signed balance:
--                                + they owe you, - you owe them (1-6, 31, 49)
--   * accounts                 : where money actually sits (bank, cash, broker) (2, 7, 48)
--   * transactions.account_id  : the account the money moved in; a transfer
--                                leg carries its own account (12-14, 51)
--   * transfers between two accounts of the SAME pot are internal moves:
--                                is_internal = true, both legs on that wallet (15-17)
--   * loan_action on transfer legs between a pot and a person (18-26)
--   * entry_type 'adjustment'  : signed amount, changes balances only (40-42)
--   * is_closing               : the one income/expense entry made by Close (65-67)
-- ============================================================


-- ── 1. ACCOUNTS ──────────────────────────────────────────────
create table if not exists public.accounts (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users on delete cascade,
  name        text        not null check (length(trim(name)) between 1 and 60),
  kind        text        not null default 'bank' check (kind in ('bank', 'cash', 'broker')),
  note        text,
  sort        smallint    not null default 0,
  archived_at timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists accounts_user_idx on public.accounts (user_id);

alter table public.accounts enable row level security;

drop policy if exists "accounts: users manage own rows" on public.accounts;
create policy "accounts: users manage own rows"
  on public.accounts for all
  using  (user_id = auth.uid())
  with check (user_id = auth.uid());


-- ── 2. WALLETS: kind, group, accounts, amount-not-set ────────
alter table public.wallets
  add column if not exists kind            text not null default 'pot',
  add column if not exists wallet_group    text,
  add column if not exists main_account_id uuid references public.accounts(id) on delete set null,
  add column if not exists upi_account_id  uuid references public.accounts(id) on delete set null,
  add column if not exists cash_account_id uuid references public.accounts(id) on delete set null,
  add column if not exists amount_unset    boolean not null default false;

do $$ begin
  alter table public.wallets add constraint wallets_kind_check check (kind in ('pot', 'person'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.wallets add constraint wallets_group_check
    check (wallet_group is null or wallet_group in ('everyday', 'set_aside', 'projects', 'investments', 'business'));
exception when duplicate_object then null; end $$;


-- ── 3. TRANSACTIONS: account, internal move, loan action, closing, investments ──
alter table public.transactions
  add column if not exists account_id           uuid references public.accounts(id) on delete set null,
  add column if not exists is_internal          boolean not null default false,
  add column if not exists loan_action          text,
  add column if not exists is_closing           boolean not null default false,
  add column if not exists invest_for_wallet_id uuid references public.wallets(id) on delete set null,
  add column if not exists invest_type          text;

do $$ begin
  alter table public.transactions add constraint transactions_loan_action_check
    check (loan_action is null or loan_action in ('lend', 'got_back', 'borrow', 'repay'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.transactions add constraint transactions_invest_type_check
    check (invest_type is null or invest_type in ('liquid_fund', 'debt_fund', 'equity_fund', 'stocks', 'gold'));
exception when duplicate_object then null; end $$;

-- entry_type gains 'adjustment'. The live check constraint may carry any name
-- (it was created inline), so drop every CHECK on transactions that mentions
-- entry_type, then add one named constraint.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.transactions'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%entry_type%'
  loop
    execute format('alter table public.transactions drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.transactions add constraint transactions_entry_type_check
  check (entry_type in ('income', 'expense', 'transfer', 'adjustment'));

create index if not exists transactions_account_idx on public.transactions (account_id);
create index if not exists transactions_user_account_idx on public.transactions (user_id, account_id);


-- ── 4. TOTALS: adjustments count in balances only; internal moves never count ──
-- Same signatures and columns as 008 plus one new column, so existing callers
-- keep working. Income and expense never include adjustments, transfers,
-- internal moves or loan actions (35, 24).

drop function if exists public.totals_for_period(date, date, uuid, boolean);
create function public.totals_for_period(
  p_from date default null,
  p_to date default null,
  p_wallet_id uuid default null,
  p_exclude_opening boolean default false
) returns table (
  income        numeric,
  expense       numeric,
  transfers_in  numeric,   -- credit legs, internal moves excluded
  transfers_out numeric,   -- debit legs as a positive number, internal moves excluded
  transfers     numeric,   -- signed net of transfer legs (internal moves net to zero anyway)
  expense_count bigint,
  entries       bigint,
  adjustments   numeric    -- signed sum of balance adjustments in scope
)
language sql
security invoker
stable
set search_path = public
as $$
  with t as (
    select
      amount,
      coalesce(is_internal, false) as internal,
      coalesce(entry_type, case when type = 'credit' then 'income' else 'expense' end) as et
    from public.transactions
    where user_id = auth.uid()
      and (p_from is null or date >= p_from)
      and (p_to   is null or date <= p_to)
      and (p_wallet_id is null or wallet_id = p_wallet_id)
      and (not p_exclude_opening or not coalesce(is_opening_balance, false))
  )
  select
    coalesce(sum(abs(amount)) filter (where et = 'income'),  0),
    coalesce(sum(abs(amount)) filter (where et = 'expense'), 0),
    coalesce(sum(amount)      filter (where et = 'transfer' and amount > 0 and not internal), 0),
    coalesce(-sum(amount)     filter (where et = 'transfer' and amount < 0 and not internal), 0),
    coalesce(sum(amount)      filter (where et = 'transfer'), 0),
    count(*) filter (where et = 'expense'),
    count(*),
    coalesce(sum(amount)      filter (where et = 'adjustment'), 0)
  from t;
$$;

drop function if exists public.wallet_balances();
create function public.wallet_balances()
returns table (
  wallet_id     uuid,
  income        numeric,
  expense       numeric,
  transfers_in  numeric,
  transfers_out numeric,
  balance       numeric,
  entries       bigint,
  adjustments   numeric
)
language sql
security invoker
stable
set search_path = public
as $$
  with t as (
    select
      wallet_id,
      amount,
      coalesce(is_internal, false) as internal,
      coalesce(entry_type, case when type = 'credit' then 'income' else 'expense' end) as et
    from public.transactions
    where user_id = auth.uid()
  )
  select
    w.id,
    coalesce(sum(abs(t.amount)) filter (where t.et = 'income'),  0),
    coalesce(sum(abs(t.amount)) filter (where t.et = 'expense'), 0),
    coalesce(sum(t.amount)      filter (where t.et = 'transfer' and t.amount > 0 and not t.internal), 0),
    coalesce(-sum(t.amount)     filter (where t.et = 'transfer' and t.amount < 0 and not t.internal), 0),
      coalesce(sum(abs(t.amount)) filter (where t.et = 'income'),  0)
    - coalesce(sum(abs(t.amount)) filter (where t.et = 'expense'), 0)
    + coalesce(sum(t.amount)      filter (where t.et in ('transfer', 'adjustment')), 0),
    count(t.amount),
    coalesce(sum(t.amount)      filter (where t.et = 'adjustment'), 0)
  from public.wallets w
  left join t on t.wallet_id = w.id
  where w.user_id = auth.uid()
  group by w.id;
$$;


-- ── 5. ACCOUNT BALANCES: one row per (account, wallet) ───────
-- account_id null = entries not yet placed in an account. Each row's balance
-- uses the same signs as wallet_balances, so for any wallet the rows add up to
-- its wallet balance, to the paisa (50, 54, 60).
create or replace function public.account_wallet_balances(p_to date default null)
returns table (
  account_id uuid,
  wallet_id  uuid,
  balance    numeric,
  entries    bigint
)
language sql
security invoker
stable
set search_path = public
as $$
  select
    t.account_id,
    t.wallet_id,
      coalesce(sum(abs(t.amount)) filter (where et = 'income'),  0)
    - coalesce(sum(abs(t.amount)) filter (where et = 'expense'), 0)
    + coalesce(sum(t.amount)      filter (where et in ('transfer', 'adjustment')), 0),
    count(*)
  from (
    select account_id, wallet_id, amount,
           coalesce(entry_type, case when type = 'credit' then 'income' else 'expense' end) as et
    from public.transactions
    where user_id = auth.uid()
      and wallet_id is not null
      and (p_to is null or date <= p_to)
  ) t
  group by t.account_id, t.wallet_id;
$$;


-- ── 6. Permissions ───────────────────────────────────────────
revoke all on function public.totals_for_period(date, date, uuid, boolean) from public, anon;
revoke all on function public.wallet_balances()                            from public, anon;
revoke all on function public.account_wallet_balances(date)                from public, anon;
grant execute on function public.totals_for_period(date, date, uuid, boolean) to authenticated, service_role;
grant execute on function public.wallet_balances()                            to authenticated, service_role;
grant execute on function public.account_wallet_balances(date)                to authenticated, service_role;

notify pgrst, 'reload schema';
