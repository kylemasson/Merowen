import Link from "next/link";
import { CareTeaserCard } from "@/components/Cards";
import { FindYourHour } from "@/components/FindYourHour";
import { HeroHud } from "@/components/HeroHud";
import { HeroMedia } from "@/components/HeroMedia";
import { InnerCircleForm } from "@/components/InnerCircleForm";
import { YourHour } from "@/components/YourHour";
import { HERO_FILM, careItem, media } from "@/lib/catalog";
import { OPENING } from "@/lib/site";

const CHAPTERS = [
  {
    href: "/range",
    kicker: "01 — 04",
    title: "The Postings",
    line: "Four Eaux de Parfum. Two mountains, two streets.",
    image: media("merowen_master_guardsman_v08.jpg"),
    alt: "The Guardsman flacon at first light",
  },
  {
    href: "/products/the-dossier",
    kicker: "Discover",
    title: "The Dossier",
    line: "All four postings, two millilitres each.",
    image: media("merowen_range_dossier_v05.jpg"),
    alt: "The Dossier wallet with four sample vials",
  },
  {
    href: "/field-care",
    kicker: "Field Care",
    title: "The kit behind the scent",
    line: "Shave, skin and hair, each scented with a posting.",
    image: media("merowen_care_ritual_v05.jpg"),
    alt: "Field Care laid out on dark stone",
  },
  {
    href: "/about",
    kicker: "The House",
    title: "Composed in Park City",
    line: "One place, one hour, one material.",
    image: media("merowen_box_empire_v08.jpg"),
    alt: "The Empire flacon in its black presentation box",
  },
];

const TRUST = [
  { k: "Natural-origin index", v: "Calculated to ISO 16128 and printed on every label." },
  { k: "Named places", v: "Guardsman Pass. Empire Canyon. Blackfriars. Mayfair." },
  { k: "Batch-dated flacons", v: "Batch and maceration date on the card in every box." },
  { k: "A lifetime refill", v: "A flask for every posting. Return the empty." },
  { k: "No trackers", v: "No advertising cookies or pixels, on this site or at checkout." },
  { k: "Your details, yours", v: "Download or delete your account yourself, at any time." },
];

const CARE_TEASER = ["shave-cream", "aftershave-balm", "daily-moisturiser", "aftershave-tonic"].map((h) => careItem(h)!);

