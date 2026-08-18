# Newsodaya — Technology & Architecture Decision Document

Companion to [PRD.md](PRD.md). This answers your core question: **what to build it with, and how the backend / web / app split should work.**

---

## 1. The short answer

**Your instinct is correct, and it is the industry-standard shape.** Build:

| Layer | Choice | Why |
|---|---|---|
| **Backend / API** | **NestJS (TypeScript) + PostgreSQL + Redis** | One API, strongly typed, mature, huge Indian hiring pool, shares types with both frontends |
| **CMS / Admin** | **Payload CMS 3** (self-hosted, Postgres, TS) | Gives you a production admin panel + roles + media pipeline in days, not months. Same DB, same language |
| **Web** | **Next.js 15 (App Router) + Tailwind** | SSR/ISR is what wins Google Discover; CDN-cacheable; best SEO story in 2026 |
| **Mobile app** | **React Native via Expo (New Architecture) + EAS** | Android + iOS from one codebase, shares TypeScript types & business logic with web; OTA updates |
| **Search** | **Meilisearch** (or Postgres FTS at small scale) | Hindi-capable, cheap, self-hostable |
| **Media** | **Cloudflare R2 + Cloudflare Images** | Zero egress fees, auto WebP/AVIF, auto 16:9/4:3/1:1 crops for Discover |
| **CDN / edge** | **Cloudflare** | Handles the breaking-news traffic spike; cache-everything for anonymous readers |
| **Push** | **Firebase Cloud Messaging** | Free, reliable, works for both app and web push |
| **Analytics** | **GA4 + Google Search Console + self-hosted event table** | Discover reporting only exists in GSC |
| **Ads** | **Google Ad Manager (web) + AdMob (app)** | Standard for Indian publishers |

**Monorepo** (Turborepo) so all three frontends share one set of TypeScript types, API client, and design tokens.

---

## 2. Why "one backend, separate frontends" is right

Your intuition: *backend separate, web frontend separate, app frontend separate, each frontend calls the backend.* That is exactly correct, and here's the reasoning to defend it:

**Do NOT do this:** Next.js full-stack with the app calling Next.js API routes. It couples the app's availability to the web app's deploy cycle, makes mobile releases hostage to web releases, and blocks you from putting the web behind aggressive full-page CDN caching.

**Do this:**

```
                    ┌──────────────────────────────────────┐
                    │            Cloudflare CDN             │
                    └───────┬──────────────────┬────────────┘
                            │                  │
              ┌─────────────▼──────┐   ┌───────▼─────────────┐
              │  Next.js Web       │   │  Expo React Native  │
              │  (SSR + ISR)       │   │  (Android / iOS)    │
              └─────────────┬──────┘   └───────┬─────────────┘
                            │  HTTPS/JSON      │
                    ┌───────▼──────────────────▼──────┐
                    │      Newsodaya API (NestJS)     │
                    │  public read API │ auth │ UGC   │
                    └───────┬───────────────┬─────────┘
                            │               │
        ┌───────────────────▼──┐   ┌────────▼──────────┐   ┌──────────────┐
        │ PostgreSQL (primary) │   │ Redis (cache/queue)│  │ Meilisearch  │
        └──────────────────────┘   └───────────────────┘   └──────────────┘
                            ▲
                    ┌───────┴────────┐         ┌──────────────┐
                    │  Payload CMS   │────────►│ Cloudflare R2│
                    │  (editors)     │         │  (media)     │
                    └────────────────┘         └──────────────┘
```

**Key nuance most people get wrong:** the Next.js web app should call the API **server-side** (in RSC / route handlers), render HTML, and let Cloudflare cache that HTML. Do not build the web as a client-side SPA fetching JSON — Google will index it worse and it will be slower on Indian 4G.

**Caching strategy (the thing that actually determines whether you survive a breaking story):**

| Content | Cache | TTL |
|---|---|---|
| Article page (anonymous) | Cloudflare full-page + Next ISR | 5 min, `stale-while-revalidate=600`, purged on edit |
| Home / section feeds | Cloudflare + ISR | 60s |
| Breaking ticker / short news | API + Redis | 30s |
| Personalised (bookmarks, profile) | never cached | — |
| Images | Cloudflare Images | 1 year, immutable URLs |

