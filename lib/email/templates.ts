/**
 * Every email Merowen sends, one builder each. Builders return words and structure only; the layout
 * (lib/email/layout.ts) draws them and the pipeline (lib/email/send.ts) decides whether and when they go.
 * Voice: short, concrete, unisex. Never "luxury", "exclusive", "indulge", "clean", "non-toxic".
 */
import { firstName, type EmailData } from "./layout";
import { MAIL, OPENING, siteUrl } from "../site";
import type { Category } from "./policy";

export const SENDERS = {
  hello: `Merowen <${MAIL.hello}>`,
  support: `Merowen Support <${MAIL.support}>`,
  privacy: `Merowen Privacy <${MAIL.privacy}>`,
  noReply: `Merowen <${MAIL.noReply}>`,
  site: `Merowen site <${MAIL.noReply}>`,
} as const;

/** Filled in by the pipeline for each recipient. */
export type Ctx = { unsubscribeUrl?: string; preferencesUrl?: string; postalAddress: string | null };

export type Built = {
  kind: string;
  category: Category;
  from: string;
  subject: string;
  replyTo?: string;
  data: EmailData;
};

const footer = (ctx: Ctx, reason: string, withLinks: boolean): EmailData["footer"] => ({
  reason,
  support: MAIL.support,
  postalAddress: ctx.postalAddress,
  ...(withLinks ? { unsubscribeUrl: ctx.unsubscribeUrl, preferencesUrl: ctx.preferencesUrl } : {}),
});

// ---- Account ---------------------------------------------------------------------------------

export function resetCode(code: string) {
  return (ctx: Ctx): Built => ({
    kind: "reset-code",
    category: "account",
    from: SENDERS.noReply,
    subject: `${code} is your Merowen code`,
    data: {
      preheader: "It works once, for 15 minutes.",
      eyebrow: "Sign-in code",
      heading: "Your code",
      greeting: null,
      code,
      paragraphs: [
        "Enter this code to choose a new password. It works once, for 15 minutes.",
        "If you did not ask for it, ignore this email. Your password has not changed.",
      ],
      button: { label: "Enter the code", href: `${siteUrl()}/account/reset?step=code` },
      footer: footer(ctx, "You asked for a code at merowen.com. Account emails cannot be switched off.", false),
    },
  });
}

export function accountWelcome(name: string) {
  return (ctx: Ctx): Built => ({
    kind: "account-welcome",
    category: "account",
    from: SENDERS.hello,
    subject: "Your Merowen account is open",
    data: {
      preheader: `Your place is held until the house opens in ${OPENING}.`,
      eyebrow: "Members",
      heading: "Your place",
      headingAccent: "is held.",
      greeting: firstName(name),
      paragraphs: [
        `Your account keeps your posting and your details until the house opens in ${OPENING}. At opening, check out with this same email.`,
        "You can download or delete your details from your account at any time.",
      ],
      button: { label: "Your account", href: `${siteUrl()}/account` },
      signoff: "Merowen, Park City",
      footer: { ...footer(ctx, "You opened an account at merowen.com.", false), preferencesUrl: ctx.preferencesUrl },
    },
  });
}

// ---- The Inner Circle ------------------------------------------------------------------------

export function innerCircleWelcome() {
  return (ctx: Ctx): Built => ({
    kind: "inner-circle-welcome",
    category: "list",
    from: SENDERS.hello,
    subject: "You are in the Inner Circle",
    data: {
      preheader: "First word, before the shelf.",
      eyebrow: "The Inner Circle",
      heading: "First word,",
      headingAccent: "before the shelf.",
      greeting: null,
      paragraphs: [
        `Merowen opens in ${OPENING}. You will hear the date, and see the first batch, before anyone else.`,
        "Four postings, two mountains and two streets. One place, one hour, one material each. We write rarely.",
      ],
      button: { label: "Find your hour", href: `${siteUrl()}/range` },
      signoff: "Merowen, Park City",
      footer: footer(ctx, "You joined the Inner Circle at merowen.com.", true),
    },
  });
}

/** An Inner Circle letter, written by the house in the house view. Promotional: held until a postal address is set. */
export function letter(l: { id: string; subject: string; preheader: string; heading: string; paragraphs: string[]; button?: { label: string; href: string } }) {
  return (ctx: Ctx): Built => ({
    kind: `letter:${l.id}`,
    category: "letter",
    from: SENDERS.hello,
    subject: l.subject,
    data: {
      preheader: l.preheader,
      eyebrow: "A letter to the Inner Circle",
      heading: l.heading,
      greeting: null,
      paragraphs: l.paragraphs,
      button: l.button,
      signoff: "Merowen, Park City",
      footer: footer(ctx, "You are on the Inner Circle list at merowen.com.", true),
    },
  });
}

// ---- The contact form ------------------------------------------------------------------------

/** The note back to the visitor. It repeats nothing they typed, so the form cannot be used to send mail to strangers. */
export function contactNote() {
  return (ctx: Ctx): Built => ({
    kind: "contact-note",
    category: "reply",
    from: SENDERS.support,
    subject: "We have your message",
    data: {
      preheader: "A person in Park City will reply, usually within two working days.",
      eyebrow: "Contact",
      heading: "We have",
      headingAccent: "your message.",
      greeting: "",
      paragraphs: [
        "Thank you for writing. A person in Park City reads every message and will reply, usually within two working days.",
        "Reply to this email to add anything.",
      ],
      footer: footer(ctx, "Someone used this address on the contact form at merowen.com. If it was not you, ignore this email.", false),
    },
  });
}

