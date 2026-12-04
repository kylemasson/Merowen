import Link from "next/link";
import { FooterInnerCircle } from "./InnerCircleForm";
import { ParkCityTime } from "./ParkCityTime";
import { HOUSE_COORDS } from "@/lib/catalog";
import { OPENING } from "@/lib/site";

const COLUMNS = [
  {
    title: "The House",
    links: [
      ["The Postings", "/range"],
      ["The Dossier", "/products/the-dossier"],
      ["Field Care", "/field-care"],
      ["The Refill Programme", "/refill-programme"],
      ["About", "/about"],
    ],
  },
  {
    title: "Members",
    links: [
      ["The Inner Circle", "/inner-circle"],
      ["Open an account", "/account/join"],
      ["Sign in", "/account/sign-in"],
      ["Questions", "/questions"],
      ["Contact", "/contact"],
    ],
  },
  {
    title: "Policies",
    links: [
      ["Shipping and returns", "/shipping"],
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
      ["Cookies", "/cookies"],
      ["Accessibility", "/accessibility"],
    ],
  },
];

export function Footer({ version }: { version: string }) {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__grid">
          <div className="footer__brand">
            <div className="footer__word">MEROWEN</div>
            <p className="small">Composed in the mountains. Worn in the city.</p>
            <div className="stack stack--tight">
              <div className="mono mono--ash">PARK CITY, UTAH · {HOUSE_COORDS} · EST. 2026</div>
              <div className="mono mono--ash">
                LOCAL TIME <ParkCityTime /> MT
              </div>
            </div>
            <FooterInnerCircle />
          </div>
          {COLUMNS.map((col) => (
            <div className="footer__col" key={col.title}>
              <div className="eyebrow">{col.title}</div>
              {col.links.map(([label, href]) => (
                <Link key={label} href={href} className="footer__link">
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="footer__legal">
          <span>© 2026 MEROWEN — PARK CITY, UTAH · 40.6461° N, 111.4980° W</span>
          <span>
            OPENING {OPENING} · SITE {version.toUpperCase()}
          </span>
        </div>
      </div>
    </footer>
  );
}
