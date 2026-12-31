# Changelog

All notable changes to **Rupee Ledger** are documented in this file.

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
