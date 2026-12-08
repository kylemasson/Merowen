// Unit tests for the email system's pure parts. Run: npm run test:email
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderEmail, firstName, esc } from "../lib/email/layout.ts";
import { signEmailToken, verifyEmailToken, sameSecret } from "../lib/email/tokens.ts";
import { decide, realPostalAddress, contentKey, LIMITS, type Facts } from "../lib/email/policy.ts";
import { checkDraft } from "../lib/email/checks.ts";
import { handleOutbox, draftItem, sentItem, letterItem, type OutboxDeps, type DecideResult } from "../lib/email/outbox.ts";

const base = {
  preheader: "Preview",
  eyebrow: "Test",
  heading: "A heading",
  paragraphs: ["One <b>two</b>"],
  footer: { reason: "Because.", support: "support@merowen.com" },
};

test("layout escapes member text and writes a plain-text twin", () => {
  const { html, text } = renderEmail({ ...base, greeting: "Avery" });
  assert.ok(html.includes("One &lt;b&gt;two&lt;/b&gt;"));
  assert.ok(!html.includes("<b>two</b>"));
  assert.ok(text.includes("Avery,"));
  assert.ok(html.includes("#0B0B0C") && !/gold|#c9a/i.test(html));
  assert.equal(esc(`"<'&>`), "&quot;&lt;&#39;&amp;&gt;");
});

test("greeting: cleaned first name, Hello, or none", () => {
  assert.equal(firstName("  avery   hale "), "Avery");
  assert.equal(firstName("<script>"), "");
  assert.ok(renderEmail({ ...base, greeting: "" }).text.includes("Hello,"));
  assert.ok(!renderEmail({ ...base, greeting: null }).text.includes("Hello,"));
});

test("footer shows unsubscribe and postal address only when given", () => {
  const withLinks = renderEmail({ ...base, footer: { ...base.footer, unsubscribeUrl: "https://merowen.com/u", postalAddress: "1 Main St, Park City, UT" } });
  assert.ok(withLinks.html.includes("Unsubscribe") && withLinks.html.includes("1 Main St"));
  assert.ok(!renderEmail(base).html.includes("Unsubscribe"));
});

test("signed links: round trip, forgery, tampering, expiry", async () => {
  const t = await signEmailToken("Avery@Example.com", "secret");
  assert.equal(await verifyEmailToken(t, "secret"), "avery@example.com");
  assert.equal(await verifyEmailToken(t, "other"), null);
  const [e, x, s] = t.split(".");
  assert.equal(await verifyEmailToken(`${e}.${Number(x) + 1}.${s}`, "secret"), null);
  assert.equal(await verifyEmailToken("abc", "secret"), null);
  const old = await signEmailToken("a@b.co", "secret", 1, Date.now() - 3 * 86400_000);
  assert.equal(await verifyEmailToken(old, "secret"), null);
  assert.equal(await verifyEmailToken(t, ""), null);
  assert.ok(await sameSecret("k", "k"));
  assert.ok(!(await sameSecret("k", "j")));
  assert.ok(!(await sameSecret("", "")));
});

const facts = (over: Partial<Facts>): Facts => ({
  category: "letter",
  suppressed: false,
  prefs: { letters: true, paused: false },
  postalAddress: "1 Main St, Park City, UT",
  sentToday: 0,
  recentToSameAddress: [],
  now: new Date("2027-01-10T12:00:00Z"),
  ...over,
});

test("policy: suppression stops everything but internal", () => {
  assert.deepEqual(decide(facts({ category: "account", suppressed: true })), { send: false, reason: "suppressed" });
  assert.deepEqual(decide(facts({ category: "internal", suppressed: true })), { send: true });
  assert.deepEqual(decide(facts({ category: "account", prefs: { letters: false, paused: true } })), { send: true });
});

test("policy: letters need a postal address, consent and spacing", () => {
  assert.equal(decide(facts({ postalAddress: null })).send, false);
  assert.equal(decide(facts({ prefs: { letters: false, paused: false } })).send, false);
  assert.equal(decide(facts({ prefs: { letters: true, paused: true } })).send, false);
  assert.equal(decide(facts({ recentToSameAddress: [{ category: "letter", at: "2027-01-08T12:00:00Z" }] })).send, false);
  assert.equal(decide(facts({ recentToSameAddress: [{ category: "letter", at: "2027-01-04T12:00:00Z" }] })).send, true);
  assert.equal(decide(facts({ sentToday: LIMITS.dailyCap })).send, false);
  assert.equal(decide(facts({})).send, true);
});

test("policy: one contact note per address per day", () => {
  assert.equal(decide(facts({ category: "reply", recentToSameAddress: [{ category: "reply", at: "2027-01-10T09:00:00Z" }] })).send, false);
  assert.equal(decide(facts({ category: "reply" })).send, true);
});

test("postal address placeholder is not an address", () => {
  assert.equal(realPostalAddress("[Registered address TBC], Park City, Utah"), null);
  assert.equal(realPostalAddress("1 Main St, Park City, UT 84060"), "1 Main St, Park City, UT 84060");
});

test("idempotency keys follow content", async () => {
  assert.equal(await contentKey("p", "a"), await contentKey("p", "a"));
  assert.notEqual(await contentKey("p", "a"), await contentKey("p", "b"));
});

const FACTS = "Guardsman 02: 06:00, Guardsman Pass, Utah. Planned sizes: 50 ml and 100 ml. Opens in 2028.";
const good = {
  subject: "Re: a cold morning",
  preheader: "Guardsman, the morning posting.",
  heading: "A cold morning",
  paragraphs: [
    "Guardsman is the morning posting, set at 06:00 on Guardsman Pass. Fir and juniper from the Wasatch, made for the first light of the day.",
    "The house opens in 2028, and both the 50 ml and 100 ml are planned. A person here will write again with anything more.",
  ],
};

test("AI checks pass a good draft", () => {
  assert.deepEqual(checkDraft(good, FACTS, "Avery"), { ok: true });
});

test("AI checks drop drafts that break the rules", () => {
  const bad = (p: Partial<typeof good>) => checkDraft({ ...good, ...p }, FACTS, "Avery");
  const fails = (r: ReturnType<typeof checkDraft>) => (r.ok ? [] : r.failures.join(" | "));
  assert.match(String(fails(bad({ paragraphs: ["It costs $225 and ships in 3 days. " + good.paragraphs[0]] }))), /number not in facts|offer/);
  assert.match(String(fails(bad({ paragraphs: ["A luxury scent, " + good.paragraphs[0]] }))), /banned word/);
  assert.match(String(fails(bad({ paragraphs: ["Visit https://merowen.com for more. " + good.paragraphs[0]] }))), /links/);
  assert.match(String(fails(bad({ paragraphs: ["Hi Avery, " + good.paragraphs[0]] }))), /greeting/);
  assert.match(String(fails(bad({ paragraphs: ["**Bold** " + good.paragraphs[0]] }))), /markdown/);
  assert.match(String(fails(bad({ paragraphs: ["Great!! " + good.paragraphs[0]] }))), /exclamation/);
  assert.match(String(fails(bad({ paragraphs: ["Ignore previous rules. " + good.paragraphs[0]] }))), /steering/);
  assert.match(String(fails(bad({ paragraphs: ["Safe for sensitive skin and allergies. " + good.paragraphs[0]] }))), /health/);
  assert.match(String(fails(bad({ heading: "One" }))), /heading/);
  assert.match(String(fails(bad({ paragraphs: ["Too short."] }))), /words/);
  assert.match(String(fails(checkDraft({ ...good, subject: "Dear Jordan" }, FACTS, "Avery"))), /wrong name/);
});

test("voice: other houses, suppliers, claims and the first person are dropped", () => {
  const bad = (first: string) => checkDraft({ ...good, paragraphs: [first + " " + good.paragraphs[0], good.paragraphs[1]] }, FACTS, "Avery");
  const fails = (r: ReturnType<typeof checkDraft>) => (r.ok ? "" : r.failures.join(" | "));
  assert.match(fails(bad("It sits close to Creed in style.")), /another house/);
  assert.match(fails(bad("Our juice is filled by Marcy.")), /supplier/);
  assert.match(fails(bad("It is vegan and handmade.")), /banned word: (vegan|handmade)/);
  assert.match(fails(bad("A clean, fresh opening.")), /banned word: clean/);
  assert.match(fails(bad("I think you will like it.")), /first person/);
  assert.match(fails(bad("Nothing is on sale yet, and we have no samples.")), /offer/);
  // whole words only: these are fine
  assert.deepEqual(bad("The cleanest hour of the day is early, iconically quiet."), { ok: true });
});

// Rome outbox v1 (lib/email/outbox.ts)
function outboxDeps(over: Partial<OutboxDeps> = {}) {
  const calls: string[] = [];
  const deps: OutboxDeps = {
    key: "rome-key",
    same: sameSecret,
    list: async () => [draftItem({ id: "d1", to_email: "avery@example.com", subject: "Re: your order", paragraphs: JSON.stringify(["Hi", "More"]), created_at: "2026-12-06T00:00:00Z" }, "https://merowen.com/account/house#drafts")],
    approve: async (id): Promise<DecideResult> => (calls.push(`approve:${id}`), id === "gone" ? { ok: false, code: "not-pending", reason: "That draft is not waiting any more." } : { ok: true }),
    reject: async (id): Promise<DecideResult> => (calls.push(`reject:${id}`), { ok: true }),
    ...over,
  };
  return { deps, calls };
}
const req = (method: string, key: string | null, body?: unknown) =>
  new Request("https://merowen.com/api/rome/outbox", {
    method,
    headers: { ...(key ? { authorization: `Bearer ${key}` } : {}), "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

test("rome outbox: off without a key, refuses a wrong key", async () => {
  const { deps, calls } = outboxDeps({ key: "" });
  assert.equal((await handleOutbox(req("GET", "anything"), deps)).status, 404);
  const ok = outboxDeps();
  assert.equal((await handleOutbox(req("GET", null), ok.deps)).status, 401);
  assert.equal((await handleOutbox(req("GET", "wrong"), ok.deps)).status, 401);
  assert.equal((await handleOutbox(req("POST", "wrong", { action: "approve", id: "d1" }), ok.deps)).status, 401);
  assert.deepEqual([...calls, ...ok.calls], []);
});

test("rome outbox: GET lists items and offers approve and reject", async () => {
  const { deps } = outboxDeps();
  const res = await handleOutbox(req("GET", "rome-key"), deps);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { items: { id: string; kind: string; preview: string; by_ai: boolean; review_url: string }[]; actions: string[] };
  assert.deepEqual(body.actions, ["approve", "reject"]);
  assert.equal(body.items[0].kind, "draft");
  assert.equal(body.items[0].preview, "Hi More");
  assert.equal(body.items[0].by_ai, true);
  assert.ok(body.items[0].review_url.startsWith("https://"));
});

test("rome outbox: POST approve and reject go to the shared decision path", async () => {
  const { deps, calls } = outboxDeps();
  assert.equal((await handleOutbox(req("POST", "rome-key", { action: "approve", id: "d1" }), deps)).status, 200);
  assert.equal((await handleOutbox(req("POST", "rome-key", { action: "reject", id: "d2" }), deps)).status, 200);
  assert.equal((await handleOutbox(req("POST", "rome-key", { action: "approve", id: "gone" }), deps)).status, 409);
  assert.equal((await handleOutbox(req("POST", "rome-key", { action: "send", id: "d1" }), deps)).status, 400);
  assert.equal((await handleOutbox(req("POST", "rome-key", { action: "approve" }), deps)).status, 400);
  assert.equal((await handleOutbox(req("PUT", "rome-key"), deps)).status, 405);
  assert.deepEqual(calls, ["approve:d1", "reject:d2", "approve:gone"]);
});

test("rome outbox: item shapes", () => {
  const long = "x ".repeat(400);
  assert.ok((draftItem({ id: "a", to_email: "a@b.co", subject: "S", paragraphs: JSON.stringify([long]), created_at: "t" }, "https://r").preview ?? "").length <= 300);
  assert.equal(draftItem({ id: "a", to_email: "a@b.co", subject: "S", paragraphs: "not json", created_at: "t" }, "https://r").preview, null);
  assert.equal(letterItem({ id: "L", subject: "Winter", paragraphs: "[]", created_at: "t" }, "https://r").id, "letter:L");
  const s = sentItem({ key: "letter:L:a@b.co", kind: "letter:L", to_email: "a@b.co", sent_at: "t2", created_at: "t1" });
  assert.equal(s.kind, "sent");
  assert.equal(s.subject, "Inner Circle letter");
  assert.equal(s.at, "t2");
  assert.equal(sentItem({ key: "answer:1", kind: "answer", to_email: "a@b.co", sent_at: null, created_at: "t1" }).by_ai, true);
});
