# Release checklist: pots, accounts and what's owed (migration 011)

Branch: `feat/pots-accounts-owed` (from `staging` at 550f36b, 22 Dec 2026)
Spec: `08 - Wallets and accounts - how it works.pdf` (67 items), section 6b of `06 - New UI Build Checklist.md`.
Owner of each step in brackets. Tick as you go.

Order matters: **the database goes first, then the code**. The new code selects new columns, so deploying it before migration 011 breaks the Wallets, Dashboard and Analytics pages.

---

## 0. Before anything (Shashank)

- [ ] Read the pull request and this file. Questions go on the PR.
- [ ] Confirm the migration number is free: the repo has 000–008 and 010. If a 009 exists anywhere (another branch or applied only on a database), rename this file 012 and update the references here.
- [ ] Confirm the live check constraint on `transactions.entry_type` (Supabase → Table editor → transactions → constraints). 011 drops every CHECK that mentions `entry_type` and adds one named `transactions_entry_type_check`. If anything else is in that constraint, stop and tell Vimal.
- [ ] Take a backup of **staging** and of **production**: Supabase → Database → Backups, or `pg_dump` of the `public` schema.

## 1. Staging database (Shashank)

- [ ] SQL editor on **staging**: run `supabase/migrations/011_pots_accounts_owed_dryrun.sql`. Save the output (`before`).
- [ ] Run `supabase/migrations/011_pots_accounts_owed.sql`. It is additive and safe to run twice.
- [ ] Run the dry run again (`after`). Queries 1 and 2 must be identical to `before`, number for number.
- [ ] Uncomment and run block 3 of the dry run: `accounts` 0 rows; every count 0.
- [ ] Check the functions answer: `select * from wallet_balances();` and `select * from account_wallet_balances();` as a test user (or through the app in step 2).

## 2. Staging app (Shashank)

- [ ] Open a PR `feat/pots-accounts-owed` → `staging`. Vercel builds a preview.
- [ ] Vercel environment variables: **none new**. The feature uses the existing Supabase keys.
- [ ] Merge to `staging` once the preview is green; Vercel deploys staging.

### Test on staging (Vimal and Shashank, with a copy of a real account if possible)

Accounts and statement check
- [ ] Wallets → Accounts → New account: add HDFC Salary (bank), HDFC GPay (bank), ICICI Wealth (bank), Cash (cash), Kite (broker).
- [ ] On each pot, 🏦 → set main, UPI and cash accounts; tick "place older entries". The pot's balance must not change; its chips now show the account.
- [ ] Accounts tab: each account's total equals the sum of the pot lines inside it.
- [ ] Check against statement on HDFC Salary with a figure ₹35,000 above the app: the sheet shows +₹35,000; saving adds one "Balance adjustment" and the account then matches.
- [ ] Dashboard and Analytics income/spending are unchanged by that adjustment (35, 63).
- [ ] Type the same figure again: "matches, nothing to adjust", no entry created.

Entries and internal moves
- [ ] Add an expense: the Account field defaults to the pot's main account; change it and save; the feed shows it on that account.
- [ ] Transfer Everyday → Everyday, HDFC Salary → Cash: allowed, button reads "Move", feed shows "Internal move". Everyday's balance is unchanged; the two account totals move (61).
- [ ] Same pot and same account: refused with "Pick a different wallet or account to move money to."

Owed: lend, borrow, repay
- [ ] Add entry → Lend / borrow → Lend ₹40,000 to "Someone new" = Niyati, from Farm. Owed tab: Niyati under Owed to you, ₹40,000. Farm down ₹40,000. Spending unchanged.
- [ ] Got back ₹15,000 from Niyati → owes you ₹25,000.
- [ ] Borrow ₹40,000 from Niyati → she moves to You owe, ₹15,000 (62).
- [ ] Typing a name already on the list is refused ("already on the list").
- [ ] A loan created with "amount not set" (set `amount_unset = true` on a person wallet in the table editor) shows "Add from statement"; Check against statement with ₹41,00,000 sets it.
- [ ] Person page (tap a name): net at the top, Lend / Got back / Borrow / Repay, Check against statement when you owe, Close.

Close
- [ ] Create "Test chit": five Lends of ₹23,500, Got back ₹4,60,000, fourteen Repays of ₹24,000 → you owe ₹6,500. Close → "Chit gain" ₹6,500 as income; the chit is Settled at exactly ₹0; the entry is tagged Closed (65-67).

Exports and other screens
- [ ] CSV, PDF and Excel export with an adjustment in range: the adjustment appears with the transfers, not as income or expense; every Excel closing balance still equals the app.
- [ ] Wallet detail page of a pot: totals unchanged; feed shows account labels and the new tags.
- [ ] WhatsApp capture still saves an entry (it now lands on the wallet's main account).
- [ ] Recurring entries still post (cron).
- [ ] Phone width (360px) for every new sheet.

## 3. Production (Shashank, after Vimal signs off staging)

- [ ] Backup production (step 0).
- [ ] Production SQL editor: dry run (`before`), 011, dry run (`after`) — identical.
- [ ] PR `staging` → `main`; merge; Vercel deploys production.
- [ ] Smoke test on production with Vimal's account: Wallets loads all three tabs; add one account; check one statement; nothing else changes.
- [ ] Watch Vercel logs for `[accounts`, `[adjustments`, `[loans`, `[wallets PATCH]` errors for a day.

## 4. Rollback

- Code only: revert the merge commit on `main` (or redeploy the previous Vercel deployment). The new columns are harmless to the old code.
- Database: `supabase/migrations/011_pots_accounts_owed_rollback.sql`. **It deletes** accounts, adjustments and the new flags. Export first. Roll the code back before the database, never the other way.

## 5. Known gaps (follow-ups, not in this branch)

- Android app: uses the same API; screens to follow (web first, as agreed).
- Investments "Whose money is this?" and "Type" (08 items 43-47) and units per pot: columns are in 011 (`invest_for_wallet_id`, `invest_type`); the Invest / Redeem screens come with the new UI work.
- Exports label adjustments as "Transfer". A separate "Balance adjustment" column in the Excel workbook needs a layout change.
- Dashboard and Analytics wallet pickers list people and loans alongside pots. They only show their own (non-spending) movements, but a filter to hide them is worth adding.
- Editing a loan entry is not offered: delete it and log it again (same as adjustments).
