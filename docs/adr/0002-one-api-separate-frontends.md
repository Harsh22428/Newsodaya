# 0002. One API, separate web / app / CMS frontends

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commit:** `b564bda` (design: [ARCHITECTURE.md §2](../ARCHITECTURE.md))

## Context

Web and app both need feeds, articles, auth and UGC. Next.js could serve these as
API routes, but then the app's availability would depend on the web's deploys,
and the web could not sit behind aggressive full-page CDN caching.

## Decision

The **NestJS** API in `apps/api` is the only read and write path for readers.
Web (Next.js) and mobile (Expo) are both clients of it. Editors work in Payload
(see [0003](0003-payload-cms.md)), which writes the content the API reads.

## Alternatives considered

- Next.js full-stack, with the app calling Next API routes: rejected because of
  the coupling described above.
- Go, Laravel or Django (ARCHITECTURE §3.1): would lose the shared TypeScript types.

## Consequences

- Business logic such as feed ranking ([0008](0008-feed-ranking-in-api.md))
  behaves identically on web and app, and can be tuned without an app release.
- One more service to run locally. `pnpm dev:web+api` covers the usual case.