On publish/edit, the CMS fires a webhook → targeted cache purge. That's how you get "static speed, live news".

---

## 3. Stack alternatives considered

### 3.1 Backend

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| **NestJS (Node/TS)** | Same language as both frontends; shared types; opinionated structure; large talent pool in India | Node CPU-bound weakness (irrelevant here — this is I/O-bound) | ✅ **Recommended** |
| Django + DRF (Python) | Excellent admin out of the box; mature | Second language in the stack; no type sharing; slower dev velocity for a JS team | Good alternative if your team is Python |
| Laravel (PHP) | Cheapest hosting, huge Indian publisher precedent | Legacy feel, weaker type sharing | Only if you already have PHP devs |
| Go / Fiber | Fastest, cheapest to run | Slower feature velocity, smaller talent pool | Over-engineering for v1 |
| Strapi as the whole backend | CMS + API in one | Custom logic (Public Report moderation, feed ranking, push segmentation) gets awkward; plugin-lock | ❌ |
| Firebase / Supabase only | Fastest start | Feed ranking, moderation workflow, SEO-critical server rendering and cost at scale all get painful; vendor lock | ❌ for a news product |

### 3.2 CMS

| Option | Verdict |
|---|---|
| **Payload CMS 3** (TS, Postgres, self-host, code-defined schema) | ✅ **Recommended** — same DB + language as the API, real RBAC, great media handling, no per-seat cost |
| Strapi | Viable; heavier, plugin churn |
| Sanity / Contentful | Great DX but **per-seat + per-API-call pricing hurts at news volume**; data lives with a vendor |
| Directus | Viable, DB-first |
| WordPress headless | Familiar to Indian editors, huge plugin ecosystem — but security burden, slow, hard to model Public Report | ❌ unless editorial demands it |
| Build your own admin | 6–10 extra weeks. ❌ |

### 3.3 Web frontend

| Option | Verdict |
|---|---|
| **Next.js 15 App Router** | ✅ SSR + ISR + RSC = best-in-class Core Web Vitals and SEO; the default for publishers in 2026 |
| Astro | Genuinely lighter JS (measurably so), excellent for content — but weaker for the logged-in/interactive parts (bookmarks, Public Report posting). Good fallback if the team is small and you split marketing vs app |
| Remix / TanStack Start | Fine, smaller ecosystem |
| Plain React SPA | ❌ SEO suicide for a news site |
| AMP | ❌ No longer required; a fast SSR page beats it |

### 3.4 Mobile app

| Option | Verdict |
|---|---|
| **React Native + Expo (New Architecture / Fabric)** | ✅ Recommended. 2026 consensus: Expo is simply *how you use React Native*. Shares TS types, API client, and validation with web. OTA updates via EAS let you hotfix without a store review — valuable for a news app |
| Flutter | Excellent performance and UI control, larger market share by some 2026 counts — but a second language (Dart), zero code sharing with your Next.js web, and news apps are list+text+image, which RN handles fine |
| Native Kotlin + Swift | Best possible quality, ~2× cost and 2 teams. ❌ for v1 |
| PWA / WebView wrapper | Cheapest — but no reliable push on iOS, poor Play Store standing, bad offline. ❌ |

**Decision rule:** if this were a design-heavy animation product, Flutter. It's a content product with two web-shaped frontends → **Expo**.

---

## 4. Data model (core tables)

