/**
 * "Rome outbox v1": a read of everything merowen.com is about to send, for Kyle's Rome
 * dashboard, plus approve and reject for AI-drafted replies. Pure parts only (tested in
 * tests/email.test.ts); the route in app/api/rome/outbox wires in the database.
 *
 *   GET  Authorization: Bearer <ROME_OUTBOX_KEY>  -> { items, actions: ["approve", "reject"] }
 *   POST same header, { action, id }              -> { ok: true } or { error } (4xx/5xx)
 *
 * With no ROME_OUTBOX_KEY the endpoint answers 404, as if it did not exist.
 */

export type Item = {
  id: string;
  kind: "draft" | "queued" | "next_run" | "sent";
  to: string;
  subject: string;
  preview: string | null;
  by_ai: boolean;
  status: string;
  review_url: string | null;
  at: string;
};

export type DecideResult = { ok: true } | { ok: false; code: "not-pending" | "invalid" | "not-sent" | "no-db"; reason: string };

export type OutboxDeps = {
  key: string;
  /** Constant-time compare (sameSecret from tokens.ts). */
  same: (given: string, expected: string) => Promise<boolean>;
  list: () => Promise<Item[]>;
  approve: (id: string) => Promise<DecideResult>;
  reject: (id: string) => Promise<DecideResult>;
};

export const ACTIONS = ["approve", "reject"] as const;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function handleOutbox(req: Request, deps: OutboxDeps): Promise<Response> {
  if (!deps.key) return json({ error: "not found" }, 404);
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!(await deps.same(given, deps.key))) return json({ error: "unauthorised" }, 401);

  if (req.method === "GET") return json({ items: await deps.list(), actions: ACTIONS });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  const body = (await req.json().catch(() => null)) as { action?: unknown; id?: unknown } | null;
  const action = body?.action;
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  if ((action !== "approve" && action !== "reject") || !id || id.length > 120) return json({ error: "Send { action: 'approve' | 'reject', id }." }, 400);

  const res = await (action === "approve" ? deps.approve(id) : deps.reject(id));
  if (res.ok) return json({ ok: true });
  const status = res.code === "not-pending" ? 409 : res.code === "invalid" ? 422 : res.code === "no-db" ? 503 : 502;
  return json({ error: res.reason }, status);
}

const clip = (s: string, n: number) => s.replace(/\s+/g, " ").trim().slice(0, n);

export function paragraphsText(raw: string): string {
  try {
    const p = JSON.parse(raw) as unknown;
    return Array.isArray(p) ? p.filter((x) => typeof x === "string").join(" ") : "";
  } catch {
    return "";
  }
}

export function draftItem(d: { id: string; to_email: string; subject: string; paragraphs: string; created_at: string }, reviewUrl: string): Item {
  return {
    id: d.id,
    kind: "draft",
    to: d.to_email,
    subject: clip(d.subject, 200),
    preview: clip(paragraphsText(d.paragraphs), 300) || null,
    by_ai: true,
    status: "pending",
    review_url: reviewUrl,
    at: d.created_at,
  };
}

export function letterItem(l: { id: string; subject: string; paragraphs: string; created_at: string }, reviewUrl: string): Item {
  return {
    id: `letter:${l.id}`,
    kind: "queued",
    to: "Inner Circle",
    subject: clip(l.subject, 200),
    preview: clip(paragraphsText(l.paragraphs), 300) || null,
    by_ai: false,
    status: "queued",
    review_url: reviewUrl,
    at: l.created_at,
  };
}

const KIND_LABEL: Record<string, string> = {
  answer: "Reply to a message",
  letter: "Inner Circle letter",
  "review-digest": "Review digest",
  "account-welcome": "Account welcome",
  "inner-circle-welcome": "Inner Circle welcome",
  "contact-note": "Contact form: note to the sender",
  "contact-to-us": "Contact form: message to support",
  "reset-code": "Password reset code",
};

export function sentItem(r: { key: string; kind: string; to_email: string; sent_at: string | null; created_at: string }): Item {
  return {
    id: `sent:${r.key}`.slice(0, 120),
    kind: "sent",
    to: r.to_email,
    subject: r.kind.startsWith("letter:") ? "Inner Circle letter" : (KIND_LABEL[r.kind] ?? r.kind),
    preview: null,
    by_ai: r.kind === "answer",
    status: "sent",
    review_url: null,
    at: r.sent_at ?? r.created_at,
  };
}
