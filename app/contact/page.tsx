import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/AccountForms";
import { ParkCityTime } from "@/components/ParkCityTime";
import { HOUSE_COORDS } from "@/lib/catalog";
import { currentMember } from "@/lib/members";
import { MAIL, OPENING } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to Merowen in Park City, Utah: questions, press, stockists and privacy requests.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const [{ topic }, member] = await Promise.all([searchParams, currentMember()]);
  return (
    <main className="page">
      <div className="wrap split split--top">
        <div className="stack stack--32">
          <div className="stack stack--28">
            <div className="eyebrow">Contact</div>
            <h1 className="h1 h1--page">
              Write to <em>Park City.</em>
            </h1>
            <p className="lede measure-sm">
              The house opens in {OPENING}. Until then we answer every message ourselves, usually within two working
              days.
            </p>
          </div>
          <dl className="specs">
            <div className="spec spec--prov">
              <dt className="spec__k">The house</dt>
              <dd className="spec__v">Park City, Utah · {HOUSE_COORDS}</dd>
            </div>
            <div className="spec spec--prov">
              <dt className="spec__k">Local time</dt>
              <dd className="spec__v">
                <ParkCityTime /> MT
              </dd>
            </div>
            <div className="spec spec--prov">
              <dt className="spec__k">General</dt>
              <dd className="spec__v">
                <a href={`mailto:${MAIL.hello}`}>{MAIL.hello}</a>
              </dd>
            </div>
            <div className="spec spec--prov">
              <dt className="spec__k">Help</dt>
              <dd className="spec__v">
                <a href={`mailto:${MAIL.support}`}>{MAIL.support}</a>
              </dd>
            </div>
            <div className="spec spec--prov">
              <dt className="spec__k">Privacy</dt>
              <dd className="spec__v">
                <a href={`mailto:${MAIL.privacy}`}>{MAIL.privacy}</a>
              </dd>
            </div>
            <div className="spec spec--prov">
              <dt className="spec__k">Press and trade</dt>
              <dd className="spec__v">Choose Press or Stockists in the form and we will send the kit.</dd>
            </div>
          </dl>
          <p className="small">
            Orders, shipping and returns begin at opening: see <Link href="/shipping">shipping and returns</Link>.
          </p>
        </div>
        <ContactForm topic={topic} email={member?.email} />
      </div>
    </main>
  );
}
