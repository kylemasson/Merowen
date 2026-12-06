# Merowen storefront · v10 (pre-launch, opening 2028)

The Merowen site, built from the Graphite design handoffs (v4 layouts, v9 Park City + London rebrand in
`design_handoff_merowen_v9/`). Next.js 16.3 on Cloudflare Workers (OpenNext), with the
Shopify Storefront API for prices, cart and checkout.

You can tell v10 is live by the footer (`OPENING 2028 · SITE V10`) or the `merowen-site-version` meta tag.

## Pre-launch mode (v10)

`PRELAUNCH = true` in `lib/site.ts`: nothing is sold. Product pages show sizes and planned prices with a
"Join the list" sign-up instead of Add to bag, and the header shows Account instead of Bag. Set it to
`false` at opening to bring the bag and Shopify checkout back (the bag code is unchanged).

Members (Cloudflare-native, after the Topsight pattern):

- **D1 database** bound as `DB` (`wrangler.jsonc`). No `database_id` is committed: the first
  `wrangler deploy` creates a database named `merowen`. Tables are created on first use (`lib/db.ts`).
- **The Inner Circle** list (`/inner-circle`, home, footer, every product page) stores email, chosen posting and source.
- **Accounts** (`/account/join`, `/account/sign-in`, `/account`): email + password (PBKDF2-SHA256), sessions
  in D1 behind an HttpOnly cookie; members change their posting, password and list choice, download their
  data as JSON and close their account.
- **Contact** (`/contact`) stores messages in D1.
- **House view** `/account/house`: counts, latest sign-ups and messages, CSV exports, for emails in the
  `ADMIN_EMAILS` secret (`npx wrangler secret put ADMIN_EMAILS`).
- Policies: `/privacy`, `/terms`, `/cookies`, `/shipping`, `/accessibility`. Unknown legal details are
  bracketed placeholders in `TBC` in `lib/site.ts`.

