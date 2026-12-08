import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { currentMember, isHouse } from "@/lib/members";
import { postingLabel } from "@/lib/postings-choice";
import { status as emailStatus } from "@/lib/email/ops";
import { approveDraft, blockAddress, letterStatus, rejectDraft, saveLetter } from "./actions";

export const metadata: Metadata = { title: "The house view", robots: { index: false } };

type ListRow = { email: string; posting: string | null; source: string; created_at: string };
type MsgRow = { name: string; email: string; topic: string; body: string; created_at: string };
type DraftRow = { id: string; name: string; to_email: string; topic: string; subject: string; heading: string; paragraphs: string; status: string; failures: string | null; created_at: string; body: string | null };
type LetterRow = { id: string; subject: string; heading: string; status: string; created_at: string };
type LogRow = { kind: string; to_email: string; status: string; reason: string | null; created_at: string };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Denver" });

/** Only for emails in ADMIN_EMAILS: counts, the latest sign-ups and messages, and CSV exports. */
export default async function HousePage() {
  const member = await currentMember();
  if (!(await isHouse(member))) notFound();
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
  const [drafts, letters, log, blocked, mail] = await Promise.all([
    db
      .prepare(
        `SELECT d.*, m.body FROM drafts d LEFT JOIN messages m ON m.id = d.message_id
         WHERE d.status = 'pending' OR (d.status = 'failed' AND d.created_at > ?) ORDER BY d.created_at DESC LIMIT 20`,
      )
      .bind(new Date(Date.now() - 7 * 86_400_000).toISOString())
      .all<DraftRow>(),
    db.prepare("SELECT id, subject, heading, status, created_at FROM letters ORDER BY created_at DESC LIMIT 10").all<LetterRow>(),
    db.prepare("SELECT kind, to_email, status, reason, created_at FROM email_log ORDER BY created_at DESC LIMIT 25").all<LogRow>(),
    db.prepare("SELECT email, reason, created_at FROM suppressions ORDER BY created_at DESC LIMIT 50").all<{ email: string; reason: string; created_at: string }>(),
    emailStatus(),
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

        <section className="stack stack--lg" id="drafts" aria-labelledby="drafts-t">
          <h2 className="h2 h2--sm" id="drafts-t">
            Drafted replies
          </h2>
          <p className="small">
            {mail.ai === "off"
              ? "AI drafts are off (no ANTHROPIC_API_KEY). Answer messages from Gmail; replying to the support@ email reaches the visitor."
              : "The AI drafts a reply to each message. Nothing is sent until you approve it here. Edit freely; leave a blank line between paragraphs."}
          </p>
          {drafts.results.length === 0 && <p className="small">Nothing waiting.</p>}
          {drafts.results.map((d) =>
            d.status === "failed" ? (
              <article key={d.id} className="msg">
                <div className="mono mono--ash">
                  {when(d.created_at)} · NO DRAFT · {d.name} · {d.to_email}
                </div>
                <p className="small">The checks dropped the draft ({d.failures}). Answer this one from Gmail.</p>
              </article>
            ) : (
              <article key={d.id} className="msg stack">
                <div className="mono mono--ash">
                  {when(d.created_at)} · {d.topic.toUpperCase()} · {d.name} · {d.to_email}
                </div>
                {d.body && <p className="small">“{d.body}”</p>}
                {d.failures && <p className="small">Last try: {d.failures}</p>}
                <form action={approveDraft} className="form">
                  <input type="hidden" name="id" value={d.id} />
                  <label className="field">
                    <span className="field__label">Subject</span>
                    <input className="field__input" name="subject" defaultValue={d.subject} maxLength={120} required />
                  </label>
                  <label className="field">
                    <span className="field__label">Heading</span>
                    <input className="field__input" name="heading" defaultValue={d.heading} maxLength={80} required />
                  </label>
                  <label className="field">
                    <span className="field__label">Reply (greeting and sign-off are added)</span>
                    <textarea className="field__input field__input--area" name="paragraphs" rows={8} defaultValue={(JSON.parse(d.paragraphs) as string[]).join("\n\n")} required />
                  </label>
                  <div className="btn-row">
                    <button type="submit" className="btn btn--primary">
                      Approve and send
                    </button>
                    <button type="submit" formAction={rejectDraft} className="btn btn--ghost">
                      Reject
                    </button>
                  </div>
                </form>
              </article>
            ),
          )}
        </section>

        <section className="stack stack--lg" aria-labelledby="letters-t">
          <h2 className="h2 h2--sm" id="letters-t">
            Inner Circle letters
          </h2>
          <p className="small">
            {mail.postalAddress
              ? "Letters go out with the daily run, at most 60 a day, and never twice to anyone."
              : "Letters are held until a postal address is set (US law requires one in promotional email). You can write and queue them now."}
          </p>
          <form action={saveLetter} className="form">
            <label className="field">
              <span className="field__label">Subject</span>
              <input className="field__input" name="subject" maxLength={120} required />
            </label>
            <label className="field">
              <span className="field__label">Heading (2 to 6 words)</span>
              <input className="field__input" name="heading" maxLength={80} required />
            </label>
            <label className="field">
              <span className="field__label">Letter (blank line between paragraphs)</span>
              <textarea className="field__input field__input--area" name="paragraphs" rows={8} required />
            </label>
            <label className="field">
              <span className="field__label">Button label (optional)</span>
              <input className="field__input" name="button_label" maxLength={40} />
            </label>
            <label className="field">
              <span className="field__label">Button link, a merowen.com page (optional)</span>
              <input className="field__input" name="button_href" placeholder="https://merowen.com/range" />
            </label>
            <div className="btn-row">
              <button type="submit" name="send" value="1" className="btn btn--primary">
                Queue to send
              </button>
              <button type="submit" name="send" value="0" className="btn btn--ghost">
                Save as draft
              </button>
            </div>
          </form>
          {letters.results.map((l) => (
            <div key={l.id} className="mono mono--ash">
              {when(l.created_at)} · {l.status.toUpperCase()} · {l.subject}{" "}
              {(l.status === "draft" || l.status === "sending") && (
                <form action={letterStatus} className="inline-form">
                  <input type="hidden" name="id" value={l.id} />
                  <input type="hidden" name="to" value={l.status === "draft" ? "sending" : "draft"} />
                  <button type="submit" className="text-link">
                    {l.status === "draft" ? "Queue" : "Hold"}
                  </button>
                </form>
              )}
            </div>
          ))}
        </section>

        <section className="stack stack--lg" aria-labelledby="mail-t">
          <h2 className="h2 h2--sm" id="mail-t">
            Email
          </h2>
          <div className="mono mono--ash">
            SENDING {mail.resend ? "ON" : "OFF (no RESEND_API_KEY)"} · LINKS {mail.signingKey ? "SIGNED" : "UNSIGNED"} · BOUNCES{" "}
            {mail.webhook ? "TRACKED" : "NOT TRACKED"} · AI {mail.ai.toUpperCase()} · POSTAL ADDRESS {mail.postalAddress ? "SET" : "MISSING"}
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Email</th>
                  <th>To</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {log.results.map((r, i) => (
                  <tr key={i}>
                    <td>{when(r.created_at)}</td>
                    <td>{r.kind}</td>
                    <td>{r.to_email}</td>
                    <td>
                      {r.status}
                      {r.reason ? ` · ${r.reason}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form action={blockAddress} className="form">
            <label className="field">
              <span className="field__label">Stop all email to an address</span>
              <input className="field__input" type="email" name="email" required />
            </label>
            <button type="submit" className="btn btn--ghost btn--start">
              Block
            </button>
          </form>
          {blocked.results.map((b) => (
            <div key={b.email} className="mono mono--ash">
              {b.email} · {b.reason.toUpperCase()} · {when(b.created_at)}{" "}
              <form action={blockAddress} className="inline-form">
                <input type="hidden" name="email" value={b.email} />
                <input type="hidden" name="undo" value="1" />
                <button type="submit" className="text-link">
                  Unblock
                </button>
              </form>
            </div>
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