const privacyTopic = (topic: string) => /privacy/i.test(topic);

/** The message itself, to support@ (or privacy@ for privacy requests). Reply-To is the visitor. */
export function contactToUs(m: { name: string; email: string; topic: string; body: string; draftWaiting: boolean }) {
  return (ctx: Ctx): Built & { to: string } => ({
    kind: "contact-to-us",
    category: "internal",
    to: privacyTopic(m.topic) ? MAIL.privacy : MAIL.support,
    from: SENDERS.site,
    replyTo: m.email,
    subject: `[${m.topic}] ${m.name}`,
    data: {
      preheader: m.body.slice(0, 90),
      eyebrow: `Contact form · ${m.topic}`,
      heading: m.name.slice(0, 60) || "A message",
      greeting: null,
      paragraphs: [`From ${m.name} <${m.email}>`, ...m.body.split(/\n{2,}/).slice(0, 20)],
      afterword: [
        `Reply to this email to answer ${m.name} directly.`,
        ...(m.draftWaiting ? ["A drafted reply is waiting in the house view for you to approve, edit or reject."] : []),
      ],
      button: { label: "Open the house view", href: `${siteUrl()}/account/house#drafts` },
      footer: footer(ctx, "Sent from the contact form at merowen.com.", false),
    },
  });
}

/** A reply the house approved, from support@. */
export function answer(a: { name: string; subject: string; preheader: string; heading: string; paragraphs: string[] }) {
  return (ctx: Ctx): Built => ({
    kind: "answer",
    category: "answer",
    from: SENDERS.support,
    subject: a.subject,
    data: {
      preheader: a.preheader,
      eyebrow: "From Merowen",
      heading: a.heading,
      greeting: firstName(a.name),
      paragraphs: a.paragraphs,
      afterword: ["Reply to this email if there is anything else."],
      signoff: "Merowen, Park City",
      footer: footer(ctx, "You wrote to us through merowen.com.", false),
    },
  });
}

// ---- Internal --------------------------------------------------------------------------------

export function reviewDigest(items: { name: string; topic: string; heading: string }[]) {
  return (ctx: Ctx): Built & { to: string } => ({
    kind: "review-digest",
    category: "internal",
    to: MAIL.support,
    from: SENDERS.site,
    subject: `${items.length} drafted ${items.length === 1 ? "reply waits" : "replies wait"} for you`,
    data: {
      preheader: "Approve, edit or reject them in the house view.",
      eyebrow: "Review queue",
      heading: "Drafts to read",
      greeting: null,
      paragraphs: items.slice(0, 20).map((i) => `${i.name} · ${i.topic} · "${i.heading}"`),
      button: { label: "Open the house view", href: `${siteUrl()}/account/house#drafts` },
      afterword: ["Nothing is sent until you approve it. A rejected draft sends nothing; answer from Gmail instead."],
      footer: footer(ctx, "The daily digest of drafted replies.", false),
    },
  });
}

export function inboundTest(address: string, stamp: string) {
  return (ctx: Ctx): Built & { to: string } => ({
    kind: "inbound-test",
    category: "internal",
    to: address,
    from: SENDERS.hello,
    subject: `Inbound test for ${address} · ${stamp}`,
    data: {
      preheader: "If you can read this, the address receives mail.",
      eyebrow: "Health check",
      heading: "This address works.",
      greeting: null,
      paragraphs: [`If you can read this, ${address} receives mail. Sent by the daily health check at ${stamp}.`],
      footer: footer(ctx, "An automatic check of the merowen.com addresses.", false),
    },
  });
}

/** One copy of every email, with sample data, for a person to look at in support@. */
export function proofs(): ((ctx: Ctx) => Built)[] {
  return [
    resetCode("482913"),
    accountWelcome("Avery Hale"),
    innerCircleWelcome(),
    contactNote(),
    (ctx) => contactToUs({ name: "Avery Hale", email: "avery@example.com", topic: "General", body: "Which posting suits a cold morning?\n\nAnd will the 100 ml be in the first batch?", draftWaiting: true })(ctx),
    answer({
      name: "Avery",
      subject: "Your question about Guardsman",
      preheader: "A morning posting, from the mountain.",
      heading: "A cold morning",
      paragraphs: [
        "Guardsman is the morning posting: 06:00 in Park City, fir and juniper from the Wasatch. It was made for exactly that hour.",
        `Both sizes are planned for the first batch. The Inner Circle hears the date first, ahead of opening in ${OPENING}.`,
      ],
    }),
    letter({
      id: "sample",
      subject: "A note from Park City",
      preheader: "The first moulds are ordered.",
      heading: "The first moulds",
      paragraphs: ["A sample letter, so the layout can be checked. Real letters are written in the house view and held until a postal address is set."],
      button: { label: "Find your hour", href: `${siteUrl()}/range` },
    }),
    reviewDigest([{ name: "Avery Hale", topic: "General", heading: "A cold morning" }]),
    inboundTest(MAIL.support, "proof"),
  ];
}
