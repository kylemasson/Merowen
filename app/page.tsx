import Link from "next/link";
import { CareTeaserCard, RangeCard } from "@/components/Cards";
import { FindYourHour } from "@/components/FindYourHour";
import { HeroMedia } from "@/components/HeroMedia";
import { ParkCityTime } from "@/components/ParkCityTime";
import { YourHour } from "@/components/YourHour";
import { InnerCircleForm } from "@/components/InnerCircleForm";
import { HERO_FILM, HOUSE_COORDS, RANGE, careItem, media } from "@/lib/catalog";
import { OPENING } from "@/lib/site";

const PROOFS = [
  { k: "Natural-origin index", v: "Calculated to ISO 16128 and printed on every label." },
  { k: "Named places", v: "Guardsman Pass. Empire Canyon. Blackfriars. Mayfair." },
  { k: "Batch-dated flacons", v: "Batch and maceration date on the card in every box." },
  { k: "A lifetime refill", v: "A 200 ml flask for every posting. Return the empty." },
];

const CARE_TEASER = ["shave-cream", "aftershave-balm", "daily-moisturiser", "aftershave-tonic"].map((h) => careItem(h)!);

export default function HomePage() {
  return (
    <main>
      <section className="hero" aria-label="Merowen">
        <HeroMedia
          still={media("merowen_brand_hero_v08.jpg")}
          stillMobile={media("merowen_brand_hero_v08.jpg")}
          film={HERO_FILM}
          alt="Blackfriars on wet stone at night"
        />
        <div className="hero__corners" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="hero__chip">
          <span className="hero__chip-dot" aria-hidden="true" />
          Park City · <ParkCityTime /> MT
        </div>
        <a href="#postings" className="hero__down" aria-label="Scroll to the postings">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 2v11M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </a>
        <div className="hero__inner">
          <div className="hero__copy">
            <div className="house-line">
              <span className="eyebrow eyebrow--stone">Park City, Utah · Opening {OPENING}</span>
              <span className="mono mono--ash">{HOUSE_COORDS}</span>
            </div>
            <h1 className="h1">
              Composed in the mountains. <em>Worn in the city.</em>
            </h1>
            <div className="btn-row">
              <Link href="/range" className="btn btn--primary">
                The Postings
              </Link>
              <Link href="/inner-circle" className="btn btn--ghost">
                Join the Inner Circle
              </Link>
            </div>
            <YourHour />
          </div>
        </div>
      </section>

      <section className="section" id="postings" aria-labelledby="postings-title">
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

      <section className="section section--alt" aria-labelledby="range-title">
        <div className="wrap stack stack--lg">
          <div className="head-row">
            <div className="head-row__title">
              <div className="eyebrow">The Range</div>
              <h2 className="h2" id="range-title">
                Discover. Wear. Carry. <em>Keep.</em>
              </h2>
            </div>
            <Link href="/range" className="btn btn--ghost btn--start">
              The full range
            </Link>
          </div>
          <div className="cards cards--range">
            {RANGE.map((r) => (
              <RangeCard key={r.handle} item={r} tag="role" />
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="proof-title">
        <div className="wrap stack stack--lg">
          <h2 className="h2 measure" id="proof-title">
            Honest about <em>the source.</em>
          </h2>
          <div className="proofs">
            {PROOFS.map((p) => (
              <div className="proof" key={p.k}>
                <div className="proof__k">{p.k}</div>
                <div className="small">{p.v}</div>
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

      <section className="band" aria-labelledby="band-title">
        <img
          src={media("merowen_brand_wearers_v09.jpg")}
          alt="Two wearers walking a ridgeline above Park City at dusk"
          loading="lazy"
          decoding="async"
        />
        <div className="band__scrim" aria-hidden="true" />
        <div className="band__inner">
          <h2 className="display band__title" id="band-title">
            Leave a trace, <em>not a trail.</em>
          </h2>
        </div>
      </section>

      <section className="section section--circle" aria-labelledby="circle-title">
        <div className="wrap split split--end">
          <div className="stack">
            <div className="eyebrow">The Inner Circle · Opening {OPENING}</div>
            <h2 className="h2 h2--sm" id="circle-title">
              First word, <em>before the shelf.</em>
            </h2>
          </div>
          <div className="stack stack--24 measure-sm">
            <p className="lede">
              The house opens in {OPENING}. The date, the first batch and the four postings, to the list before anyone
              else. Sent rarely.
            </p>
            <InnerCircleForm source="home" />
            <Link href="/account/join" className="text-link">
              Or open an account and choose your posting
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