```sql
-- Editorial
article(id, slug, language, title, standfirst, body_json, hero_image_id,
        section_id, author_id, state_id, district_id, city_id,
        status[draft|review|scheduled|published|archived],
        is_breaking, is_editor_pick, published_at, updated_at,
        seo_title, seo_description, canonical_url, translation_of_id, view_count)

short_news(id, language, text, image_id, section_id, city_id, is_editorial,
           published_at, author_id)

section(id, slug, name_hi, name_en, parent_id, sort_order, is_in_bottom_nav)
tag(id, slug, name_hi, name_en, is_trending, trending_rank)
article_tag(article_id, tag_id)

author(id, user_id, slug, display_name, photo_id, bio_hi, bio_en,
       designation, city_id, social_links)   -- powers /author/* + Person schema

-- Geo
state(id, slug, name_hi, name_en)
district(id, state_id, slug, name_hi, name_en)
city(id, district_id, slug, name_hi, name_en, lat, lng)

-- Media (3 crops per Discover requirements)
media(id, r2_key, mime, width, height, alt_hi, alt_en, credit,
      variants_json /* 16:9, 4:3, 1:1, thumb */)

-- Users
app_user(id, phone, email, password_hash, name, photo_id, city_id,
         role[reader|reporter|editor|moderator|admin],
         language_pref, is_verified, consent_accepted_at, consent_ip,
         created_at, deleted_at)

user_bookmark(user_id, article_id, created_at)
user_read_event(user_id|device_id, entity_type, entity_id, read_at, dwell_ms)  -- interest profile
user_interest(user_id, section_id|tag_id, score)     -- derived
device(id, user_id, fcm_token, platform, app_version, city_id, topics[])

-- Public Report (UGC)
public_report(id, user_id, title, description, category, city_id, lat, lng,
              status[pending|approved|rejected|archived], reject_reason,
              published_at, expires_at /* default published_at + 7d */,
              pinned_by_admin, view_count, metoo_count,
              created_ip, created_device, moderated_by, moderated_at)
public_report_media(report_id, media_id, sort_order)
public_report_metoo(report_id, user_id)
abuse_report(id, entity_type, entity_id, reporter_user_id, reason, status)

-- Verticals
horoscope(id, sign, date, language, love, career, health, lucky_color, lucky_number, text)
adhyatm_post(id, type[pooja|vrat|temple|aarti], title, body, image_id, published_at)
job_post(id, title, department, qualification, vacancies, last_date, apply_url,
         state_id, published_at)

-- Ops
push_campaign(id, title, body, deep_link, segment_json, scheduled_at, sent_at,
              sent_count, opened_count, created_by)
ad_slot(id, placement, platform, city_id, section_id, creative_media_id,
        target_url, starts_at, ends_at, is_active)
audit_log(id, actor_user_id, action, entity_type, entity_id, diff_json, ip, at)
```

**Notes**
- `translation_of_id` links a Hindi article to its English version — that's how the 🌐 toggle works with graceful fallback.
- `expires_at` on `public_report` is a plain column; a nightly job archives expired rows. Admin edits the column to override lifetime (your requirement).
- `audit_log` is a legal necessity for UGC, not a nice-to-have.

---

## 5. API surface (v1, REST + JSON)

**Public (cacheable, no auth):**
```
GET  /v1/feed/home?city=&lang=&cursor=
GET  /v1/feed/section/:slug?city=&lang=&cursor=
GET  /v1/breaking                       → 6 lines for the breaking box
GET  /v1/articles/:idOrSlug
GET  /v1/articles/:id/related
GET  /v1/short-news?date=&cursor=
GET  /v1/tags/:slug/articles
GET  /v1/authors/:slug
GET  /v1/search?q=&type=&city=
GET  /v1/geo/states | /v1/geo/districts?state= | /v1/geo/cities?district=
GET  /v1/horoscope/:sign?date=
GET  /v1/adhyatm?cursor=
GET  /v1/jobs?state=&cursor=
GET  /v1/public-reports?city=&cursor=     (read = public)
GET  /v1/config                            → sections, nav, chips, ad slots, force-update
```

**Auth:**
```
POST /v1/auth/otp/request | /v1/auth/otp/verify
POST /v1/auth/register | /v1/auth/login | /v1/auth/refresh | /v1/auth/logout
POST /v1/auth/password/forgot | /reset
```

**Authenticated user:**
```
GET|PATCH /v1/me
DELETE    /v1/me                          (Play Store mandatory)
GET|POST|DELETE /v1/me/bookmarks
GET|PATCH /v1/me/preferences              (language, city, notification topics)
POST      /v1/public-reports              (create → status=pending)
GET       /v1/me/public-reports
POST      /v1/public-reports/:id/metoo
POST      /v1/abuse-reports
POST      /v1/devices                     (register FCM token)
POST      /v1/events                      (read/dwell events, batched)
```

**Internal / CMS (RBAC-protected):** article CRUD + publish, short-news publish, moderation queue (`GET /v1/admin/public-reports?status=pending`, `POST .../approve|reject`), push send, ad slots, layout curation, analytics.

**Conventions:** cursor pagination (never offset — feeds shift constantly), `ETag`/`Cache-Control` on every public GET, `Accept-Language` + `?lang=` override, envelope `{ data, meta: { nextCursor } }`, RFC-7807 errors.

