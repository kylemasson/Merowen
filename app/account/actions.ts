"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { allow, getDb, newId, now, type D1 } from "@/lib/db";
import {
  createMember,
  currentMember,
  endSession,
  hashPassword,
  normaliseEmail,
  startSession,
  validEmail,
  verifyPassword,
} from "@/lib/members";
import { POSTINGS } from "@/lib/catalog";
import { CONTACT_TOPICS as TOPICS } from "@/lib/site";

/** `values` hands typed fields back after a failed submit, because React clears the form when an action returns. */
export type FormState = { ok: boolean; message: string | null; at?: number; values?: Record<string, string> };

const done = (ok: boolean, message: string | null): FormState => ({ ok, message, at: Date.now() });
const CLOSED = "Sign-ups open shortly. Nothing was saved, so please try again later.";
const BUSY = "Too many tries. Please wait a few minutes and try again.";
const MIN_PASSWORD = 10;

const clientIp = async () => (await headers()).get("cf-connecting-ip") ?? "local";
const postingOrNull = (raw: unknown) => {
  const v = String(raw ?? "");
  return POSTINGS.some((p) => p.handle === v) ? v : null;
};
const isBot = (fd: FormData) => String(fd.get("company") ?? "") !== "";
const safeNext = (raw: unknown) => {
  const v = String(raw ?? "");
  return v.startsWith("/") && !v.startsWith("//") ? v : "/account";
};

async function setInnerCircle(db: D1, email: string, on: boolean, posting: string | null, source: string) {
  if (on) {
    await db
      .prepare(
        `INSERT INTO inner_circle (email, posting, source, created_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(email) DO UPDATE SET left_at = NULL, posting = COALESCE(excluded.posting, inner_circle.posting)`,
      )
      .bind(email, posting, source, now())
      .run();
  } else {
    await db.prepare("UPDATE inner_circle SET left_at = ? WHERE email = ? AND left_at IS NULL").bind(now(), email).run();
  }
}

/** The Inner Circle list: anyone can join with an email; no account needed. */
export async function joinInnerCircle(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = normaliseEmail(fd.get("email"));
  if (!validEmail(email)) return done(false, "That email address does not look right.");
  if (isBot(fd)) return done(true, "Noted. You are on the list for 2028.");
  const db = await getDb();
  if (!db) return done(false, CLOSED);
  try {
    if (!(await allow(db, `list:${await clientIp()}`, 20, 60))) return done(false, BUSY);
    const source = String(fd.get("source") ?? "site").slice(0, 60);
    await setInnerCircle(db, email, true, postingOrNull(fd.get("posting")), source);
  } catch (err) {
    console.error("joinInnerCircle:", err);
    return done(false, "That did not go through. Please try again.");
  }
  return done(true, "Noted. You are on the list for 2028. We write rarely.");
}

export async function signUp(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = normaliseEmail(fd.get("email"));
  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  const password = String(fd.get("password") ?? "");
  const posting = postingOrNull(fd.get("posting"));
  const innerCircle = fd.get("innerCircle") === "on";
  const keep = (st: FormState): FormState => ({ ...st, values: { email, name, posting: posting ?? "", innerCircle: innerCircle ? "on" : "" } });
  if (!validEmail(email)) return keep(done(false, "That email address does not look right."));
  if (password.length < MIN_PASSWORD) return keep(done(false, `Use at least ${MIN_PASSWORD} characters for your password.`));
  if (fd.get("terms") !== "on") return keep(done(false, "Please accept the terms and privacy notice to open an account."));
  if (isBot(fd)) return keep(done(false, CLOSED));
  const db = await getDb();
  if (!db) return keep(done(false, CLOSED));
  try {
    if (!(await allow(db, `join:${await clientIp()}`, 10, 60))) return keep(done(false, BUSY));
    const exists = await db.prepare("SELECT 1 AS x FROM members WHERE email = ?").bind(email).first();
    if (exists) return keep(done(false, "An account already uses that email. Sign in instead."));
    const id = await createMember(db, { email, name, password, posting, innerCircle });
    if (innerCircle) await setInnerCircle(db, email, true, posting, "account");
    await startSession(db, id);
  } catch (err) {
    console.error("signUp:", err);
    return keep(done(false, "Your account could not be opened. Please try again."));
  }
  redirect("/account?welcome=1");
}

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = normaliseEmail(fd.get("email"));
  const password = String(fd.get("password") ?? "");
  const keep = (st: FormState): FormState => ({ ...st, values: { email } });
  if (!validEmail(email) || !password) return keep(done(false, "Enter your email and password."));
  const db = await getDb();
  if (!db) return done(false, "Accounts open shortly. Please try again later.");
  try {
    if (!(await allow(db, `signin:${email}`, 8, 15)) || !(await allow(db, `signin-ip:${await clientIp()}`, 30, 15))) {
      return keep(done(false, BUSY));
    }
    const row = await db
      .prepare("SELECT id, password_hash FROM members WHERE email = ?")
      .bind(email)
      .first<{ id: string; password_hash: string }>();
    if (!row || !(await verifyPassword(password, row.password_hash))) {
      return keep(done(false, "That email and password do not match an account."));
    }
    await startSession(db, row.id);
  } catch (err) {
    console.error("signIn:", err);
    return keep(done(false, "Sign-in did not go through. Please try again."));
  }
  redirect(safeNext(fd.get("next")));
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function updateProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const member = await currentMember();
  const db = await getDb();
  if (!member || !db) return done(false, "Please sign in again.");
  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  const posting = postingOrNull(fd.get("posting"));
  const innerCircle = fd.get("innerCircle") === "on";
  try {
    await db
      .prepare("UPDATE members SET name = ?, posting = ?, inner_circle = ?, updated_at = ? WHERE id = ?")
      .bind(name, posting, innerCircle ? 1 : 0, now(), member.id)
      .run();
    await setInnerCircle(db, member.email, innerCircle, posting, "account");
  } catch (err) {
    console.error("updateProfile:", err);
    return done(false, "That could not be saved. Please try again.");
  }
  return done(true, "Saved.");
}

