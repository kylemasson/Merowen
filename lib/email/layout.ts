/**
 * The one Merowen email layout. Every email the house sends is an EmailData object rendered here,
 * into HTML and a plain-text twin. Change the brand in the constants below, once.
 *
 * Tables only, inline styles, 600 px wide, so Gmail, Outlook and Apple Mail agree.
 * Everything passed in is escaped. Only trusted templates may pass raw HTML, through `raw`.
 *
 * This file imports nothing, so the unit tests can load it directly.
 */

// ---- Brand constants (Graphite) -------------------------------------------------------------
export const BRAND = {
  name: "Merowen",
  wordmark: "MEROWEN",
  site: "https://merowen.com",
  emblemPath: "/brand/email/emblem_192.png", // shown at 96 px
  mission: "Composed in the mountains. Worn in the city.",
  coords: "PARK CITY, UTAH · 40.65°N 111.50°W",
  colours: {
    page: "#0B0B0C", // Obsidian
    panel: "#161618", // alt surface
    hairline: "#2A2A2D",
    ink: "#EDEDEB", // Bone
    body: "#B4B4B1", // Stone
    caption: "#8A8A87", // Ash
    accent: "#AEB4BB", // Pewter
    highlight: "#CFD3D8",
  },
  fonts: {
    display: "'Cormorant Garamond',Georgia,'Times New Roman',serif",
    body: "'Hanken Grotesk',Helvetica,Arial,sans-serif",
    mono: "'IBM Plex Mono','Courier New',monospace",
  },
  radius: 16,
} as const;

// ---- The data every email is built from ------------------------------------------------------
export type Stat = { value: string; label: string };
export type EmailData = {
  preheader: string; // inbox preview line, hidden in the body
  eyebrow: string; // small caps line above the heading
  heading: string; // 2 to 6 words
  headingAccent?: string; // optional italic second half of the heading, in the highlight colour
  greeting?: string | null; // a cleaned first name; null for no greeting, "" for "Hello,"
  paragraphs: string[];
  code?: string; // a sign-in or reset code, set large in mono
  stats?: Stat[]; // up to 4
  button?: { label: string; href: string };
  afterword?: string[]; // smaller notes under the button
  signoff?: string; // e.g. "Kyle, for Merowen"
  footer: {
    reason: string; // why they got it
    unsubscribeUrl?: string;
    preferencesUrl?: string;
    support: string; // support@ address
    postalAddress?: string | null;
  };
  raw?: { paragraphsHtml?: string }; // trusted templates only
};

