# 0004. One Postgres, two schemas, two owners

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commits:** `a0f7ef6`, `b564bda`

## Context

Payload and the API both need the content, but each has its own migration tool.
Two migration tools working on the same schema will eventually drop each other's
tables.

## Decision

- One Postgres 16 database with two schemas:
  - **`payload`**, owned by the CMS role.
  - **`app`** (reader accounts, refresh tokens, OTP requests, bookmarks, read
    events, interests, devices, push subscriptions, audit log), owned by the API
    role.
- Editorial content, including Public Report submissions awaiting moderation,
  lives in `payload`.
- Ownership is verified by attempting a `CREATE`/`INSERT` that should fail, not
  by reading the grants.
- The API uses **Drizzle** with `schemaFilter: ['app']`. Without the filter,
  `drizzle-kit generate` emits `DROP` for every Payload table.
- `db:migrate` wraps `drizzle-kit migrate` with a **verify step**, because
  drizzle-kit exits 0 even when every statement failed on a permission error.
- Cross-schema grants are narrow and only added with a reason, such as the
  abuse-report insert in [0016](0016-ugc-public-report.md).

## Alternatives considered

- Two databases: no joins between content and reader data, and two backups to run.
- Payload as the only data layer: the API would depend on the CMS being up.

## Consequences

The API reads Payload tables it does not own. [0005](0005-payload-read-models-drift-test.md)
covers how that is kept safe.
