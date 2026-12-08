import Link from "next/link";
import { TBC } from "@/lib/site";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

/** One layout for privacy, terms, cookies, shipping and accessibility: a contents rail and numbered sections. */
export function LegalPage({
  eyebrow,
  title,
  intro,
  sections,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro: React.ReactNode;
  sections: LegalSection[];
}) {
  return (
    <main className="page">
      <div className="wrap legal">
        <header className="legal__head stack stack--28">
          <div className="eyebrow">{eyebrow}</div>
          <h1 className="h1 h1--page">{title}</h1>
          <div className="lede measure">{intro}</div>
          <div className="mono mono--ash">LAST UPDATED {TBC.updated.toUpperCase()}</div>
        </header>
        <div className="legal__body">
          <nav className="legal__toc" aria-label="On this page">
            <div className="eyebrow">On this page</div>
            <ol>
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>
                    <span className="mono mono--ash">{String(i + 1).padStart(2, "0")}</span> {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="legal__sections">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="legal__section" aria-labelledby={`${s.id}-t`}>
                <div className="mono mono--pewter">{String(i + 1).padStart(2, "0")}</div>
                <h2 className="h2 h2--sm" id={`${s.id}-t`}>
                  {s.title}
                </h2>
                <div className="prose">{s.body}</div>
              </section>
            ))}
            <p className="form-fine">
              Questions about this page: <Link href="/contact">write to us</Link>. This text is a working draft and
              will be reviewed by counsel before the house opens.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