export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** "  kyle  masson " -> "Kyle"; anything that is not a plain name gives "" (so the greeting is "Hello,"). */
export function firstName(raw: string | null | undefined): string {
  const first = String(raw ?? "").trim().split(/\s+/)[0] ?? "";
  if (!/^[\p{L}][\p{L}'’-]{0,29}$/u.test(first)) return "";
  return first.charAt(0).toUpperCase() + first.slice(1);
}

const C = BRAND.colours;
const F = BRAND.fonts;

export function renderEmail(d: EmailData): { html: string; text: string } {
  const emblem = `${BRAND.site}${BRAND.emblemPath}`;
  const greet = d.greeting === null || d.greeting === undefined ? "" : d.greeting ? `${d.greeting},` : "Hello,";
  const stats = (d.stats ?? []).slice(0, 4);
  const p = (s: string) =>
    `<p style="margin:0 0 16px 0;font-family:${F.body};font-size:16px;line-height:1.6;color:${C.body}">${esc(s)}</p>`;
  const small = (s: string) =>
    `<p style="margin:0 0 10px 0;font-family:${F.body};font-size:13px;line-height:1.6;color:${C.caption}">${esc(s)}</p>`;
  const link = (href: string, label: string) => `<a href="${esc(href)}" style="color:${C.accent};text-decoration:underline">${esc(label)}</a>`;

  const footerLinks = [
    d.footer.unsubscribeUrl ? link(d.footer.unsubscribeUrl, "Unsubscribe") : "",
    d.footer.preferencesUrl ? link(d.footer.preferencesUrl, "Email preferences") : "",
    link(`mailto:${d.footer.support}`, d.footer.support),
    link(`${BRAND.site}/privacy`, "Privacy"),
  ]
    .filter(Boolean)
    .join(" &nbsp;·&nbsp; ");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<title>${esc(d.heading)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;1,400&family=Hanken+Grotesk:wght@400;500&family=IBM+Plex+Mono&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${C.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.page}">${esc(d.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:100%;border:1px solid ${C.hairline};border-radius:${BRAND.radius}px;background:${C.page}">
<tr><td align="center" style="padding:36px 40px 0 40px;background:${C.panel};border-radius:${BRAND.radius}px ${BRAND.radius}px 0 0">
<img src="${emblem}" width="96" height="96" alt="" style="display:block;width:96px;height:96px;border:0;border-radius:48px">
<div style="padding:18px 0 22px 0;font-family:${F.display};font-size:26px;letter-spacing:8px;color:${C.ink}">${BRAND.wordmark}</div>
</td></tr>
<tr><td style="background:${C.panel};padding:0 40px"><div style="height:1px;line-height:1px;font-size:1px;background:${C.accent}">&nbsp;</div></td></tr>
<tr><td style="padding:34px 40px 10px 40px;font-family:${F.mono};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${C.caption}">${esc(d.eyebrow)}</td></tr>
<tr><td style="padding:0 40px 22px 40px;font-family:${F.display};font-size:34px;line-height:1.15;color:${C.ink}">${esc(d.heading)}${
    d.headingAccent ? ` <i style="color:${C.highlight}">${esc(d.headingAccent)}</i>` : ""
  }</td></tr>
${greet ? `<tr><td style="padding:0 40px 14px 40px;font-family:${F.body};font-size:16px;color:${C.ink}">${esc(greet)}</td></tr>` : ""}
${
  d.code
    ? `<tr><td style="padding:4px 40px 22px 40px"><div style="display:inline-block;padding:14px 22px;border:1px solid ${C.hairline};border-radius:10px;background:${C.panel};font-family:${F.mono};font-size:30px;letter-spacing:10px;color:${C.ink}">${esc(d.code)}</div></td></tr>`
    : ""
}
<tr><td style="padding:0 40px 10px 40px">${d.raw?.paragraphsHtml ?? d.paragraphs.map(p).join("")}</td></tr>
${
  stats.length
    ? `<tr><td style="padding:6px 40px 26px 40px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.hairline};border-bottom:1px solid ${C.hairline}"><tr>${stats
        .map(
          (s) =>
            `<td align="left" valign="top" style="padding:16px 8px 16px 0;width:${Math.floor(100 / stats.length)}%"><div style="font-family:${F.mono};font-size:20px;color:${C.ink}">${esc(s.value)}</div><div style="padding-top:4px;font-family:${F.mono};font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:${C.caption}">${esc(s.label)}</div></td>`,
        )
        .join("")}</tr></table></td></tr>`
    : ""
}
${
  d.button
    ? `<tr><td style="padding:8px 40px 30px 40px"><a href="${esc(d.button.href)}" style="display:inline-block;padding:14px 30px;border-radius:999px;background:${C.ink};color:${C.page};font-family:${F.body};font-size:12px;font-weight:500;letter-spacing:2.5px;text-transform:uppercase;text-decoration:none">${esc(d.button.label)}</a></td></tr>`
    : ""
}
${d.afterword?.length ? `<tr><td style="padding:0 40px 14px 40px">${d.afterword.map(small).join("")}</td></tr>` : ""}
${
  d.signoff
    ? `<tr><td style="padding:6px 40px 32px 40px;font-family:${F.display};font-size:20px;font-style:italic;color:${C.ink}">${esc(d.signoff)}</td></tr>`
    : `<tr><td style="padding:0 0 18px 0"></td></tr>`
}
<tr><td align="center" style="padding:24px 40px 30px 40px;border-top:1px solid ${C.hairline}">
<div style="font-family:${F.display};font-size:16px;font-style:italic;color:${C.body}">${esc(BRAND.mission)}</div>
<div style="padding-top:10px;font-family:${F.mono};font-size:10px;letter-spacing:1.5px;color:${C.caption}">${esc(BRAND.coords)}</div>
<div style="padding-top:14px;font-family:${F.body};font-size:12px;line-height:1.7;color:${C.caption}">${esc(d.footer.reason)}</div>
<div style="padding-top:8px;font-family:${F.body};font-size:12px;line-height:1.7;color:${C.caption}">${footerLinks}</div>
${d.footer.postalAddress ? `<div style="padding-top:8px;font-family:${F.body};font-size:11px;color:${C.caption}">${esc(d.footer.postalAddress)}</div>` : ""}
</td></tr>
</table></td></tr></table></body></html>`;

  const lines: string[] = [];
  lines.push(`${BRAND.wordmark}`, "");
  lines.push(d.eyebrow.toUpperCase(), "");
  lines.push(d.headingAccent ? `${d.heading} ${d.headingAccent}` : d.heading, "");
  if (greet) lines.push(greet, "");
  if (d.code) lines.push(d.code, "");
  for (const para of d.paragraphs) lines.push(para, "");
  if (stats.length) lines.push(stats.map((s) => `${s.label}: ${s.value}`).join("  ·  "), "");
  if (d.button) lines.push(`${d.button.label}: ${d.button.href}`, "");
  for (const a of d.afterword ?? []) lines.push(a, "");
  if (d.signoff) lines.push(d.signoff, "");
  lines.push("--", BRAND.mission, BRAND.coords, d.footer.reason);
  if (d.footer.unsubscribeUrl) lines.push(`Unsubscribe: ${d.footer.unsubscribeUrl}`);
  if (d.footer.preferencesUrl) lines.push(`Email preferences: ${d.footer.preferencesUrl}`);
  lines.push(`Help: ${d.footer.support}`);
  if (d.footer.postalAddress) lines.push(d.footer.postalAddress);
  return { html, text: lines.join("\n") };
}
