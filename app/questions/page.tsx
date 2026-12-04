import type { Metadata } from "next";
import Link from "next/link";
import { DOSSIER, POSTINGS, hh, money } from "@/lib/catalog";
import { OPENING } from "@/lib/site";

export const metadata: Metadata = {
  title: "Questions",
  description: `Answers about Merowen before the house opens in ${OPENING}: the postings, sizes, the Dossier, refills, shipping and accounts.`,
};

const GROUPS: { title: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    title: "The opening",
    items: [
      {
        q: "When can I buy Merowen?",
        a: (
          <>
            The house opens in {OPENING}. Join the <Link href="/inner-circle">Inner Circle</Link> and you will hear the
            date before anyone else.
          </>
        ),
      },
      {
        q: "Are the prices final?",
        a: "Not yet. The prices shown are what we plan to charge at opening. We will confirm them to the Inner Circle first.",
      },
      {
        q: "Does joining the list reserve a bottle?",
        a: "No. It gets you first word on the date and the first batch. Nothing is charged or held.",
      },
    ],
  },
  {
    title: "The postings",
    items: [
      {
        q: "What is a posting?",
        a: `One place, one hour, one material. ${POSTINGS.map((p) => `${p.name} (${hh(p.hour)})`).join(", ")}. Together they cover the day.`,
      },
      {
        q: "Who are they for?",
        a: "Anyone. Every posting is composed to be worn by whoever chooses its hour.",
      },
      {
        q: "What sizes will there be?",
        a: "Eau de Parfum in 50 ml and 100 ml flacons, and a 10 ml Travel Spray in a gunmetal case with a refill you can swap.",
      },
      {
        q: "Where is Merowen made?",
        a: "Composed in Park City, Utah. Each material's origin is named on its product page, and the filler and batch date are on the card in the box.",
      },
    ],
  },
  {
    title: "Discovering and refilling",
    items: [
      {
        q: "How do I choose without smelling them?",
        a: `Begin with the Dossier: all four postings in 2 ml vials, ${money(DOSSIER.price)}, with a card whose code credits that amount toward your first flacon.`,
      },
      {
        q: "Can I refill my flacon?",
        a: (
          <>
            Yes. The pump unscrews. The Refill Programme follows the first batch: see{" "}
            <Link href="/refill-programme">how it will work</Link>.
          </>
        ),
      },
    ],
  },
  {
    title: "Orders and accounts",
    items: [
      {
        q: "Where will you ship?",
        a: (
          <>
            The United States at opening, with Canada and the UK planned next. Details on{" "}
            <Link href="/shipping">shipping and returns</Link>.
          </>
        ),
      },
      {
        q: "Do I need an account?",
        a: (
          <>
            No. An account lets you choose your posting and manage your details now, and check out with the same
            email at opening. <Link href="/account/join">Open one</Link> if you like.
          </>
        ),
      },
      {
        q: "What do you do with my email?",
        a: (
          <>
            Write to you about the opening, rarely, and nothing else. We never sell it. Read the{" "}
            <Link href="/privacy">privacy notice</Link>.
          </>
        ),
      },
    ],
  },
];

export default function QuestionsPage() {
  return (
    <main className="page">
      <div className="wrap legal">
        <header className="legal__head stack stack--28">
          <div className="eyebrow">Questions</div>
          <h1 className="h1 h1--page">
            Asked, <em>and answered.</em>
          </h1>
          <p className="lede measure">
            What people ask before the house opens. Anything else, <Link href="/contact">write to us</Link>.
          </p>
        </header>
        <div className="faq">
          {GROUPS.map((g) => (
            <section key={g.title} className="faq__group" aria-label={g.title}>
              <h2 className="eyebrow">{g.title}</h2>
              <div className="faq__list">
                {g.items.map((it) => (
                  <details key={it.q} className="faq__item">
                    <summary>
                      <span>{it.q}</span>
                      <span className="faq__mark" aria-hidden="true" />
                    </summary>
                    <div className="prose">
                      <p>{it.a}</p>
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