---

## 6. SEO / Discover implementation checklist (web)

This is where a new brand wins or dies. All P0.

- [ ] `NewsArticle` JSON-LD on every article: `headline` (≤110 chars), `image` array with **16:9 + 4:3 + 1:1, ≥1200px wide**, `datePublished`, `dateModified`, `author` (as `Person`, linked to `/author/*`), `publisher` with logo.
- [ ] `Person` schema on author pages with an India-based bio — 2026 Discover leans hard on local authority signals.
- [ ] `<meta name="robots" content="max-image-preview:large">` — without it, Discover cards render small and CTR collapses.
- [ ] **Google News sitemap** (last 48h, ≤1000 URLs) + standard sitemap index, both pinged on publish.
- [ ] RSS feeds per section and per city.
- [ ] `hreflang` between hi ⇄ en versions; `canonical` on every page.
- [ ] Breadcrumb, Organization, WebSite+SearchAction schema.
- [ ] Open Graph + Twitter cards — controls the WhatsApp share preview, which is the single most important share surface in India.
- [ ] Google Publisher Center submission; Search Console with the Discover report enabled.
- [ ] Stable URLs + 301 redirect manager. Never change an article URL.
- [ ] Lighthouse CI gate in the pipeline: build fails if LCP > 2.0s or CLS > 0.1 on the article template.

---

## 7. Infrastructure & cost

### 7.1 Recommended (lean, India-appropriate)

| Component | Provider | ~Monthly (INR) |
|---|---|---|
| API + CMS + workers | Hetzner CPX31 ×2 (or a single CCX with Docker Compose) | ₹2,500 |
| PostgreSQL managed | Neon / Hetzner-hosted + PITR | ₹1,500 |
| Redis | Same host / Upstash free tier | ₹0–800 |
| Meilisearch | Same host | ₹0 |
| Web hosting | Vercel Pro (or Next on the same Hetzner box behind Cloudflare) | ₹0–1,800 |
| CDN + WAF | Cloudflare Pro | ₹1,800 |
| Media storage + transforms | Cloudflare R2 + Images | ₹800–2,500 |
| Push | FCM | ₹0 |
| SMS OTP | MSG91 (~₹0.15/SMS) | usage |
| Email | Resend / SES | ₹0–500 |
| Monitoring | Sentry + Better Stack | ₹0–1,500 |
| App builds | Expo EAS | ₹0–2,500 |
| **Total at launch** | | **≈ ₹9,000–15,000/month** |

At 5M page views/month this stays roughly flat because Cloudflare absorbs anonymous traffic. The AWS-managed equivalent (ECS + RDS + ElastiCache + CloudFront) is **₹35,000–60,000/month** for the same load — not worth it until you have revenue.

### 7.2 Repo layout

```
newsodaya/
├─ apps/
│  ├─ api/          NestJS  — public API, auth, UGC, feed ranking, jobs
│  ├─ cms/          Payload — editorial admin (shares the Postgres DB)
│  ├─ web/          Next.js 15 — public site (SSR/ISR)
│  └─ mobile/       Expo RN — Android + iOS
├─ packages/
│  ├─ types/        shared TS types + zod schemas (single source of truth)
│  ├─ api-client/   generated typed client used by web + mobile
│  ├─ ui-tokens/    colors, spacing, Devanagari type scale
│  └─ config/       eslint, tsconfig, tailwind preset
└─ infra/           docker-compose, GitHub Actions, terraform (optional)
```

Turborepo + pnpm. One `zod` schema per entity, shared by API validation, web forms, and app forms — this is the concrete payoff of keeping everything in TypeScript.

### 7.3 CI/CD

GitHub Actions: lint + typecheck + unit tests → API deploy (Docker → Hetzner/Fly) → web deploy (Vercel/CF) with Lighthouse gate → mobile via EAS Build + EAS Update (OTA for JS-only changes, store submit for native changes). Preview environment per PR.

---

## 8. Key engineering decisions to lock now

