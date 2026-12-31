# Rupee Ledger — Product Roadmap

A local-first personal expense splitter & monthly budget web app. Each day, one meaningful feature, bug fix, or test improvement is implemented, verified with `npm test`, and committed to `main`.

## Completed
- [x] **Day 1 — Core Expense Ledger (v0.1.0)**: Add/delete expenses, equal split calculation, summary metrics, responsive ledger table, automatic light/dark mode, `localStorage` persistence, and initial unit tests.
- [x] **Day 2 — Simplified Debt Settlement (v0.2.0)**: Added `settleDebts(balances)` greedy algorithm in `src/ledger.js`, "Who Owes Whom" UI card, unit tests for circular debts and rounding remainders, plus GitHub Actions CI (`test.yml`).

## Upcoming Milestones (Pick the Next Unchecked Item)
- [ ] **Day 3 — Search & Category Filtering**: Add search input (matches description/payer), category filter chips/dropdown, and empty-filter state without mutating stored expenses.
- [ ] **Day 4 — Monthly Budget Caps & Alerts**: Let users set monthly budget limits per category and overall, persist them in `localStorage`, and show accessible progress bars with warning states at 80% and 100%.
- [ ] **Day 5 — Safe CSV Export**: Add one-click CSV export of filtered or all expenses with RFC 4180 quoting and spreadsheet formula-injection protection, plus unit tests.
- [ ] **Day 6 — CSV Import with Preview**: Add a CSV parser with validation and duplicate detection in `src/ledger.js` and an import dialog showing valid/skipped row counts before applying.
- [ ] **Day 7 — Edit Existing Expenses**: Allow editing any recorded expense inline or in a native `<dialog>` modal, reusing validation logic and updating summaries immediately.
- [ ] **Day 8 — Recurring Bills Tracker**: Add support for monthly recurring bills (rent, Wi-Fi, subscriptions) with due dates, paid/unpaid toggles, and one-click "Log to Ledger".
- [ ] **Day 9 — Custom & Percentage Splits**: Support equal, exact-amount, and percentage splits when logging shared expenses, with clear validation ensuring shares sum to the total.
- [ ] **Day 10 — Spending Breakdown Chart**: Add a lightweight, zero-dependency SVG bar/donut breakdown by category with keyboard-accessible labels and tooltips.
- [ ] **Day 11 — JSON Backup & Restore**: Add full workspace export/import (expenses, budgets, recurring bills) with schema versioning and safe merge/replace choice.
- [ ] **Day 12 — Multi-Month Navigation**: Add month switcher (`<` / `>`) to inspect historical spending trends and month-over-month deltas.
- [ ] **Day 13 — Accessibility & Keyboard Polish**: Audit focus order, ARIA live announcements for add/delete actions, Escape handling, and keyboard shortcuts (`n` for new expense, `/` for search).
- [ ] **Day 14 — Offline PWA Support**: Add `manifest.webmanifest` and a simple service worker caching static assets so Rupee Ledger works completely offline.

*Once all milestones above are completed, append new practical user-focused milestones (e.g., UPI payment link generator for settlements, receipt notes, multi-currency travel mode, printable monthly report, automated GitHub Actions CI workflow).*
