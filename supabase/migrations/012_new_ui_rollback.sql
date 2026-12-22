-- Undo 012. Run only after the code that writes paid_via / one_off is rolled back.
-- One-off entries go back to no spending type (need / want are kept).

begin;

update public.transactions set spending_type = null where spending_type = 'one_off';

alter table public.transactions drop constraint if exists transactions_spending_type_check;
alter table public.transactions
  add constraint transactions_spending_type_check
  check (spending_type is null or spending_type in ('need', 'want'));

alter table public.transactions drop constraint if exists transactions_paid_via_check;
alter table public.transactions drop column if exists paid_via;

commit;

notify pgrst, 'reload schema';
