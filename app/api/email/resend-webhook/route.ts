import { getDb, now } from "@/lib/db";

/**
 * Resend webhook (signed with Svix). Bounces and complaints add the address to `suppressions`,
 * which stops every email to it. Needs RESEND_WEBHOOK_SECRET (whsec_...) from the Resend dashboard.
 */

const enc = new TextEncoder();

async function verify(req: Request, body: string, secret: string) {
  const id = req.headers.get("svix-id");
  const ts = req.headers.get("svix-timestamp");
  const sigs = req.headers.get("svix-signature");
  if (!id || !ts || !sigs) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const raw = Uint8Array.from(atob(secret.replace(/^whsec_/, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${id}.${ts}.${body}`)));
  const expected = btoa(String.fromCharCode(...mac));
  return sigs.split(" ").some((s) => s.split(",")[1] === expected);
}

export async function POST(req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret) return new Response("Not configured", { status: 503 });
  const body = await req.text();
  if (!(await verify(req, body, secret))) return new Response("Bad signature", { status: 401 });

  const event = JSON.parse(body) as { type?: string; data?: { to?: string[] | string } };
  const reason = event.type === "email.bounced" ? "bounce" : event.type === "email.complained" ? "complaint" : null;
  if (!reason) return new Response("Ignored", { status: 200 });
  const to = ([] as string[]).concat(event.data?.to ?? []).map((e) => e.toLowerCase());
  const db = await getDb();
  if (!db || !to.length) return new Response("OK", { status: 200 });
  await db.batch(
    to.map((e) =>
      db.prepare("INSERT INTO suppressions (email, reason, created_at) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING").bind(e, reason, now()),
    ),
  );
  return new Response("OK", { status: 200 });
}
