# Changelog

All notable changes to **Rupee Ledger** are documented in this file.

## [1.2.0] - 2027-01-01
### Added
- **UPI Address Book** inside the *Who Owes Whom* card (collapsible `<details>`) to save/remove contact UPI IDs locally (`localStorage`).
- **Pay via UPI** deep-link button (`upi://pay?...`) rendered automatically beside any settlement whose recipient has a saved UPI ID.
- Added `validateUpiEntry()` and `lookupUpiId()` helpers in `src/upi.js` with unit tests in `tests/upi.test.js`.
- Included `upiBook` in workspace JSON backup and restore (`src/backup.js`).

## [1.1.0] - 2027-01-01
### Added
- **Split Mode Selector** in the Log Expense form (`Equal`, `Exact (₹)`, and `Percentage (%)`) wired directly to `computeExactSplits()` and `computePercentageSplits()`.
- `computeBalances()` now honors explicit `customSplits` rupee shares (in integer paise) with full backward compatibility for equal splits.
- Ledger table now labels custom split rows (`Exact split` / `Percentage split`).
- Added unit test verifying `customSplits` balance calculations in `tests/ledger.test.js`.

## [1.0.0] - 2026-12-31
### Added
- Search, category filtering, and multi-month navigation (`<` / `>` / `All`) with month-over-month delta (`src/filters.js`, `src/analytics.js`).
- Monthly budget caps with accessible progress bar and 80% warning / 100% exceeded states (`src/budgets.js`).
- Category spending breakdown horizontal bars (`buildCategoryBreakdown`).
- Safe RFC 4180 CSV export (with formula-injection protection) and CSV import with validation & duplicate detection (`src/csv.js`).
- Native `<dialog>` edit-expense modal for updating existing entries.
- Recurring bills tracker with monthly paid/unpaid toggles, due-day clamping, and one-click logging (`src/recurring.js`).
- Exact-amount and percentage split calculation helpers with integer-paise precision (`src/splits.js`).
- Versioned JSON workspace backup & restore (`src/backup.js`).
- NPCI UPI deep-link generator (`src/upi.js`).
- Keyboard shortcuts (`/` to search, `n` to log an expense) and printable monthly report CSS.
- Installable PWA manifest (`manifest.webmanifest`) and offline-first service worker (`sw.js`).
- Expanded unit test suite to **36 passing tests across 19 suites**.

## [0.2.0] - 2026-12-31
### Added
- `settleDebts(balances)` greedy debt-simplification algorithm in `src/ledger.js` using integer paise to minimize peer-to-peer transfers.
- **Who Owes Whom** UI card showing live simplified settlement transfers and transfer count.
- Unit tests in `tests/ledger.test.js` covering settled balances, circular debts, rounding remainders, and asymmetric group splits.
- GitHub Actions CI workflow (`.github/workflows/test.yml`) running `npm test` on Node 20 and 22.

## [0.1.0] - 2026-12-30
### Added
- Initial zero-dependency, local-first web app structure (`index.html`, `styles.css`, `src/ledger.js`, `src/app.js`).
- Expense entry form supporting description, amount (INR `₹`), category, payer, date, and comma-separated participants for equal splitting.
- Live summary metrics (Total Spent, Transactions, Average Expense, Category Count).
- Accessible responsive expense table with sticky headers, container-query mobile card layout, and row deletion.
- Automatic light and dark theme support via `color-scheme: light dark` and `light-dark()`.
- Pure calculation module (`src/ledger.js`) with `formatINR`, `parseParticipants`, `validateExpense`, `summarizeExpenses`, and `computeBalances`.
- Node built-in unit test suite (`tests/ledger.test.js`) runnable via `npm test`.
