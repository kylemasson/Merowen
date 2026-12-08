"use server";

import { revalidatePath } from "next/cache";
import { getDb, newId, now } from "@/lib/db";
import { currentMember, isHouse } from "@/lib/members";
import { sendEmail } from "@/lib/email/send";
import { answer } from "@/lib/email/templates";

async function house() {
  if (!isHouse(await currentMember())) throw new Error("Not allowed");
  const db = await getDb();
  if (!db) throw new Error("No database");
  return db;
}

const paras = (raw: FormDataEntryValue | null) =>
  String(raw ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, 8);

/** Send a drafted reply, as edited by the house. Nothing the AI wrote goes out without this. */
export async function approveDraft(fd: FormData) {
  const db = await house();
  const id = String(fd.get("id") ?? "");
  const d = await db.prepare("SELECT * FROM drafts WHERE id = ? AND status = 'pending'").bind(id).first<{ id: string; to_email: string; name: string }>();
  if (!d) return;
  const subject = String(fd.get("subject") ?? "").trim().slice(0, 120);
  const heading = String(fd.get("heading") ?? "").trim().slice(0, 80);
  const paragraphs = paras(fd.get("paragraphs"));
  if (!subject || !heading || !paragraphs.length) return;
  const res = await sendEmail({
    to: d.to_email,
    key: `answer:${d.id}`,
    db,
    build: answer({ name: d.name, subject, preheader: paragraphs[0].slice(0, 100), heading, paragraphs }),
  });
  await db
    .prepare("UPDATE drafts SET status = ?, subject = ?, heading = ?, paragraphs = ?, failures = ?, decided_at = ? WHERE id = ?")
    .bind(res.status === "sent" || res.status === "duplicate" ? "approved" : "pending", subject, heading, JSON.stringify(paragraphs), res.status === "sent" || res.status === "duplicate" ? null : `send ${res.status}: ${res.reason ?? ""}`, now(), id)
    .run();
  revalidatePath("/account/house");
}

export async function rejectDraft(fd: FormData) {
  const db = await house();
  await db.prepare("UPDATE drafts SET status = 'rejected', decided_at = ? WHERE id = ? AND status = 'pending'").bind(now(), String(fd.get("id") ?? "")).run();
  revalidatePath("/account/house");
}

/** A letter to the Inner Circle. "send" queues it for the daily run, which holds it until a postal address is set. */
export async function saveLetter(fd: FormData) {
  const db = await house();
  const subject = String(fd.get("subject") ?? "").trim().slice(0, 120);
  const heading = String(fd.get("heading") ?? "").trim().slice(0, 80);
  const paragraphs = paras(fd.get("paragraphs"));
  if (!subject || !heading || !paragraphs.length) return;
  const label = String(fd.get("button_label") ?? "").trim().slice(0, 40) || null;
  const href = String(fd.get("button_href") ?? "").trim();
  const safeHref = /^https:\/\/merowen\.com(\/|$)/.test(href) ? href : null;
  await db
    .prepare("INSERT INTO letters (id, subject, preheader, heading, paragraphs, button_label, button_href, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(newId(), subject, paragraphs[0].slice(0, 100), heading, JSON.stringify(paragraphs), safeHref ? label : null, safeHref, fd.get("send") === "1" ? "sending" : "draft", now())
    .run();
  revalidatePath("/account/house");
}

export async function letterStatus(fd: FormData) {
  const db = await house();
  const to = fd.get("to") === "sending" ? "sending" : "draft";
  await db.prepare("UPDATE letters SET status = ? WHERE id = ? AND status IN ('draft', 'sending')").bind(to, String(fd.get("id") ?? "")).run();
  revalidatePath("/account/house");
}

export async function blockAddress(fd: FormData) {
  const db = await house();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  if (fd.get("undo") === "1") await db.prepare("DELETE FROM suppressions WHERE email = ?").bind(email).run();
  else await db.prepare("INSERT INTO suppressions (email, reason, created_at) VALUES (?, 'manual', ?) ON CONFLICT(email) DO NOTHING").bind(email, now()).run();
  revalidatePath("/account/house");
}
