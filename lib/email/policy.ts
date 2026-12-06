/**
 * Who may be sent what, and when. Pure functions: the send pipeline gathers the facts from D1,
 * this decides. Imports nothing, so the unit tests can load it directly.
 */

/**
 * account  : reset codes, account welcome. Always sent, unless the address bounced, complained or was blocked.
 * list     : the Inner Circle welcome, once, to the person who just joined.
 * reply    : the automatic note to someone who used the contact form (once a day per address).
 * answer   : a reply the house approved (written by a person, or an AI draft a person approved).
 * letter   : Inner Circle letters (promotional). Needs a postal address, the letters switch on, no pause, and spacing.
 * internal : mail to our own addresses (contact form, digest, proofs, inbound tests).
 */
export type Category = "account" | "answer" | "list" | "reply" | "letter" | "internal";

export const LIMITS = {
  dailyCap: 60, // member mail per day across the site, leaving room in Resend's free 100 a day for codes
  letterGapDays: 3, // letters at least 3 days apart per person
  lettersPerWeek: 2,
  noteToVisitorPerDay: 1, // contact-form receipts, per address per day
} as const;

export type Prefs = { letters: boolean; paused: boolean };
export type Facts = {
  category: Category;
  suppressed: boolean; // bounce, complaint or manual block
  prefs: Prefs;
  postalAddress: string | null;
  sentToday: number; // member mail sent site-wide today (letter + list + reply)
  recentToSameAddress: { category: Category; at: string }[]; // last 7 days
  now: Date;
};

export type Verdict = { send: true } | { send: false; reason: string };

const DAY = 86_400_000;

export function decide(f: Facts): Verdict {
  if (f.category === "internal") return { send: true };
  if (f.suppressed) return { send: false, reason: "suppressed" };
  if (f.category === "account" || f.category === "answer") return { send: true };

  if (f.sentToday >= LIMITS.dailyCap) return { send: false, reason: "daily cap" };

  if (f.category === "reply") {
    const notes = f.recentToSameAddress.filter((r) => r.category === "reply" && f.now.getTime() - Date.parse(r.at) < DAY);
    return notes.length >= LIMITS.noteToVisitorPerDay ? { send: false, reason: "already noted today" } : { send: true };
  }
  if (f.category === "list") return { send: true };

  // letter
  if (!f.postalAddress) return { send: false, reason: "no postal address (CAN-SPAM)" };
  if (f.prefs.paused) return { send: false, reason: "paused" };
  if (!f.prefs.letters) return { send: false, reason: "letters off" };
  const letters = f.recentToSameAddress.filter((r) => r.category === "letter");
  if (letters.some((r) => f.now.getTime() - Date.parse(r.at) < LIMITS.letterGapDays * DAY)) {
    return { send: false, reason: "too soon" };
  }
  if (letters.length >= LIMITS.lettersPerWeek) return { send: false, reason: "weekly limit" };
  if (f.recentToSameAddress.some((r) => r.category !== "letter" && f.now.getTime() - Date.parse(r.at) < DAY)) {
    return { send: false, reason: "another email today" };
  }
  return { send: true };
}

/** Promotional mail is held until the address placeholder is replaced with a real one. */
export const realPostalAddress = (raw: string | null | undefined) => {
  const v = String(raw ?? "").trim();
  return v && !/TBC|\[|\]/.test(v) ? v : null;
};

/** Idempotency keys follow content, not position: a changed email gets a new key, a re-run of the same one does not. */
export async function contentKey(prefix: string, ...parts: string[]) {
  const data = new TextEncoder().encode(parts.join("\u0000"));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  const hex = Array.from(hash.slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}:${hex}`;
}
