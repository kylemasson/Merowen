import "server-only";
import { getDb, now, type D1 } from "../db";
import { MAIL } from "../site";
import { renderEmail } from "./layout";
import { contentKey } from "./policy";
import { aiMode } from "./ai";
import { mailReady, postalAddress, sendEmail, sendPaced } from "./send";
import { inboundTest, letter, proofs, reviewDigest, type Ctx } from "./templates";

/** The jobs the checks and the daily run call through /api/email/ops. */

export async function status() {
  const db = await getDb();
  return {
    db: Boolean(db),
    resend: mailReady(),
    signingKey: Boolean(process.env.EMAIL_SIGNING_KEY?.trim()),
    webhook: Boolean(process.env.RESEND_WEBHOOK_SECRET?.trim()),
    ai: aiMode(),
    postalAddress: Boolean(postalAddress()),
  };
}

/** One copy of every email, with sample data, to support@. Keys follow content, so an unchanged email goes once a day. */
export async function sendProofs(dryRun = false) {
  const day = now().slice(0, 10);
  const sampleCtx: Ctx = { postalAddress: postalAddress(), unsubscribeUrl: "https://merowen.com/email/preferences", preferencesUrl: "https://merowen.com/email/preferences" };
  const items = await Promise.all(
    proofs().map(async (build) => {
      const b = build(sampleCtx);
      const key = await contentKey(`proof:${day}:${b.kind}`, renderEmail(b.data).html);
      return {
        to: MAIL.support,
        key,
        dryRun,
        build: (ctx: Ctx) => {
          const real = build(ctx);
          // Proofs are internal, go to support@ and say so in the subject; sender and layout are the real ones.
          return { ...real, category: "internal" as const, to: MAIL.support, subject: `[Proof] ${real.subject}` };
        },
      };
    }),
  );
  return sendPaced(items);
}

export async function sendInboundTests() {
  const stamp = now().slice(0, 16).replace("T", " ") + " UTC";
  const addresses = [MAIL.hello, MAIL.support, MAIL.privacy, MAIL.noReply];
  return sendPaced(addresses.map((a) => ({ to: a, key: `inbound:${a}:${stamp}`, build: inboundTest(a, stamp) })));
}

/** The daily run: the review digest when drafts wait, then any letter that is sending, within the daily cap. */
export async function dailyRun(dryRun = false) {
  const db = await getDb();
  if (!db) return { ok: false, reason: "no database" };
  if (!dryRun) {
    // Keep the log 18 months (privacy notice); suppressions stay so we never write to those addresses again.
    await db.prepare("DELETE FROM email_log WHERE created_at < ?").bind(new Date(Date.now() - 548 * 86_400_000).toISOString()).run();
  }
  const digest = await digestDrafts(db, dryRun);
  const letters = await sendLetters(db, dryRun);
  return { ok: true, digest, letters };
}

async function digestDrafts(db: D1, dryRun: boolean) {
  const { results } = await db
    .prepare("SELECT id, name, topic, heading FROM drafts WHERE status = 'pending' ORDER BY created_at")
    .all<{ id: string; name: string; topic: string; heading: string }>();
  if (!results.length) return { waiting: 0 };
  const key = await contentKey(`digest:${now().slice(0, 10)}`, ...results.map((r) => r.id));
  const sent = await sendEmail({ to: MAIL.support, key, dryRun, db, build: reviewDigest(results) });
  return { waiting: results.length, ...sent };
}

async function sendLetters(db: D1, dryRun: boolean) {
  const { results: open } = await db
    .prepare("SELECT * FROM letters WHERE status = 'sending' ORDER BY created_at LIMIT 1")
    .all<{ id: string; subject: string; preheader: string; heading: string; paragraphs: string; button_label: string | null; button_href: string | null }>();
  const l = open[0];
  if (!l) return { letter: null };
  if (!postalAddress()) return { letter: l.id, held: "no postal address" };
  const { results: people } = await db
    .prepare(
      `SELECT ic.email FROM inner_circle ic
       WHERE ic.left_at IS NULL
         AND NOT EXISTS (SELECT 1 FROM email_log g WHERE g.key = 'letter:' || ? || ':' || ic.email AND g.status IN ('sent', 'skipped'))
       ORDER BY ic.created_at LIMIT 60`,
    )
    .bind(l.id)
    .all<{ email: string }>();
  if (!people.length) {
    if (!dryRun) await db.prepare("UPDATE letters SET status = 'done' WHERE id = ?").bind(l.id).run();
    return { letter: l.id, done: true };
  }
  const build = letter({
    id: l.id,
    subject: l.subject,
    preheader: l.preheader,
    heading: l.heading,
    paragraphs: JSON.parse(l.paragraphs) as string[],
    button: l.button_label && l.button_href ? { label: l.button_label, href: l.button_href } : undefined,
  });
  const results = await sendPaced(people.map((p) => ({ to: p.email, key: `letter:${l.id}:${p.email}`, build, dryRun, db })));
  return { letter: l.id, tried: results.length, sent: results.filter((r) => r.status === "sent").length, capped: results.some((r) => r.reason === "daily cap") };
}
