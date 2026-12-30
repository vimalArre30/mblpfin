-- 013 · Fresh start: fund holdings on opening lines
--
--   transactions.holding : the fund or stock an opening line is for, e.g.
--   "SBI Gold Fund". Only set on an account's opening lines
--   (entry_type 'adjustment', is_opening_balance = true). A fund can repeat,
--   once per pot (SBI Gold: Farm 5L, Mortgage 3L). Amounts are at cost.
--
-- Additive only. Safe to run twice. No totals change: the totals functions
-- from 008 / 011 don't read it.
-- Run BEFORE merging the code: the app reads this column when it loads.
-- Rollback: 013_holdings_rollback.sql

begin;

alter table public.transactions
  add column if not exists holding text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'transactions_holding_check') then
    alter table public.transactions
      add constraint transactions_holding_check
      check (holding is null or (length(btrim(holding)) between 1 and 80));
  end if;
end $$;

commit;
