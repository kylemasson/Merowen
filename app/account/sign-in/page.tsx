import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/AccountForms";
import { currentMember } from "@/lib/members";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentMember()) redirect("/account");
  const { next } = await searchParams;
  return (
    <main className="page">
      <div className="wrap auth">
        <div className="stack stack--28">
          <div className="eyebrow">Members</div>
          <h1 className="h1 h1--page">
            Sign <em>in.</em>
          </h1>
          <p className="lede">Your place for the opening, your posting and your details.</p>
        </div>
        <div className="stack stack--32">
          <SignInForm next={next} />
          <p className="small">
            New to Merowen? <Link href="/account/join">Open an account</Link>.
          </p>
        </div>
      </div>
    </main>
  );
}
