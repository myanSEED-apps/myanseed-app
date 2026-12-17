# Neon database and Cloudflare connection

## Verified setup

- The repository is linked through `.neon` to Neon project `wild-heart-30129316`, branch `production`.
- Neon connection and private Object Storage variables are in ignored `.env.local`; do not commit or print this file.
- The production database was empty before setup. The checked-in core schema plus wallet, registration, attendance, and learning schemas were applied in one transaction. It now has 33 public tables and no demo rows or administrator account.
- A direct (`DATABASE_URL_UNPOOLED`) PostgreSQL connection succeeded. The app served `GET /api/health` with `200 {"ok":true,"database":"postgresql"}` when started with that direct URL.
- `npm run build` passes.

## Cloudflare status

Cloudflare Hyperdrive is the supported PostgreSQL bridge for a Cloudflare Worker using the existing `pg` driver. It is configured with a direct, non-Neon-pooled connection string. Wrangler OAuth is authenticated for the account in the supplied dashboard URL. A least-privilege Neon role `myanseed_hyperdrive` was verified and added to Hyperdrive config `myanseed-neon-production` (`a4c6bc5755594c95a228959440d493bb`) with query caching disabled. The `myanseed-app` Worker now has a `NEON` Hyperdrive binding to that resource. Existing config `main` (`52e7bf514716478489b0ce50acb051f2`) remains unchanged; Cloudflare still reports it pointing to the old `us-east-1` Neon pooler and `neondb_owner`.

The repository now has `worker/index.js` and `wrangler.jsonc`. The Worker reads `env.NEON.connectionString`, serves the Vite build through its `ASSETS` binding, and keeps `/api/*` on the adapted Express backend. The deployed root, static JavaScript asset, and `/api/health` were verified with HTTP 200. Cloudflare Pages has no project in the authenticated account, so the public frontend is served from the Worker.

The binding is ready for Worker code to construct `pg.Pool({ connectionString: env.NEON.connectionString })`. Keep schema migrations out of Worker startup because this Hyperdrive role has application data privileges, not schema-owner privileges. A Cloudflare-specific migration/bootstrap process and first administrator credentials are still required before app sign-in can work.

Neon Object Storage credentials are available locally, but the current upload implementation still uses `UPLOADS_DIR`; uploads have not been moved to the S3-compatible bucket.

References: [Cloudflare Hyperdrive with Neon](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/) and [Neon Postgres connection guidance](https://neon.com/docs/connect/choose-connection).
