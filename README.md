# Newsodaya

**सच की पहली किरण** — a Hindi-first news platform: local → state → national, with
citizen reporting, 60-word news flashes, and राशिफल.

Specs live in [docs/](docs/): [PRD](docs/PRD.md) (product, screens, URL scheme),
[ARCHITECTURE](docs/ARCHITECTURE.md) (stack, data model, API), and
[ADSENSE-READINESS](docs/ADSENSE-READINESS.md) (what will and won't get approved).
The visual reference is [design/newsodaya-ui.html](design/newsodaya-ui.html) — open it
in a browser; it is the source of truth for tokens and component styling.

---

## Getting started

Needs **Node 22+**, **pnpm**, and **Docker**.

```bash
pnpm install

# Postgres + mailpit
pnpm db:up

# Payload owns the `payload` schema; NestJS owns `app`
pnpm --filter @newsodaya/cms db:migrate
pnpm --filter @newsodaya/api db:migrate
pnpm db:grant                       # narrows the API's write access to payload

# 36 states, 725 districts, 725 cities + sections + policy pages
pnpm --filter @newsodaya/cms seed:geo
pnpm --filter @newsodaya/cms seed

# demo articles, flashes and horoscopes — development only
pnpm --filter @newsodaya/cms seed:demo

pnpm dev
```

| | URL |
|---|---|
| Web | http://localhost:3000 |
| CMS | http://localhost:3001/admin |
| API | http://localhost:8080/v1 (docs at `/v1/docs`) |
| Mail | http://localhost:8025 |

Default admin after `seed`: `admin@newsodaya.com` / `ChangeMe#2026` — override with
`SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

`/kitchen-sink` renders every component in both themes. It is the CLS check surface.

## Tests

```bash
pnpm --filter @newsodaya/api test        # schema drift vs the live database
pnpm --filter @newsodaya/api test:e2e    # auth + content, needs the API running
node apps/web/test/pages.mjs             # pages, SEO, ad heights, needs web + API
node apps/web/test/journey.mjs           # full reader journey, signup to deletion
```

170 checks. The ones that matter most: refresh-token **reuse detection** (replaying a
rotated token must kill the whole family), keyset pagination not repeating rows, every
ad slot carrying a reserved height, and a submitted Public Report staying invisible
until a moderator approves it.

---

## Layout

```
apps/
  api/     NestJS — auth, feed ranking, public read API, UGC
  cms/     Payload 3 — editorial admin and moderation queue
  web/     Next.js 16 — the public site
  mobile/  Expo (SDK 57) — Android + iOS, shares types/client/tokens
packages/
  types/       zod schemas shared by API, web and app
  ui-tokens/   design tokens; generates the CSS from one TS source
  api-client/  typed fetch client for the app
  config/      tsconfig / eslint / prettier / tailwind presets
infra/
  docker/      local Postgres + schema bootstrap
  seed/geo/    committed LGD-shaped CSVs
```

## Things that will bite you if you don't know them

**Two schemas, two owners.** Payload owns `payload` and migrates it itself; NestJS owns
`app` via Drizzle. `apps/api/drizzle.config.ts` sets `schemaFilter: ['app']` — without
it, `drizzle-kit generate` introspects Payload's tables and emits `DROP` for all of
them.

**`drizzle-kit migrate` exits 0 even when every statement failed** on a permission
error, leaving the schema silently empty. `pnpm --filter @newsodaya/api db:migrate`
runs a verify step afterwards for exactly this reason.

**The read-models in `apps/api/src/database/schema/payload.ts` are hand-written** and
will drift when a Payload collection changes. `pnpm --filter @newsodaya/api test`
asks Postgres for the real columns and fails when one goes missing.

**Ad slots reserve height unconditionally** — `height`, never `min-height`, and the
placeholder is the same height as a real ad. CLS from ads is the single biggest reason
Indian publishers fail Core Web Vitals.

**Short news has no per-item URL, on purpose.** A 60-word flash on its own page is
textbook thin content and a documented AdSense rejection cause. It lives only in
`/short-news/` and `/short-news/<date>/`.

**Public Report carries no ad slots.** UGC on an ad-bearing page makes the publisher
liable for whatever is on it. Every post also needs its disclaimer and a report-abuse
route — both are legal requirements under IT Rules 2021, not design choices.

**Canonical Hindi URLs carry no prefix.** `/hi/*` 308-redirects to the bare path so
only one URL per page is indexable; `/en` mirrors the tree from the same page files.

**`unstable_cache` serialises to JSON.** Returning a `Map` from it gives you `{}` on
every cache hit, which fails silently until something calls `.get()`.

## Known gaps

- **District data is stale.** The public source predates the 2019 J&K/Ladakh
  reorganisation; those and the Daman & Diu merger are corrected, and Andaman & Nicobar
  added, but districts created since are missing and `lgd_code` is null throughout.
  Needs an LGD import. See `infra/seed/geo/build-geo.mjs`.
- **Deployment is undecided.** Nothing is provisioned. Storage sits behind an adapter
  and video behind an interface, so the target stays an open question.
- **The mobile app has not been run.** `expo export` bundles clean for both platforms
  and typecheck/lint pass, but runtime behaviour needs a device or emulator.
- Policy page copy, push notifications, OTP login, offline bookmarks, and live ads are
  all still to come.
- The Public Report throttle counts rejected submissions too, because the guard runs
  before validation. `THROTTLE_UGC_PER_HOUR` defaults to 15 so a first-time poster who
  fumbles the form is not locked out for an hour; pre-moderation is the real control.
