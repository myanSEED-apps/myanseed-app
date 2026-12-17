# Deferred backlog

The following features are frozen off for the pilot:

- Wallet, points, payment, treasury, mint, transfers, paid registration, and payment invoices.

The server exposes `GET /api/config/features` with `FEATURE_WALLET=false`, `FEATURE_PAYMENTS=false`, and `FEATURE_POINTS=false`. Wallet and payment mutation/read routes return a disabled-feature response, and program create/update rejects new paid pricing. Existing wallet tables, ledger rows, and paid-program records are preserved; no financial record is rewritten or deleted.

To reactivate later: review historical financial obligations, add migration/test coverage for each route, change the server-owned flags in `server/features.js`, restore the corresponding navigation deliberately, run fresh and upgrade database tests, and complete a release review. Do not re-enable flags by changing browser code alone.

Later operational work includes exports/backups, full staff session assignment UI, assessment authoring refinements, completion confirmation, and pilot deployment/runbook verification.
