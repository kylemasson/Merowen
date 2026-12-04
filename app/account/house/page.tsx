import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { currentMember, isHouse } from "@/lib/members";
import { postingLabel } from "@/lib/postings-choice";

export const metadata: Metadata = { title: "The house view", robots: { index: false } };

type ListRow = { email: string; posting: string | null; source: string; created_at: string };
type MsgRow = { name: string; email: string; topic: string; body: string; created_at: string };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Denver" });

/** Only for emails in ADMIN_EMAILS: counts, the latest sign-ups and messages, and CSV exports. */
export default async function HousePage() {
  const member = await currentMember();
  if (!isHouse(member)) notFound();
  const db = (await getDb())!;
  const [counts, byPosting, list, messages] = await Promise.all([
    db
      .prepare(
        `SELECT (SELECT COUNT(*) FROM members) AS members,
                (SELECT COUNT(*) FROM inner_circle WHERE left_at IS NULL) AS list,
                (SELECT COUNT(*) FROM messages) AS messages`,
      )
      .first<{ members: number; list: number; messages: number }>(),
    db
      .prepare("SELECT posting, COUNT(*) AS n FROM inner_circle WHERE left_at IS NULL GROUP BY posting ORDER BY n DESC")
      .all<{ posting: string | null; n: number }>(),
    db
      .prepare("SELECT email, posting, source, created_at FROM inner_circle WHERE left_at IS NULL ORDER BY created_at DESC LIMIT 50")
      .all<ListRow>(),
    db.prepare("SELECT name, email, topic, body, created_at FROM messages ORDER BY created_at DESC LIMIT 30").all<MsgRow>(),
  ]);

  return (
    <main className="page">
      <div className="wrap stack stack--xl">
        <div className="stack stack--28">
          <div className="eyebrow">The house view</div>
          <h1 className="h1 h1--page">
            Who is <em>waiting.</em>
          </h1>
        </div>
        <div className="proofs">
          <div className="proof">
            <div className="proof__k">{counts?.list ?? 0}</div>
            <div className="small">On the Inner Circle list</div>
          </div>
          <div className="proof">
            <div className="proof__k">{counts?.members ?? 0}</div>
            <div className="small">Member accounts</div>
          </div>
          <div className="proof">
            <div className="proof__k">{counts?.messages ?? 0}</div>
            <div className="small">Messages</div>
          </div>
          <div className="proof">
            <div className="proof__k">{byPosting.results[0] ? postingLabel(byPosting.results[0].posting).split(" · ")[1] ?? "—" : "—"}</div>
            <div className="small">Most chosen posting</div>
          </div>
        </div>
        <div className="btn-row">
          <a className="btn btn--ghost" href="/account/house/export?list=inner-circle">
            Inner Circle CSV
          </a>
          <a className="btn btn--ghost" href="/account/house/export?list=members">
            Members CSV
          </a>
          <a className="btn btn--ghost" href="/account/house/export?list=messages">
            Messages CSV
          </a>
        </div>

        <section className="stack stack--lg" aria-labelledby="msgs-t">
          <h2 className="h2 h2--sm" id="msgs-t">
            Messages
          </h2>
          {messages.results.length === 0 && <p className="small">No messages yet.</p>}
          {messages.results.map((m) => (
            <article key={m.created_at + m.email} className="msg">
              <div className="mono mono--ash">
                {when(m.created_at)} · {m.topic.toUpperCase()}
              </div>
              <div className="msg__from">
                {m.name} · <a href={`mailto:${m.email}`}>{m.email}</a>
              </div>
              <p className="small">{m.body}</p>
            </article>
          ))}
        </section>

        <section className="stack stack--lg" aria-labelledby="list-t">
          <h2 className="h2 h2--sm" id="list-t">
            Latest sign-ups
          </h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Posting</th>
                  <th>From</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {list.results.map((r) => (
                  <tr key={r.email}>
                    <td>{r.email}</td>
                    <td>{r.posting ? postingLabel(r.posting) : "—"}</td>
                    <td>{r.source}</td>
                    <td>{when(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <Link href="/account" className="text-link">
          Back to your account
        </Link>
      </div>
    </main>
  );
}
