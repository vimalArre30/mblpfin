# QA audit: new UI on staging against prototype 05

**Date:** 22 Dec 2026, 22:20 IST
**Build:** staging `f3f7aca` (PR #11)
**Site:** mblpfin-staging (signed in as Vimal)
**Widths:** 1280px and 390px
**Reference:** `05 - New UI Prototype.html`
**Method:** every screen, tab and button opened; console and page errors read after each step. No entries were saved.

Status: ✅ fixed on `fix/new-ui-qa` · 🔁 retest on staging after deploy

## A. Blocker

1. ✅ **Add entry does nothing.** This affects the top button, the mic button, the pot page, Lend / Repay, Edit and Duplicate.
   - Error: `TypeError: Cannot read properties of undefined (reading 'e')`.
   - Cause: an expense with no category ("Uncategorised", e.g. Temple Donation). The recent-category pills looked up its icon, the script stopped, and no sheet opened.
   - Fix: pills skip categories without a match, and every icon lookup has a fallback.
   - 🔁 Because of this, the whole entry form went untested on staging: all six types, voice, Paid via, edit, delete and Undo. Retest after deploy.

## B. Look and layout against the prototype

2. ✅ **Headings in a serif.** Titles and card headings use the marketing site's Playfair; the prototype uses Bricolage Grotesque.
3. ✅ **Profile circle empty.** It should show your initial.
4. ✅ **Wallets: the Pots / Accounts / Owed switch jumps sideways** between tabs (569 → 649 → 563px), because it sat in the header next to a button whose label changes. It now has its own row under the title, in the same place on all three tabs.
5. ✅ **Pot page subtitle starts with a stray "·"** when the pot has no description.
6. ✅ **Pro page: "Cancel subscription" is white text on a white button.** Link buttons now take the ink colour.
7. ✅ **Phone, Settings:** you can't see which section is open, and the section strip cuts off "Account" and "Plan". The open section is now highlighted and scrolled into view.
8. ✅ **Uncategorised entries show the transfer arrow ↔.** Categories with no icon showed "•". Each group now has a default icon (Food 🍽️, Transport 🚗, Home 🏠 …).

## C. Data and logic

9. ✅ **Pots without a group sit under "Other pots"**, and Dashboard "Everyday money" shows ₹0 ("Set pot groups in Wallets"). Following the wallet-group backfill rule (06 §4), a pot with no group now counts as Everyday until you pick one in Edit wallet.
10. ✅ **Categories listed twice** (Transport, Freelance, Shopping, Salary, Investment Returns …). Each name appeared once as a global default and once as your own copy. Now one per name, preferring your own.
11. ✅ **"Ram Loan Wallet" shows as a pot (₹0.01).** It was made before people and loans existed. Edit wallet now has "This is a person or a loan, not a pot", which moves it to Owed. Its old transfers then read as lending and repaying.
12. ✅ **Recurring tab: blank** (just a line) when there are no recurring entries. There's now an empty state that explains what to add.
13. ✅ **Analytics, Need vs want:** a full red ring saying "0% needs" when nothing is marked. There's now an empty state.
14. ✅ **Analytics, How you paid:** every row ₹0, because older entries don't record it. It now says so; new entries record it.
15. ✅ **Analytics, Money flow** with no income in the month:
    - The left column was empty with no explanation, and the pot read "Salary · in 0 · out 425", which looks like salary income.
    - Now pots read "pot · got ₹X, spent ₹Y", and an empty left column says no income was logged.
16. ✅ **Analytics, Habits:** the "Each dot is a month, July to December" line showed even with no habits. Now hidden.
17. ✅ **Analytics, Weekday pattern:** declared "Saturdays cost you most: about ₹9 a day" from three entries. It now waits for 20 everyday spends and says how many you have.

## D. Checked and working (desktop and phone)

- Navigation, period bar (Month / Year, previous / next)
- Dashboard cards, Pace, Coming up, What changed, recent ledger, Where it went
- Transactions search, filters, day strip, summary bar, Group by
- Wallets: Pots cards with sparklines, Accounts empty state, Owed lists
- Pot page: flow tiles with hover and isolate, balance bridge (adds up to the balance), rings, balance line, calendar, all-time totals
- Analytics: 6-month bars by wallet, Top categories, By wallet
- Settings: Profile, Export, Categories, Plan, Account; WhatsApp card
- Pro page content
- Bottom nav and mic button on phone
- No console errors other than #1

## E. Known, not in this release

- Invest and Redeem: wait for the redeem endpoint and fund lots
- Investments retrofit
- The Pro retention offer
- Login and onboarding still have the old look
- Staging has only three December entries, so most charts are thin. Retest the reconcile step (06 §6) against a copy of real data before production.
