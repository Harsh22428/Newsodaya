# 0005. Hand-written read-models of Payload tables, guarded by a drift test

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commits:** `b564bda`, `834a27d`

## Context

For speed, and so it does not depend on the CMS, the API serves articles directly
from Payload's tables ([0004](0004-one-postgres-two-schemas.md)). Payload
generates those tables, and Drizzle is told not to introspect them.

## Decision

- Hand-write Drizzle read-models in `apps/api/src/database/schema/payload.ts`.
- Add a **schema-drift test** that asks Postgres for the real columns and fails
  when a modelled column has disappeared. It currently covers 14 tables.

## Consequences

- A change to a Payload collection can break the API. The drift test catches it,
  but only when the test runs.
- Column types must match exactly. `body` is `jsonb`, so the driver already
  returns a parsed object. Declaring it as `text` and calling `JSON.parse` on it
  silently produced `null` bodies (fixed in `834a27d`).
