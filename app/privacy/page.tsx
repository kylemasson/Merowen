import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { MAIL, TBC } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "What Merowen collects, why, where it is kept and how to see, download or delete it.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title={
        <>
          Privacy, <em>plainly.</em>
        </>
      }
      intro={
        <p>
          We collect as little as we can, keep it only as long as we need it, never sell it, and let you download or
          delete it yourself. This notice covers merowen.com and the Merowen Worker site.
        </p>
      }
      sections={[
        {
          id: "who",
          title: "Who we are",
          body: (
            <p>
              Merowen is a fragrance and grooming house composed in Park City, Utah. The controller of your personal
              information is {TBC.entity}, {TBC.address}. Write to us at <a href={`mailto:${MAIL.privacy}`}>{MAIL.privacy}</a> or through the{" "}
              <Link href="/contact?topic=Privacy%20request">contact form</Link>.
            </p>
          ),
        },
        {
          id: "collect",
          title: "What we collect",
          body: (
            <>
              <ul>
                <li>
                  <strong>The Inner Circle:</strong> your email address, the posting you chose (if any), where on the
                  site you joined, and the date.
                </li>
                <li>
                  <strong>A member account:</strong> your name (optional), email, chosen posting, Inner Circle choice,
                  and your password, stored only as a salted one-way hash we cannot read.
                </li>
                <li>
                  <strong>Messages:</strong> your name, email, topic and what you write to us.
                </li>
                <li>
                  <strong>Security records:</strong> to stop abuse we briefly keep a record of sign-in and form
                  attempts, keyed by email or network address. These are deleted after 24 hours.
                </li>
                <li>
                  <strong>Orders, from opening:</strong> checkout, payment, delivery address and order history are
                  handled by Shopify, our commerce platform. We never see or store your full card details.
                </li>
              </ul>
              <p>We do not use advertising trackers, analytics cookies or third-party pixels on this site.</p>
            </>
          ),
        },
        {
          id: "why",
          title: "Why we use it",
          body: (
            <ul>
              <li>To write to you about the opening, if you asked us to (your consent; withdraw it at any time).</li>
              <li>To run your account and keep it secure (to provide the service you asked for).</li>
              <li>To answer your messages (our legitimate interest in replying).</li>
              <li>From opening, to take and deliver orders and meet tax and accounting law (contract and legal duty).</li>
            </ul>
          ),
        },
        {
          id: "where",
          title: "Where it is kept",
          body: (
            <p>
              The site and its database run on Cloudflare (Workers and D1). From opening, orders are processed by
              Shopify. Our mailboxes are on Google Workspace, and the emails the site sends (sign-in codes,
              confirmations and Inner Circle letters) go through Resend. Each acts as our service provider under
              contract and may process data in the United States and other countries with appropriate safeguards.
            </p>
          ),
        },
        {
          id: "ai",
          title: "AI help with replies",
          body: (
            <p>
              When you write to us through the contact form, we may use an AI model from Anthropic to draft our
              reply. It sees only your first name, the topic and your message, never your email address. A person
              at Merowen reads every draft and decides whether to send it; nothing is sent automatically. Tick
              &ldquo;Please do not use an AI tool&rdquo; on the form and we will answer without it.
            </p>
          ),
        },
        {
          id: "keep",
          title: "How long we keep it",
          body: (
            <ul>
              <li>Inner Circle: until you leave the list, or two years after the house opens if we have not written.</li>
              <li>Accounts: until you close yours. Closing deletes it at once.</li>
              <li>Messages: up to two years, then deleted.</li>
              <li>Password reset codes: stored only as a one-way hash, expire after 15 minutes and are deleted once used.</li>
              <li>Email log: which emails we sent to which address and when, for 18 months, so nothing is sent twice. Bounced or blocked addresses are kept so we never write to them again.</li>
              <li>Email preferences: every email except account emails carries a link to change them or unsubscribe in one click.</li>
              <li>Order records, from opening: as long as tax law requires, usually seven years.</li>
            </ul>
          ),
        },
        {
          id: "rights",
          title: "Your choices and rights",
          body: (
            <>
              <p>
                From your <Link href="/account">account</Link> you can see and change your details, download all of it
                as a file, leave the Inner Circle, and close your account. You do not need to ask us.
              </p>
              <p>
                Wherever you live, you may also ask us to access, correct, delete or move your information, or object
                to how we use it. Residents of Utah, California and other US states with privacy laws, and of the UK
                and EU, have these rights in law. We do not sell or share personal information for cross-context
                advertising, and we honour Global Privacy Control signals. You may complain to your local data
                protection authority, though we would like the chance to put it right first.
              </p>
            </>
          ),
        },
        {
          id: "children",
          title: "Age",
          body: <p>The site and member accounts are for adults aged 18 and over. We do not knowingly collect information from children.</p>,
        },
        {
          id: "changes",
          title: "Changes",
          body: (
            <p>
              We will update this notice before the house opens, and whenever what we collect changes. The date at
              the top shows the latest version. Significant changes will be sent to members by email.
            </p>
          ),
        },
      ]}
    />
  );
}
