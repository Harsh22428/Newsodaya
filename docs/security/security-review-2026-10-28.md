# Security review — 28 October 2026

White-box review of the whole monorepo on `main` at `737f703`: CMS admin
(Payload), API (NestJS), web (Next.js BFF), mobile token handling, database
grants, and dependencies.

**Method.** Static code review plus `pnpm audit --prod`. Nothing was run
against a live system (the local database was down), so every finding was
traced through the code rather than exploited. Findings marked **✔ verified**
were re-checked by hand after the first pass; the rest were traced end to end
by a reviewer. Items that depend on how production is deployed are listed
under [Needs confirmation](#needs-confirmation).

## Summary

| Severity | Count | Headline |
|---|---|---|
| Critical | 2 | Next.js and Payload versions with public **remote-code-execution** and access-control-bypass advisories |
| High | 4 | Citizen reporters' **phone, IP and location public**; rate limits bypassable by anyone; one attacker can lock every web user out of login; default admin password in the README |
| Medium | 14 | Open redirect on login, embargoed stories readable early, publish gate covers only articles, no security headers, refresh-token race, and more |
| Low | 16 | Hardening, input validation, least privilege |
| Bugs (not security) | 6 | Including three endpoints that always return 500 |

### Fix first

1. **C1, C2** — upgrade Next.js and Payload. Nothing else matters while
   unauthenticated RCE is public.
2. **H1** — hide public-report personal data. It is live for every approved
   report today.
3. **H4, M4** — make sure no environment has the default admin password or an
   empty `cms_users` table.
4. **H2, H3** — one client-IP fix closes both, and makes every rate limit in
   the system mean something.
5. **M1, M2, M9** — open redirect, embargo leaks, security headers.

---

## Critical

### C1. Next.js 16.3.1 has unauthenticated remote code execution advisories ✔ verified
- **Where:** `apps/web/package.json` and `apps/cms/package.json` pin
  `next: 16.3.1`.
- **Advisories:** unauthenticated RCE in the Image Optimization API (two
  advisories), in `use cache` functions, in `next/og`, and on Windows-hosted
  servers; plus SSRF in Image Optimization and DoS via Server Actions.
- **Impact:** an attacker who can reach either site can run code on the server
  — and the CMS server holds the database credentials and `PAYLOAD_SECRET`.
- **Fix:** upgrade both apps to `next >= 16.4.1`, then rebuild and redeploy.

### C2. Payload 3.88.0 has critical access-control advisories ✔ verified
- **Where:** `apps/cms/package.json` — `payload` and all `@payloadcms/*` at
  `3.88.0`.
- **Advisories (all fixed in 3.90.0):** field access-control bypass on auth
  collections; unauthorised update to collection documents; auth-token field
  handling; RCE through first-register; SVG sanitisation bypass; uploaded XML
  running same-origin JavaScript; API key disclosure through document reads;
  hidden fields disclosed through polymorphic joins; S3 client uploads
  overwriting objects.
- **Impact:** several of these defeat the access rules this review relies on,
  so the CMS findings below are a floor, not a ceiling.
- **Fix:** upgrade every `@payloadcms/*` package and `payload` together to
  `>= 3.90.0`, run `payload migrate`, regenerate `payload-types.ts`.

**Other vulnerable dependencies** (`pnpm audit --prod`: 11 critical, 55 high,
35 moderate, 11 low). Worth upgrading in the same pass: `sharp` 0.34.5 →
`>= 0.35.5` (libvips/libheif/librsvg CVEs, processes every upload), `zod`
4.4.3 → `>= 4.6.6` (memory exhaustion while validating), `multer` (via
`@nestjs/platform-express`, DoS), `undici`, `proxy-addr` (IP spoofing).
Mobile-only (`expo` toolchain): `@xmldom/xmldom`, `node-forge`, `shell-quote` —
build-time, lower priority. Re-run `pnpm audit --prod` after upgrading.

---

## High

### H1. Public reports expose citizens' phone number, IP, device and location to anyone ✔ verified
- **Where:** [PublicReports.ts:39](../../apps/cms/src/collections/PublicReports.ts#L39)
  lets anonymous users read approved reports. The fields `authorUserId`,
  `authorName`, `authorPhone`, `createdIp`, `createdDevice`
  ([:166-174](../../apps/cms/src/collections/PublicReports.ts#L166-L174)) and
  `lat`/`lng` have no field-level `read` rule. `admin.readOnly` only hides them
  in the admin UI; the REST and GraphQL APIs still return them.
- **Attack:**
  ```
  GET /api/public-reports?limit=1000&depth=0          (CMS, no login)
  ```
  returns phone, IP, device and coordinates for every approved report. A
  specific person can be looked up with `?where[authorPhone][equals]=98…`.
  Every logged-in CMS user, reporters included, can also read the same data on
  pending reports.
- **Why it matters:** these are citizens reporting local problems, sometimes
  about powerful people. This is a DPDP Act breach and a physical-safety risk.
  The NestJS API correctly hides these fields; the CMS API does not.
- **Fix:** add `access: { read: isModeratorOrAbove, update: () => false }` to
  each of those fields (and `moderatedBy`). Check whether the CMS needs to be
  reachable from the internet at all (see Needs confirmation).

### H2. Anyone can fake their IP, which bypasses every rate limit and forges audit records ✔ verified
- **Where:**
  - [api/main.ts:19](../../apps/api/src/main.ts#L19) sets
    `trust proxy: true`, so Express takes `req.ip` from the **left-most**
    `X-Forwarded-For` entry — the one the client writes.
  - [api/common/index.ts:59-64](../../apps/api/src/common/index.ts#L59-L64)
    `clientIp()` does the same.
  - The throttler keys on `req.ip` (no custom tracker).
  - The web BFF copies the client's header straight through:
    [web/api/events/route.ts:21](../../apps/web/src/app/api/events/route.ts#L21),
    [web/api/push/subscribe/route.ts:16](../../apps/web/src/app/api/push/subscribe/route.ts#L16).
  - Cloudflare and Google's front end *append* to an existing
    `X-Forwarded-For`, so the client's value survives.
- **Attack:** send each request with a new `X-Forwarded-For: 10.0.<n>.1`.
  Every request lands in a fresh throttle bucket, which means:
  unlimited password guessing on `/v1/auth/login`, unlimited signups and email
  probing on `/v1/auth/register`, unlimited abuse reports, public reports,
  events and push subscriptions.
- **Also:** the faked IP is what gets written to `public_reports.created_ip`,
  `audit_log.ip`, `abuse_reports.reporter_ip` and the DPDP consent record. A
  takedown order would produce whatever IP the attacker typed.
- **Fix:**
  - At the edge, allow traffic to Cloud Run only from Cloudflare, and read the
    client IP from `CF-Connecting-IP` (or set `trust proxy` to the exact hop
    count, never `true`).
  - Make `clientIp()` and the throttler's `getTracker` use that one trusted
    source. Key authenticated routes on the user id.
  - Move throttler storage to Redis when Redis lands; in memory, limits
    multiply by the number of instances.
  - Add a per-account limit on login (keyed on email), not just per IP.

### H3. One attacker can lock every web user out of login, signup and complaints
- **Where:** the web server calls the API on the user's behalf but does **not**
  pass the user's IP (except for the two routes in H2):
  [web/actions/auth.ts:39-48](../../apps/web/src/app/actions/auth.ts#L39-L48)
  (login, register), `actions/reports.ts` (public report, abuse report),
  `lib/session.ts` (`/me`, search, bookmarks). To the API, every web user has
  the web server's IP, so the per-IP limits become **site-wide** limits:
  login 10/min, register 5/min, public reports 15/hour, abuse reports 10/hour.
- **Attack:** submit the login form 11 times a minute from one machine. Every
  reader's login then fails for the rest of each minute. Ten abuse-form posts an
  hour shut the legally required complaint channel for everyone. About 120
  page views a minute with a junk `nd_at` cookie exhaust the `/me` quota, and
  every logged-in reader appears logged out.
- **Fix:** have the BFF send the edge-verified client IP in a dedicated header
  (`x-client-ip`) together with a shared secret (`x-bff-key`). The API trusts
  that header only when the secret matches, and uses it as the throttle key and
  for audit/consent records. Pairs with the H2 fix.

### H4. The default admin password is in code and in the README ✔ verified
- **Where:** [cms/seed/index.ts:88-89](../../apps/cms/src/seed/index.ts#L88-L89)
  falls back to `admin@newsodaya.com` / `ChangeMe#2026`;
  [README.md:87](../../README.md#L87) publishes both.
- **Attack:** `POST /api/cms-users/login` with those credentials on any
  environment where the seed ran without `SEED_ADMIN_PASSWORD`. The 8-attempt
  lockout doesn't help — the first guess is right.
- **Fix:** if `SEED_ADMIN_PASSWORD` is unset, refuse to run in production, or
  generate a random password and print it once. Remove the credentials from
  the README. **Check every existing environment now** and rotate if needed.

---

## Medium

### M1. Open redirect after login ✔ verified
- **Where:** [web/actions/auth.ts:117-120](../../apps/web/src/app/actions/auth.ts#L117-L120)
  — `next.startsWith('/') && !next.startsWith('//')`.
- **Attack:** `https://<site>/login?next=/%09/evil.com/session-expired`. The
  check passes (it starts with `/` then a tab), but browsers strip the tab and
  resolve `/\t/evil.com` to `https://evil.com/`. The reader logs in with their
  real password and lands on a page that asks for it "again". `/\evil.com` is
  another variant.
- **Fix:**
  ```ts
  const u = new URL(next, 'https://x.invalid')
  const safe = u.origin === 'https://x.invalid' && !/[\\\x00-\x1f]/.test(next)
    ? u.pathname + u.search : '/profile'
  ```

### M2. Embargoed (scheduled) stories are readable before their time ✔ verified (author page)
A story is "scheduled" when `_status = published` and `publishedAt` is in the
future. Most of the API checks both; these places check only the first:
- **CMS API, anonymous:** [cms/access/index.ts:38-41](../../apps/cms/src/access/index.ts#L38-L41)
  `publishedOrStaff` — `GET /api/articles?where[publishedAt][greater_than]=<now>`
  returns the full text of every scheduled story.
- **API:** `/v1/authors/:slug`
  ([articles.module.ts:497](../../apps/api/src/articles/articles.module.ts#L497)),
  the translation link on an article (`:152`), `/v1/adhyatm/:slug`
  (`verticals.module.ts:192`), short news inside `/v1/search`
  (`search.module.ts:123`), and `/v1/short-news/dates` (`short-news.module.ts:130`).
- **Impact:** election results and exclusives fetched early by competitors or
  scrapers, and cached at the CDN.
- **Fix:** one shared `publishedWhere()` (as in `feed.service.ts:70-77`) used
  everywhere, and the same date condition in `publishedOrStaff` for anonymous
  readers. Or switch to Payload's scheduled publish so the row stays a draft.

### M3. The publish gate covers only articles; other content goes live unreviewed or leaks
- **Where:**
  - `short-news` ([ShortNews.ts:27](../../apps/cms/src/collections/ShortNews.ts#L27)),
    `web-stories` and `quizzes` ([Formats.ts:21,71](../../apps/cms/src/collections/Formats.ts#L21))
    — `create: isStaff`, `read: anyone`, no drafts. Any reporter **or
    moderator** publishes instantly.
  - `adhyatm-posts`, `job-posts` ([Misc.ts:175,205](../../apps/cms/src/collections/Misc.ts#L175))
    have drafts but `read: anyone`.
- **Attack:** a moderator account posts
  `POST /api/short-news {"text":"<fake breaking news>"}` — live on the home page
  in seconds. Anonymously, `GET /api/quizzes?where[date][greater_than]=<today>`
  shows future questions with their answers;
  `GET /api/web-stories?where[publishedAt][exists]=false` lists unpublished
  stories; `GET /api/job-posts?where[_status][equals]=draft` lists drafts.
- **Fix:** use `publishedOrStaff` for adhyatm and jobs; a date-aware read for
  web stories and quizzes; restrict `create` to the roles that should publish
  (at least exclude moderators), or add drafts plus the publish gate.

### M4. Anyone can create the first admin on an empty database
- **Where:** Payload's `/api/cms-users/first-register` works whenever the
  `cms_users` table is empty, and runs with access control off, so the caller
  picks their own `roles` ([CmsUsers.ts:21-27](../../apps/cms/src/collections/CmsUsers.ts#L21-L27)).
  The comment in `seed/index.ts:4-7` saying there is "no open first-register
  endpoint" is wrong. C2 also lists an RCE advisory on this route.
- **Attack:** between `payload migrate` and the seed on a new environment:
  `POST /api/cms-users/first-register {"email":"x@evil","password":"…","roles":["admin"]}`.
- **Fix:** run the seed in the same deploy step as the migration, before
  traffic; and return 404 for that route in production.

### M5. Refresh-token rotation has a race that defeats reuse detection ✔ verified
- **Where:** [api/auth/token.service.ts:113-141](../../apps/api/src/auth/token.service.ts#L113-L141)
  reads the old token, checks it, issues a new one, and only then marks the old
  one used — no transaction, no row lock, no conditional update.
- **Attack:** with a stolen refresh token, send many `POST /v1/auth/refresh`
  at once (or at the moment the real app refreshes). Several pass the check and
  each gets its own valid token, so the attacker keeps a branch the victim's
  logout and reuse detection never touch, for 30 days.
- **Fix:** in one transaction, claim the old token with
  `UPDATE … SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL AND replaced_by IS NULL RETURNING id`;
  if nothing comes back, treat it as reuse and revoke the family.

### M6. Anyone can create abuse reports in the CMS with any field set
- **Where:** [Misc.ts:20](../../apps/cms/src/collections/Misc.ts#L20)
  `create: anyone`, with no field rules on `status`, `acknowledgedAt`,
  `resolutionNote`, `reporterIp`, `reporterUserId`. The API inserts abuse
  reports itself (ADR 0016), so this endpoint isn't needed.
- **Attack:** `POST /api/abuse-reports {…,"status":"dismissed","acknowledgedAt":"2026-01-01"}`
  plants complaints that look already handled, or floods the 24-hour SLA queue
  (the CMS has no rate limit).
- **Fix:** `create: () => false`.

### M7. The translation hook edits other articles with access checks off, and can loop ✔ verified (flag never read)
- **Where:** [hooks/translation.ts:30-74](../../apps/cms/src/hooks/translation.ts#L30-L74)
  calls `req.payload.update()` on the linked article. The Local API defaults to
  `overrideAccess: true`. It passes `context.skipTranslationMirror`, but the hook
  never checks that flag.
- **Attack:** a reporter sets `translationOf` on their own draft to any
  published article id. Payload then updates that published article, which they
  have no right to edit. As traced, the nested update re-runs the hook on the
  other article, A → B → A…, which holds a database connection until it fails;
  repeated, it can exhaust the pool.
- **Fix:** `if (req.context?.skipTranslationMirror) return data` at the top;
  move the mirroring to `afterChange`; pass `overrideAccess: false` or check the
  caller's access to the target.

### M8. All media is public, including photos on unapproved citizen reports
- **Where:** [Media.ts:19](../../apps/cms/src/collections/Media.ts#L19)
  `read: anyone`. The web app also rewrites `/api/media/*` to the CMS
  ([next.config.mjs:15-17](../../apps/web/next.config.mjs#L15-L17)), which puts
  the media *list* API on the public site, not just the files.
- **Attack:** `GET https://<site>/api/media?limit=100&sort=-createdAt` lists
  the newest uploads, including photos for unpublished stories and pending or
  rejected citizen reports (homes, faces, possibly obscene images).
- **Fix:** narrow the rewrite to `/api/media/file/:path*`. Add an approval flag
  to UGC media and only show approved or editorial media to anonymous users.

### M9. The web app sends no security headers ✔ verified
- **Where:** [next.config.mjs](../../apps/web/next.config.mjs) has no
  `headers()`; `proxy.ts` sets none.
- **Impact:** the site can be framed (clickjacking the bookmark or account
  buttons), there is no CSP to contain any XSS, and no HSTS (first visit on
  public Wi-Fi can be downgraded to HTTP).
- **Fix:** add for all paths: `Strict-Transport-Security`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy:
  strict-origin-when-cross-origin`, `frame-ancestors 'none'` (or
  `X-Frame-Options: DENY`), a `Permissions-Policy`; then a CSP in report-only
  mode first, because of AdSense and YouTube. Skip the AMP route.

### M10. Signup tells anyone whether an email has an account ✔ verified
- **Where:** [api/auth/auth.service.ts:45-48](../../apps/api/src/auth/auth.service.ts#L45-L48)
  returns 409 "यह ईमेल पहले से पंजीकृत है". Login was carefully hardened against
  this; signup undoes it, and with H2 there is no limit.
- **Fix:** always return the same response and email the owner ("you already
  have an account"). At minimum, fix H2 and add a CAPTCHA to signup.

### M11. Anyone can inflate view counts and poison analytics
- **Where:** `POST /v1/events` ([events.module.ts:10-77](../../apps/api/src/events/events.module.ts#L10-L77))
  is anonymous, takes 50 events per request, never checks the article exists,
  and trusts the client's `at` timestamp.
- **Attack:** with rotating IPs (H2), add views to any article without limit,
  or back-date and future-date read events. `viewCount` is shown publicly and
  the analytics feed advertisers.
- **Fix:** count each device–article pair once per window; validate `at`
  (within ±24 h, else server time); fix H2.

### M12. Search and suggestions can be used to overload the database
- **Where:** [search.module.ts:43-56](../../apps/api/src/search/search.module.ts#L43-L56)
  computes `to_tsvector(...)` over every article on every query, and there is no
  full-text index anywhere in the repo. `/v1/suggest`
  ([formats.module.ts:287-303](../../apps/api/src/formats/formats.module.ts#L287-L303))
  does `ILIKE '%term%'` with no trigram index. `q` has no maximum length, and a
  new `q` each time skips the cache.
- **Fix:** a stored `tsvector` column with a GIN index; a `gin_trgm_ops` index
  on `title` (`pg_trgm` is already installed); cap `q` at ~100 characters; a
  tighter throttle on search and suggest.

### M13. Database roles have more power than they need
- **Where:** [infra/docker/initdb/02-grants.sql](../../infra/docker/initdb/02-grants.sql)
  and `01-schemas.sql`.
  - The API may `UPDATE` **any column** of `payload.articles`, but only bumps a
    view count — an API compromise could rewrite published stories.
  - The CMS role has full read/write on `app.app_user` and `app.refresh_token`
    — a CMS compromise could replace password hashes or plant refresh tokens and
    take over any reader account.
  - The API runs as the owner of the `app` schema, so it can drop tables.
- **Fix:** `GRANT UPDATE (view_count) ON payload.articles`; give the CMS only
  `SELECT` on `app_user` (plus `UPDATE` on the ban columns) and nothing on
  `refresh_token`; run the API as a non-owner role and keep the owner for
  migrations.

### M14. Account deletion is incomplete
- **Where:** [api/auth/auth.service.ts:132-149](../../apps/api/src/auth/auth.service.ts#L132-L149)
  blanks email, phone, password, name and photo, but leaves reading history
  (`user_read_event`), bookmarks, interests, device push tokens, refresh-token
  rows (IP, user agent), `consentIp` and city. The 30-day purge job the code
  promises does not exist. Deletion needs no password, so a stolen 15-minute
  token can erase an account.
- **Fix:** delete or anonymise the dependent rows in the same transaction
  (keep only what IT Rules require); build the purge job; ask for the password
  before `DELETE /me`.

---

## Low

| # | Issue | Where | Fix |
|---|---|---|---|
| L1 | **Push subscriptions accept any URL**, e.g. `http://169.254.169.254/…`. Harmless today; the moment a sender exists it becomes SSRF from inside Google Cloud. Anyone can also replace the keys of a known endpoint. | `api/formats/formats.module.ts:320-364` | Require `https:` and allowlist push-service hosts; in the sender, refuse private IPs after DNS. |
| L2 | **Editorial and audit fields writable by reporters**: `highlightsApproved` (the "editor must approve" control), `isBreaking`, `isEditorPick`, `viewCount`, `canonicalUrl` (point it at another domain → SEO hijack), `createdBy`. Moderators can edit public-report audit fields. | `cms/collections/Articles.ts:92-101,209-246`, `cms/fields/shared.ts:135-155`, `PublicReports.ts:166-190` | Field-level `update: isEditorOrAboveField`; `update: () => false` on audit and counter fields. |
| L3 | **Editors control ad revenue**: they can change `adsensePublisherId` and `ads.txt`. | `cms/globals/SiteConfig.ts:18,58-79` | Make the ads fields admin-only. |
| L4 | **CMS session cookie has no `Secure` flag**; `serverURL` silently falls back to `localhost`. | `cms/collections/CmsUsers.ts:11-15`, `payload.config.ts:60` | `auth.cookies.secure` in production; require `PAYLOAD_PUBLIC_SERVER_URL`. |
| L5 | **SVG uploads allowed** (`image/*`). Payload's blocklist and CSP mitigate it, unless media is ever served straight from a public bucket. | `cms/collections/Media.ts:21` | Allow only jpeg, png, webp, avif, gif. |
| L6 | **Deleted or banned users keep access for up to 15 minutes**; preferences routes don't check `deletedAt`; bans are only enforced at login/refresh. | `api/auth/auth.module.ts:63-68`, `users.module.ts:68,88` | Filter `deletedAt`; add a token-version check before password reset ships. |
| L7 | **If `NODE_ENV` is unset, the API runs in development mode**: placeholder secrets accepted, Swagger exposed at `/v1/docs`, refresh cookie not `Secure`. | `api/config/env.schema.ts:11` | Make `NODE_ENV` required. |
| L8 | **Route params not encoded in web→API paths.** `/api/bookmarks/[id]` doesn't check `id` is a number; several slugs in `lib/api.ts` and the `nd_city` cookie go into paths raw; the RSS `<link>` is unescaped. With `%2F` decoding this reaches other API paths with the user's token. | `web/app/api/bookmarks/[id]/route.ts:5`, `web/lib/api.ts:149-255`, `web/app/rss/[section]/route.ts:40` | `/^\d+$/` on `id`; `encodeURIComponent` + slug regex everywhere; escape the RSS link. |
| L9 | **No Origin check on mutating web routes** (`/api/account`, `/api/bookmarks`, `/api/events`, `/api/push/subscribe`). Cookies are `SameSite=Lax`, so any same-site subdomain with an XSS could call them. | `apps/web/src/app/api/*` | Reject requests whose `Origin` isn't the site. |
| L10 | **CMS-supplied URLs have no scheme allowlist**, and "internal link" is decided by `href.includes('newsodaya')` — `https://newsodaya.attacker.tld` renders as an internal link. React 19 blocks `javascript:`, so this is phishing, not XSS. | `web/components/article/RichText.tsx:101-116`, `VideoPlayer.tsx:46`, social links, `canonicalUrl` | One `safeUrl()` helper; compare hostnames exactly; restrict `canonicalUrl` to the site. |
| L11 | **Service worker opens any URL from a push payload.** Only reachable with the VAPID key, which doesn't exist yet. | `web/public/sw.js:66-82` | Only navigate to same-origin URLs. |
| L12 | **`X-Client: app` returns a cookie-held refresh token in the response body**, readable by any script on an allowed CORS origin. Unused today. | `api/auth/auth.module.ts:96-141` | Remove cookie mode, or never echo a cookie token in the body. |
| L13 | **Bookmarking reveals unpublished article ids** (200 for drafts, 404 for missing). `/articles/:id/related` does the same. | `api/bookmarks/bookmarks.module.ts:105`, `articles.module.ts:269` | Require `status = published`. |
| L14 | **Malformed input gives 500s**: non-string refresh token, `cityId: "abc"`, invalid cursors, `?date=abc`, ids over int4, `?q=a&q=b`. The abuse-report insert and its audit-log insert aren't in a transaction, so an over-long `entityId` leaves a complaint with no audit row. | `api/auth/auth.module.ts:139-151`, `common/index.ts:243-253`, `horoscope.module.ts`, `public-reports.module.ts:284-306`, `web/search/page.tsx:33` | Validate with zod (the `RefreshBodySchema` exists but isn't applied); wrap paired inserts in a transaction. |
| L15 | **JWT verification doesn't pin the algorithm.** Safe today with jsonwebtoken 9 and a shared secret; pin `HS256` as hygiene. | `api/auth/auth.module.ts:65` | `verifyAsync(token, { algorithms: ['HS256'] })`. |
| L16 | **Phone number can be changed without verification or uniqueness.** Becomes account takeover the day phone-OTP login ships. | `api/users/users.module.ts:44` | Verify by OTP before saving; unique index. |

---

## Bugs found along the way (not security, but broken)

| Bug | Where | Effect |
|---|---|---|
| `= ANY(${array})` — Drizzle expands an array into `($1, $2)`, which Postgres rejects ✔ verified | `api/events/events.module.ts:75`, `public-reports.module.ts:123`, `articles.module.ts:282` | View counting fails (after the events insert, so retries double-count), the public-reports list fails for every logged-in reader, related stories fail for any tagged article. Use `inArray()`. |
| Web never refreshes tokens | `web/lib/session.ts:61-65` (says "the proxy handles the rotation"; `proxy.ts` doesn't) | Every web login silently ends after 15 minutes; the 30-day refresh cookie is sent on every request for nothing. |
| Public-report photo upload can't work | `web/actions/reports.ts:60` posts to the CMS without auth; `Media` needs staff | Every photo submission fails. **Don't fix by setting Media `create: anyone`** — upload through the API with the user's token. |
| CMS dashboard counts run as an anonymous user | `cms/components/admin/BeforeDashboard.tsx` (`safeCount`) | Pending reports show 0, abuse count shows "–". Pass `user`. |
| Jobs pagination sorts by `lastDate` but pages by `publishedAt` | `api/verticals/verticals.module.ts:34-64` | Pages skip or repeat jobs. |
| `user_read_event` was meant to be partitioned with 90-day retention; the partition script doesn't exist | `api/database/schema/app.ts:129-133` | Unbounded table holding per-user reading history. |

---

## Done well

These were checked and hold up:

- **No SQL injection found.** All queries use Drizzle builders or parameterised
  `sql\`\``; no `sql.raw`; search uses `websearch_to_tsquery`; suggest escapes
  `LIKE` wildcards.
- **No IDOR.** Every `/me` route takes the user id from the token; there is no
  `:userId` parameter.
- **CMS role escalation is closed.** `roles` is admin-only at field level;
  self-registration is off; users only read themselves.
- **The article publish gate holds** against direct `_status: published`,
  autosave, `?draft=true`, and version restore.
- **Passwords:** argon2id; login does dummy hashing for unknown emails and
  returns one message for both failures.
- **Refresh tokens:** 32 random bytes, stored only as SHA-256, family revocation
  on reuse (apart from the M5 race).
- **Tokens never reach the browser.** httpOnly, `SameSite=Lax`, `Secure` in
  production; the API's internal URL is server-only.
- **XSS defences:** JSON-LD escapes `<`; rich text is built as React elements,
  never raw HTML; AMP stories, RSS and the news sitemap escape CMS values.
- **`/api/revalidate`:** secret in a header, constant-time compare, fails closed.
- **Images:** the optimizer is limited to your media host; no SVG optimisation.
- **EXIF stripped** on upload; 12 MB upload cap.
- **CORS** uses an explicit origin list. Helmet is on. 5xx details are hidden.
  Personalised API responses are `private, no-store`.
- **Weather proxy** has no SSRF: fixed host, city looked up by slug.
- **Mobile** keeps tokens in SecureStore (Keychain/Keystore), not AsyncStorage.
- **No secrets committed** to git; `.env` files are ignored.
- **`PAYLOAD_SECRET ?? ''`** fails safe: Payload refuses to start without it.

## Needs confirmation

These depend on production setup that isn't in the repo:

1. **Is the CMS reachable from the internet?** If `cms.` is public, H1, M2–M8
   are exploitable by anyone. Putting the CMS behind Cloudflare Access or an IP
   allowlist would cut most of the CMS risk in one step.
2. **Proxy chain and Cloud Run ingress.** If the `*.run.app` URL is reachable
   directly, IP spoofing (H2) is trivial even without Cloudflare.
3. **Is `NODE_ENV=production` set** on every service (L7)?
4. **Does a Cloudflare "Cache Everything" rule cache HTML?** The layout renders
   the logged-in user's name in the header. If the edge ignores Next's
   `private, no-store`, one reader's header would be served to others.
5. **How production serves media** — through Payload (CSP applied) or straight
   from a bucket (no CSP; affects L5).
6. **Does any environment have the seed admin password** (H4) or an empty
   `cms_users` table (M4)?
7. **Is reporters publishing short news without review intended** (M3)?
