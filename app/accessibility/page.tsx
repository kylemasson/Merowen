import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "How the Merowen site is built to be used by everyone, and how to tell us when it is not.",
};

export default function AccessibilityPage() {
  return (
    <LegalPage
      eyebrow="Accessibility"
      title={
        <>
          Built to be <em>used by everyone.</em>
        </>
      }
      intro={<p>We aim for the site to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA.</p>}
      sections={[
        {
          id: "what",
          title: "What we do",
          body: (
            <ul>
              <li>A skip link, a visible focus outline and full keyboard use of menus, the bag and every form.</li>
              <li>Text in bone and stone on near-black, chosen for contrast; captions never carry meaning alone.</li>
              <li>Every photograph has a written description. Films are silent and decorative, and never autoplay with sound.</li>
              <li>Motion is reduced when your device asks for reduced motion.</li>
              <li>Pages work with browser zoom to 200% and on small screens.</li>
            </ul>
          ),
        },
        {
          id: "known",
          title: "Known gaps",
          body: (
            <p>
              Some product films have no text alternative beyond the photograph beside them. We are reviewing them
              before opening.
            </p>
          ),
        },
        {
          id: "tell",
          title: "Tell us",
          body: (
            <p>
              If any part of the site is hard to use, <Link href="/contact">write to us</Link> and say what you were
              trying to do. We will reply within two working days and, where we can, give you the same information
              another way.
            </p>
          ),
        },
      ]}
    />
  );
}
