# 0018. Short news has no per-item URL

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commit:** `950d597`

## Context

Short news items are flashes of about 60 words. One page per flash is textbook
thin content, a documented AdSense rejection cause, and bad for Discover.

## Decision

Short news lives only at `/short-news/` and `/short-news/<date>/`. A swipeable
card view was added in `149277e`, and still uses no per-item URLs.

## Consequences

Individual flashes cannot be shared by link. If sharing is needed, link to the
dated page with an anchor rather than creating item pages.
