import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DeleteForm, PasswordForm, ProfileForm } from "@/components/AccountForms";
import { currentMember, isAdminEmail, isHouse } from "@/lib/members";
import { POSTING_CHOICES, postingLabel } from "@/lib/postings-choice";
import { OPENING } from "@/lib/site";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const since = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Denver" });

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const member = await currentMember();
  if (!member) redirect("/account/sign-in");
  const { welcome } = await searchParams;
  const first = member.name.split(" ")[0];

  return (
    <main className="page">
      <div className="wrap stack stack--xl">
        <header className="account-head">
          <div className="stack stack--28">
            <div className="eyebrow">{welcome ? "Welcome to the house" : "Your account"}</div>
            <h1 className="h1 h1--page">
              {first ? (
                <>
                  {first}, <em>your posting.</em>
                </>
              ) : (
                <>
                  Your <em>posting.</em>
                </>
              )}
            </h1>
            <p className="lede measure-sm">
              The house opens in {OPENING}. Your account holds your place: when the shop opens you will check out with
              this email, and hear first.
            </p>
          </div>
          <dl className="ledger">
            <div className="ledger__row">
              <dt>Member since</dt>
              <dd>{since(member.created_at)}</dd>
            </div>
            <div className="ledger__row">
              <dt>Email</dt>
              <dd>{member.email}</dd>
            </div>
            <div className="ledger__row">
              <dt>Posting</dt>
              <dd>{postingLabel(member.posting)}</dd>
            </div>
            <div className="ledger__row">
              <dt>Inner Circle</dt>
              <dd>{member.inner_circle ? "On the list" : "Not subscribed"}</dd>
            </div>
            <div className="ledger__row">
              <dt>Orders</dt>
              <dd>None yet · opening {OPENING}</dd>
            </div>
          </dl>
        </header>

        <div className="account-grid">
          <section className="panel-box" aria-labelledby="profile-t">
            <h2 className="h3" id="profile-t">
              Profile
            </h2>
            <ProfileForm
              postings={POSTING_CHOICES}
              name={member.name}
              posting={member.posting}
              innerCircle={Boolean(member.inner_circle)}
            />
          </section>
          <section className="panel-box" aria-labelledby="pw-t">
            <h2 className="h3" id="pw-t">
              Password
            </h2>
            <PasswordForm />
          </section>
          <section className="panel-box" aria-labelledby="data-t">
            <h2 className="h3" id="data-t">
              Your data
            </h2>
            <p className="small">
              Download everything we hold about you as a file, at any time. See the{" "}
              <Link href="/privacy">privacy notice</Link> for what we keep and why.
            </p>
            <a href="/account/data" className="btn btn--ghost btn--start" download>
              Download my data
            </a>
            {(await isHouse(member)) ? (
              <Link href="/account/house" className="text-link">
                The house view: sign-ups and messages
              </Link>
            ) : (
              isAdminEmail(member.email) && (
                <p className="small">
                  To open the house view, confirm this address once: sign out, choose{" "}
                  <Link href="/account/reset">Forgot password</Link> and enter the code we email you.
                </p>
              )
            )}
          </section>
          <section className="panel-box" aria-labelledby="close-t">
            <h2 className="h3" id="close-t">
              Close account
            </h2>
            <DeleteForm />
          </section>
        </div>

        <form action={signOut}>
          <button type="submit" className="btn btn--ghost btn--start">
            Sign out
          </button>
        </form>
      </div>
    </main>
  );
}
