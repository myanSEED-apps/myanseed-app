# Deployment guide

## Configuration

Required production variables:

- `NODE_ENV=production`
- `DATABASE_URL`
- `PORT` supplied by the platform
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` for first administrator bootstrap
- `SESSION_COOKIE_SECURE=true`
- `UPLOADS_DIR` pointing to durable storage

The checked-in `render.yaml` is a declarative starting point. It has not been synced or deployed. Review plan, region, retention, domain, access policy, and spending in the provider dashboard before approving any infrastructure change.

## Commands

- Build: `npm ci && npm run build`
- Migration: `npm run db:migrate`
- Start: `npm start`
- Health: `GET /api/health`

## GitHub Actions

`.github/workflows/main.yml` runs formatting, Node tests, UI tests, and a production build for pull requests and pushes to `main`. A passing push to `main` deploys the Cloudflare Worker and built static assets; a manual workflow run deploys only when run from `main`. Configure `CLOUDFLARE_API_TOKEN` as a GitHub Actions secret with permission to deploy this Worker; Wrangler reads the account ID from `wrangler.jsonc`. The workflow does not migrate PostgreSQL. Run schema changes only through a separately reviewed process; the current `db:migrate` initializer also has account and demo-data bootstrap behavior.

Run migrations as a pre-deploy step. Never reset the production database.

## Storage and HTTPS

Uploaded files require durable storage mounted at `UPLOADS_DIR`. HTTPS is required for secure cookies and reliable camera/PWA behavior. Authenticated API responses are intentionally not cached by the service worker.

## Backup, restore, rollback

Use the managed PostgreSQL provider's snapshot/`pg_dump` procedure. Restore into an isolated database first, run `npm run db:migrate`, verify `/api/health`, authentication, attendance counts, and downloads, then switch the application connection. Roll back application code through the provider's previous deploy; do not roll back a destructive database migration by deleting columns or rows.

## First administrator

Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` before the first migration. Sign in, change the password through Settings, verify the four roles, then disable or rotate the bootstrap secret in the provider configuration.

## Monitoring

Monitor `/api/health`, process restarts, migration output, database connection errors, upload volume, failed synchronization events, and storage capacity. Do not log passwords, cookies, participant answers, or raw attendance QR values.
