# 0014. Search on Postgres full-text with the `simple` configuration

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commits:** `c37c1dc`, `3cc90f9` (suggestions)

## Context

Readers need search across Hindi and English stories. ARCHITECTURE.md proposed
Meilisearch, or Postgres FTS at small scale.

## Decision

- `/v1/search` uses Postgres full-text search with the **`simple`** text-search
  configuration. An English stemmer mangles Devanagari.
- Search suggestions come from the same source.

## Alternatives considered

Meilisearch: better typo tolerance and relevance, but another service to run and
keep in sync. Deferred until volume or quality demands it.

## Consequences

There is no stemming or typo tolerance. Revisit when the corpus or query volume
grows; moving to Meilisearch would be a new ADR superseding this one.