export async function changePassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const member = await currentMember();
  const db = await getDb();
  if (!member || !db) return done(false, "Please sign in again.");
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (next.length < MIN_PASSWORD) return done(false, `Use at least ${MIN_PASSWORD} characters for your new password.`);
  try {
    if (!(await allow(db, `pw:${member.id}`, 8, 15))) return done(false, BUSY);
    const row = await db.prepare("SELECT password_hash FROM members WHERE id = ?").bind(member.id).first<{ password_hash: string }>();
    if (!row || !(await verifyPassword(current, row.password_hash))) return done(false, "Your current password is not right.");
    await db
      .prepare("UPDATE members SET password_hash = ?, updated_at = ? WHERE id = ?")
      .bind(await hashPassword(next), now(), member.id)
      .run();
    // Sign out every other device.
    await db.prepare("DELETE FROM sessions WHERE member_id = ?").bind(member.id).run();
    await startSession(db, member.id);
  } catch (err) {
    console.error("changePassword:", err);
    return done(false, "That could not be saved. Please try again.");
  }
  return done(true, "Password changed. Other devices have been signed out.");
}

export async function deleteAccount(_prev: FormState, fd: FormData): Promise<FormState> {
  const member = await currentMember();
  const db = await getDb();
  if (!member || !db) return done(false, "Please sign in again.");
  const password = String(fd.get("password") ?? "");
  try {
    const row = await db.prepare("SELECT password_hash FROM members WHERE id = ?").bind(member.id).first<{ password_hash: string }>();
    if (!row || !(await verifyPassword(password, row.password_hash))) return done(false, "That password is not right.");
    await db.batch([
      db.prepare("DELETE FROM sessions WHERE member_id = ?").bind(member.id),
      db.prepare("DELETE FROM inner_circle WHERE email = ?").bind(member.email),
      db.prepare("DELETE FROM members WHERE id = ?").bind(member.id),
    ]);
    await endSession();
  } catch (err) {
    console.error("deleteAccount:", err);
    return done(false, "Your account could not be closed. Please try again.");
  }
  redirect("/account/closed");
}

export async function sendMessage(_prev: FormState, fd: FormData): Promise<FormState> {
  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  const email = normaliseEmail(fd.get("email"));
  const topic = (TOPICS as readonly string[]).includes(String(fd.get("topic"))) ? String(fd.get("topic")) : "General";
  const body = String(fd.get("body") ?? "").trim().slice(0, 4000);
  const keep = (st: FormState): FormState => (st.ok ? st : { ...st, values: { name, email, topic, body } });
  if (!name) return keep(done(false, "Please add your name."));
  if (!validEmail(email)) return keep(done(false, "That email address does not look right."));
  if (body.length < 10) return keep(done(false, "Please write a little more so we can help."));
  if (isBot(fd)) return done(true, "Thank you. We have your message.");
  const db = await getDb();
  if (!db) return keep(done(false, "The form opens shortly. Nothing was sent, so please try again later."));
  try {
    if (!(await allow(db, `msg:${await clientIp()}`, 5, 60))) return keep(done(false, BUSY));
    await db
      .prepare("INSERT INTO messages (id, name, email, topic, body, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(newId(), name, email, topic, body, now())
      .run();
  } catch (err) {
    console.error("sendMessage:", err);
    return keep(done(false, "That did not go through. Please try again."));
  }
  return done(true, "Thank you. We have your message and will reply from Park City.");
}
