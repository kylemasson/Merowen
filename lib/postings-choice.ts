import { POSTINGS } from "./catalog";

const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** "01 · Blackfriars · 23:00" for selects and account summaries. */
export const POSTING_CHOICES = POSTINGS.map((p) => ({ handle: p.handle, label: `${p.num} · ${p.name} · ${hh(p.hour)}` }));
export const postingLabel = (handle: string | null) => POSTING_CHOICES.find((p) => p.handle === handle)?.label ?? "Not yet chosen";
