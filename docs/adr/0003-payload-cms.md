# 0003. Payload CMS 3 for the editorial admin

- **Status:** Accepted
- **Date:** 2026-08-19 (admin customised 2026-08-25 and 2026-09-30)
- **Commits:** `a0f7ef6`, `0c4d603`, `5a2e013`

## Context

The newsroom needs roles, drafts, scheduling, media handling and a moderation
queue from day one. Building that by hand would take months.

## Decision

- Self-host **Payload CMS 3** (Postgres adapter, TypeScript) in `apps/cms`.
- Start with 18 collections and **5-role access control**. Web stories and
  quizzes were added later (`3cc90f9`).
- Customise the admin instead of replacing it:
  - A themed `custom.css` in the Newsodaya palette, re-tinted through
    `--color-base-*`.
  - Self-hosted Noto Devanagari fonts and a 14px/22px base size. Payload's
    default clipped the shirorekha.
  - Date format `dd/MM/yyyy`.
  - State colours for draft vs published.
  - An **"आज का डेस्क"** dashboard panel. Its counts run under the caller's
    access rules and show a dash on failure instead of returning a 500.

## Alternatives considered

Strapi, Directus, a headless SaaS, or a custom admin (ARCHITECTURE §3.2). Payload
won because it uses the same language and the same database and needs no extra
service.

## Consequences

- The admin CSS targets Payload's internal class names, which change between
  versions. `.dashboard__*` had already become `.collections__*` by 3.88, so
  re-check the theme after every Payload upgrade.
- In development, Payload pushes the schema on start and can stall on a stdin
  prompt. Use `PAYLOAD_PUSH=false` and migrations instead.
