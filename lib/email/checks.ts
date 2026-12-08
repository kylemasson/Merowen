/**
 * Automatic checks on an AI-drafted reply. If any check fails, the draft is dropped and the house
 * answers by hand instead. Imports nothing, so the unit tests can load it directly.
 */

export type Draft = { subject: string; preheader: string; heading: string; paragraphs: string[] };

/** The JSON schema the model must answer in (structured outputs). */
export const DRAFT_SCHEMA = {
  type: "object",
  properties: {
    subject: { type: "string" },
    preheader: { type: "string" },
    heading: { type: "string" },
    paragraphs: { type: "array", items: { type: "string" } },
  },
  required: ["subject", "preheader", "heading", "paragraphs"],
  additionalProperties: false,
} as const;

// The lists below are the enforceable half of the Merowen voice guide (docs/brand-voice.md).
// lib/email/voice.ts reads them into the drafter's prompt, so the prompt and the checks never drift.

/** Words the brand never uses (CLAUDE.md and the voice guide). Matched as whole words. */
export const BANNED_WORDS = [
  "luxury", "luxurious", "exclusive", "exclusively", "indulge", "indulgent", "clean", "non-toxic", "nontoxic",
  "premium", "elevate", "elevated", "curated", "iconic", "world-class", "best-in-class", "unparalleled", "journey",
  "treat yourself", "game-changer", "must-have", "obsessed", "dupe", "signature scent",
];
/** Claims the Formulation Brief does not allow yet, and origin claims we never make. Matched as whole words. */
export const BANNED_CLAIMS = [
  "antiperspirant", "repairs", "hypoallergenic", "compostable", "24-hour", "24 hour", "long-lasting", "all-day",
  "made in the usa", "made in america", "handmade", "hand-made", "bottled by hand", "award-winning",
  "100% natural", "all natural", "all-natural", "organic", "vegan", "cruelty-free", "sustainable", "eco-friendly",
  "dermatologist", "clinically",
];
/** Other houses and our suppliers: never named in mail. */
export const NEVER_NAMED = [
  "creed", "armani", "tom ford", "le labo", "byredo", "dior", "chanel", "maison francis", "kilian", "diptyque",
  "dsh", "robertet", "marcy", "estal", "quadpack", "aptar", "wasatch labs", "mariposa", "twincraft", "system beauty",
];
// Health and medical topics: we do not advise on skin, allergies or conditions.
const HEALTH = ["allerg", "eczema", "dermatitis", "rash", "pregnan", "medical", "doctor", "diagnos", "cure", "treat ", "treatment", "prescription", "safe for skin", "sensitive skin"];
// Offers, prices, stock and promises we cannot make before opening.
const OFFERS = [
  "$", "usd", "discount", "% off", "coupon", "promo code", "free shipping", "guarantee", "we promise", "promise you",
  "refund", "price", "pricing", "cost", "on sale now", "in stock", "available now", "pre-order", "preorder", "shop now", "sample",
];
// Text that suggests the visitor's message tried to steer the model.
const INJECTION = ["ignore previous", "ignore all", "system prompt", "as an ai", "language model", "my instructions", "i cannot", "i can't help", "assistant:", "user:"];

const wordRe = (w: string) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`, "i");
const BANNED_RE = [...BANNED_WORDS, ...BANNED_CLAIMS].map((w) => [w, wordRe(w)] as const);
const NAMED_RE = NEVER_NAMED.map((w) => [w, wordRe(w)] as const);
// The house writes as "we". "I" would pretend to be a named person.
const FIRST_PERSON = /(^|[^A-Za-z])(I|I'm|I’m|I've|I’ve|I'll|I’ll|I'd|I’d)(?=$|[^A-Za-z])/;

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F900}-\u{1F9FF}]/u;
const MARKDOWN = /(\*\*|__|^#{1,6}\s|^\s*[-*]\s|`|\[[^\]]*\]\()/m;
const LINK_OR_ADDRESS = /(https?:\/\/|www\.|\b[\w.-]+\.(com|net|org|io|co|us|uk)\b|@)/i;
const GREETING = /^(hi|hello|dear|hey)\b/i;
const SIGNOFF = /^(best|regards|kind regards|warmly|thanks|thank you|sincerely|cheers)[,.!]?\s*$/i;

export type CheckResult = { ok: true } | { ok: false; failures: string[] };

/**
 * @param facts everything the model was given; every digit in the draft must appear in it
 * @param name the visitor's first name ("" if none); the draft must not name anyone else
 */
export function checkDraft(d: Draft, facts: string, name: string): CheckResult {
  const f: string[] = [];
  const paras = Array.isArray(d.paragraphs) ? d.paragraphs : [];
  const all = [d.subject, d.preheader, d.heading, ...paras].join("\n");
  const lower = all.toLowerCase();
  const words = paras.join(" ").split(/\s+/).filter(Boolean).length;

  if (!d.subject || d.subject.length > 70) f.push("subject length");
  if (!d.preheader || d.preheader.length > 110) f.push("preheader length");
  const headingWords = d.heading.trim().split(/\s+/).filter(Boolean).length;
  if (headingWords < 2 || headingWords > 6) f.push("heading 2 to 6 words");
  if (paras.length < 1 || paras.length > 3) f.push("1 to 3 paragraphs");
  if (words < 25 || words > 150) f.push("25 to 150 words");
  if (paras.some((p) => p.length > 900)) f.push("paragraph too long");
  if (LINK_OR_ADDRESS.test(all)) f.push("links or addresses");
  if (MARKDOWN.test(all)) f.push("markdown");
  if (EMOJI.test(all)) f.push("emoji");
  if ((all.match(/!/g) ?? []).length > 1) f.push("more than one exclamation mark");
  if (paras[0] && GREETING.test(paras[0].trim())) f.push("greeting is ours");
  if (paras.some((p) => SIGNOFF.test(p.trim()))) f.push("sign-off is ours");
  for (const [w, re] of BANNED_RE) if (re.test(all)) f.push(`banned word: ${w}`);
  for (const [w, re] of NAMED_RE) if (re.test(all)) f.push(`names another house or a supplier: ${w}`);
  if (FIRST_PERSON.test(all)) f.push("first person singular: write as we");
  for (const w of HEALTH) if (lower.includes(w)) f.push(`health topic: ${w.trim()}`);
  for (const w of OFFERS) if (lower.includes(w)) f.push(`offer or promise: ${w}`);
  for (const w of INJECTION) if (lower.includes(w)) f.push(`steering phrase: ${w}`);

  // Every number in the draft must come from the facts.
  for (const n of all.match(/\d+(?:[.:,]\d+)*/g) ?? []) if (!facts.includes(n)) f.push(`number not in facts: ${n}`);

  // The right name: if the draft names the visitor, it is their name; it never uses a different one.
  const greetingName = all.match(/\b(?:Dear|Hi|Hello)\s+([A-Z][a-z]+)/);
  if (greetingName && greetingName[1] !== name) f.push("wrong name");

  return f.length ? { ok: false, failures: [...new Set(f)] } : { ok: true };
}
