import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JoinForm } from "@/components/AccountForms";
import { currentMember } from "@/lib/members";
import { POSTING_CHOICES } from "@/lib/postings-choice";
import { OPENING } from "@/lib/site";

export const metadata: Metadata = {
  title: "Open an account",
  description: `Open a Merowen account and hold your place for the opening in ${OPENING}.`,
};

const WHY = [
  ["First word", `The opening date, and the first batch, before anyone else in ${OPENING}.`],
  ["Your posting", "Tell us your hour. We write about that posting first."],
  ["One email at checkout", "When the shop opens, check out with the same address."],
  ["Yours to take", "Download or delete your details at any time, from your account."],
];

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ posting?: string }> }) {
  if (await currentMember()) redirect("/account");
  const { posting } = await searchParams;
  return (
    <main className="page">
      <div className="wrap auth">
        <div className="stack stack--32">
          <div className="stack stack--28">
            <div className="eyebrow">Members · Opening {OPENING}</div>
            <h1 className="h1 h1--page">
              Hold your <em>place.</em>
            </h1>
          </div>
          <dl className="specs">
            {WHY.map(([k, v]) => (
              <div className="spec spec--prov" key={k}>
                <dt className="spec__k">{k}</dt>
                <dd className="spec__v">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="stack stack--32">
          <JoinForm postings={POSTING_CHOICES} posting={posting} />
          <p className="small">
            Already a member? <Link href="/account/sign-in">Sign in</Link>.
          </p>
        </div>
      </div>
    </main>
  );
}
