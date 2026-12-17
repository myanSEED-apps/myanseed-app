# myanSEED Training Operations

myanSEED is a small, role-based training operations system for coordinating the full training cycle: published programs, applications, sessions, attendance, resources, assessments, feedback, and trainee wallet operations.

The repository is a working pilot candidate. It supports cloud-first online operation plus a one-device-per-session offline attendance queue. It is not production-ready until the environment and device checks in [`docs/cycle-01/pilot-checklist.md`](docs/cycle-01/pilot-checklist.md) pass.

> Current implementation slice: `0.0.152`
>
> The implementation record is maintained in [`context/current-state.md`](context/current-state.md). Planning documents are intentionally separate from verified behavior.

## Product model

The system has four account roles:

| Role | Primary responsibilities |
| --- | --- |
| Admin / Coordinator | Create programs, manage applications and trainers, coordinate sessions, manage resources and assessments, review attendance, manage payment records, and administer accounts. |
| Trainer | Work with assigned programs and sessions, upload materials, and participate in delivery workflows. |
| Staff | Work only in assigned programs and sessions, view minimum participant information, and record attendance. |
| Trainee | Discover programs, apply, accept training access, attend sessions, view materials, complete assessments, submit feedback, and use points. |

The admin sidebar groups program-scoped work under **Programs**. Its expandable sub-navigation contains Applications, Sessions, Trainers, Resources, Assessments, and Attendance. Payment is hidden while the Cycle 01 server feature freeze is active.

## Architecture

```text
Browser
  └─ React 19 + Vite
       └─ HTTP requests with HttpOnly session cookie
            └─ Express 5 API
                 ├─ Authentication and role authorization
                 ├─ PostgreSQL transactions and migrations
                 ├─ Local uploads storage
                 └─ QR and wallet route modules
```

### Runtime components

- `src/main.jsx` — role-aware React application shell, navigation, program workflows, and screens.
- `src/styles.css`, `src/brand.css` — responsive black-and-white UI system and role layouts.
- `server.js` — Express application, authentication, program, application, session, assessment, profile, upload, and authorization routes.
- `server/wallet.js` — wallet schema, wallet transactions, treasury funding, trainee mint distribution, transfers, and payment summaries.
- `server/qr-login.js` — private QR login credential routes and migration.
- `db/schema.sql` — fresh-database schema.
- `scripts/init-db.mjs` — idempotent database setup, compatibility migrations, and local admin bootstrap.
- `server/learning.js` — learning migrations and assessment/report helpers.
- `src/offline-attendance.js` — IndexedDB session/event queue for designated staff devices.
- `public/sw.js`, `public/manifest.webmanifest` — versioned PWA shell caching; authenticated APIs are not cached.
- `uploads/` — local file storage for development and the intended office-hosted prototype.

The browser never receives database credentials. Protected requests are authorized by the API using an HttpOnly `myanseed_session` cookie, account status, role, record ownership, or trainer assignment.

Cycle 01 freezes wallet, points, and payment operations behind server-owned feature flags. See [`docs/cycle-01/deferred-backlog.md`](docs/cycle-01/deferred-backlog.md).

Cycle 01 Part 02 adds versioned program registration forms, custom application answers, coordinator review, enrollment confirmation, and participant exports.

## Technology

- React 19 and React DOM
- Vite 8
- Express 5
- PostgreSQL via `pg`
- bcryptjs password hashing
- Lucide React icons
- `qrcode` QR generation
- `jsqr` bundled browser QR decoding
- Node's built-in test runner
- Vitest and Testing Library for camera-focused UI tests

The current implementation uses JavaScript/JSX. A TypeScript + shadcn/ui direction exists in the planning record but is not the current codebase.

## Quick start

### Prerequisites

- Node.js with npm
- PostgreSQL running locally
- A writable project directory

### Install

```bash
npm install
```

### Configure

Copy the example environment file and adjust it for the local machine:

```bash
cp .env.example .env
```

Available variables:

```env
DATABASE_URL=postgresql://localhost/myanseed
PORT=3001
NODE_ENV=development
UPLOADS_DIR=./uploads
SESSION_COOKIE_SECURE=false
ADMIN_EMAIL=admin@myanseed.local
ADMIN_PASSWORD=admin1234
```

`ADMIN_EMAIL` and `ADMIN_PASSWORD` are local-development bootstrap credentials only. Change them immediately in any non-disposable environment.

### Initialize PostgreSQL

```bash
npm run db:init
```

