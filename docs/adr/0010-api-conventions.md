# 0010. API conventions: `/v1`, envelope, RFC 7807, HTTP caching

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commits:** `b564bda`, `c37c1dc`

## Context

Two clients with different release cycles consume the API. Old app versions will
stay in the wild, and anonymous reads should be cacheable at the CDN.

## Decision

- Version in the path: `/v1/...`. Site config returns `app.minAppVersion` (set in
  the CMS), which lets us retire old app versions. ARCHITECTURE §8 called this
  `force_update`.
- Successful responses use a `{ data, meta }` envelope. Errors use **RFC 7807**
  problem details.
- Anonymous GETs send an **ETag** (304 when unchanged) and a public `s-maxage`
  with `stale-while-revalidate`.
- Validate with zod through **parameter-level pipes**. `@UsePipes` applies a pipe
  to every handler parameter, which validated `@CurrentUser` as a request body
  and returned 422 on every submission (fixed in `c37c1dc`).
- Rate-limit with `@nestjs/throttler`.

## Consequences

Breaking changes require a `/v2` path, not an edit to `/v1`.
