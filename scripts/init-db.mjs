import fs from "node:fs/promises";
import pg from "pg";
import { parse } from "pg-connection-string";
import bcrypt from "bcryptjs";
import { loginQrSchema } from "../server/qr-login.js";
import { walletSchema } from "../server/wallet.js";

const { Client } = pg;
const connectionString =
  process.env.DATABASE_URL || "postgresql://localhost/myanseed";
const connection = parse(connectionString);
const databaseName = connection.database || "myanseed";
if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(databaseName))
  throw new Error("DATABASE_URL contains an invalid database name");

let client = new Client({ connectionString });
try {
  await client.connect();
} catch (error) {
  if (error.code !== "3D000") throw error;
  const adminConnection = { ...connection, database: "postgres" };
  const admin = new Client(adminConnection);
  await admin.connect();
  // template1 can fail after an OS/glibc upgrade if its recorded collation
  // version is stale. template0 avoids copying that stale template metadata.
  await admin.query(`create database "${databaseName}" template template0`);
  await admin.end();
  client = new Client({ connectionString });
  await client.connect();
}
const existing = await client.query(
  "select to_regclass('public.accounts') is not null as exists",
);
if (existing.rows[0].exists) {
  await client.query(
    `alter table profiles add column if not exists city text not null default ''`,
  );
  await client.query(
    `alter table profiles add column if not exists township text not null default ''`,
  );
  await client.query(loginQrSchema);
  await client.query(walletSchema);
  await client.query(
    `alter table accounts add column if not exists public_id text`,
  );
  await client.query(
    `alter table accounts add column if not exists is_active boolean not null default true`,
  );
  await client.query(
    `with numbered as (select id, role, row_number() over (partition by role order by created_at, id) n from accounts) update accounts a set public_id = extract(year from a.created_at)::int || '-' || case numbered.role when 'admin' then 'ADM' when 'trainer' then 'TRR' else 'TRN' end || '-' || lpad(numbered.n::text, 4, '0') from numbered where a.id = numbered.id`,
  );
  await client.query(
    `create unique index if not exists accounts_public_id_key on accounts(public_id)`,
  );
  await client.query(
    `create table if not exists auth_sessions (id uuid primary key default gen_random_uuid(), account_id uuid not null references accounts(id) on delete cascade, token_hash text not null unique, expires_at timestamptz not null, created_at timestamptz not null default now())`,
  );
  await client.query(
    `create table if not exists program_trainers (program_id uuid references programs(id) on delete cascade, trainer_id uuid references accounts(id) on delete cascade, primary key (program_id, trainer_id))`,
  );
  await client.query(
    `create table if not exists assessment_submissions (id uuid primary key default gen_random_uuid(), assessment_id uuid not null references assessments(id) on delete cascade, trainee_id uuid not null references accounts(id) on delete cascade, responses jsonb not null, submitted_at timestamptz not null default now(), unique (assessment_id, trainee_id))`,
  );
  await client.query(
    `alter table assessments add column if not exists created_at timestamptz not null default now()`,
  );
  await client.query(
    `alter table sessions add column if not exists sort_order integer not null default 0`,
  );
  await client.query(
    `alter table materials drop constraint if exists materials_size_bytes_check`,
  );
  await client.query(
    `alter table materials add constraint materials_size_bytes_check check (size_bytes > 0 and size_bytes <= 104857600)`,
  );
  await client.query(
    `alter table materials add column if not exists display_name text`,
  );
  await client.query(
    `alter table materials add column if not exists author_name text`,
  );
  await client.query(
    `alter table materials add column if not exists license text`,
  );
  await client.query(
    `alter table questions add column if not exists options jsonb not null default '[]'::jsonb`,
  );
  await client.query(
    `alter table questions add column if not exists correct_answer text`,
  );
  await client.query(
    `alter table questions add column if not exists points numeric not null default 1`,
  );
  await client.query(
    `alter table assessment_submissions add column if not exists grades jsonb not null default '{}'::jsonb`,
  );
  await client.query(
    `alter table assessment_submissions add column if not exists score numeric`,
  );
  await client.query(
    `alter table assessment_submissions add column if not exists max_score numeric`,
  );
  await client.query(
    `alter table assessment_submissions add column if not exists graded_at timestamptz`,
  );
  await client.query(
    `alter table assessments drop constraint if exists assessments_kind_check`,
  );
  await client.query(
    `alter table assessments add constraint assessments_kind_check check (kind in ('test','evaluation','feedback','exercise'))`,
  );
} else {
  await client.query(
    await fs.readFile(new URL("../db/schema.sql", import.meta.url), "utf8"),
  );
}
await client.query(walletSchema);
const adminEmail = process.env.ADMIN_EMAIL || "admin@myanseed.local";
const adminPassword = process.env.ADMIN_PASSWORD || "admin1234";
const adminHash = await bcrypt.hash(adminPassword, 10);
const adminId = await client.query(
  `select public_id from accounts where email = $1`,
  [adminEmail],
);
if (!adminId.rows[0])
  await client.query(
    `insert into accounts (email, public_id, password_hash, role) values ($1, $2, $3, 'admin')`,
    [adminEmail, new Date().getFullYear() + "-ADM-0001", adminHash],
  );
const { rows } = await client.query(
  "select count(*)::int as count from programs",
);
if (rows[0].count === 0) {
  await client.query(`insert into programs (title, description, eligibility, learning_objectives, status, application_closes_at, seat_limit) values
    ('Community Seed Leadership', 'A practical program for community organizers working with local seed systems.', 'Open to community-based organizations and emerging leaders.', 'Plan, coordinate, and evaluate a local seed activity.', 'published', '2026-12-15T23:59:00Z', 24),
    ('Farm Market Readiness', 'Build planning and communication skills for a resilient farm market.', 'Open to producers and farm market coordinators.', 'Create a market plan and a simple customer feedback cycle.', 'published', '2027-01-20T23:59:00Z', null)`);
}
console.log(`Database ready: ${connectionString.replace(/:[^:@]+@/, ":***@")}`);
await client.end();
