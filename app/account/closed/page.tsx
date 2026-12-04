import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Account closed", robots: { index: false } };

export default function ClosedPage() {
  return (
    <main className="page">
      <div className="wrap stack stack--28 measure">
        <div className="eyebrow">Account closed</div>
        <h1 className="h1 h1--page">
          Your details <em>are gone.</em>
        </h1>
        <p className="lede">
          We have removed your account and your place in the Inner Circle. Thank you for standing with us for a while.
        </p>
        <Link href="/" className="btn btn--ghost btn--start">
          Back to the house
        </Link>
      </div>
    </main>
  );
}
