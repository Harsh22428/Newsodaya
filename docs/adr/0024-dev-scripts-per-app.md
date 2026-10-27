# 0024. Per-app dev scripts; mobile bypasses Turbo

- **Status:** Accepted
- **Date:** 2026-08-25
- **Commit:** `ca2463c`

## Context

`pnpm dev` started Expo, Metro, NestJS and Payload together, even when you were
only working on the website.

## Decision

- Per-app `dev`, `build` and `start` scripts, plus two combinations that are
  actually useful: `dev:web+api` and `dev:api+cms`.
- `dev:web` goes **through Turbo**, so `ui-tokens#build` runs first and generates
  the CSS.
- `dev:mobile` calls **Expo directly**. Turbo swallows Expo's interactive keys
  (`a`, `i`, `r`), and mobile needs no pre-build because it imports token and
  client source directly.
- There is no `dev:mobile+api`. Run `dev:api` in a second terminal.

## Consequences

When a client shows only empty states, the API is usually not running.
