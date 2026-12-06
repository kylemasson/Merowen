import { dailyRun, sendInboundTests, sendProofs, status } from "@/lib/email/ops";
import { sameSecret } from "@/lib/email/tokens";

/**
 * The email system's jobs, for the GitHub checks and the daily run. Needs
 * `Authorization: Bearer <EMAIL_SERVICE_KEY>`. Tasks: status, run, run-dry, proofs, inbound.
 */
export async function POST(req: Request) {
  const expected = process.env.EMAIL_SERVICE_KEY?.trim() ?? "";
  if (!expected) return Response.json({ error: "EMAIL_SERVICE_KEY not set" }, { status: 503 });
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!(await sameSecret(given, expected))) return Response.json({ error: "unauthorised" }, { status: 401 });

  const { task } = (await req.json().catch(() => ({}))) as { task?: string };
  switch (task) {
    case "status":
      return Response.json(await status());
    case "run":
      return Response.json(await dailyRun(false));
    case "run-dry":
      return Response.json(await dailyRun(true));
    case "proofs":
      return Response.json(await sendProofs(false));
    case "inbound":
      return Response.json(await sendInboundTests());
    default:
      return Response.json({ error: "unknown task" }, { status: 400 });
  }
}
