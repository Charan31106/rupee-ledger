# Rupee Ledger

A **zero-dependency, local-first personal expense splitter and monthly budget web app**. Your financial data stays private on your device (`localStorage`)—no account, no backend, no tracking.

## Highlights (v1.0.0)
- **Expense Ledger**: Add, edit (native `<dialog>`), and delete INR (`₹`) expenses with equal splits
- **Who Owes Whom**: Greedy debt simplification algorithm minimizing peer-to-peer transfers
- **Filters & Multi-Month View**: Live search (`/`), category filter, month switcher, and MoM spending deltas
- **Budgets & Breakdown**: Monthly spending cap progress bar (80%/100% alerts) and category distribution bars
- **Recurring Bills**: Track monthly due dates, toggle paid/unpaid, and log to ledger in one click
- **Data Portability**: Safe RFC 4180 CSV export/import (formula-injection protected & deduplicated), versioned JSON backup/restore, and printable report view
- **Offline PWA**: Installable `manifest.webmanifest` and offline-first `sw.js` service worker
- **Pure Utility Modules**: Includes `src/splits.js` (exact & percentage splits) and `src/upi.js` (NPCI UPI deep-link builder)

## Quick Start

Serve locally (required for ES modules & service worker):

```bash
npm run serve
# Open http://localhost:8000
```

## Run Tests

Requires Node.js 20+ (36 unit tests across 19 suites):

```bash
npm test
```

## Project Structure
```text
├── index.html             # Semantic app shell & dialogs
├── styles.css             # Light/dark theme tokens, responsive table & print styles
├── manifest.webmanifest   # Installable PWA metadata
├── sw.js                  # Offline-first service worker
├── src/
│   ├── app.js             # DOM wiring & localStorage state
│   ├── ledger.js          # Validation, summaries, balances & settleDebts
│   ├── filters.js         # Search, category & month filtering
│   ├── budgets.js         # Budget utilization & alert evaluation
│   ├── csv.js             # Safe CSV export & import with deduplication
│   ├── splits.js          # Exact & percentage split calculators
│   ├── recurring.js       # Recurring bill scheduling helpers
│   ├── backup.js          # Versioned JSON workspace backup/restore
│   ├── analytics.js       # Month navigation, MoM deltas & chart breakdown
│   └── upi.js             # NPCI UPI deep-link builder
└── tests/                 # Node built-in unit test suites (node:test)
```

## License
MIT
