# 0011. Web: Next.js 16, server-rendered, with CMS-triggered revalidation

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commit:** `950d597`

## Context

Traffic depends on Google Search and Discover. Crawlers must receive the article
body in the HTML, and Core Web Vitals must pass on budget Android phones.

## Decision

- **Next.js 16 (App Router)**. ARCHITECTURE.md planned 15; 16 was current when
  the web app was built.
- Every page is rendered on the server: the article body is in the HTML, not
  assembled by client JS.
- Data is cached with `unstable_cache`, and **Payload publish fires
  `POST /api/revalidate`** to purge the cache.
- **No global `loading.tsx`.** It wrapped every route in Suspense, so the response
  streamed a 200 before `notFound()` ran, turning every 404 into an indexable
  soft 404. `not-found` pages also send `noindex`.
- SEO surfaces:
  - `NewsArticle` JSON-LD with the three Discover crops.
  - `Person` schema on author pages.
  - A Google News sitemap capped at 48 hours.
  - `robots` explicitly allowing Mediapartners-Google.
  - `ads.txt` served from the CMS.

## Consequences

- `unstable_cache` serialises results to JSON. A returned `Map` comes back as `{}`
  on every cache hit, so return plain objects only.
- Deployment target (Vercel or Cloudflare) is still undecided (README "Known gaps").
