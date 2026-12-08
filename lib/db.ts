import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Members, the Inner Circle list and contact messages live in Cloudflare D1 (binding `DB`).
 * With no binding (next dev without wrangler, or a deploy before the database exists) every
 * caller gets null and the site says sign-ups are not open yet, instead of pretending to save.
 */

type D1Result<T> = { results: T[] };
type D1Prepared = {
  bind(...values: unknown[]): D1Prepared;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
};
export type D1 = {
  prepare(sql: string): D1Prepared;
  batch(statements: D1Prepared[]): Promise<unknown[]>;
  exec(sql: string): Promise<unknown>;
};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS members (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    posting TEXT,
    inner_circle INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    member_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_member ON sessions (member_id)`,
  `CREATE TABLE IF NOT EXISTS inner_circle (
    email TEXT PRIMARY KEY,
    posting TEXT,
    source TEXT NOT NULL,
    created_at TEXT NOT NULL,
    left_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    topic TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reset_codes (
    email TEXT PRIMARY KEY,
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    tries INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS attempts (
    key TEXT NOT NULL,
    at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS attempts_key ON attempts (key, at)`,
  // Email system (lib/email): preferences, the send log with idempotency keys, suppressions,
  // AI-drafted replies waiting for review, and Inner Circle letters.
  `CREATE TABLE IF NOT EXISTS email_prefs (
    email TEXT PRIMARY KEY,
    letters INTEGER NOT NULL DEFAULT 1,
    paused INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS email_log (
    key TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    category TEXT NOT NULL,
    to_email TEXT NOT NULL,
    status TEXT NOT NULL,
    reason TEXT,
    resend_id TEXT,
    created_at TEXT NOT NULL,
    sent_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS email_log_to ON email_log (to_email, sent_at)`,
  `CREATE INDEX IF NOT EXISTS email_log_sent ON email_log (status, sent_at)`,
  `CREATE TABLE IF NOT EXISTS suppressions (
    email TEXT PRIMARY KEY,
    reason TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS drafts (
    id TEXT PRIMARY KEY,
    message_id TEXT NOT NULL UNIQUE,
    to_email TEXT NOT NULL,
    name TEXT NOT NULL,
    topic TEXT NOT NULL,
    subject TEXT NOT NULL,
    preheader TEXT NOT NULL,
    heading TEXT NOT NULL,
    paragraphs TEXT NOT NULL,
    status TEXT NOT NULL,
    failures TEXT,
    created_at TEXT NOT NULL,
    decided_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS letters (
    id TEXT PRIMARY KEY,
    subject TEXT NOT NULL,
    preheader TEXT NOT NULL,
    heading TEXT NOT NULL,
    paragraphs TEXT NOT NULL,
    button_label TEXT,
    button_href TEXT,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  // Addresses whose owner has proved they read that inbox (a password reset code). The house view
  // needs one, so nobody can open it by signing up with an admin's address before the admin does.
  `CREATE TABLE IF NOT EXISTS verified_emails (
    email TEXT PRIMARY KEY,
    verified_at TEXT NOT NULL
  )`,
];

let ready: Promise<void> | null = null;

export async function getDb(): Promise<D1 | null> {
  let db: D1 | undefined;
  try {
    const { env } = await getCloudflareContext({ async: true });
    db = (env as unknown as { DB?: D1 }).DB;
  } catch {
    return null;
  }
  if (!db) return null;
  // The schema is created on first use, so a fresh database needs no separate migration step.
  ready ??= db.batch(SCHEMA.map((s) => db.prepare(s))).then(
    () => undefined,
    (err) => {
      ready = null;
      throw err;
    },
  );
  await ready;
  return db;
}

export const now = () => new Date().toISOString();
export const newId = () => crypto.randomUUID();

/** Simple per-key rate limit: at most `max` attempts in `minutes`. Returns false when over the limit. */
export async function allow(db: D1, key: string, max: number, minutes: number): Promise<boolean> {
  const since = new Date(Date.now() - minutes * 60_000).toISOString();
  const row = await db.prepare("SELECT COUNT(*) AS n FROM attempts WHERE key = ? AND at > ?").bind(key, since).first<{ n: number }>();
  if ((row?.n ?? 0) >= max) return false;
  await db.batch([
    db.prepare("INSERT INTO attempts (key, at) VALUES (?, ?)").bind(key, now()),
    db.prepare("DELETE FROM attempts WHERE at < ?").bind(new Date(Date.now() - 24 * 3600_000).toISOString()),
  ]);
  return true;
}
