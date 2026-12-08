import "server-only";
import { getDb, now, type D1 } from "../db";
import { MAIL, TBC, siteUrl } from "../site";
import { renderEmail } from "./layout";
import { decide, realPostalAddress, type Category } from "./policy";
import { signEmailToken } from "./tokens";
import type { Built, Ctx } from "./templates";

/**
 * The one way the site sends email. Every send:
 *  1. is logged first in email_log under a unique key, and the same key goes to Resend as its
 *     Idempotency-Key, so a re-run can never send twice;
 *  2. passes the policy (suppressions, preferences, caps, postal address for letters);
 *  3. carries Reply-To support@ and, for list mail, RFC 8058 one-click unsubscribe headers.
 * With no RESEND_API_KEY nothing is sent and the log says so; the site carries on.
 */

export const mailReady = () => Boolean(process.env.RESEND_API_KEY?.trim());
const signingKey = () => process.env.EMAIL_SIGNING_KEY?.trim() ?? "";
export const postalAddress = () => realPostalAddress(process.env.POSTAL_ADDRESS ?? TBC.address);

const MEMBER_CATS: Category[] = ["list", "reply", "letter"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function linksFor(email: string): Promise<Pick<Ctx, "unsubscribeUrl" | "preferencesUrl">> {
  const secret = signingKey();
  if (!secret) {
    return {
      unsubscribeUrl: `mailto:${MAIL.support}?subject=Unsubscribe`,
      preferencesUrl: `${siteUrl()}/account`,
    };
  }
  const t = await signEmailToken(email, secret);
  return {
    unsubscribeUrl: `${siteUrl()}/api/email/unsubscribe?t=${t}`,
    preferencesUrl: `${siteUrl()}/email/preferences?t=${t}`,
  };
}

export type SendResult = { status: "sent" | "duplicate" | "skipped" | "failed" | "dry-run"; reason?: string; key: string };

export async function sendEmail(o: {
  to: string;
  key: string;
  build: (ctx: Ctx) => Built & { to?: string };
  dryRun?: boolean;
  db?: D1 | null;
}): Promise<SendResult> {
  const db = o.db === undefined ? await getDb() : o.db;
  const links = await linksFor(o.to);
  const ctx: Ctx = { ...links, postalAddress: postalAddress() };
  const built = o.build(ctx);
  const to = (built.to ?? o.to).toLowerCase();
  const key = o.key.slice(0, 250);

  if (db) {
    const prior = await db.prepare("SELECT status FROM email_log WHERE key = ?").bind(key).first<{ status: string }>();
    if (prior?.status === "sent") return { status: "duplicate", key };

    const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const today = new Date().toISOString().slice(0, 10);
    const [sup, prefs, count, recent] = await Promise.all([
      db.prepare("SELECT reason FROM suppressions WHERE email = ?").bind(to).first<{ reason: string }>(),
      db.prepare("SELECT letters, paused FROM email_prefs WHERE email = ?").bind(to).first<{ letters: number; paused: number }>(),
      db
        .prepare(`SELECT COUNT(*) AS n FROM email_log WHERE status = 'sent' AND sent_at >= ? AND category IN (${MEMBER_CATS.map(() => "?").join(",")})`)
        .bind(today, ...MEMBER_CATS)
        .first<{ n: number }>(),
      db
        .prepare("SELECT category, sent_at AS at FROM email_log WHERE to_email = ? AND status = 'sent' AND sent_at >= ?")
        .bind(to, since)
        .all<{ category: Category; at: string }>(),
    ]);
    const verdict = decide({
      category: built.category,
      suppressed: Boolean(sup),
      prefs: { letters: prefs ? prefs.letters === 1 : true, paused: prefs?.paused === 1 },
      postalAddress: ctx.postalAddress,
      sentToday: count?.n ?? 0,
      recentToSameAddress: recent.results,
      now: new Date(),
    });
    if (!verdict.send) {
      await log(db, key, built, to, "skipped", verdict.reason);
      return { status: "skipped", reason: verdict.reason, key };
    }
  }

  if (o.dryRun) return { status: "dry-run", key };

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    if (db) await log(db, key, built, to, "failed", "RESEND_API_KEY not set");
    return { status: "failed", reason: "RESEND_API_KEY not set", key };
  }
  if (db) await log(db, key, built, to, "queued", null);

  const { html, text } = renderEmail(built.data);
  const listMail = built.category === "list" || built.category === "letter";
  const body = {
    from: built.from,
    to: [to],
    subject: built.subject,
    html,
    text,
    reply_to: built.replyTo ?? MAIL.support,
    ...(listMail && links.unsubscribeUrl?.startsWith("https://")
      ? {
          headers: {
            "List-Unsubscribe": `<${links.unsubscribeUrl}>, <mailto:${MAIL.support}?subject=Unsubscribe>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        }
      : {}),
  };

  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const json = (await res.json().catch(() => ({}))) as { id?: string };
        if (db) {
          await db
            .prepare("UPDATE email_log SET status = 'sent', reason = NULL, resend_id = ?, sent_at = ? WHERE key = ?")
            .bind(json.id ?? null, now(), key)
            .run();
        }
        return { status: "sent", key };
      }
      lastError = `${res.status} ${(await res.text()).slice(0, 200)}`;
      if (res.status !== 429 && res.status < 500) break;
    } catch (err) {
      lastError = String(err).slice(0, 200);
    }
    await sleep(1200);
  }
  console.error("sendEmail:", built.kind, lastError);
  if (db) await log(db, key, built, to, "failed", lastError);
  return { status: "failed", reason: lastError, key };
}

async function log(db: D1, key: string, b: Built, to: string, status: string, reason: string | null) {
  await db
    .prepare(
      `INSERT INTO email_log (key, kind, category, to_email, status, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET status = excluded.status, reason = excluded.reason`,
    )
    .bind(key, b.kind, b.category, to, status, reason, now())
    .run();
}

/** Several sends in a row, paced 600 ms apart, because back-to-back sends hit Resend's rate limit. */
export async function sendPaced(items: Parameters<typeof sendEmail>[0][]) {
  const out: SendResult[] = [];
  for (const [i, item] of items.entries()) {
    if (i) await sleep(600);
    out.push(await sendEmail(item));
  }
  return out;
}

/** Run work after the response, where the platform allows it (Cloudflare waitUntil); otherwise inline. */
export async function later(work: Promise<unknown>) {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { ctx } = await getCloudflareContext({ async: true });
    ctx.waitUntil(work.catch((err) => console.error("later:", err)));
  } catch {
    await work.catch((err) => console.error("later:", err));
  }
}

/** Letters off and paused: used by one-click unsubscribe and the preferences page. Also leaves the Inner Circle list. */
export async function unsubscribeAll(db: D1, email: string) {
  const e = email.toLowerCase();
  await db.batch([
    db
      .prepare(
        `INSERT INTO email_prefs (email, letters, paused, updated_at) VALUES (?, 0, 1, ?)
         ON CONFLICT(email) DO UPDATE SET letters = 0, paused = 1, updated_at = excluded.updated_at`,
      )
      .bind(e, now()),
    db.prepare("UPDATE inner_circle SET left_at = ? WHERE email = ? AND left_at IS NULL").bind(now(), e),
    db.prepare("UPDATE members SET inner_circle = 0, updated_at = ? WHERE email = ?").bind(now(), e),
  ]);
}
