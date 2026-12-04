import { getDb } from "@/lib/db";
import { currentMember } from "@/lib/members";

/** Everything held about the signed-in member, as a JSON download. Password hashes and session tokens are left out. */
export async function GET() {
  const member = await currentMember();
  const db = await getDb();
  if (!member || !db) return new Response("Please sign in.", { status: 401 });
  const list = await db
    .prepare("SELECT email, posting, source, created_at, left_at FROM inner_circle WHERE email = ?")
    .bind(member.email)
    .first();
  const messages = await db
    .prepare("SELECT topic, body, created_at FROM messages WHERE email = ? ORDER BY created_at")
    .bind(member.email)
    .all();
  const body = JSON.stringify(
    { exported_at: new Date().toISOString(), account: member, inner_circle: list, messages: messages.results },
    null,
    2,
  );
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="merowen-my-data.json"',
      "Cache-Control": "no-store",
    },
  });
}
