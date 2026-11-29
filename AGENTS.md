# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node/Express POS, Khata credit ledger, and GST invoicing app. `server.js` serves the browser UI, mounts routers under `/api`, and exposes printable invoices. `config.js` holds shop details, tax slabs, coupons, inventory defaults, and the port.

- `routes/` contains products, orders, customers, and reports routers.
- `lib/` contains business logic for inventory, orders, pricing, coupons, tax, invoices, ledger, reports, dates, and JSON storage.
- `public/` contains `index.html`, `js/app.js`, and `css/style.css`.
- `data/db.json` persists products, orders, customers, settlements, audit entries, and ID counters.
- `docs/architecture.svg` documents the architecture. No test directory currently exists.

## Build, Test, and Development Commands

- `npm install` installs the declared dependencies.
- `npm start` runs `node server.js`, serving the app at `http://localhost:3000` by default. Set `PORT` to override it.
- `npm test` currently prints “Error: no test specified” and exits unsuccessfully.

There is no build, lint, or formatting script. Browser assets are served directly.

## Coding Style & Naming Conventions

Match the existing JavaScript style with two-space indentation, semicolons, single-quoted strings, CommonJS imports, and `exports` or `module.exports`. Existing code primarily uses `var` and function expressions. Use camelCase for functions and variables and lowercase module filenames. Keep HTTP handling in `routes/` and reusable business logic in `lib/`.

## Testing Guidelines

No testing framework, coverage threshold, or test filename convention is configured. For behavioral changes, describe reproducible checks and expected results in the pull request. Exercise affected checkout, cancellation, Khata settlement, pricing preview, and invoice paths using disposable data. These operations write to `data/db.json`.

## Commit & Pull Request Guidelines

History uses short, lowercase descriptive subjects, such as “invoice page for accountant”. Follow that style and keep commits focused. In pull requests, explain the behavior change, link a relevant issue when available, and report validation performed. Include screenshots for UI or invoice layout changes.

## Data & Configuration Precautions

Review database diffs before committing. Preserve the existing product and order-line field names, especially `id` and `qty`. Check inventory effects across placement and cancellation, and compare invoice figures with stored order totals. Treat customer records and the configured admin export key as sensitive.
