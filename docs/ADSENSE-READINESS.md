# AdSense Readiness — what to build in from day one

**Companion to:** [PRD.md](PRD.md) §10 Monetisation, §11 Legal
**Status:** Draft, 2 August 2026
**Verify before applying:** [AdSense eligibility](https://support.google.com/adsense/answer/9724) · [Google Publisher Policies](https://support.google.com/publisherpolicies/answer/10502938) · [ads.txt guide](https://support.google.com/adsense/answer/7532444) — policies change; treat this document as the plan, not the authority.

---

## 1. What Google actually requires

The official eligibility list is short:

- You are 18 or older.
- The site has **high-quality, original content that attracts an audience**.
- The site complies with the AdSense Program Policies.
- You can access the HTML source of the site you submit (proves ownership).

Everything else — page counts, word counts, domain age, minimum traffic — is
blog folklore, not Google policy. There is no published threshold.

That sounds easy. It isn't, because "original content that attracts an audience"
is exactly where Hindi news sites get rejected, and the rejection notice says
nothing more specific than **"Low value content."**

---

## 2. The four things that will actually get Newsodaya rejected

These are specific to this product. Generic checklists will not catch them.

### 2.1 Agency copy is not original content

If the site launches on PTI / ANI / IANS wire copy lightly rewritten, reviewers
see text that exists on two hundred other Indian sites. That is the single most
common rejection for a new Hindi news domain.

**What to do:** the majority of indexed articles at the time you apply must be
**original district reporting** — the thing §1 of the PRD calls the moat. Wire
copy can exist, but it should not be what the reviewer lands on. If you do run
agency copy, add real local reporting to it rather than publishing it verbatim.

### 2.2 शॉर्ट खबरें is thin-content risk if you give each flash a URL

A 60-word flash on its own page is the textbook definition of low-value content.

**What to do:** keep Short News as a **feed**, not one page per item — which is
what §6.4 already specifies. `/short-news/` and `/short-news/<date>/` are pages
with thirty items on them; that is fine. Do not create
`/short-news/<slug>-<id>` per flash. If you ever need per-flash URLs for
sharing, `noindex` them.

### 2.3 A licensed horoscope API produces duplicate content on every site using it

Open question Q4 has an AdSense consequence the PRD does not mention: if you
buy राशिफल from an API, the identical Hindi text appears on every other site
that bought the same feed. Twelve signs × 365 days is a large volume of
duplicate pages, and it is disproportionate to the site's original content.

**What to do:** either commission the daily राशिफल in-house (an astrologer
typing into the CMS, per Q4's alternative), or `noindex` the API-sourced
predictions and keep them app-only until the site is approved. The अध्यात्म
content below it — पूजा विधि, temple guides — should be written in-house
regardless; it is genuinely good Discover material.

### 2.4 पब्लिक रिपोर्ट puts you on the hook for content you did not write

Under the Publisher Policies you are responsible for **everything** on a page
carrying ads, including user-generated content. A single defamatory or
communal post on an ad-serving page is a policy violation against your account,
not against the user.

**What to do:** this is a sequencing decision, and it is the most valuable thing
in this document —

> **Apply for AdSense during Phase 2–3, before Public Report ships in Phase 4.**

At that point the site is pure editorial content and the review is
straightforward. When Public Report launches later, you are adding UGC to an
approved account rather than asking a reviewer to approve a UGC platform
cold. Pre-moderation (§6.5, Q6) is already the right call and becomes the
control that keeps the account safe.

If Public Report must ship before you apply, do not serve ads on
`/public-report/` pages at all until the account is established.

---

## 3. Build into the site from Phase 0

None of this is expensive if it goes in early. All of it is annoying to
retrofit.

### 3.1 Policy pages — real pages, CMS-editable, linked in the footer

The PRD already requires most of these for IT Rules 2021 compliance (§11), so
this is one job, not two.

| Page | AdSense need | Also required by |
|---|---|---|
| **Privacy Policy** | Mandatory. Must disclose third-party cookies and ad vendors — see 3.2 | DPDP Act 2023, Play Store |
| **About / हमारे बारे में** | Establishes who publishes this and why they are credible | Discover E-E-A-T |
| **Contact** — real postal address, phone, email | Proves a real organisation, not a made-for-ads site | IT Rules 2021 |
| **Terms & Conditions** | Expected on any site with accounts | IT Rules 2021 |
| **Editorial Policy / Corrections Policy** | Strong originality signal for a news site | Google News, Discover |
| **Grievance Officer** — name, email, address | — | IT Rules 2021, mandatory |
| **Disclaimer** | Separates news from the UGC in Public Report | Defamation defence |

Make every one of these a CMS-managed page, not hardcoded. The Grievance
Officer's name will change, and you do not want a deploy for that.

### 3.2 Privacy policy must say specific things

Not a generic template. It must state, in Hindi and English:

- Third-party vendors, **including Google**, use cookies to serve ads based on
  prior visits to this and other sites.
- Google's use of advertising cookies enables it and its partners to serve ads
  based on visits to this site and other sites.
- Users may opt out of personalised advertising via Google Ads Settings, and
  link to it.
- What Newsodaya itself collects (account details, city, read history per §6.5),
  why, and how to request deletion — the DPDP Act 2023 requirement.

### 3.3 Technical files and settings

| Item | Detail |
|---|---|
| **HTTPS everywhere** | No mixed content, no HTTP-reachable pages. A plain-HTTP site is rejected outright |
| **`/ads.txt`** | Plain text at the domain root. After approval: `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`. **Build it as a CMS-editable route, not a static file in the repo** — you will add lines for Ad Manager and direct advertisers later, and each one should not need a deploy |
| **Search Console** | Verify the domain in Phase 1, submit the sitemap, confirm pages are actually indexed before you apply |
| **Sitemaps + news sitemap** | Already in Phase 1 scope |
| **`robots.txt`** | Must not block Googlebot or Mediapartners-Google |
| **No page behind login** | The reviewer must reach all content logged out. Public Report is readable logged-out per §6.5 — keep it that way |
| **Consent Management Platform** | A **Google-certified CMP** is required before ads serve to EEA/UK visitors, with Consent Mode v2. Indian traffic does not need it, but diaspora traffic exists and ads simply will not serve without it. Budget a day for this |
| **Reserved ad containers** | Already in the design system. Keep the fixed heights even while the slots are empty |

### 3.4 Don't ship a half-built site

The reviewer will click around. Anything that reads as unfinished hurts:

- No "Coming soon" or empty section pages. If `/khel/` has no articles, do not
  put it in the nav yet.
- No broken links, no 404s in the navigation.
- No Lorem Ipsum anywhere, including the CMS-seeded demo content.
- The app-install banner must not cover the content on mobile — a reviewer on a
  phone seeing a full-screen interstitial is a bad first impression, and
  interstitials are separately against the Better Ads Standards.

---

## 4. Sequencing against the release plan

| Phase | AdSense work |
|---|---|
| **Phase 0** — Foundation | Domain registered and pointing somewhere real. HTTPS. `ads.txt` route built (empty). Policy pages exist as CMS page types |
| **Phase 1** — Editorial core | Policy pages written and published. Author pages live with real bylines. Search Console verified, sitemap submitted |
| **Phase 2** — Web launch | Publish steadily. Confirm indexing in Search Console. Ad containers present but empty or filled with house ads |
| **Phase 2 + ~3–4 weeks** | **Apply.** Site should have a month of consistent original publishing and confirmed indexed pages behind it |
| **Phase 3** — App | AdMob is a **separate application** and needs a published Play Store app. Do not assume web approval carries over |
| **Phase 4** — Differentiators | Public Report ships into an already-approved account. Keep pre-moderation strict |
| **Later** | Google Ad Manager once volume justifies it; AdSense backfills unsold inventory |

**On timing:** approval usually takes a few days to two weeks, but a brand-new
domain can sit longer. Apply once — repeated re-applications after rejection are
slower than fixing the actual problem and applying again properly.

---

## 5. Things that get accounts banned after approval

Worth telling the whole team, not just the developer:

- **Never click your own ads**, and never ask staff, family, or WhatsApp groups
  to. This is the fastest way to lose the account permanently, and it is
  detected reliably.
- **No purchased traffic.** Cheap traffic services are almost entirely bot
  traffic and will trigger invalid-traffic enforcement.
- **Ad density has a limit.** §10's cap is a business rule; Google also enforces
  it. Ads must not outweigh content on a page.
- **Label sponsored content `प्रायोजित`** — already in §10, and it is a policy
  requirement, not a courtesy.
- **Crime coverage needs care.** Graphic accident and crime photography is
  restricted content and can demonetise individual pages. This matters for a
  Hindi news site where crime is a major section — brief the photo desk.

---

## 6. Open items for the client

| # | Question | Bearing on AdSense |
|---|---|---|
| A1 | Is the domain registered yet, and how old is it? | An aged domain reviews more smoothly. Register now even if launch is months away |
| A2 | Is there a registered entity with a postal address for the Contact page? | Ties to PRD Q2 (RNI / I&B). A real address materially helps |
| A3 | Will launch content include agency wire copy? | See §2.1 — the biggest rejection risk |
| A4 | Q4 revisited: in-house astrologer or API? | See §2.3 — the API answer now has an SEO and AdSense cost attached |
| A5 | Who owns the AdSense account — the client personally, or the company? | Payments and tax follow this. Decide before applying; changing it later means a new account |
