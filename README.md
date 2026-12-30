# Rupee Ledger

A **local-first personal expense splitter and monthly budget web app** built with zero runtime dependencies. Your financial data stays in your browser (`localStorage`)—no account, no backend, no tracking.

This repository evolves **daily** with one meaningful, tested feature, bug fix, or accessibility improvement tracked in [`ROADMAP.md`](./ROADMAP.md) and [`CHANGELOG.md`](./CHANGELOG.md).

## Features (v0.1.0)
- Log personal and shared expenses in INR (`₹`) with categories and equal participant splits
- Instant summary metrics (Total Spent, Transactions, Average Expense, Categories Used)
- Responsive, accessible ledger table that adapts cleanly from desktop to mobile
- Automatic light and dark mode matching your OS theme
- Pure, unit-tested ledger logic using Node's built-in test runner

## Quick Start

Open `index.html` directly in a modern browser, or serve it locally:

```bash
npm run serve
# Open http://localhost:8000
```

## Run Tests

Requires Node.js 20+:

```bash
npm test
```

## Project Structure
```text
├── index.html          # Semantic app shell
├── styles.css          # Theme tokens, responsive layout & table styling
├── src/
│   ├── ledger.js       # Pure expense validation, summary & balance logic
│   └── app.js          # DOM wiring and localStorage persistence
├── tests/
│   └── ledger.test.js  # Unit tests (node:test)
├── ROADMAP.md          # Planned daily milestones
└── CHANGELOG.md        # Daily release history
```

## License
MIT
