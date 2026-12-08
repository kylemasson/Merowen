import { getDb } from "@/lib/db";
import { unsubscribeAll } from "@/lib/email/send";
import { verifyEmailToken } from "@/lib/email/tokens";

/**
 * RFC 8058 one-click unsubscribe. Mail apps POST here straight from the List-Unsubscribe header;
 * a person who clicks the footer link (GET) is taken to the preferences page instead.
 */
export async function POST(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  const email = await verifyEmailToken(t, process.env.EMAIL_SIGNING_KEY?.trim() ?? "");
  if (!email) return new Response("Link not valid", { status: 400 });
  const db = await getDb();
  if (!db) return new Response("Try again shortly", { status: 503 });
  await unsubscribeAll(db, email);
  return new Response("Unsubscribed", { status: 200 });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const t = url.searchParams.get("t") ?? "";
  return Response.redirect(new URL(`/email/preferences?t=${encodeURIComponent(t)}`, url.origin).toString(), 303);
}
