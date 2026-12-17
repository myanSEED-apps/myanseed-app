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

Run migrations as a pre-deploy step. Never reset the production database.

## Storage and HTTPS

Uploaded files require durable storage mounted at `UPLOADS_DIR`. HTTPS is required for secure cookies and reliable camera/PWA behavior. Authenticated API responses are intentionally not cached by the service worker.

## Backup, restore, rollback

Use the managed PostgreSQL provider's snapshot/`pg_dump` procedure. Restore into an isolated database first, run `npm run db:migrate`, verify `/api/health`, authentication, attendance counts, and downloads, then switch the application connection. Roll back application code through the provider's previous deploy; do not roll back a destructive database migration by deleting columns or rows.

## First administrator

Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` before the first migration. Sign in, change the password through Settings, verify the four roles, then disable or rotate the bootstrap secret in the provider configuration.

## Monitoring

Monitor `/api/health`, process restarts, migration output, database connection errors, upload volume, failed synchronization events, and storage capacity. Do not log passwords, cookies, participant answers, or raw attendance QR values.
