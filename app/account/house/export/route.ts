import { getDb } from "@/lib/db";
import { currentMember, isHouse } from "@/lib/members";

const QUERIES: Record<string, string> = {
  "inner-circle": "SELECT email, posting, source, created_at, left_at FROM inner_circle ORDER BY created_at",
  members: "SELECT email, name, posting, inner_circle, created_at FROM members ORDER BY created_at",
  messages: "SELECT created_at, name, email, topic, body FROM messages ORDER BY created_at",
};

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // Quote everything, and stop spreadsheet formula injection.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const member = await currentMember();
  if (!(await isHouse(member))) return new Response("Not found", { status: 404 });
  const list = new URL(req.url).searchParams.get("list") ?? "";
  const sql = QUERIES[list];
  const db = await getDb();
  if (!sql || !db) return new Response("Not found", { status: 404 });
  const { results } = await db.prepare(sql).all<Record<string, unknown>>();
  const cols = results[0] ? Object.keys(results[0]) : [];
  const csv = [cols.map(cell).join(","), ...results.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="merowen-${list}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
