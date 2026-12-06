import { getDb, type D1 } from "@/lib/db";
import { postalAddress } from "@/lib/email/send";
import { approveDraftRecord, rejectDraftRecord } from "@/lib/email/review";
import { draftItem, handleOutbox, letterItem, sentItem, type DecideResult, type Item, type OutboxDeps } from "@/lib/email/outbox";
import { sameSecret } from "@/lib/email/tokens";
import { MAIL, siteUrl } from "@/lib/site";

/**
 * Rome outbox v1 (see lib/email/outbox.ts). Kyle's Rome dashboard reads what merowen.com is
 * about to send and can approve or reject AI-drafted replies. Approvals go through
 * lib/email/review.ts, the same path as the house view, so every send check still applies.
 * Off (404) until the ROME_OUTBOX_KEY secret is set.
 */
export const dynamic = "force-dynamic";

const LETTER_BATCH = 60; // matches sendLetters in lib/email/ops.ts

async function list(db: D1 | null): Promise<Item[]> {
  if (!db) return [];
  const review = `${siteUrl().replace(/^http:/, "https:")}/account/house`;
  const [drafts, letters, sent, eligible] = await Promise.all([
    db
      .prepare("SELECT id, to_email, subject, paragraphs, created_at FROM drafts WHERE status = 'pending' ORDER BY created_at LIMIT 100")
      .all<{ id: string; to_email: string; subject: string; paragraphs: string; created_at: string }>(),
    db
      .prepare("SELECT id, subject, paragraphs, created_at FROM letters WHERE status = 'sending' ORDER BY created_at LIMIT 20")
      .all<{ id: string; subject: string; paragraphs: string; created_at: string }>(),
    db
      .prepare("SELECT key, kind, to_email, sent_at, created_at FROM email_log WHERE status = 'sent' ORDER BY sent_at DESC LIMIT 50")
      .all<{ key: string; kind: string; to_email: string; sent_at: string | null; created_at: string }>(),
    // Read-only preview of the next daily run (lib/email/ops.ts dailyRun). Not dailyRun(true):
    // its dry run still writes "skipped" rows to email_log, and this endpoint must never write.
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM inner_circle ic
         WHERE ic.left_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM email_log g WHERE g.key = 'letter:' || ? || ':' || ic.email AND g.status IN ('sent', 'skipped'))`,
      )
      .bind((await db.prepare("SELECT id FROM letters WHERE status = 'sending' ORDER BY created_at LIMIT 1").first<{ id: string }>())?.id ?? "")
      .first<{ n: number }>(),
  ]);

  const items: Item[] = drafts.results.map((d) => draftItem(d, `${review}#drafts`));
  items.push(...letters.results.map((l) => letterItem(l, review)));

  const today = new Date().toISOString().slice(0, 10);
  if (drafts.results.length) {
    items.push({
      id: `next:digest:${today}`,
      kind: "next_run",
      to: MAIL.support,
      subject: `Review digest: ${drafts.results.length} draft${drafts.results.length === 1 ? "" : "s"} waiting`,
      preview: null,
      by_ai: false,
      status: "due at the daily run",
      review_url: `${review}#drafts`,
      at: new Date().toISOString(),
    });
  }
  const next = letters.results[0];
  if (next) {
    const n = Math.min(eligible?.n ?? 0, LETTER_BATCH);
    items.push({
      id: `next:letter:${next.id}`,
      kind: "next_run",
      to: `${n} Inner Circle member${n === 1 ? "" : "s"}`,
      subject: next.subject.slice(0, 200),
      preview: null,
      by_ai: false,
      status: !postalAddress() ? "held: no postal address" : n ? "due at the daily run" : "finished at the next run",
      review_url: review,
      at: new Date().toISOString(),
    });
  }
  items.push(...sent.results.map(sentItem));
  return items;
}

function deps(): OutboxDeps {
  const noDb: DecideResult = { ok: false, code: "no-db", reason: "No database" };
  return {
    key: process.env.ROME_OUTBOX_KEY?.trim() ?? "",
    same: sameSecret,
    // The database is opened only after the key has been checked.
    list: async () => list(await getDb()),
    approve: async (id) => {
      const db = await getDb();
      return db ? approveDraftRecord(db, id) : noDb;
    },
    reject: async (id) => {
      const db = await getDb();
      return db ? rejectDraftRecord(db, id) : noDb;
    },
  };
}

export async function GET(req: Request) {
  return handleOutbox(req, deps());
}

export async function POST(req: Request) {
  return handleOutbox(req, deps());
}
