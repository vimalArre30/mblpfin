-- 012 · New UI (06 - New UI Build Checklist, sections 2-3)
--
--   1. transactions.paid_via : how the money moved (cash / upi / card / bank).
--      Shown on every entry, filtered in Transactions, "How you paid" in
--      Analytics, and it picks the pot's UPI or cash account by default.
--   2. spending_type gains 'one_off' (the one-off flag, entry level).
--      Need / want stay as they are.
--
-- Additive only. Safe to run twice. No totals change: neither column is read
-- by the totals functions from 008 / 011.
-- Rollback: 012_new_ui_rollback.sql

begin;

alter table public.transactions
  add column if not exists paid_via text;

do $$
declare c record;
begin
  -- paid_via: allowed values
  if not exists (select 1 from pg_constraint where conname = 'transactions_paid_via_check') then
    alter table public.transactions
      add constraint transactions_paid_via_check
      check (paid_via is null or paid_via in ('cash', 'upi', 'card', 'bank'));
  end if;

  -- spending_type: drop whatever check exists today (it was added outside the
  -- migrations), then allow need / want / one_off.
  for c in
    select conname from pg_constraint
    where conrelid = 'public.transactions'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%spending_type%'
  loop
    execute format('alter table public.transactions drop constraint %I', c.conname);
  end loop;
  alter table public.transactions
    add constraint transactions_spending_type_check
    check (spending_type is null or spending_type in ('need', 'want', 'one_off'));
end $$;

commit;

notify pgrst, 'reload schema';
