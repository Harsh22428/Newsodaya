# 0015. Defer Redis

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commit:** `a0f7ef6` (`infra/docker/docker-compose.yml`)

## Context

ARCHITECTURE.md includes Redis for the feed cache and job queues (BullMQ). At
current traffic, nothing in the system needs it yet.

## Decision

Run without Redis. Caching is handled by HTTP caching at the CDN
([0010](0010-api-conventions.md)) and the Next.js data cache
([0011](0011-web-ssr-nextjs.md)). The Redis service is left commented out in
`docker-compose.yml`.

## Consequences

- Throttling and caches are per process, so rate limits are not shared across API
  instances. Introduce Redis before running more than one API instance, or before
  push fan-out or other background jobs are built.
