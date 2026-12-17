import bcrypt from "bcryptjs";

export const walletSchema = `
alter table accounts add column if not exists points integer not null default 0;
alter table accounts drop constraint if exists accounts_points_check;
alter table accounts add constraint accounts_points_check check (points >= 0);
alter table programs add column if not exists program_type text not null default 'free';
alter table programs drop constraint if exists programs_program_type_check;
alter table programs add constraint programs_program_type_check check (program_type in ('free','paid'));
alter table programs add column if not exists price_points integer not null default 0;
alter table programs drop constraint if exists programs_price_points_check;
alter table programs add constraint programs_price_points_check check (price_points >= 0);
alter table applications add column if not exists paid_at timestamptz;
alter table applications add column if not exists paid_points integer not null default 0;
create table if not exists wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  sender_account_id uuid references accounts(id) on delete set null,
  receiver_account_id uuid references accounts(id) on delete set null,
  amount integer not null check (amount > 0),
  kind text not null check (kind in ('transfer','mint','treasury_funding','program_payment','refund')),
  description text not null default '',
  program_id uuid references programs(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists wallet_treasury (
  id text primary key,
  balance bigint not null check (balance >= 0),
  updated_at timestamptz not null default now()
);
alter table wallet_transactions drop constraint if exists wallet_transactions_kind_check;
alter table wallet_transactions add constraint wallet_transactions_kind_check check (kind in ('transfer','mint','treasury_funding','program_payment','refund'));
insert into wallet_treasury (id, balance)
values ('admin-mint', 10000000)
on conflict (id) do nothing;
create index if not exists wallet_transactions_sender_idx on wallet_transactions(sender_account_id);
create index if not exists wallet_transactions_receiver_idx on wallet_transactions(receiver_account_id);
`;

const traineeQrPattern =
  /^myanseed:trainee:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function parsePublicTraineeQr(value) {
  if (typeof value !== "string") return null;
  return traineeQrPattern.exec(value.trim())?.[1].toLowerCase() || null;
}

export function isPrivateLoginQr(value) {
  return (
    typeof value === "string" &&
    value.trim().toLowerCase().startsWith("myanseed:login:")
  );
}

