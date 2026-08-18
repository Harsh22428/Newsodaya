# Newsodaya — Product Requirements Document (PRD)

**Product:** Newsodaya — "Sach Ki Pahli Kiran"
**Type:** Hindi-first digital news platform — Mobile App (Android + iOS) + Responsive Web + Editorial CMS
**Coverage model:** Local (city/tehsil) → State → National
**Version:** 1.0 (Draft)
**Date:** 29 July 2026

---

## 1. Executive Summary

Newsodaya is a Hindi-first news product for Indian readers whose primary interest is **their own city and state**, wrapped in a national news layer. It differentiates from Aaj Tak / Amar Ujala / ABP through three things they do badly or not at all:

1. **Public Report** — citizen journalism. Any verified user can post a local problem with photo; the post lives  publicly readable. This is the moat: user-generated local content that big publishers cannot produce at scale.
2. **True local-first feed** — city selection (`अपना शहर चुनें`) drives the entire home feed, not just one buried section.
3. **Short News (शॉर्ट खबरें)** — 60-word timestamped news flashes, a separate tab, built for the "I have 90 seconds" reader.

Plus the standard revenue-driving verticals Indian readers demand: **राशिफल (horoscope), अध्यात्म (spirituality), खेल, मनोरंजन, Jobs, Crime, Politics**.

**Recommended build shape (your instinct is correct):**

```
                        ┌──────────────────────┐
   Web  (Next.js)  ───► │                      │
   App  (Expo RN)  ───► │  ONE Backend API     │ ───► PostgreSQL + Redis + S3 + Search
   CMS  (Payload)  ───► │  (REST/JSON)         │
                        └──────────────────────┘
```

