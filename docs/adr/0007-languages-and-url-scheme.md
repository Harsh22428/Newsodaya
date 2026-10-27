# 0007. Article-level translations; Hindi canonical URLs without a prefix

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commits:** `a0f7ef6`, `950d597`

## Context

Newsodaya is Hindi-first, with an English edition. Editors write each language as
its own story rather than translating fields. Google should index exactly one URL
per page.

## Decision

- Store translations at the **article level**: each article has a `language` and
  an optional link to its counterpart (`translation_of`). Field-level i18n is not
  used.
- **Canonical Hindi URLs carry no prefix.** `/hi/*` returns a 308 redirect to the
  bare path.
- `/en/*` mirrors the whole tree from the same page files, with `hreflang`
  generated mechanically.
- The language proxy must not rewrite non-page routes. `/rss/*` was being rewritten
  into an article route and served HTML to feed readers (fixed in `950d597`).

## Alternatives considered

- Field-level i18n (one bilingual document): rejected because editors write two
  articles, not one bilingual blob, and fallback logic gets harder.
- `/hi/` as the canonical prefix: longer URLs for the primary audience, with no
  SEO benefit.

## Consequences

Any new top-level route that is not a page (feeds, `ads.txt`, the service worker)
must be excluded from the language proxy.
