import "server-only";
import { cookies } from "next/headers";
import { type D1, getDb, newId, now } from "./db";

/**
 * Member accounts, Cloudflare-native: email + password (PBKDF2-SHA256, 100,000 rounds, the most
 * Workers allows), sessions as random tokens stored only as SHA-256 hashes, in an HttpOnly cookie.
 * At opening, members check out through Shopify with the same email.
 */

export type Member = {
  id: string;
  email: string;
  name: string;
  posting: string | null;
  inner_circle: number;
  created_at: string;
};

const COOKIE = "mw_session";
const SESSION_DAYS = 30;
const ROUNDS = 100_000;

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer | Uint8Array) =>
  Array.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
const unhex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));

async function pbkdf2(password: string, salt: Uint8Array, rounds: number) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: rounds },
    key,
    256,
  );
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return ["pbkdf2", ROUNDS, hex(salt), hex(await pbkdf2(password, salt, ROUNDS))].join(":");
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, rounds, salt, hash] = stored.split(":");
  if (scheme !== "pbkdf2" || !salt || !hash) return false;
  const got = hex(await pbkdf2(password, unhex(salt), Number(rounds)));
  // Constant-time compare.
  let diff = got.length ^ hash.length;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ (hash.charCodeAt(i) || 0);
  return diff === 0;
}

export const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));

export const normaliseEmail = (raw: unknown) => String(raw ?? "").trim().toLowerCase();
export const validEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export async function startSession(db: D1, memberId: string) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db
    .prepare("INSERT INTO sessions (token_hash, member_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .bind(await sha256(token), memberId, expires.toISOString(), now())
    .run();
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  jar.delete(COOKIE);
  const db = await getDb();
  if (db && token) await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
}

/** The signed-in member, or null. */
export async function currentMember(): Promise<Member | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const db = await getDb();
  if (!db) return null;
  return db
    .prepare(
      `SELECT m.id, m.email, m.name, m.posting, m.inner_circle, m.created_at
       FROM sessions s JOIN members m ON m.id = s.member_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(await sha256(token), now())
    .first<Member>();
}

export async function createMember(
  db: D1,
  input: { email: string; name: string; password: string; posting: string | null; innerCircle: boolean },
) {
  const id = newId();
  const at = now();
  await db
    .prepare(
      `INSERT INTO members (id, email, name, password_hash, posting, inner_circle, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, input.email, input.name, await hashPassword(input.password), input.posting, input.innerCircle ? 1 : 0, at, at)
    .run();
  return id;
}

/**
 * The house view: members whose email is listed in the ADMIN_EMAILS secret (comma separated) AND
 * who have proved they read that inbox (a password reset code, see resetPassword). Sign-up does not
 * check the address, so the email alone is not enough.
 */
export const isAdminEmail = (email: string) =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email);

export async function isHouse(m: Member | null): Promise<boolean> {
  if (!m || !isAdminEmail(m.email)) return false;
  const db = await getDb();
  if (!db) return false;
  return Boolean(await db.prepare("SELECT 1 AS x FROM verified_emails WHERE email = ?").bind(m.email).first());
}

export async function markVerified(db: D1, email: string) {
  await db
    .prepare("INSERT INTO verified_emails (email, verified_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING")
    .bind(email, now())
    .run();
}
