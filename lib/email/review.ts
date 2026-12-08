import "server-only";
import { now, type D1 } from "../db";
import { sendEmail } from "./send";
import { answer } from "./templates";

/**
 * Deciding on an AI-drafted reply. The house view (/account/house) and Rome's outbox both
 * come through here, so an approval from either sends through the same sendEmail path:
 * suppressions, preferences, caps and the email_log idempotency key all apply.
 */

type DraftRow = { id: string; to_email: string; name: string; subject: string; heading: string; paragraphs: string };
export type Edits = { subject: string; heading: string; paragraphs: string[] };
export type Decision =
  | { ok: true; status: "approved" | "rejected" }
  | { ok: false; code: "not-pending" | "invalid" | "not-sent"; reason: string };

export async function approveDraftRecord(db: D1, id: string, edits?: Edits): Promise<Decision> {
  const d = await db.prepare("SELECT * FROM drafts WHERE id = ? AND status = 'pending'").bind(id).first<DraftRow>();
  if (!d) return { ok: false, code: "not-pending", reason: "That draft is not waiting any more." };
  let stored: string[] = [];
  try {
    stored = JSON.parse(d.paragraphs) as string[];
  } catch {}
  const subject = (edits?.subject ?? d.subject).trim().slice(0, 120);
  const heading = (edits?.heading ?? d.heading).trim().slice(0, 80);
  const paragraphs = (edits?.paragraphs ?? stored).filter((p) => typeof p === "string" && p.trim()).slice(0, 8);
  if (!subject || !heading || !paragraphs.length) return { ok: false, code: "invalid", reason: "The draft needs a subject, a heading and a paragraph." };
  const res = await sendEmail({
    to: d.to_email,
    key: `answer:${d.id}`,
    db,
    build: answer({ name: d.name, subject, preheader: paragraphs[0].slice(0, 100), heading, paragraphs }),
  });
  const sent = res.status === "sent" || res.status === "duplicate";
  await db
    .prepare("UPDATE drafts SET status = ?, subject = ?, heading = ?, paragraphs = ?, failures = ?, decided_at = ? WHERE id = ?")
    .bind(sent ? "approved" : "pending", subject, heading, JSON.stringify(paragraphs), sent ? null : `send ${res.status}: ${res.reason ?? ""}`, now(), id)
    .run();
  return sent ? { ok: true, status: "approved" } : { ok: false, code: "not-sent", reason: `Not sent (${res.status}${res.reason ? `: ${res.reason}` : ""}).` };
}

export async function rejectDraftRecord(db: D1, id: string): Promise<Decision> {
  const d = await db.prepare("SELECT id FROM drafts WHERE id = ? AND status = 'pending'").bind(id).first<{ id: string }>();
  if (!d) return { ok: false, code: "not-pending", reason: "That draft is not waiting any more." };
  await db.prepare("UPDATE drafts SET status = 'rejected', decided_at = ? WHERE id = ? AND status = 'pending'").bind(now(), id).run();
  return { ok: true, status: "rejected" };
}
