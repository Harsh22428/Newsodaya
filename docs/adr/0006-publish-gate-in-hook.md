# 0006. Publishing is gated in a `beforeChange` hook

- **Status:** Accepted
- **Date:** 2026-08-19 (hero-image rule added 2026-10-10)
- **Commits:** `a0f7ef6`, `834a27d`, `3cc90f9`

## Context

Only some roles may publish, and a story must meet minimum requirements before
it goes live.

## Decision

- Enforce publishing in a `beforeChange` hook. Do **not** use field-level access
  on `_status`: Payload owns that field, and overriding its access would break on
  upgrade.
- Trusted server code (the Local API with no `req.user`, such as the seed) passes
  through. This is safe because `access.create` rejects an unauthenticated HTTP
  request before the hook runs.
- **A hero image is required to publish** (`3cc90f9`). Before this rule, stories
  without one showed an empty box.

## Consequences

Server-side code that publishes through the Local API gets no role check, so
treat any such script as privileged.
