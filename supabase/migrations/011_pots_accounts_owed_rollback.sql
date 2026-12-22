-- ============================================================
-- 011 rollback. Restores the 008 functions and removes what 011 added.
--
-- WARNING: this deletes data entered with the new features: accounts,
-- balance adjustments, account links on entries, loan actions, closing flags
-- and person wallets' kind. Export first. Adjustment rows are deleted
-- because 008's check constraint does not allow them.
-- ============================================================

begin;

-- functions back to 008
drop function if exists public.account_wallet_balances(date);
drop function if exists public.totals_for_period(date, date, uuid, boolean);
drop function if exists public.wallet_balances();

create function public.totals_for_period(
  p_from date default null, p_to date default null, p_wallet_id uuid default null, p_exclude_opening boolean default false
) returns table (income numeric, expense numeric, transfers_in numeric, transfers_out numeric, transfers numeric, expense_count bigint, entries bigint)
language sql security invoker stable set search_path = public as $$
  with t as (
    select amount, coalesce(entry_type, case when type = 'credit' then 'income' else 'expense' end) as et
    from public.transactions
    where user_id = auth.uid()
      and (p_from is null or date >= p_from) and (p_to is null or date <= p_to)
      and (p_wallet_id is null or wallet_id = p_wallet_id)
      and (not p_exclude_opening or not coalesce(is_opening_balance, false))
  )
  select coalesce(sum(abs(amount)) filter (where et = 'income'), 0),
         coalesce(sum(abs(amount)) filter (where et = 'expense'), 0),
         coalesce(sum(amount) filter (where et = 'transfer' and amount > 0), 0),
         coalesce(-sum(amount) filter (where et = 'transfer' and amount < 0), 0),
         coalesce(sum(amount) filter (where et = 'transfer'), 0),
         count(*) filter (where et = 'expense'), count(*)
  from t;
$$;

create function public.wallet_balances()
returns table (wallet_id uuid, income numeric, expense numeric, transfers_in numeric, transfers_out numeric, balance numeric, entries bigint)
language sql security invoker stable set search_path = public as $$
  with t as (
    select wallet_id, amount, coalesce(entry_type, case when type = 'credit' then 'income' else 'expense' end) as et
    from public.transactions where user_id = auth.uid()
  )
  select w.id,
         coalesce(sum(abs(t.amount)) filter (where t.et = 'income'), 0),
         coalesce(sum(abs(t.amount)) filter (where t.et = 'expense'), 0),
         coalesce(sum(t.amount) filter (where t.et = 'transfer' and t.amount > 0), 0),
         coalesce(-sum(t.amount) filter (where t.et = 'transfer' and t.amount < 0), 0),
         coalesce(sum(abs(t.amount)) filter (where t.et = 'income'), 0)
         - coalesce(sum(abs(t.amount)) filter (where t.et = 'expense'), 0)
         + coalesce(sum(t.amount) filter (where t.et = 'transfer'), 0),
         count(t.amount)
  from public.wallets w left join t on t.wallet_id = w.id
  where w.user_id = auth.uid() group by w.id;
$$;

revoke all on function public.totals_for_period(date, date, uuid, boolean) from public, anon;
revoke all on function public.wallet_balances() from public, anon;
grant execute on function public.totals_for_period(date, date, uuid, boolean) to authenticated, service_role;
grant execute on function public.wallet_balances() to authenticated, service_role;

-- data that only 011 understands
delete from public.transactions where entry_type = 'adjustment';

alter table public.transactions drop constraint if exists transactions_entry_type_check;
alter table public.transactions add constraint transactions_entry_type_check
  check (entry_type in ('income', 'expense', 'transfer'));

alter table public.transactions drop constraint if exists transactions_loan_action_check;
alter table public.transactions drop constraint if exists transactions_invest_type_check;
drop index if exists public.transactions_account_idx;
drop index if exists public.transactions_user_account_idx;
alter table public.transactions
  drop column if exists account_id,
  drop column if exists is_internal,
  drop column if exists loan_action,
  drop column if exists is_closing,
  drop column if exists invest_for_wallet_id,
  drop column if exists invest_type;

alter table public.wallets drop constraint if exists wallets_kind_check;
alter table public.wallets drop constraint if exists wallets_group_check;
alter table public.wallets
  drop column if exists kind,
  drop column if exists wallet_group,
  drop column if exists main_account_id,
  drop column if exists upi_account_id,
  drop column if exists cash_account_id,
  drop column if exists amount_unset;

drop table if exists public.accounts;

commit;

notify pgrst, 'reload schema';
