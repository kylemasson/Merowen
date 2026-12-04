import type { Metadata } from "next";
import Link from "next/link";
import { InnerCircleForm } from "@/components/InnerCircleForm";
import { POSTINGS_BY_HOUR, hh, media } from "@/lib/catalog";
import { OPENING } from "@/lib/site";

export const metadata: Metadata = {
  title: "The Inner Circle",
  description: `First word on the Merowen opening in ${OPENING}: the date, the first batch and the four postings.`,
};

const STEPS = [
  { k: "Now", v: "The four postings are being composed and the flacon moulded. We write when there is something to show." },
  { k: "Before opening", v: "The opening date, and a first look at the batch, to the Inner Circle before anyone else." },
  { k: OPENING, v: "The house opens. Members check out with the same email they joined with." },
];

export default function InnerCirclePage() {
  return (
    <main>
      <section className="page page--hero">
        <div className="wrap split">
          <div className="stack stack--32">
            <div className="eyebrow">The Inner Circle · Opening {OPENING}</div>
            <h1 className="h1 h1--page">
              First word, <em>before the shelf.</em>
            </h1>
            <p className="lede measure-sm">
              Merowen opens in {OPENING}. Leave an email and we will write when the date is set and the first batch is
              bottled. Nothing else, and rarely.
            </p>
            <InnerCircleForm label="Join" source="inner-circle" />
            <p className="small">
              Want to choose your posting and manage your details? <Link href="/account/join">Open an account</Link>.
            </p>
          </div>
          <div className="frame frame--45">
            <img src={media("merowen_brand_hero_v08.jpg")} alt="Blackfriars on wet stone at night" decoding="async" />
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="steps-t">
        <div className="wrap stack stack--lg">
          <h2 className="h2" id="steps-t">
            What happens <em>between now and then.</em>
          </h2>
          <ol className="timeline">
            {STEPS.map((s) => (
              <li key={s.k} className="timeline__step">
                <div className="mono mono--pewter">{s.k.toUpperCase()}</div>
                <p className="copy">{s.v}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="hours-t">
        <div className="wrap stack stack--lg">
          <div className="head-row">
            <h2 className="h2 h2--sm" id="hours-t">
              Join for <em>one hour.</em>
            </h2>
            <p className="copy head-row__aside">Pick a posting and we will write about that one first.</p>
          </div>
          <div className="hour-grid">
            {POSTINGS_BY_HOUR.map((p) => (
              <div className="hour-card" key={p.handle}>
                <div className="hour-card__head">
                  <span className="mono">
                    {p.num} · {p.name.toUpperCase()}
                  </span>
                  <span className="mono mono--ash">{hh(p.hour)}</span>
                </div>
                <div className="h3">{p.place}</div>
                <p className="small">{p.line}</p>
                <InnerCircleForm label="Join" compact posting={p.handle} source={`inner-circle-${p.handle}`} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
