export const SITE_VERSION = "v10.1";
export const siteUrl = () => process.env.SITE_URL?.trim() || "https://merowen.kyleamasson.workers.dev";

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
  email: "[Contact email TBC]",
  privacyEmail: "[Privacy email TBC]",
  updated: "4 December 2026",
} as const;

export const CONTACT_TOPICS = [
  "General",
  "The Inner Circle",
  "Your account",
  "Press",
  "Stockists and trade",
  "Privacy request",
] as const;
