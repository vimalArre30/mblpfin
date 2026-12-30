-- Undo 013. Run only after the code that reads or writes holding is rolled back.
-- Fund names on opening lines are lost; the amounts and pots stay.

begin;

alter table public.transactions drop constraint if exists transactions_holding_check;
alter table public.transactions drop column if exists holding;

commit;
