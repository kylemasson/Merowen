import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { verifyEmailToken } from "@/lib/email/tokens";
import { MAIL } from "@/lib/site";
import { PrefsForm } from "./PrefsForm";

export const metadata: Metadata = { title: "Email preferences", robots: { index: false } };

/** Linked from every email footer by a signed token, so no sign-in is needed. */
export default async function PreferencesPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  const email = await verifyEmailToken(t, process.env.EMAIL_SIGNING_KEY?.trim() ?? "");
  const db = email ? await getDb() : null;
  const prefs = db && email
    ? await db.prepare("SELECT letters, paused FROM email_prefs WHERE email = ?").bind(email).first<{ letters: number; paused: number }>()
    : null;
  const list = db && email
    ? await db.prepare("SELECT left_at FROM inner_circle WHERE email = ?").bind(email).first<{ left_at: string | null }>()
    : null;
  const letters = prefs ? prefs.letters === 1 : Boolean(list && !list.left_at);

  return (
    <main className="page">
      <div className="wrap stack stack--xl">
        <div className="stack stack--28">
          <div className="eyebrow">Email preferences</div>
          <h1 className="h1 h1--page">
            What we <em>send you.</em>
          </h1>
        </div>
        {email ? (
          <>
            <p className="lede">
              For <span className="mono">{email}</span>. Emails about your account, such as sign-in codes, always send.
            </p>
            <PrefsForm token={t} letters={letters} paused={prefs?.paused === 1} />
          </>
        ) : (
          <p className="lede">
            This link is no longer valid. Use the link in a newer email, manage your details from{" "}
            <Link href="/account">your account</Link>, or write to <a href={`mailto:${MAIL.support}`}>{MAIL.support}</a>.
          </p>
        )}
      </div>
    </main>
  );
}