The initializer creates the configured database when necessary, applies the schema and compatibility migrations, creates wallet and QR tables, and ensures a local admin account exists.

### Run the application

Start the API in one terminal:

```bash
npm run server
```

Start the Vite frontend in another:

```bash
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

For a production-like local run:

```bash
npm run build
npm run server
```

Production uses `npm run build`, `npm run db:migrate`, and `npm start`. See [`docs/cycle-01/deployment-guide.md`](docs/cycle-01/deployment-guide.md) and the un-deployed [`render.yaml`](render.yaml).

The Express server serves the built `dist/` directory when it exists.

For HTTPS development, useful when testing camera permissions:

```bash
npm run dev:https
```

## Core workflows

### Admin

1. Sign in with the bootstrapped admin account.
2. Expand **Programs** in the sidebar.
3. Select a work area.
4. Choose a program card.
5. Use the direct program detail screen for that work area.

Applications includes a program-creation card. Trainers includes an account-creation card. Payment exposes the admin seed treasury, hide/show balance control, temporary treasury funding, and program payment records.

### Trainer

Trainers work with assigned programs and sessions. Trainer material operations are assignment-protected by the API. Trainer account creation is admin-only.

### Trainee

Trainees can sign up, browse published programs, submit applications, view accepted training, access schedule/materials, submit assessments, view released results, submit feedback where connected, and use wallet transfer/payment flows.

## Wallet and treasury model

The wallet has two distinct operations:

1. **Seed treasury funding** — an admin adds temporary source points to the admin treasury through `/api/admin/wallet/fund`. This is recorded as `treasury_funding` and is the seam for a future Web3/NowNodes funding provider.
2. **Trainee mint distribution** — an admin distributes points from the seed treasury to a specific trainee through `/api/admin/wallet/mint`. The operation is transactional and cannot exceed the remaining treasury balance.

Paid program transfers debit the trainee and credit the active admin account inside one database transaction. Wallet mutations should remain server-side and transactional.

## Security boundaries

Implemented controls include:

- bcrypt password hashes
- HttpOnly, SameSite session cookie
- one-day server-side sessions stored as hashes
- active-account checks on authenticated requests
- admin, trainer, and trainee role middleware
- ownership and assignment checks on protected records
- transaction rollback on wallet and application workflow failures
- server-side QR and file access checks in connected routes
- no database credentials in frontend code

This is not a production security certification. Before deployment beyond a trusted local network, add HTTPS, secure cookie configuration, CSRF strategy, rate limiting, structured audit logging, secret management, upload scanning, backup/restore testing, and a formal authorization review.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server. |
| `npm run dev:https` | Start HTTPS development helper. |
| `npm run server` | Start Express API and serve `dist/` when built. |
| `npm run db:init` | Initialize or migrate local PostgreSQL. |
| `npm run build` | Build the frontend. |
| `npm run preview` | Preview the Vite production build. |
| `npm test` | Run Node tests. |
| `npm run test:camera` | Run camera UI tests with Vitest/jsdom. |
| `npm run format` | Format source files. |
| `npm run format:check` | Verify Prettier formatting. |

Recommended pre-commit verification:

```bash
npm test
npm run build
npm run format:check
node --check server.js
git diff --check
```

## Testing and verification status

The automated Node test suite, camera tests, production build, formatting, and syntax checks are run for each implementation slice. Browser-level role journeys, cloud deployment, live PostgreSQL migration, phone QR scanning, offline interruption/restart, file durability, backup/restore, and physical-device testing are not fully verified in this environment.

Do not treat screenshots, planning documents, or the draft manual as proof that an unverified workflow is production-ready. For the evidence-backed implementation record, see:

- [`context/current-state.md`](context/current-state.md) — verified behavior and known limits
- [`context/architecture.md`](context/architecture.md) — system boundaries and technical structure
- [`context/progress-tracker.md`](context/progress-tracker.md) — completed implementation slices
- [`context/decision-log.md`](context/decision-log.md) — lasting implementation decisions
- [`context/ui-context.md`](context/ui-context.md) — current UI conventions
- [`docs/user-stories.md`](docs/user-stories.md) — product behavior and acceptance requirements

## Repository conventions

- Keep intended scope in `docs/` and verified behavior in `context/`.
- Label unverified claims explicitly.
- Keep one primary home for each project fact and link to it elsewhere.
- After implementation work, update only the affected context records.
- Preserve the current slice label in the UI and increment it for completed implementation slices.
- Prefer small, reversible changes and server-side authorization over client-only route hiding.

## License

MIT. See [`package.json`](package.json).