Password-reset codes go by email once `RESEND_API_KEY` is set (see "The email system" below).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000, reads .env.local
npm run check      # Worker build + type-check (run before every push)
npm run preview    # build and run the Worker locally, reads .dev.vars
npm run deploy     # build and deploy the `merowen` Worker
```

Copy `.dev.vars.example` to `.dev.vars` (Worker) or `.env.local` (next dev) to set values locally.

## Demo mode and Shopify

With no `SHOPIFY_STOREFRONT_ACCESS_TOKEN` the site runs on the catalogue in `lib/catalog.ts` and a
demo bag kept in a cookie: adding, quantities and the Dossier code all work, and Checkout explains
that the shop is not connected yet.

Add the token to the Worker to go live:

```bash
npx wrangler secret put SHOPIFY_STOREFRONT_ACCESS_TOKEN
```

Then prices, variants and checkout come from Shopify, matched by product handle:
`blackfriars`, `guardsman`, `mayfair`, `empire`, `the-dossier`, `blackfriars-extrait`, `the-field-kit`,
`the-refill`, and the Field Care handles in `lib/catalog.ts`. A posting film set in the
`merowen.film` metafield plays on its product page. `scripts/setup-shopify.mjs` creates the
metafields and the Dossier discount (see the handoff README).

Inner Circle sign-ups are stored in D1. Without the `DB` binding (plain `next dev`) the forms say
sign-ups are not open yet rather than pretending to save.

## Layout

- `app/`: routes (`/`, `/range`, `/field-care`, `/products/[handle]`, `/about`, `/refill-programme`, `/cart`) and server actions in `app/actions.ts`.
- `components/`: header, bag drawer, hero, Find your hour, product media and buy block.
- `lib/catalog.ts`: all copy and imagery. `lib/shopify.ts`, `lib/offers.ts`, `lib/bag.ts`: Shopify and the bag.
- `public/media/`: the kit photography (v08 posting masters and boxes, v09 wearers band, v05 Range and Field Care).
- `public/film-files/` (served with Range support by `app/films/[name]/route.ts`): the kit's v08e hero and v09 posting films re-encoded for the web (H.264, fast start) with macOS `avconvert -p Preset1920x1080`. They play muted on the home hero (desktop) and the four posting pages. Phones get the v08 still cropped onto the flacon until a mobile hero film exists. A `merowen.film` set in Shopify overrides a posting's film.
- `app/globals.css`: every colour, type size and layout rule.

## Domain and email

`merowen.com` and `www.merowen.com` are Custom Domains of the Worker (`routes` in `wrangler.jsonc`);
`www` redirects to the apex (`next.config.ts`). The zone is on Cloudflare DNS. Mail is Google Workspace:
MX `smtp.google.com`, SPF `include:_spf.google.com`, DKIM `google._domainkey`. Add a DMARC record
(`_dmarc` TXT) in Cloudflare DNS if it is missing.

## The email system

One branded design powers every email, the same system as Topsight's. Code is in `lib/email/`:

| File | What it does |
|---|---|
| `layout.ts` | The one layout. Brand constants (colours, fonts, emblem, mission line) at the top; renders HTML (tables, inline styles, 600 px) and a plain-text twin. Escapes everything. |
| `templates.ts` | Every email, one builder each, in Merowen's voice. `proofs()` lists them all with sample data. |
| `send.ts` | The only sender. Logs each email in `email_log` under a unique key, sends the same key to Resend as `Idempotency-Key`, applies `policy.ts`, sets Reply-To `support@`, adds RFC 8058 one-click unsubscribe headers to list mail. |
| `policy.ts` | Suppressions, preferences, 60 a day cap, letters 3 days apart and 2 a week, one contact note per address per day, letters held until `POSTAL_ADDRESS` is set (CAN-SPAM). |
| `tokens.ts` | Signed links (`EMAIL_SIGNING_KEY`) for `/email/preferences` and `/api/email/unsubscribe`. |
| `ai.ts`, `checks.ts` | AI-drafted replies to contact messages (Claude, only with `ANTHROPIC_API_KEY`). The model gets the house facts and the visitor's message, never their address. Automatic checks drop any draft with links, numbers not in the facts, prices or promises, health topics, banned brand words, markdown or emoji. Passing drafts wait in `/account/house` for approval; nothing AI-written is sent without it. |
| `ops.ts` | Jobs behind `POST /api/email/ops` (Bearer `EMAIL_SERVICE_KEY`): `status`, `run`, `run-dry`, `proofs`, `inbound`. |

| Email | From | When |
|---|---|---|
| Reset code | `no-reply@` | on request (account email, always sent) |
| Account welcome | `hello@` | on sign-up |
| Inner Circle welcome | `hello@` | on joining the list |
| Contact note to the visitor | `support@` | once per address per day; repeats nothing they typed |
| Contact message to us | site (`no-reply@`), Reply-To the visitor | to `support@`, or `privacy@` for privacy requests |
| Approved reply | `support@` | when the house approves a draft in `/account/house` |
| Inner Circle letter | `hello@` | written in `/account/house`, sent by the daily run, held until a postal address is set |
| Review digest | site | daily, when drafts wait |
| Proofs | each real sender, to `support@` | after each deploy (verify workflow) |
| Inbound test | `hello@`, to every address | health workflow |

Checks (`.github/workflows/email-*.yml`): **health** (daily DNS for Google and Resend records and DMARC; sending status; inbound tests on a change), **verify** (pages load, forged links and wrong keys refused, dry daily run, proofs, unit tests), **daily run** (digest and letters). They need the GitHub secret `EMAIL_SERVICE_KEY`, the same value as the Worker secret. Unit tests: `npm run test:email`.

Worker secrets: `RESEND_API_KEY`, `EMAIL_SIGNING_KEY`, `EMAIL_SERVICE_KEY`, `RESEND_WEBHOOK_SECRET` (bounces and complaints to `/api/email/resend-webhook`), `ANTHROPIC_API_KEY` (optional), `POSTAL_ADDRESS` (before any letter). With none of them the site still works and stores everything in D1.

Resend's sending records go on the `send.merowen.com` subdomain, so they never clash with Google Workspace.

## Deploy

The Worker is named `merowen` (`wrangler.jsonc`). Deploy by hand with `npm run deploy`, or connect
Workers Builds to `kylemasson/Merowen` on `main` with build command `npx opennextjs-cloudflare build`
and deploy command `npx opennextjs-cloudflare deploy`.
