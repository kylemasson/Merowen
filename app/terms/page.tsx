import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { OPENING, TBC } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for using the Merowen site and member accounts before and after the house opens.",
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title={
        <>
          Terms <em>of use.</em>
        </>
      }
      intro={
        <p>
          These terms cover the Merowen site and member accounts. Terms of sale will be added here before the shop
          opens in {OPENING}; nothing is sold until then.
        </p>
      }
      sections={[
        {
          id: "us",
          title: "About these terms",
          body: (
            <p>
              The site is run by {TBC.entity}, {TBC.address} (&ldquo;Merowen&rdquo;, &ldquo;we&rdquo;). By using the
              site or opening an account you agree to these terms and to our{" "}
              <Link href="/privacy">privacy notice</Link>.
            </p>
          ),
        },
        {
          id: "prelaunch",
          title: "Before opening",
          body: (
            <p>
              Merowen opens in {OPENING}. Products, prices, sizes, materials and dates shown now are our plans, not
              offers, and may change before opening. Joining the Inner Circle or opening an account does not reserve
              stock, set a price or create a purchase.
            </p>
          ),
        },
        {
          id: "accounts",
          title: "Your account",
          body: (
            <ul>
              <li>You must be 18 or over to open an account.</li>
              <li>Give us a real email address and keep your password to yourself.</li>
              <li>One account per person. You may close yours at any time from your account page.</li>
              <li>We may suspend an account used to abuse the site, other people or these terms.</li>
            </ul>
          ),
        },
        {
          id: "content",
          title: "Our words and images",
          body: (
            <p>
              The Merowen name, the M seal, the posting names, the copy, photography and film on this site belong to
              Merowen. You may share links and screenshots for personal, non-commercial use. Please ask before using
              them for anything else.
            </p>
          ),
        },
        {
          id: "use",
          title: "Fair use of the site",
          body: (
            <p>
              Do not try to break, overload, scrape at scale or gain unauthorised access to the site or its accounts,
              or send automated sign-ups.
            </p>
          ),
        },
        {
          id: "sale",
          title: "Orders, from opening",
          body: (
            <p>
              When the shop opens, checkout and payment will be handled by Shopify, and terms of sale (pricing, tax,
              delivery and returns) will be published here. See <Link href="/shipping">shipping and returns</Link> for
              what we plan.
            </p>
          ),
        },
        {
          id: "liability",
          title: "Liability",
          body: (
            <p>
              We work to keep the site accurate and available, but provide it as it is. Nothing in these terms limits
              rights you have by law that cannot be limited.
            </p>
          ),
        },
        {
          id: "law",
          title: "Governing law",
          body: <p>These terms are governed by the laws of the State of Utah, subject to the consumer laws of where you live.</p>,
        },
      ]}
    />
  );
}
