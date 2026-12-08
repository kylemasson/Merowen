import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/AccountForms";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ResetPage() {
  return (
    <main className="page">
      <div className="wrap auth">
        <div className="stack stack--28">
          <div className="eyebrow">Members</div>
          <h1 className="h1 h1--page">
            A new <em>password.</em>
          </h1>
          <p className="lede">We email a six-digit code. Enter it here with your new password.</p>
        </div>
        <div className="stack stack--32">
          <ResetForm />
          <p className="small">
            Remembered it? <Link href="/account/sign-in">Sign in</Link>.
          </p>
        </div>
      </div>
    </main>
  );
}
