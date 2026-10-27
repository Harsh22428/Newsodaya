# 0026. Keep the UI review as a written summary, not raw crawl data

- **Status:** Accepted
- **Date:** 2026-10-28
- **Commits:** `21e51bb`, `149277e` (review: [UI review](../ui-review/README.md))

## Context

The UI review crawled eight Indian news sites (Aaj Tak, ABP Live, Zee News,
Dainik Bhaskar, Amar Ujala, Dainik Jagran, NDTV, Times Now) and our own site.
It committed the raw Playwright output (nine JSON files, about 40,000 lines),
26 screenshots (about 6 MB) and the crawl scripts. That data made up most of
the UI review pull request, nothing in the apps reads it, and it describes
third-party pages on one day, so it goes stale.

## Decision

- [docs/ui-review/README.md](../ui-review/README.md) is the record: method,
  scorecards, what each site does well, the gap list, the plan and the
  measured results.
- The raw JSON, the screenshots and the crawl scripts are removed from the
  tree. They stay reachable in git history at `149277e`.

Findings that shaped the product, from the summary:

- Our page was cleaner and faster than all eight (CLS 0 against 0.009–4.32;
  24 requests against 212–1,217), but read as thin: 211px of sticky header,
  a 6-screen home page with 93 links (competitors: 18–37 screens, 230–660
  links), no photographs, and the lead headline at 738px on a phone.
- Direction: Bhaskar's calm single feed, Aaj Tak's density of sections,
  Jagran's local and utility modules, with our own speed and reading comfort.
- Not to copy: 7–35 MB pages, app-install sheets, cookie walls, sticky ads,
  floating video and articles truncated behind a button.

## Alternatives considered

- **Keep the data in the repo.** Lets anyone re-diff the numbers, but bloats
  every clone and review for data that is never read by code.
- **Move it to external storage.** Adds a place to maintain for a one-off
  study; git history already holds it.

## Consequences

Re-running the review means restoring the scripts from `149277e` first. The
before/after numbers are in the README and in
[0025](0025-front-page-structure.md), so nothing the decisions rest on is lost.
