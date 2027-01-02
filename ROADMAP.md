# Rupee Ledger — Product Roadmap

A local-first personal expense splitter & monthly budget web app.

## Completed (v1.0.0)
- [x] **Core Expense Ledger (v0.1.0)**: Add/delete expenses, equal split calculation, summary metrics, responsive ledger table, automatic light/dark mode, `localStorage` persistence, and unit tests.
- [x] **Simplified Debt Settlement (v0.2.0)**: `settleDebts(balances)` greedy algorithm, "Who Owes Whom" UI card, unit tests, and GitHub Actions CI (`test.yml`).
- [x] **Search & Category Filtering**: `filterExpenses()` helper and live search/category filter bar.
- [x] **Monthly Budget Caps & Alerts**: `evaluateBudget()` / `evaluateAllBudgets()` helpers and accessible progress bar with 80%/100% alert states.
- [x] **Safe CSV Export**: RFC 4180 CSV serializer with spreadsheet formula-injection neutralization.
- [x] **CSV Import with Deduplication**: RFC 4180 line parser, validation, and duplicate detection.
- [x] **Edit Existing Expenses**: Native `<dialog>` modal reusing validation logic.
- [x] **Recurring Bills Tracker**: Monthly paid/unpaid toggle, due-day clamping, and one-click "Log" to ledger.
- [x] **Custom & Percentage Splits**: `computeExactSplits()` and `computePercentageSplits()` pure helpers with paise-remainder handling.
- [x] **Spending Breakdown Chart**: Sorted category percentage bars with zero dependencies.
- [x] **JSON Backup & Restore**: Versioned schema export/import validation (`src/backup.js`).
- [x] **Multi-Month Navigation**: Month switcher (`<` / `>` / `All`) and MoM delta calculation.
- [x] **Keyboard Shortcuts & Print View**: `/` to search, `n` to add expense, and clean `@media print` report CSS.
- [x] **Offline PWA Support**: `manifest.webmanifest` and offline-first `sw.js` service worker.
- [x] **UPI Settlement Helper**: `buildUpiLink()` NPCI deep-link generator with validation (`src/upi.js`).

## Future Ideas (Post v1.0.0)
- [x] **Split Mode Selector UI (v1.1.0)**: Added Equal / Exact (₹) / Percentage (%) selector in the expense entry form backed by `src/splits.js` and `computeBalances()`.
- [x] **UPI Address Book & Settlement Links (v1.2.0)**: Collapsible UPI ID directory in "Who Owes Whom" with one-click `Pay via UPI` deep links (`src/upi.js`) and JSON backup support.
- [x] **Multi-Currency Travel Mode (v1.3.0)**: Log expenses in 10 currencies (`INR`, `USD`, `EUR`, `GBP`, `AED`, `SGD`, `JPY`, `THB`, `AUD`, `CAD`) with customizable offline INR conversion rates (`src/currency.js`) and JSON backup support.
- [ ] Yearly summary heatmap and CSV tax-category tagging.