| Decision | Choice | Reason |
|---|---|---|
| Rendering for article pages | **SSR + ISR + CDN full-page cache**, not CSR | Discover/CWV |
| Where feed ranking lives | **API**, not client | Same ordering on web and app; tunable without a release |
| Image pipeline | **Upload once → 4 derivative crops generated server-side** | Discover needs 16:9/4:3/1:1; editors can't be trusted to crop |
| Auth token | **JWT access (15 min) + rotating refresh (30 d) in httpOnly cookie (web) / SecureStore (app)** | Standard, revocable |
| UGC moderation | **Pre-moderation with a queue** | Legal exposure in India |
| Push | **FCM topics** (`city_lucknow`, `section_crime`, `breaking`) + targeted tokens | Cheap segmentation without a per-user fan-out service |
| Language | **Article-level `language` + `translation_of_id`**, not field-level i18n | Editors write two articles, not one bilingual blob; fallback is trivial |
| Analytics | **Server-side event table + GA4**, not GA4 alone | Ad blockers and low-end Androids eat 20–30% of client events |
| Versioning | `/v1` in the path + `force_update` in `/v1/config` | You will need to kill old app versions eventually |

---

## 9. What I'd change from your sketches (recommendations)

1. **Login: add mobile OTP as the primary path.** Your sketch specifies Email ID + Password only. In tier-2/3 India, email/password signup converts poorly; phone OTP typically converts several times better. Keep email/password as the secondary option — the Legal Information consent checkbox stays exactly as you drew it.
2. **Bottom nav item 3.** Your sketch labels it both "शॉर्ट खबरें" and "सत्यापन/संपादकीय". Recommend one tab named **शॉर्ट खबरें** containing both, with an `संपादकीय` badge on editorial items — five tabs is the maximum before the bar becomes unusable in Devanagari.
3. **Public Report needs a "report abuse" button and a UGC disclaimer on every post.** Not in the sketches, but non-negotiable under IT Rules 2021.
4. **Add author pages.** Not in the sketches. In 2026 they are one of the strongest Google Discover ranking signals for news, and they're cheap to build.
5. **Ship web before the app.** The sketches are app-first, but Google indexing takes 2–4 months to compound while an app install is instant. Start the SEO clock now; launch the app on top of an already-indexed site.
6. **Reserve fixed heights for every ad slot.** The competitor screenshots show ads that visibly push content — that's the CLS penalty that keeps them off the top of Discover. It's a free win for us.

---

## 10. Sources

- [Aaj Tak technology profile — RocketReach](https://rocketreach.co/aaj-tak-news-channel-technology-stack_b4006b8dfc004a2b)
- [Aaj Tak app — Google Play](https://play.google.com/store/apps/details?id=com.aajtak.tv&hl=en_US)
- [Next.js benefits 2026: speed, SEO, rendering strategies — Naturaily](https://naturaily.com/blog/nextjs-benefits)
- [Astro vs Next.js 2026 JS payload comparison — Tech Insider](https://tech-insider.org/astro-vs-nextjs-2026/)
- [Newspaper website development: 2026 AI & trust guide — Mindcentrix](https://mindcentrix.com/newspaper-website-development-2026/)
- [React Native Expo vs Flutter in 2026 — Medium](https://medium.com/@adsalihac/react-native-expo-vs-flutter-in-2026-what-actually-matters-ae836b3f53c8)
- [React Native vs Flutter vs Expo vs Lynx 2026 — GroovyWeb](https://www.groovyweb.co/blog/react-native-vs-flutter-vs-expo-vs-lynx-2026)
- [Flutter vs React Native market share 2026 — Tech Insider](https://tech-insider.org/flutter-vs-react-native-2026/)
- [The "Local First" Era: Google's February 2026 Discover core update — PubLive](https://blog.thepublive.com/google/the-local-first-era-what-googles-february-2026-discover-core-update-means-for-publishers-11099179)
- [News Publisher SEO Guide 2026: Google News & Discover — Akselera](https://akselera.tech/en/insights/guides/news-publisher-seo-guide)
- [Structured data for news publishers — Barry Adams, SEO for Google News](https://www.seoforgooglenews.com/p/structured-data-for-news-publishers)
- [Best practices for article pages — Google Publisher Center Help](https://support.google.com/news/publisher-center/answer/9607104?hl=en)
- [Google Discover for publishers: traffic and monetisation — Newor Media](https://newormedia.com/blog/google-discover-for-publishers/)
- [Headless CMS explained — Bejamas](https://bejamas.com/hub/headless-cms)
