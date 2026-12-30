# Changelog

All notable changes to **Rupee Ledger** are documented in this file.

## [0.1.0] - 2026-12-30
### Added
- Initial zero-dependency, local-first web app structure (`index.html`, `styles.css`, `src/ledger.js`, `src/app.js`).
- Expense entry form supporting description, amount (INR `₹`), category, payer, date, and comma-separated participants for equal splitting.
- Live summary metrics (Total Spent, Transactions, Average Expense, Category Count).
- Accessible responsive expense table with sticky headers, container-query mobile card layout, and row deletion.
- Automatic light and dark theme support via `color-scheme: light dark` and `light-dark()`.
- Pure calculation module (`src/ledger.js`) with `formatINR`, `parseParticipants`, `validateExpense`, `summarizeExpenses`, and `computeBalances`.
- Node built-in unit test suite (`tests/ledger.test.js`) runnable via `npm test`.