export function wholePoints(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

const recipientSelect = `select a.id, a.public_id, p.full_name as name
  from accounts a
  left join profiles p on p.account_id = a.id
  where a.role = 'trainee' and a.is_active`;

async function findRecipient(db, { recipient, recipientQr }) {
  if (recipientQr) {
    if (isPrivateLoginQr(recipientQr)) {
      const error = new Error(
        "A private login QR cannot receive points. Use the public attendance QR.",
      );
      error.status = 400;
      throw error;
    }
    const recipientId = parsePublicTraineeQr(recipientQr);
    if (!recipientId) {
      const error = new Error("Scan a trainee attendance QR to send points.");
      error.status = 400;
      throw error;
    }
    const { rows } = await db.query(`${recipientSelect} and a.id = $1`, [
      recipientId,
    ]);
    if (!rows[0]) {
      const error = new Error("Recipient not found");
      error.status = 404;
      throw error;
    }
    return rows[0];
  }
  const identifier = String(recipient || "").trim();
  if (!identifier) {
    const error = new Error("Choose a recipient");
    error.status = 400;
    throw error;
  }
  const { rows } = await db.query(
    `${recipientSelect} and (lower(a.email) = lower($1) or a.public_id = $1)`,
    [identifier],
  );
  if (!rows[0]) {
    const error = new Error("Recipient not found");
    error.status = 404;
    throw error;
  }
  return rows[0];
}

const walletTransactionSelect = `select t.id, t.amount, t.kind, t.description, t.created_at,
  t.sender_account_id, t.receiver_account_id, pr.title as program_title,
  sp.full_name as sender_name, sa.public_id as sender_public_id,
  rp.full_name as receiver_name, ra.public_id as receiver_public_id
  from wallet_transactions t
  left join accounts sa on sa.id = t.sender_account_id
  left join profiles sp on sp.account_id = t.sender_account_id
  left join accounts ra on ra.id = t.receiver_account_id
  left join profiles rp on rp.account_id = t.receiver_account_id
  left join programs pr on pr.id = t.program_id
  where t.sender_account_id = $1 or t.receiver_account_id = $1
  order by t.created_at desc, t.id desc
  limit 100`;

export function registerWalletRoutes(
  app,
  { pool, requireUser, requireRole, requireFeature },
) {
  app.use("/api/wallet", requireFeature("FEATURE_WALLET"));
  app.use("/api/admin/wallet", requireFeature("FEATURE_WALLET"));
  app.get(
    "/api/wallet",
    requireUser,
    requireRole("trainee"),
    async (req, res) => {
      try {
        const [account, summary, transactions] = await Promise.all([
          pool.query(`select points from accounts where id = $1`, [
            req.user.id,
          ]),
          pool.query(
            `select coalesce(sum(case when receiver_account_id = $1 then amount else 0 end), 0)::int as earned,
              coalesce(sum(case when sender_account_id = $1 then amount else 0 end), 0)::int as spent
              from wallet_transactions where sender_account_id = $1 or receiver_account_id = $1`,
            [req.user.id],
          ),
          pool.query(walletTransactionSelect, [req.user.id]),
        ]);
        if (!account.rows[0])
          return res.status(404).json({ error: "Account not found" });
        res.json({
          balance: Number(account.rows[0].points) || 0,
          earned: Number(summary.rows[0]?.earned) || 0,
          spent: Number(summary.rows[0]?.spent) || 0,
          transactions: transactions.rows.map((row) => {
            const incoming = row.receiver_account_id === req.user.id;
            const party = incoming
              ? row.sender_name || row.sender_public_id || "myanSEED"
              : row.receiver_name ||
                row.receiver_public_id ||
                (row.kind === "program_payment"
                  ? row.program_title || "Program payment"
                  : "myanSEED");
            return {
              id: row.id,
              direction: incoming ? "in" : "out",
              amount: Number(row.amount),
              kind: row.kind,
              description: row.description,
              party,
              party_public_id: incoming
                ? row.sender_public_id || null
                : row.receiver_public_id || null,
              program: row.program_title || null,
              created_at: row.created_at,
            };
          }),
        });
      } catch (error) {
        console.error("Could not load wallet:", error.message);
        res.status(500).json({ error: "Could not load wallet" });
      }
    },
  );

  app.post(
    "/api/wallet/resolve-recipient",
    requireUser,
    requireRole("trainee"),
    async (req, res) => {
      try {
        const recipient = await findRecipient(pool, req.body || {});
        if (recipient.id === req.user.id)
          return res
            .status(400)
            .json({ error: "You cannot send points to yourself" });
        res.json({
          id: recipient.id,
          name: recipient.name || "Unknown",
          public_id: recipient.public_id || null,
        });
      } catch (error) {
        res.status(error.status || 500).json({
          error: error.message || "Recipient not found",
        });
      }
    },
  );

  app.post(
    "/api/wallet/transfer",
    requireUser,
    requireRole("trainee"),
    async (req, res) => {
      const { note = "", password } = req.body || {};
      const amount = wholePoints(req.body?.amount);
      if (!amount)
        return res
          .status(400)
          .json({ error: "Enter a whole number of points greater than zero" });
      if (!password || typeof password !== "string")
        return res
          .status(400)
          .json({ error: "Enter your account password to confirm" });
      const trimmedNote = String(note).trim().slice(0, 200);
      const client = await pool.connect();
      try {
        let recipient;
        try {
          recipient = await findRecipient(pool, req.body || {});
        } catch (error) {
          return res.status(error.status || 500).json({
            error: error.message || "Recipient not found",
          });
        }
        if (recipient.id === req.user.id)
          return res
            .status(400)
            .json({ error: "You cannot send points to yourself" });
        const recipientId = recipient.id;

        await client.query("begin");
        const sender = await client.query(
          `select id, points, password_hash from accounts where id = $1 for update`,
          [req.user.id],
        );
        if (!sender.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Account not found" });
        }
        if (!(await bcrypt.compare(password, sender.rows[0].password_hash))) {
          await client.query("rollback");
          return res.status(401).json({ error: "Incorrect password" });
        }
        if (Number(sender.rows[0].points) < amount) {
          await client.query("rollback");
          return res.status(400).json({
            error: `Not enough points. Your balance is ${sender.rows[0].points}.`,
          });
        }
        const receiver = await client.query(
          `select id from accounts where id = $1 and role = 'trainee' and is_active for update`,
          [recipientId],
        );
        if (!receiver.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Recipient not found" });
        }
        await client.query(
          `update accounts set points = points - $1 where id = $2`,
          [amount, req.user.id],
        );
        await client.query(
          `update accounts set points = points + $1 where id = $2`,
          [amount, recipientId],
        );
        const inserted = await client.query(
          `insert into wallet_transactions
            (sender_account_id, receiver_account_id, amount, kind, description)
            values ($1, $2, $3, 'transfer', $4) returning id, created_at`,
          [req.user.id, recipientId, amount, trimmedNote || "Points transfer"],
        );
        await client.query("commit");
        res.json({
          ok: true,
          balance: Number(sender.rows[0].points) - amount,
          transactionId: inserted.rows[0]?.id || null,
          createdAt: inserted.rows[0]?.created_at || null,
        });
      } catch (error) {
        await client.query("rollback").catch(() => {});
        console.error("Could not transfer points:", error.message);
        res.status(500).json({ error: "Could not transfer points" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/admin/wallet/fund",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const amount = wholePoints(req.body?.amount);
      if (!amount)
        return res
          .status(400)
          .json({ error: "Enter a whole number of points greater than zero" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const updated = await client.query(
          `update wallet_treasury
             set balance = balance + $1, updated_at = now()
           where id = 'admin-mint'
           returning balance`,
          [amount],
        );
        if (!updated.rows[0]) {
          await client.query("rollback");
          return res
            .status(404)
            .json({ error: "Seed mint treasury not found" });
        }
        await client.query(
          `insert into wallet_transactions
            (sender_account_id, amount, kind, description)
            values ($1, $2, 'treasury_funding', $3)`,
          [
            req.user.id,
            amount,
            String(req.body?.note || "Seed treasury funding")
              .trim()
              .slice(0, 200),
          ],
        );
        await client.query("commit");
        res.json({
          ok: true,
          treasuryBalance: Number(updated.rows[0].balance),
        });
      } catch (error) {
        await client.query("rollback").catch(() => {});
        console.error("Could not fund mint treasury:", error.message);
        res.status(500).json({ error: "Could not fund mint treasury" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/admin/wallet/mint",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { traineeId, traineeIdentifier, note = "" } = req.body || {};
      const amount = wholePoints(req.body?.amount);
      if (!amount)
        return res
          .status(400)
          .json({ error: "Enter a whole number of points greater than zero" });
      const client = await pool.connect();
      try {
        let targetId = null;
        if (traineeId) {
          const found = await client.query(
            `select id from accounts where id = $1 and role = 'trainee'`,
            [traineeId],
          );
          targetId = found.rows[0]?.id || null;
        } else {
          const identifier = String(traineeIdentifier || "").trim();
          if (!identifier)
            return res.status(400).json({ error: "Choose a trainee" });
          const found = await client.query(
            `select id from accounts where role = 'trainee'
              and (lower(email) = lower($1) or public_id = $1)`,
            [identifier],
          );
          targetId = found.rows[0]?.id || null;
        }
        if (!targetId)
          return res.status(404).json({ error: "Trainee not found" });

        await client.query("begin");
        const treasury = await client.query(
          `select balance from wallet_treasury where id = 'admin-mint' for update`,
        );
        const remaining = Number(treasury.rows[0]?.balance || 0);
        if (remaining < amount) {
          await client.query("rollback");
          return res.status(409).json({
            error: `The admin mint treasury has ${remaining.toLocaleString()} points remaining.`,
            remaining,
          });
        }
        const updated = await client.query(
          `update accounts set points = points + $1 where id = $2 returning points`,
          [amount, targetId],
        );
        if (!updated.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Trainee not found" });
        }
        await client.query(
          `update wallet_treasury
             set balance = balance - $1, updated_at = now()
           where id = 'admin-mint'`,
          [amount],
        );
        await client.query(
          `insert into wallet_transactions
            (sender_account_id, receiver_account_id, amount, kind, description)
            values ($1, $2, $3, 'mint', $4)`,
          [
            req.user.id,
            targetId,
            amount,
            String(note).trim().slice(0, 200) || "Minted by admin",
          ],
        );
        await client.query("commit");
        res.json({
          ok: true,
          balance: Number(updated.rows[0].points),
          treasuryRemaining: remaining - amount,
        });
      } catch (error) {
        await client.query("rollback").catch(() => {});
        console.error("Could not mint points:", error.message);
        res.status(500).json({ error: "Could not mint points" });
      } finally {
        await client.release();
      }
    },
  );

  app.get(
    "/api/admin/programs/:id/payments",
    requireFeature("FEATURE_PAYMENTS"),
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      try {
        const [payments, totals, program] = await Promise.all([
          pool.query(
            `select t.id, t.amount, t.kind, t.description, t.created_at,
                sender.public_id as sender_public_id,
                sp.full_name as sender_name
              from wallet_transactions t
              left join accounts sender on sender.id = t.sender_account_id
              left join profiles sp on sp.account_id = t.sender_account_id
              where t.kind = 'program_payment' and t.program_id = $1
              order by t.created_at desc, t.id desc`,
            [req.params.id],
          ),
          pool.query(
            `select coalesce(sum(amount), 0)::int as total, count(*)::int as count
              from wallet_transactions where kind = 'program_payment' and program_id = $1`,
            [req.params.id],
          ),
          pool.query(
            `select id, title, program_type, price_points from programs where id = $1`,
            [req.params.id],
          ),
        ]);
        res.json({
          payments: payments.rows,
          total: totals.rows[0]?.total || 0,
          count: totals.rows[0]?.count || 0,
          program: program.rows[0] || null,
        });
      } catch (error) {
        console.error("Could not load program payments:", error.message);
        res.status(500).json({ error: "Could not load program payments" });
      }
    },
  );

  app.get(
    "/api/admin/wallet/summary",
    requireUser,
    requireRole("admin"),
    async (_req, res) => {
      try {
        const [paid, minted, circulation, paidPrograms, treasury] =
          await Promise.all([
            pool.query(
              `select coalesce(sum(amount), 0)::int as total, count(*)::int as count from wallet_transactions where kind = 'program_payment'`,
            ),
            pool.query(
              `select coalesce(sum(amount), 0)::int as total from wallet_transactions where kind = 'mint'`,
            ),
            pool.query(
              `select coalesce(sum(points), 0)::int as total from accounts where role = 'trainee'`,
            ),
            pool.query(
              `select count(*)::int as count from programs where program_type = 'paid'`,
            ),
            pool.query(
              `select balance from wallet_treasury where id = 'admin-mint'`,
            ),
          ]);
        res.json({
          pointsCollectedFromPaidPrograms: paid.rows[0]?.total || 0,
          paidPaymentCount: paid.rows[0]?.count || 0,
          totalPointsMinted: minted.rows[0]?.total || 0,
          pointsInCirculation: circulation.rows[0]?.total || 0,
          paidProgramCount: paidPrograms.rows[0]?.count || 0,
          adminMintTreasury: Number(treasury.rows[0]?.balance || 0),
        });
      } catch (error) {
        console.error("Could not load wallet summary:", error.message);
        res.status(500).json({ error: "Could not load wallet summary" });
      }
    },
  );
}
