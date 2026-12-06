"use server";

import { getDb, now } from "@/lib/db";
import { unsubscribeAll } from "@/lib/email/send";
import { verifyEmailToken } from "@/lib/email/tokens";

export type PrefsState = { ok: boolean; message: string | null; at?: number };

const who = (fd: FormData) => verifyEmailToken(String(fd.get("t") ?? ""), process.env.EMAIL_SIGNING_KEY?.trim() ?? "");

export async function savePrefs(_prev: PrefsState, fd: FormData): Promise<PrefsState> {
  const email = await who(fd);
  if (!email) return { ok: false, message: "This link is no longer valid. Use the link in a newer email, or write to us.", at: Date.now() };
  const db = await getDb();
  if (!db) return { ok: false, message: "Please try again shortly.", at: Date.now() };
  if (fd.get("all") === "1") {
    await unsubscribeAll(db, email);
    return { ok: true, message: "Done. You will only get emails about your account, if you have one.", at: Date.now() };
  }
  const letters = fd.get("letters") === "on" ? 1 : 0;
  const paused = fd.get("paused") === "on" ? 1 : 0;
  await db.batch([
    db
      .prepare(
        `INSERT INTO email_prefs (email, letters, paused, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(email) DO UPDATE SET letters = excluded.letters, paused = excluded.paused, updated_at = excluded.updated_at`,
      )
      .bind(email, letters, paused, now()),
    letters
      ? db.prepare("UPDATE inner_circle SET left_at = NULL WHERE email = ?").bind(email)
      : db.prepare("UPDATE inner_circle SET left_at = ? WHERE email = ? AND left_at IS NULL").bind(now(), email),
  ]);
  return { ok: true, message: "Saved.", at: Date.now() };
}
