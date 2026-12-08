import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { OPENING } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shipping and returns",
  description: `How Merowen will ship and take returns when the house opens in ${OPENING}.`,
};

export default function ShippingPage() {
  return (
    <LegalPage
      eyebrow="Shipping and returns"
      title={
        <>
          From Park City, <em>to your door.</em>
        </>
      }
      intro={
        <p>
          Nothing ships until the house opens in {OPENING}. This is how we plan to send and take back orders; the
          final terms will be confirmed here before the first order.
        </p>
      }
      sections={[
        {
          id: "where",
          title: "Where we ship",
          body: (
            <p>
              At opening, to addresses in the United States. Canada and the United Kingdom are planned next. Join the{" "}
              <Link href="/inner-circle">Inner Circle</Link> to hear when we reach you.
            </p>
          ),
        },
        {
          id: "how",
          title: "How it travels",
          body: (
            <ul>
              <li>Standard delivery, tracked, with free standard delivery on qualifying orders.</li>
              <li>Express delivery, tracked, for a flat fee.</li>
              <li>Fragrance ships by ground as a limited-quantity item, as carriers require for alcohol-based perfume.</li>
              <li>Every order leaves in its own box: the flacon in rigid board, no plastic filler.</li>
            </ul>
          ),
        },
        {
          id: "returns",
          title: "Returns",
          body: (
            <ul>
              <li>Unopened flacons may be returned within 30 days of delivery for a full refund.</li>
              <li>Opened flacons may be returned within 14 days; we ask only that you tell us why.</li>
              <li>The Dossier is not returnable once opened; its credit stays valid on a posting.</li>
              <li>Start a return through the <Link href="/contact">contact form</Link> with your order number.</li>
            </ul>
          ),
        },
        {
          id: "damage",
          title: "If something arrives broken",
          body: <p>Send us a photograph within 7 days and we will replace it at no cost. You do not need to send it back.</p>,
        },
        {
          id: "refill",
          title: "Refills and empties",
          body: (
            <p>
              The Refill Programme, with returned empties, follows after the first batch. See{" "}
              <Link href="/refill-programme">the Refill Programme</Link>.
            </p>
          ),
        },
      ]}
    />
  );
}