One backend, three separate frontends. Detailed justification in [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 2. Goals & Non-Goals

### 2.1 Business goals (first 12 months)

| # | Goal | Target |
|---|---|---|
| G1 | Establish daily-habit readership in launch region | 50k MAU / 8k DAU by month 6 |
| G2 | Google Discover + Google News traffic engine | 40% of web sessions from Discover by month 9 |
| G3 | Ad revenue (Google Ad Manager / AdSense + direct local ads) | Break-even on hosting by month 4 |
| G4 | Public Report as differentiator | 300+ approved citizen posts/month by month 6 |
| G5 | App installs | 100k Play Store installs by month 12 |

### 2.2 Product goals

- Article opens in **under 2.0s on a 4G Android phone** (this is the single biggest retention lever in the Indian market).
- Breaking news reaches a subscribed user's lock screen in **under 60 seconds** of publish.
- An editor can publish a story in **under 90 seconds** from the CMS.
- Hindi ⇄ English toggle available on every screen.

### 2.3 Non-Goals for v1 (explicitly out of scope)

- Live TV streaming (24×7 channel) — expensive CDN cost, defer to v2.
- E-Paper (PDF newspaper) — defer to v2 unless a print edition exists.
- Paywall / subscriptions — Indian Hindi news market is ad-funded; a paywall at launch kills traffic.
- iOS at day 1 — build it, but ship Android first (95%+ of the target audience).
- AI-generated articles. (Google's 2026 Discover updates actively demote them; risks the whole SEO strategy.)

---

## 3. Users & Personas

| Persona | Description | Primary need | Key screens |
|---|---|---|---|
| **P1 — Ramesh, 34, small-town reader** | Tier-2/3 city, Hindi-only, 4G, budget Android | "What happened in my city today?" | Home (city feed), Short News, Breaking |
| **P2 — Priya, 22, student** | Bilingual, scrolls at bus stop, shares on WhatsApp | Fast, shareable, entertainment + jobs | Short News, Jobs, मनोरंजन, share |
| **P3 — Suresh, 45, complainant** | Has a civic problem (broken road, water, electricity) | "Make my problem public" | Public Report (post) |
| **P4 — Daily-ritual reader** | Checks horoscope every morning | राशिफल + अध्यात्म daily | राशिफल tab |
| **P5 — Editor / Reporter (internal)** | District correspondent, low tech literacy, mobile-first | Publish story with photo in <2 min | CMS (mobile-friendly) |
| **P6 — Moderator (internal)** | Approves/rejects Public Report posts | Fast queue triage, legal safety | CMS moderation queue |
| **P7 — Admin (internal)** | Owner | Analytics, revenue, user/role control | CMS dashboard |

---

## 4. Competitive Research

### 4.1 What the screenshots show (reference apps)

**Aaj Tak (aajtak.in)** — screenshots 1, 3, 4:

| Marked (green) UI region | What it does | Newsodaya decision |
|---|---|---|
| Article card: bold Hindi headline → 16:9 hero image → 2-line summary → body | The universal Indian news article pattern | **Adopt.** Headline ≤ 70 chars, image 1200×675, 2-line standfirst |
| Utility icon bar (E-Paper, Weather, Notification, LIVE, Search) | Secondary entry points in header | **Adopt partially** — Search, Notification, Language, Profile only (no E-Paper/LIVE in v1) |
| Red **BREAKING NEWS** ticker strip | Horizontal scrolling urgent headline | **Adopt** — sticky red strip below header, auto-rotates |
| **Topic chips** (उठो अनारकली, धर्मेंद्र प्रधान, प्रल्हाद जोशी…) | Trending entity/tag shortcuts | **Adopt** — admin-curated + auto-trending tags |
| Ad slot directly under chips (728×90 / 300×250) | Above-the-fold ad inventory | **Adopt** — one ATF slot, lazy-loaded, never CLS-shifting |
| "News Flash 26 जुलाई 2026" — timestamped list (9:12 AM, 7:57 AM…) with FB/X share icons per item | Short-form chronological news | **Adopt as the "शॉर्ट खबरें" bottom tab** — this maps exactly to your sketch |
| Bottom nav: होम / वीडियो / लाइव टीवी / न्यूज़ रील / मेन्यू | 5-item persistent tab bar | **Adopt structure**, different items (see §6.1) |

**Amar Ujala (amarujala.com)** — screenshot 2:

| Marked (green) UI region | What it does | Newsodaya decision |
|---|---|---|
| Logo + **मेरा शहर** with location pin | City selector in the header — the local-news hook | **Adopt & upgrade** — `अपना शहर चुनें` is a first-class control; it re-filters the whole home feed |
| Horizontal category nav (होम, देश, शहर और राज्य, चुनाव, कारोबार, मनोरंजन…) | Scrollable section tabs | **Adopt** — matches your sketch's second-row nav |
| Second row of pill chips (सब्सक्राइब, मानसून सत्र, राम मंदिर, सक्षम यूपी…) | Campaign/event chips | **Adopt** — merged with trending chips |
| Search icon, hamburger drawer | Standard | **Adopt** |
| App-install interstitial banner | Web→app conversion | **Adopt** — smart banner on web, dismissible (must not hurt Core Web Vitals) |

### 4.2 Market benchmark table

| Player | Strength | Weakness we exploit |
|---|---|---|
| Aaj Tak | Brand, video, breaking speed | Ad-heavy, slow, weak hyper-local |
| Amar Ujala | Best-in-class city sections (UP/Uttarakhand) | Dated UX, no citizen content |
| Dainik Bhaskar | Deep district network | Cluttered app |
| ABP Live | Video-first | Generic local coverage |
| Inshorts | 60-word format, clean UX | No local news, no UGC |
| **Newsodaya** | **Local + Short news + Public Report + Astro, in one clean fast app** | New brand, zero distribution — must win via Discover SEO + WhatsApp sharing |

### 4.3 Research findings that shape the build

- **Google's Feb-2026 Discover core update is explicitly "local first"** — it rewards on-ground reporting with local authority signals (`Person` schema with India-based author bios, `LocalBusiness`/`PostalAddress` schema, real bylines). Our local-first model is aligned with where Google is going; author pages and structured data are **P0, not polish**.
- Images **≥1200px wide, 16:9**, plus `max-image-preview:large`, are effectively mandatory for Discover visibility.
- `NewsArticle` structured data with `headline`, 3 image aspect ratios (16:9, 4:3, 1:1), `datePublished`, `dateModified`, `author`, `publisher` is the recommended baseline.
- AMP is **no longer required** (Aaj Tak still runs it legacy); a fast Next.js SSR/ISR page beats AMP in 2026. Skip AMP, invest in Core Web Vitals.
- React Native's New Architecture (Fabric/JSI) is production-standard in 2026 and Expo is now simply *how you use React Native* — the safe default for a content app. Flutter only wins for heavy custom-canvas UI, which a news app is not.

---

## 5. Information Architecture

### 5.1 Content taxonomy (from your sketches)

**Sections (top nav + drawer):**

| Slug | Hindi | English |
|---|---|---|
| `home` | होम | Home |
| `news` | न्यूज़ | News |
| `desh` | देश | National |
| `rajya` | राज्य / देश-राज्य | State |
| `politics` | पॉलिटिक्स | Politics |
| `crime` | क्राइम | Crime |
| `manoranjan` | मनोरंजन | Entertainment |
| `khel` | खेल | Sports |
| `rashifal` | राशिफल | Horoscope |
| `adhyatm` | अध्यात्म | Spirituality |
| `trending` | ट्रेंडिंग | Trending |
| `health` | हेल्थ न्यूज़ | Health |
| `jobs` | जॉब्स | Jobs |
| `public-report` | पब्लिक रिपोर्ट | Public Report |
| `short-news` | शॉर्ट खबरें | Short News |
| `sampadkiya` | संपादकीय | Editorial |
| `legal` | लीगल इनफार्मेशन | Legal Information |

**Cross-cutting dimensions:** `state` → `district` → `city` (geo), `tags` (free-form entities), `language` (hi/en).

### 5.2 URL structure (web — SEO critical, do not change later)

```
/                                     home (national)
/<city-slug>/                         city home            e.g. /lucknow/
/<section>/                           section              e.g. /crime/
/<section>/<article-slug>-<id>        article              e.g. /crime/gonda-loot-kand-48213
/tag/<tag-slug>/                      tag archive
/author/<author-slug>/                author page (E-E-A-T — required)
/short-news/                          short news feed
/short-news/<date>/                   dated flash archive
/public-report/                       citizen posts
/rashifal/<sign>/                     daily horoscope
/web-stories/<slug>/                  web stories (v1.5)
/en/...                               English mirror of all of the above
```

Rules: lowercase, hyphenated, Hindi slugs transliterated to Latin (better CTR + shareability), permanent numeric ID suffix so a headline edit never breaks the URL.

---

## 6. Screen-by-Screen Specification

> Screens below are derived directly from your hand sketches (pages 11, 12, Profile, Rashifal) and the annotated competitor screenshots.

### 6.1 Global chrome

**Header (sticky, all screens)**

```
┌──────────────────────────────────────────────────────┐
│ ☰   [LOGO] Newsodaya          🌐 भाषा   👤 Profile   │  ← row 1
├──────────────────────────────────────────────────────┤
│ 🏠 न्यूज़  राज्य  Politics  Crime  मनोरंजन  खेल  ⋯   │  ← row 2, h-scroll
├──────────────────────────────────────────────────────┤
│ 🔴 ब्रेकिंग: <auto-rotating headline>                │  ← row 3, only if live
├──────────────────────────────────────────────────────┤
│ (चिप) मानसून सत्र  (चिप) चुनाव  (चिप) ⋯              │  ← row 4, trending
└──────────────────────────────────────────────────────┘
```

- `☰` opens the drawer (full section list from §5.1 + `अपना शहर चुनें` + Legal Information).
- `🌐 भाषा` = instant Hindi ⇄ English toggle; persists to profile/local storage; falls back to Hindi if an English translation doesn't exist for that article.
- `👤` = Profile; if logged out it reads **Login / Sign Up**.
- Rows 3 and 4 collapse on scroll-down, reappear on scroll-up.

**Bottom tab bar (mobile app + mobile web) — 5 items, from your sketch:**

| # | Icon | Hindi label | Destination |
|---|---|---|---|
| 1 | 🏠 | होम | Home feed |
| 2 | ♒ | राशिफल | Horoscope + Adhyatm |
| 3 | 📄 | शॉर्ट खबरें | Short news / flash feed |
| 4 | 📢 | पब्लिक रिपोर्ट | Public Report |
| 5 | 👤 | प्रोफाइल | Login / Sign Up / Profile |

Profile icon is permanently anchored bottom-right **and** top-right (per your note: "Profile नीचे-ऊपर सेम ही रहेगा").

### 6.2 Home Screen (`/`)

Order of blocks, top to bottom:

1. **BREAKING NEWS box** — bordered card, **exactly 6 headline lines** (your note: "6 लाइन होगी"), each line a tappable one-line headline (~4–5 words visible, ellipsised). Auto-refresh every 60s. Red accent.
2. **Ad slot** — 300×250, lazy, fixed-height container (no layout shift).
3. **Lead story** — full-width hero image + headline + 2-line summary.
4. **News card grid** — 2-column on mobile, 3-column on tablet/web (matches your sketch's 3×2 grid): image on top, headline below, then `section · city · time-ago`.
5. **आपके शहर की खबरें** — city-filtered strip; if no city selected, an inline "अपना शहर चुनें" prompt.
6. **शॉर्ट खबरें preview** — last 5 flashes + "और भी ▸".
7. **राशिफल strip** — today's sign teaser.
8. **Infinite scroll** of mixed feed, ad injected every 6th card.

**Feed ranking (v1, deterministic — no ML):**
```
score = 100·is_breaking + 60·city_match + 30·state_match
      + 20·section_followed − 5·hours_since_publish
      + 15·is_editor_pick
```

### 6.3 Article Screen

- Headline (H1) → byline with author photo + link to author page → published/updated timestamp → share row (WhatsApp first, then FB/X/Copy) → 16:9 hero → body (paragraphs, inline images, embeds, blockquote) → tags → "संबंधित खबरें" (6 related) → "और भी" infinite next-article.
- **WhatsApp share is the #1 action in this market** — make it the largest, left-most button.
- Text size control (A− A A+), persisted.
- Reading progress bar; TTS ("सुनें") optional v1.5.
- Ads: after paragraph 2, after paragraph 6, end-of-article. Never mid-sentence.

### 6.4 Short News / शॉर्ट खबरें (`/short-news`)

Directly modelled on the Aaj Tak "News Flash" screenshot you marked:

- Date header: **"शॉर्ट खबरें — 26 जुलाई 2026"** with a manual refresh icon.
- Reverse-chronological list; each item = `HH:MM AM/PM` timestamp + one-paragraph (≤60 words) text + per-item share icons (WhatsApp, FB, X).
- Divider lines between items; no images required (image optional, small thumb right-aligned).
- Pull-to-refresh; auto-poll every 60s while screen is focused.
- Older days accessible via a date picker → `/short-news/2026-07-25/`.
- Your sketch also labels this tab area "सत्यापन/संपादकीय" — editorial short takes are published into the same feed with an `संपादकीय` badge.

### 6.5 Public Report (`/public-report`) — the differentiator

**List view** (from your sketch, page 12): rows of `[photo thumbnail] | title + 2–3 line text`, with a small timestamp (`⏱`) and reporter name above each.

**Rules from your notes, formalised:**

| Rule | Spec |
|---|---|
| Who can read | **Anyone**, logged out included |
| Who can post | **Only registered users** (account creation required) |
| Post lifetime | **7 days**, then auto-archived (hidden from feed, retained in DB) |
| Lifetime override | **Admin only** can extend/shorten/pin a post |
| Moderation | **Pre-moderation** — every post enters a queue; nothing goes live unapproved |
| Content | Title, description (≤500 chars), 1–4 photos, category (सड़क/पानी/बिजली/सफाई/अन्य), auto-geotag + manual city |
| Reader signals | Views, "मैं भी प्रभावित हूँ" (me too) count, share |
| Interest tracking | Read events per post feed the user's interest profile (your note); user can hide/mute a category |
| Escalation (v1.5) | Posts crossing N "me too" get flagged to the newsroom as a story lead |

**Legal (non-negotiable — see §11):** this makes Newsodaya an *intermediary* under India's IT Rules 2021. Requires a named Grievance Officer, a visible complaint mechanism, 36-hour takedown on valid orders, and a monthly compliance report if the user base is large. Pre-moderation is the risk control.

### 6.6 राशिफल + अध्यात्म (`/rashifal`)

From your sketch: horoscope on top, spirituality below.

- **Top:** 12 zodiac signs as a grid of icons (मेष, वृषभ, …). Tap → today's prediction. **Daily auto-update at 05:00 IST** (your note: "डेली अपडेट होगा"). Fields: लव, करियर, स्वास्थ्य, शुभ रंग, शुभ अंक.
- **Below:** अध्यात्म feed — पूजा विधि, व्रत/त्योहार कैलेंडर, धार्मिक स्थलों की जानकारी (temple guides), आरती/चालीसा text.
- Content source: in-house astrologer entry via CMS, or a licensed astrology API. Decide in §13.

### 6.7 Profile / Auth (`/profile`)

From your sketch:

- Logged out → two buttons: **लॉगिन** and **अकाउंट बनाएँ**.
- **लॉगिन:** Email ID + Password only (per your note). *Recommendation: add Mobile + OTP as the primary method — in this market phone-OTP converts 3–5× better than email/password. Keep email/password as secondary.*
- **अकाउंट बनाएँ (Sign Up):** Photo (optional), नाम, फोन नंबर, Email, Location(city), Password.
- **Legal Information block** with a mandatory checkbox: *"मैं नियम व शर्तों और गोपनीयता की नीति से सहमत हूँ"* → then **Sign** button. Consent timestamp + IP stored (legal requirement).
- Logged-in profile: edit details, my Public Reports, saved articles (bookmarks), notification settings, language, city, logout, **delete account** (Play Store mandatory since 2024).

### 6.8 Other screens

| Screen | Notes |
|---|---|
| Section listing | Header image + infinite article list, filterable by city |
| City picker | Searchable state → district → city; "मेरी लोकेशन इस्तेमाल करें" (GPS) |
| Search | Full-text Hindi search, recent + trending queries |
| Tag / Topic page | Article archive for a chip |
| Author page | Photo, bio, `Person` schema, article list — **required for Discover E-E-A-T** |
| Bookmarks | Saved articles, offline-readable |
| Notification centre | History of pushes received |
| Jobs | Structured listing: post, dept, qualification, last date, apply link |
| Legal Information | Terms, Privacy, Grievance Officer, Editorial Policy, Corrections Policy |
| Offline / no-network | Cached last 30 articles + friendly Hindi empty state |

---

## 7. CMS / Admin Requirements (internal product — do not skip)

The CMS is 50% of this project's real work. Roles:

| Role | Can |
|---|---|
| **Admin** | Everything, incl. user roles, ad slots, Public Report lifetime override |
| **Editor** | Publish/unpublish/schedule any article, curate home layout, send push |
| **Reporter** | Create + submit for review; publish own only if granted |
| **Moderator** | Public Report queue: approve / reject (with reason) / ban user |

Required features:
- Article composer: rich text (Hindi keyboard/transliteration), image upload with **auto-crop to 16:9 / 4:3 / 1:1**, auto WebP+AVIF, alt text, SEO title/description, slug editor, tags, city/state, section, schedule-publish, breaking-news flag, editor-pick flag.
- **Short News quick-composer** — a single text box + publish, ≤10 seconds.
- **Push composer** — title/body/deep-link/segment (all users, city X, section Y) + send-now/schedule + delivery stats.
- Home layout curator — drag order of the 6 breaking lines and lead story.
- Public Report moderation queue with bulk approve/reject and canned rejection reasons.
- Media library, author management, ad-slot management, redirect manager (301s).
- Dashboard: live readers, top stories today, traffic sources, push CTR.
- **Mobile-usable CMS** — district reporters will file from a phone.

---

## 8. Non-Functional Requirements

| Area | Requirement |
|---|---|
| **Performance (web)** | LCP < 2.0s, INP < 200ms, CLS < 0.1 on 4G/mid-range Android. Article page JS budget < 120KB gzipped |
| **Performance (app)** | Cold start < 2.5s; feed scroll 60fps; APK < 30MB |
| **Availability** | 99.9%. Must survive a 20× traffic spike on a breaking story (CDN-first, stale-while-revalidate) |
| **Scale target** | 10k concurrent readers, 5M page views/month at v1 sizing |
| **Push latency** | Breaking push delivered to 90% of devices within 60s |
| **Data cost** | Article page < 400KB total transfer with images; data-saver mode toggles low-res images |
| **Offline** | Last-read + bookmarked articles readable offline |
| **Accessibility** | WCAG 2.1 AA where feasible; min 16px body; adjustable font; contrast-safe Hindi typography (Noto Sans Devanagari / Mukta) |
| **Security** | HTTPS only, JWT with refresh rotation, rate limiting on UGC + auth, image EXIF stripping, signed upload URLs, OWASP Top-10 review |
| **Privacy** | DPDP Act 2023 compliant: purpose-limited consent, data deletion on request, no PII in analytics |
| **Backup** | Postgres PITR, daily snapshot, 30-day retention |
| **i18n** | Every string in a translation catalogue; hi default, en secondary; structure ready for bhojpuri/marathi later |

---

## 9. Analytics & Success Metrics

**Instrument from day 1** (GA4 + a server-side event table; do not rely on GA alone):

- `article_view`, `article_read_complete` (scroll ≥80%), `read_time_seconds`
- `short_news_view`, `share_clicked{channel}`, `bookmark_added`
- `public_report_view`, `public_report_submitted`, `public_report_approved/rejected`
- `city_selected`, `language_toggled`, `push_received/opened`, `signup_completed`

**North-star metric:** *daily returning readers who open ≥3 articles*.

Secondary: articles/session, D1/D7/D30 retention, push opt-in rate, share rate, Public Report submissions/week, Discover impressions & CTR (Search Console).

---

## 10. Monetisation

| Stream | v1 | Notes |
|---|---|---|
| **Google Ad Manager + AdSense (web)** | ✅ | ATF banner, in-article 2×, end-of-article, feed-injected native every 6 cards |
| **AdMob (app)** | ✅ | Banner + native in feed. **No interstitials on article open** — it destroys retention |
| **Direct local ads** | ✅ | Self-serve is v2; v1 = admin-uploaded creative per city/section (the sugar-mill style ad you screenshotted is exactly this inventory) |
| **Sponsored / branded content** | ✅ | `प्रायोजित` label mandatory (legal + Google policy) |
| Affiliate (Jobs, education) | v1.5 | |
| Subscriptions / paywall | ❌ v1 | |

Ad rule: every ad container has a **reserved fixed height** — CLS from ads is the #1 cause of failing Core Web Vitals for Indian publishers.

---

## 11. Legal & Compliance (India) — P0

Public Report (UGC) puts you in regulated territory. Budget for this.

1. **IT Rules 2021 (Intermediary Guidelines)** — publish Terms & Privacy Policy; appoint and *publicly list* a **Grievance Officer** (name, email, address) with acknowledgement in 24h and resolution in 15 days; remove unlawful content within 36h of a valid order.
2. **Part III, Digital Media Ethics Code** — as a digital news publisher you must follow the Press Council norms + Programme Code, and register/furnish information to the Ministry of I&B; maintain a 3-tier grievance redressal.
3. **DPDP Act 2023** — consent notice at signup (your sketch's checkbox is right), purpose limitation, deletion on request, breach notification.
4. **Defamation risk on Public Report** — pre-moderation, a visible "यह उपयोगकर्ता द्वारा प्रकाशित सामग्री है, समाचार नहीं" disclaimer on every UGC post, a report-abuse button on every post, and full audit log (user, IP, device, timestamp).
5. **Copyright** — no scraped images. Licensed stock (or agency deal) only. Every image needs a credit field in the CMS.
6. **Play Store / App Store** — News category requires a working privacy policy URL, account deletion flow, and correct data-safety declarations.

---

## 12. Release Plan

| Phase | Scope | Duration |
|---|---|---|
| **Phase 0 — Foundation** | Monorepo, DB schema, auth, CMS skeleton, CI/CD, design system, Hindi typography | 3 weeks |
| **Phase 1 — Editorial core** | Article model + composer, sections, home feed, article page, city/state, search, web SEO (schema, sitemaps, RSS, Search Console) | 4 weeks |
| **Phase 2 — Web launch** | Responsive web live, Google News/Discover submission, ads, analytics | 2 weeks |
| **Phase 3 — App** | Expo app: home, article, sections, city, bookmarks, offline, push (FCM), Play Store release | 4 weeks |
| **Phase 4 — Differentiators** | Short News, Public Report (+ moderation queue + legal pages), राशिफल/अध्यात्म, Jobs | 4 weeks |
| **Phase 5 — Hardening** | Perf tuning to CWV targets, load test, security review, iOS submission, English layer | 3 weeks |
| **v1.5 (post-launch)** | Web Stories, video/reels, TTS, personalised feed, self-serve local ads | — |

**Total to v1: ~20 weeks** with a small team (1 backend, 1 web, 1 mobile, 0.5 design, 0.5 QA).

**Fastest credible MVP (if you need to be live sooner):** Phases 0–2 only = **9 weeks, web-only**, with Short News added. Start the SEO clock early; the app follows. This is the right sequencing — Google indexing takes months, app installs don't.

---

## 13. Open Questions (need your answers)

| # | Question | Why it matters | Default if unanswered |
|---|---|---|---|
| Q1 | Which city/state do we launch in? | Drives geo seed data + reporter network | — blocking |
| Q2 | Do you have a registered news entity / RNI / I&B registration? | Required for Google News approval + IT Rules | — blocking |
| Q3 | How many reporters/editors will use the CMS on day 1? | Roles + training + CMS complexity | 5 |
| Q4 | Horoscope content: in-house astrologer or licensed API? | ₹ cost + daily ops | Licensed API |
| Q5 | Login: OTP-first (recommended) or email/password as sketched? | Conversion, SMS cost (~₹0.15/SMS) | OTP-first + email fallback |
| Q6 | Public Report: pre-moderation (safe, slow) or post-moderation (fast, risky)? | Legal exposure | **Pre-moderation** |
| Q7 | Is a print/e-paper edition in play? | Changes CMS + adds a v2 module | No |
| Q8 | Video: do you have a video team? | Reels/video is a big scope add | Defer to v1.5 |
| Q9 | Budget band for infra? | ₹5k/mo (Hetzner+CF) vs ₹40k/mo (managed AWS) | Lean stack, see ARCHITECTURE.md |
| Q10 | Does the English layer mean human translation, or just UI labels? | Full bilingual articles ≈ 2× editorial cost | UI labels + selected articles |

---

## 14. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| No distribution at launch (new brand) | Critical | Ship web first, SEO/Discover from day 1, WhatsApp-first sharing, local WhatsApp group seeding |
| Public Report abuse (defamation, fake, communal) | Critical / legal | Pre-moderation, keyword blocklist, verified accounts, audit trail, report button |
| Editorial throughput too low → dead app | High | Short News format is cheap to produce; aim 20 flashes + 8 articles/day minimum |
| Ad clutter kills the speed advantage | High | Hard ad-density cap + CWV budget enforced in CI (Lighthouse gate) |
| Google Discover algorithm shift | High | Diversify: app push + WhatsApp channel + newsletter |
| Scope creep (live TV, e-paper, video) | High | Locked non-goals in §2.3 |
| Hindi text rendering/search quality | Medium | Noto Sans Devanagari, ICU collation, tested Hindi full-text search config |

---

## 15. Appendix — Sketch → Spec traceability

| Your sketch note | Spec section |
|---|---|
| "Home Screen" page with drawer list | §5.1, §6.1, §6.2 |
| "6 लाइन होगी, जिसमें अलग 4-5 लाइन की खबर होगी" | §6.2 block 1 |
| "न्यूज़ पोस्ट (फोटो और उसके नीचे उसकी जानकारी)" | §6.2 block 4 |
| "Hindi, English translation" at header | §6.1 header row 1 |
| "Profile नीचे-ऊपर सेम ही रहेगा" | §6.1 |
| "Sign करने वाले केवल Email ID + Password" | §6.7 |
| "Create Account वाले अपनी Information डालेंगे… तभी Public Report पर पोस्ट कर सकते हैं" | §6.5 rules table |
| "Public Report में पोस्ट 7 दिन तक रहेगा… timing केवल Admin बदल सकता है" | §6.5 rules table |
| "पोस्ट पढ़ने का डेटा… Interest नहीं तो हटा सकते हैं" | §6.5 reader signals |
| "राशिफल ऊपर… रोज़ डेली अपडेट होगा; नीचे अध्यात्म, पूजा, धार्मिक स्थलों की जानकारी" | §6.6 |
| "अपना शहर चुनें" | §6.1 drawer, §6.8 city picker |
| "Legal information" in drawer + profile | §6.7, §6.8, §11 |

---

**Next document:** [ARCHITECTURE.md](ARCHITECTURE.md) — technology decision, system design, data model, API surface, and infrastructure costing.
