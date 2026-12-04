import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Cookies",
  description: "The few cookies the Merowen site uses, all strictly necessary. No tracking or advertising cookies.",
};

const COOKIES = [
  { name: "mw_session", purpose: "Keeps you signed in to your account. Set only when you sign in.", life: "30 days, or until you sign out" },
  { name: "merowen_demo_bag", purpose: "Remembers a preview bag while the shop is closed.", life: "30 days" },
  { name: "merowen_cart", purpose: "From opening: remembers your Shopify bag.", life: "30 days" },
];

export default function CookiesPage() {
  return (
    <LegalPage
      eyebrow="Cookies"
      title={
        <>
          Three cookies. <em>No trackers.</em>
        </>
      }
      intro={
        <p>
          The site sets only strictly necessary cookies, so there is no banner to dismiss. We do not use analytics,
          advertising or social-media cookies.
        </p>
      }
      sections={[
        {
          id: "list",
          title: "What we set",
          body: (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Purpose</th>
                    <th>Lasts</th>
                  </tr>
                </thead>
                <tbody>
                  {COOKIES.map((c) => (
                    <tr key={c.name}>
                      <td className="mono">{c.name}</td>
                      <td>{c.purpose}</td>
                      <td>{c.life}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
        {
          id: "cloudflare",
          title: "Our host",
          body: (
            <p>
              Cloudflare, which hosts the site, may set a short-lived security cookie to tell people from bots. It is
              strictly necessary and not used to track you.
            </p>
          ),
        },
        {
          id: "checkout",
          title: "At checkout",
          body: (
            <p>
              From opening, Shopify&rsquo;s checkout pages set their own cookies to process payment and prevent fraud.
              Its own notice covers those pages.
            </p>
          ),
        },
        {
          id: "control",
          title: "Your control",
          body: (
            <p>
              You can clear or block cookies in your browser. Blocking mw_session means you cannot stay signed in.
              More in the <Link href="/privacy">privacy notice</Link>.
            </p>
          ),
        },
      ]}
    />
  );
}
