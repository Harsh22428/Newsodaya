# 0019. First-party read tracking alongside GA4

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commit:** `c37c1dc`

## Context

Ad blockers and low-end Android browsers drop 20–30% of GA4 events. That
undercounts exactly the audience being sold to advertisers, and it weakens any
future personalisation (`section_followed` in [0008](0008-feed-ranking-in-api.md)).

## Decision

Reads are sent with `navigator.sendBeacon` to our own API endpoint, which stores
them in `app.user_read_event`. GA4 and Search Console remain for
Discover reporting.

## Consequences

We own the data and its retention. It is personal data under the DPDP Act, so it
needs a retention policy before launch.
