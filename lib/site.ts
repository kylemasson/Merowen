export const SITE_VERSION = "v11.1";
export const siteUrl = () => process.env.SITE_URL?.trim() || "https://merowen.com";

/** The house opens in 2028. Until then nothing is sold: products show "Join the list" and the bag is hidden. */
export const OPENING = "2028";
export const PRELAUNCH = true;

/**
 * Details still to be confirmed. Each shows on the site as a visible bracketed placeholder
 * so nothing invented ever reads as fact. Replace the value here once known.
 */
export const TBC = {
  entity: "[Company legal name TBC]",
  address: "[Registered address TBC], Park City, Utah",
  updated: "4 December 2026",
} as const;

/** The house's addresses on merowen.com (Google Workspace). kyle@ is the one real mailbox; the rest are groups. */
export const MAIL = {
  hello: "hello@merowen.com", // general contact, Inner Circle letters
  support: "support@merowen.com", // customer help; the contact form is delivered here
  privacy: "privacy@merowen.com", // privacy and data requests
  noReply: "no-reply@merowen.com", // sign-in codes and other automated mail
} as const;

export const CONTACT_TOPICS = [
  "General",
  "The Inner Circle",
  "Your account",
  "Press",
  "Stockists and trade",
  "Privacy request",
] as const;