export default function HomePage() {
  return (
    <main>
      <section className="hero hero--framed" aria-label="Merowen">
        <div className="hero__frame">
          <HeroMedia
            still={media("merowen_brand_hero_v08.jpg")}
            stillMobile={media("merowen_brand_hero_v08.jpg")}
            film={HERO_FILM}
            alt="Blackfriars on wet stone at night"
          />
          <div className="vf" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <HeroHud opening={OPENING} />
          <div className="hero__inner">
            <div className="hero__copy">
              <p className="tag">
                <span className="dot" aria-hidden="true" />
                Composed in Park City, Utah
              </p>
              <h1 className="h1">
                Composed in the mountains. <em>Worn in the city.</em>
              </h1>
              <div className="btn-row">
                <Link href="/inner-circle" className="btn btn--light">
                  Join the Inner Circle
                </Link>
                <Link href="/range" className="btn btn--glass">
                  The Postings
                </Link>
              </div>
              <YourHour />
            </div>
          </div>
          <div className="hero__meta">Opening in Park City · {OPENING}</div>
        </div>
      </section>

      <section className="section intro" aria-labelledby="intro-title">
        <div className="wrap intro__grid">
          <div className="stack stack--32">
            <div className="tags" data-reveal="">
              <p className="tag tag--line">
                <span className="dot" aria-hidden="true" />
                Opening {OPENING}
              </p>
              <p className="tag tag--line">
                <span className="dot" aria-hidden="true" />
                Park City · London
              </p>
            </div>
            <h2 className="display intro__title" id="intro-title" data-reveal="1">
              Every bottle is a posting. <em>One place, one hour, one material.</em>
            </h2>
          </div>
          <p className="lede intro__lede" data-reveal="2">
            Two mountains above Park City, two streets in London. Four Eaux de Parfum, composed in Utah, that together
            cover the day. The house opens in {OPENING}; the list opens now.
          </p>
        </div>
      </section>

      <section className="section section--flush-top" aria-labelledby="chapters-title">
        <div className="wrap stack stack--lg">
          <div className="head-row">
            <div className="head-row__title">
              <div className="eyebrow">Explore</div>
              <h2 className="h2" id="chapters-title">
                The house, <em>in four rooms.</em>
              </h2>
            </div>
          </div>
          <div className="tiles">
            {CHAPTERS.map((c, i) => (
              <Link key={c.href} href={c.href} className="tile" data-reveal={String(i)}>
                <img src={c.image} alt={c.alt} loading="lazy" decoding="async" />
                <span className="tile__scrim" aria-hidden="true" />
                <span className="tile__body">
                  <span className="tile__kicker">{c.kicker}</span>
                  <span className="tile__title">{c.title}</span>
                  <span className="tile__line">{c.line}</span>
                </span>
                <span className="tile__go" aria-hidden="true">
                  →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="postings-title">
        <div className="wrap stack stack--lg">
          <div className="head-row">
            <div className="head-row__title">
              <div className="eyebrow">The Postings</div>
              <h2 className="h2" id="postings-title">
                Two mountains. <em>Two streets.</em>
              </h2>
            </div>
            <p className="copy head-row__aside">
              Four Eaux de Parfum. One place, one hour, one material. Together they cover the day.
            </p>
          </div>
          <FindYourHour />
        </div>
      </section>

      <section className="section" aria-labelledby="trust-title">
        <div className="wrap stack stack--lg">
          <h2 className="h2 measure" id="trust-title" data-reveal="">
            Built to <em>be trusted.</em>
          </h2>
          <div className="trust">
            {TRUST.map((t, i) => (
              <div className="trust__item" key={t.k} data-reveal={String(i % 3)}>
                <h3 className="trust__k">{t.k}</h3>
                <p className="small">{t.v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--rule" aria-labelledby="care-title">
        <div className="wrap stack stack--lg">
          <div className="split split--end">
            <div className="stack">
              <div className="eyebrow">Field Care</div>
              <h2 className="h2 h2--sm" id="care-title">
                The kit <em>behind the scent.</em>
              </h2>
            </div>
            <div className="stack stack--24 measure-sm">
              <p className="lede">
                Everyday essentials for shave, hair, skin and body, each scented with one of the four postings so it
                layers with the fragrance. Shave Cream, Aftershave Balm and Daily Moisturiser come first.
              </p>
              <Link href="/field-care" className="btn btn--ghost btn--start">
                See Field Care
              </Link>
            </div>
          </div>
          <div className="cards cards--four">
            {CARE_TEASER.map((c) => (
              <CareTeaserCard key={c.handle} item={c} />
            ))}
          </div>
        </div>
      </section>

      <section className="closer" aria-labelledby="closer-title">
        <div className="closer__frame">
          <img
            src={media("merowen_brand_wearers_v09.jpg")}
            alt="Two wearers walking a ridgeline above Park City at dusk"
            loading="lazy"
            decoding="async"
          />
          <div className="closer__scrim" aria-hidden="true" />
          <div className="vf" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="closer__inner">
            <div className="eyebrow eyebrow--stone">The Inner Circle · Opening {OPENING}</div>
            <h2 className="display closer__title" id="closer-title">
              Leave a trace, <em>not a trail.</em>
            </h2>
            <p className="lede">
              The opening date, the first batch and the four postings, to the list before anyone else. Sent rarely.
            </p>
            <InnerCircleForm source="home" />
            <div className="btn-row">
              <Link href="/account/join" className="btn btn--glass">
                Open an account
              </Link>
              <Link href="/questions" className="btn btn--glass">
                Read the questions
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
