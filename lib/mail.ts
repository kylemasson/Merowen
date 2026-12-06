import "server-only";
import { MAIL, OPENING, siteUrl } from "./site";

/**
 * Outgoing mail through Resend (the same service as Topsight), from verified merowen.com addresses.
 * Needs the RESEND_API_KEY secret. Without it nothing is sent and callers carry on: the site
 * still stores every sign-up and message in D1.
 */

type Mail = { to: string; subject: string; html: string; text: string; from?: string; replyTo?: string };

export const mailReady = () => Boolean(process.env.RESEND_API_KEY?.trim());

export async function sendMail(m: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: m.from ?? `Merowen <${MAIL.noReply}>`,
        to: [m.to],
        subject: m.subject,
        html: m.html,
        text: m.text,
        ...(m.replyTo ? { reply_to: m.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      console.error("sendMail:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("sendMail:", err);
    return false;
  }
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The Merowen email shell: black page, simple seal header, serif headline, pill button, coordinate footer. */
function shell(o: { eyebrow: string; headline: string; body: string; cta?: { label: string; href: string }; foot?: string }) {
  const base = siteUrl();
  const cta = o.cta
    ? `<tr><td style="padding:0 40px 36px 40px"><a href="${o.cta.href}" style="display:inline-block;padding:14px 28px;background:#EDEDEB;color:#0B0B0C;border-radius:999px;font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;text-decoration:none">${o.cta.label}</a></td></tr>`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"></head>
<body style="margin:0;padding:0;background:#0B0B0C">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0B0B0C"><tr><td align="center" style="padding:24px 12px">
<table width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:100%;background:#0B0B0C;border:1px solid #2A2A2D;border-radius:16px;overflow:hidden">
<tr><td><img src="${base}/brand/email/email_header_simple_1200x240.png" width="600" alt="Merowen" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td style="padding:36px 40px 10px 40px;font-family:'Courier New',monospace;font-size:11px;letter-spacing:2px;color:#8A8A87;text-transform:uppercase">${o.eyebrow}</td></tr>
<tr><td style="padding:0 40px 18px 40px;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:36px;color:#EDEDEB">${o.headline}</td></tr>
<tr><td style="padding:0 40px 28px 40px;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:25px;color:#B4B4B1">${o.body}</td></tr>
${cta}
<tr><td style="padding:20px 40px;border-top:1px solid #2A2A2D;font-family:'Courier New',monospace;font-size:10px;line-height:16px;letter-spacing:1px;color:#8A8A87">MEROWEN · PARK CITY, UTAH · 40.65°N 111.50°W · OPENING ${OPENING}<br>${o.foot ?? `<a href="${base}/privacy" style="color:#AEB4BB">Privacy</a> · <a href="mailto:${MAIL.support}" style="color:#AEB4BB">${MAIL.support}</a>`}</td></tr>
</table></td></tr></table></body></html>`;
}

const p = (s: string) => `<p style="margin:0 0 14px 0">${s}</p>`;

export function innerCircleWelcome() {
  const base = siteUrl();
  return {
    from: `Merowen <${MAIL.hello}>`,
    subject: "You are in the Inner Circle",
    html: shell({
      eyebrow: "The Inner Circle",
      headline: "First word, <i style=\"color:#CFD3D8\">before the shelf.</i>",
      body:
        p(`Merowen opens in ${OPENING}. You will hear the date, and see the first batch, before anyone else.`) +
        p("Four postings, two mountains and two streets: one place, one hour, one material each. We write rarely."),
      cta: { label: "Find your hour", href: `${base}/range` },
      foot: `You joined at merowen.com. <a href="${base}/account" style="color:#AEB4BB">Manage</a> or reply to leave · <a href="${base}/privacy" style="color:#AEB4BB">Privacy</a>`,
    }),
    text: `You are in the Inner Circle.\n\nMerowen opens in ${OPENING}. You will hear the date, and see the first batch, before anyone else. We write rarely.\n\n${base}/range\n\nTo leave, reply to this email or manage it at ${base}/account.`,
  };
}

export function accountWelcome(name: string) {
  const base = siteUrl();
  const first = esc(name.split(" ")[0] || "");
  return {
    subject: "Your Merowen account is open",
    html: shell({
      eyebrow: "Members",
      headline: first ? `${first}, <i style="color:#CFD3D8">your place is held.</i>` : `Your place <i style="color:#CFD3D8">is held.</i>`,
      body:
        p(`Your account holds your posting and your details until the house opens in ${OPENING}. At opening, check out with this same email.`) +
        p("You can download or delete your details from your account at any time."),
      cta: { label: "Your account", href: `${base}/account` },
    }),
    text: `Your Merowen account is open.\n\nIt holds your posting and your details until the house opens in ${OPENING}.\n\n${base}/account`,
  };
}

export function resetCode(code: string) {
  const base = siteUrl();
  return {
    subject: `${code} is your Merowen code`,
    html: shell({
      eyebrow: "Sign-in code",
      headline: `<span style="font-family:'Courier New',monospace;letter-spacing:8px">${code}</span>`,
      body:
        p("Enter this code to choose a new password. It works once, for 15 minutes.") +
        p("If you did not ask for it, ignore this email: your password has not changed."),
      cta: { label: "Enter the code", href: `${base}/account/reset?step=code` },
    }),
    text: `${code} is your Merowen code.\n\nEnter it at ${base}/account/reset to choose a new password. It works once, for 15 minutes. If you did not ask for it, ignore this email.`,
  };
}

export function contactToSupport(m: { name: string; email: string; topic: string; body: string }) {
  return {
    to: MAIL.support,
    from: `Merowen site <${MAIL.noReply}>`,
    replyTo: m.email,
    subject: `[${m.topic}] ${m.name}`,
    html: shell({
      eyebrow: `Contact form · ${esc(m.topic)}`,
      headline: esc(m.name),
      body:
        p(`<a href="mailto:${esc(m.email)}" style="color:#AEB4BB">${esc(m.email)}</a>`) +
        p(esc(m.body).replace(/\n/g, "<br>")) +
        p(`<span style="color:#8A8A87">Reply to this email to answer ${esc(m.name)} directly.</span>`),
    }),
    text: `${m.name} <${m.email}>\nTopic: ${m.topic}\n\n${m.body}`,
  };
}

export function contactReceipt(name: string, topic: string) {
  return {
    from: `Merowen <${MAIL.support}>`,
    subject: "We have your message",
    html: shell({
      eyebrow: `Contact · ${esc(topic)}`,
      headline: `Thank you, <i style="color:#CFD3D8">${esc(name.split(" ")[0] || name)}.</i>`,
      body: p("We have your message and will reply from Park City, usually within two working days. Reply to this email to add anything."),
    }),
    text: `Thank you, ${name}. We have your message and will reply from Park City, usually within two working days.`,
  };
}
