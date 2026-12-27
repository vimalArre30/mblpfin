# Release checklist: new UI (prototype 05) and migration 012

Branch: `feat/new-ui` (from `staging` after PR #10, 22 Dec 2026)
Design: `05 - New UI Prototype.html` · checklist: `06 - New UI Build Checklist.md`

Same rule as 011: **database first, then the code.**

## What changed

- Every `/tracker` screen (Dashboard, Transactions, Wallets, a wallet, Analytics, Settings, and the new `/tracker/pro`) renders one client shell, `components/tracker/newui/TrackerApp.tsx`.
  - Inside it, `engine.js` is prototype 05: same screens, copy and charts. It switches screens without a page reload and keeps the address bar in step, so back and forward work.
- `data.ts` loads the signed-in user's data with the browser Supabase client (RLS), maps it for the engine, and sends every change through the existing API routes:
  - entries → `transactions`
  - transfers and internal moves → `transfer`
  - loans → `loans`, closing a loan → `close`
  - statement checks → `adjustments`
  - pot accounts and groups → `wallets/[id]`
  - accounts → `accounts`
  - recurring entries → `recurring`
  - name and username → `onboarding`
  - files → `export`
  - voice → `parse-voice`
- Delete waits 5 seconds before calling the delete, so Undo needs no server call. Undo after a create deletes the rows that were saved.
- **Migration 012:**
  - new `transactions.paid_via` (cash / upi / card / bank)
  - `spending_type` now also allows `one_off`
- `POST /api/tracker/transactions` accepts `paid_via`, `source` (voice) and `one_off`.
- The old screen components (`DashboardClient`, `WalletsClient`, `AddEntryModal` and so on) are no longer rendered. They're left in place until the new UI is on production, then removed.

## Not in this release

- **Invest and Redeem:** hidden. They need the redeem endpoint and Month 2's fund lots.
- **Investments retrofit (section 4):** not run. Spending still includes mutual fund SIPs, exactly as today.
- **Pro retention offer:** removed. Cancel and payment changes link to the existing `/pro` page.
- **Login and onboarding:** still the old design.
- **Android:** comes later, on the same APIs.

## 1. Staging database (Vimal)

- [ ] Check that 011 is on staging (it is, from 22 Dec).
- [ ] SQL editor on **staging**: run `supabase/migrations/012_new_ui.sql`. Expect "Success. No rows returned." It is additive and safe to run twice.
- [ ] Check: `select count(*) from transactions where paid_via is not null or spending_type = 'one_off';` → 0.

## 2. Staging app

- [ ] Open a PR `feat/new-ui` → **staging** (check the base says `staging`, not `main`).
- [ ] Wait for the Vercel preview check to go green, then merge.
- [ ] Open the **mblpfin-staging** site, not the old gpa3 link.

### Test on staging

Reconcile first (06 section 6: totals match the old app to the paisa)
- [ ] Dashboard Spent, Earned and Net for December match the figures you wrote down before (income ₹1,20,200.01, expense ₹1,01,847.00 on the old screen were all-time; check Year view too).
- [ ] Every pot's balance matches the old Wallets page.

Screens, desktop and phone (or a 390px-wide window)
- [ ] **Dashboard:** greeting, four cards, Pace this month, Coming up (your recurring entries in the next 14 days), What changed, recent entries.
- [ ] **Transactions:**
  - search, the four filters, and the day strip (tap a day)
  - Group by Category, Wallet and Repeat spends
  - Recurring tab: pause one entry, resume it, add one
- [ ] **Wallets:**
  - Pots grouped with account chips
  - Accounts tab: add an account, Edit it, Check against statement
  - Owed tab: lists flip side as the balance crosses zero
- [ ] **A pot:**
  - the four flow tiles (tap one to isolate it)
  - the balance bridge adds up to the balance
  - rings, balance line, calendar
- [ ] **A person:** Lend, Got back, Borrow, Repay; Check against statement; Close…
- [ ] **Analytics:**
  - one-offs switch, 6-month bars by wallet
  - top categories drill sheet
  - money flow: tap a source, a wallet and a group
  - habits, weekday pattern
- [ ] **Add entry:**
  - Expense, Income, Transfer (same pot plus a different account = internal move), Loans
  - Paid via chips, one-off spending type
  - voice box (Chrome or Safari)
- [ ] **Entry detail:** Edit; Delete then Undo within 5 seconds (nothing deleted); Delete again (gone after 5 seconds).
- [ ] **Settings:** save profile, all three exports download, add a category, add a label, WhatsApp card, sign out.
- [ ] **Browser back and forward** move between screens.
- [ ] **Console:** no errors.

## 3. Production (after staging is signed off, and after 011 is on production)

- [ ] Backup, or confirm a fresh daily backup exists.
- [ ] Run 012 on production.
- [ ] PR `staging` → `main`, merge, check production.

## Rollback

- Code: revert the merge (or redeploy the previous Vercel build). The old screens come back as they were.
- Database: `012_new_ui_rollback.sql` (turns one-offs back into no spending type and drops `paid_via`). Roll the code back first.

## For Shashank

`engine.js` was generated from the prototype's script and is plain JavaScript (string templates, one global click handler). Edit it directly from now on.
- Screens live in `V.<name>`.
- Later modules wrap earlier functions (for example `var _walsQ=V.wallets; V.wallets=function(){…}`), so search for every definition before changing one.
- Data shape and server calls are all in `data.ts`.
