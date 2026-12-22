-- ============================================================
-- 011 dry run: run in the Supabase SQL editor BEFORE and AFTER applying 011.
-- Both runs must print the same numbers. 011 is additive, so nothing changes;
-- this proves it. Read-only: it only selects.
-- ============================================================

-- 1. Per-user totals across every transaction (independent of the functions)
select
  user_id,
  count(*)                                                        as rows,
  sum(abs(amount)) filter (where entry_type = 'income')          as income,
  sum(abs(amount)) filter (where entry_type = 'expense')         as expense,
  sum(amount)      filter (where entry_type = 'transfer')        as transfers_net,
  sum(abs(amount)) filter (where entry_type = 'income')
    - sum(abs(amount)) filter (where entry_type = 'expense')
    + coalesce(sum(amount) filter (where entry_type = 'transfer'), 0) as balance_all_wallets
from public.transactions
group by user_id
order by user_id;

-- 2. Per-wallet balance (same formula as wallet_balances)
select
  w.user_id, w.id as wallet_id, w.name,
  coalesce(sum(abs(t.amount)) filter (where t.entry_type = 'income'), 0)
  - coalesce(sum(abs(t.amount)) filter (where t.entry_type = 'expense'), 0)
  + coalesce(sum(t.amount) filter (where t.entry_type = 'transfer'), 0) as balance,
  count(t.id) as rows
from public.wallets w
left join public.transactions t on t.wallet_id = w.id
group by w.user_id, w.id, w.name
order by w.user_id, w.name;

-- 3. AFTER only: the new columns hold their defaults on every existing row
-- (expect: accounts 0 rows, every count below = 0)
-- select count(*) from public.accounts;
-- select count(*) from public.transactions where account_id is not null or is_internal or loan_action is not null or is_closing or entry_type = 'adjustment';
-- select count(*) from public.wallets where kind <> 'pot' or main_account_id is not null or amount_unset;
