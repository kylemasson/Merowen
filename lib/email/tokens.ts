/**
 * Signed links for email preferences and one-click unsubscribe, so nobody needs to sign in.
 * A token is base64url(email) . expiry (unix seconds) . HMAC-SHA256 over both, keyed by EMAIL_SIGNING_KEY.
 * A forged, altered or expired token is refused. Imports nothing, so the unit tests can load it directly.
 */

const enc = new TextEncoder();

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const fromB64url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

const sameBytes = (a: Uint8Array, b: Uint8Array) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
};

export const LINK_DAYS = 400;

export async function signEmailToken(email: string, secret: string, days = LINK_DAYS, nowMs = Date.now()) {
  const exp = Math.floor(nowMs / 1000) + days * 86400;
  const body = `${b64url(enc.encode(email.toLowerCase()))}.${exp}`;
  return `${body}.${b64url(await hmac(secret, `prefs:${body}`))}`;
}

/** Returns the email the token was made for, or null if it is forged, altered or expired. */
export async function verifyEmailToken(token: string, secret: string, nowMs = Date.now()): Promise<string | null> {
  if (!secret || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [emailPart, expPart, sig] = parts;
  const exp = Number(expPart);
  if (!Number.isInteger(exp) || exp * 1000 < nowMs) return null;
  try {
    const expected = await hmac(secret, `prefs:${emailPart}.${expPart}`);
    if (!sameBytes(expected, fromB64url(sig))) return null;
    const email = new TextDecoder().decode(fromB64url(emailPart));
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  } catch {
    return null;
  }
}

/** Constant-time compare for the service key on the ops endpoint. */
export async function sameSecret(given: string, expected: string) {
  if (!given || !expected) return false;
  const [a, b] = await Promise.all([hmac("cmp", given), hmac("cmp", expected)]);
  return sameBytes(a, b);
}
