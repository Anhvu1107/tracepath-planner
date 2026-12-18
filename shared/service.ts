import { installAccess } from "./access.ts";
import { createHash } from "node:crypto";
import Fastify from "fastify";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";

import type { Domain, Snapshot } from "./contracts.ts";
import type { FastifyInstance } from "fastify";
type Table = "plan";
export function createService<State, Action extends { type: string }>(
  file: string,
  table: Table,
  { initial, apply, schema, report }: Domain<State, Action>,
  extend?: (
    api: FastifyInstance,
    resource: string,
    read: () => Snapshot<State>,
  ) => void,
) {
  if (!/^[a-z]+$/.test(table)) throw Error("Invalid resource");
  const resource = "/api/" + table;
  const request = z.strictObject({
    version: z.int().nonnegative(),
    action: schema,
  });
  const api = Fastify({ bodyLimit: 128 * 1024 });
  const db = new DatabaseSync(file);
  db.exec(`
 PRAGMA busy_timeout=3000;
 PRAGMA foreign_keys=ON;
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS ${table}_history (
 version INTEGER PRIMARY KEY,
 operation TEXT NOT NULL,
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),
 recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
 ) STRICT;
 CREATE TABLE IF NOT EXISTS ${table}_receipts (
 request_key TEXT PRIMARY KEY,
 fingerprint TEXT NOT NULL,
 version INTEGER NOT NULL UNIQUE REFERENCES ${table}_history(version)
 ) STRICT;`);
  db.prepare(
    `INSERT OR IGNORE INTO ${table}_history VALUES(0,'seed',?,CURRENT_TIMESTAMP)`,
  ).run(JSON.stringify(initial));
  const access = installAccess(api, db, resource);
  const latest = db.prepare(
    `SELECT version,snapshot FROM ${table}_history ORDER BY version DESC LIMIT 1`,
  );
  function read() {
    const row = latest.get()!;
    return {
      version: Number(row.version),
      state: JSON.parse(String(row.snapshot)) as State,
    };
  }
  api.addHook("onClose", async () => db.close());
  extend?.(api, resource, read);
  api.get(resource, async () => read());
  api.get(resource + "/report", async () => {
    const { version, state } = read();
    return { version, report: report(state) };
  });
  api.get(resource + "/history", async () =>
    db
      .prepare(
        `SELECT version,operation,recorded_at FROM ${table}_history ORDER BY version DESC LIMIT 30`,
      )
      .all(),
  );
  api.post(resource, async (req, reply) => {
    const parsed = request.safeParse(req.body);
    if (!parsed.success)
      return reply.code(400).send({ message: parsed.error.issues[0].message });
    const { version, action } = parsed.data;
    const key = req.headers["idempotency-key"];
    if (
      key !== undefined &&
      (typeof key !== "string" || !/^[A-Za-z0-9_-]{8,100}$/.test(key))
    )
      return reply.code(400).send({ message: "Invalid idempotency key." });
    const fingerprint = createHash("sha256")
      .update(JSON.stringify(parsed.data))
      .digest("hex");
    // Acquire the writer lock before reading. No I/O or await inside the transaction.
    db.exec("BEGIN IMMEDIATE");
    try {
      const actor = access.current(req);
      if (!actor || actor.role === "viewer")
        return reply.code(403).send({ message: "Write access required." });
      const receiptKey = actor.id + ":" + key;
      const current = read();
      // Look for a receipt before testing the revision so a retry still works after other writes.
      if (key) {
        const receipt = db
          .prepare(
            `SELECT fingerprint,version FROM ${table}_receipts WHERE request_key=?`,
          )
          .get(receiptKey);
        if (receipt) {
          if (receipt.fingerprint !== fingerprint) {
            reply.code(409);
            return { message: "This key belongs to a different command." };
          }
          reply
            .header("Idempotency-Replayed", "true")
            .header("Committed-Version", String(receipt.version));
          return current;
        }
      }
      if (current.version !== version) {
        reply.code(409);
        return {
          message: "Newer changes loaded. Check your selection and retry.",
        };
      }
      let state: State;
      try {
        state = apply(current.state, action, version + 1);
      } catch (err) {
        if (!(err instanceof RangeError)) throw err;
        reply.code(422);
        return { message: err.message };
      }
      db.prepare(
        `INSERT INTO ${table}_history(version,operation,snapshot) VALUES (?,?,?)`,
      ).run(version + 1, action.type, JSON.stringify(state));
      if (key)
        db.prepare(`INSERT INTO ${table}_receipts VALUES (?,?,?)`).run(
          receiptKey,
          fingerprint,
          version + 1,
        );
      access.audit(actor.username, action.type, "v" + (version + 1));
      db.exec("COMMIT");
      reply.header("Committed-Version", String(version + 1));
      return { version: version + 1, state };
    } finally {
      if (db.isTransaction) db.exec("ROLLBACK");
    }
  });
  return Object.assign(api, { setupKey: access.setupKey });
}
