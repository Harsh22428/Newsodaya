# 0008. Deterministic feed ranking in the API, keyset-paginated

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commits:** `b564bda`, `834a27d`

## Context

The home feed must order stories the same way on web and app, put local news
first (PRD §6.2), and stay tunable without an app release. News arrives
continuously, so pagination must not repeat or skip stories as new ones land.

## Decision

- Rank in SQL inside `apps/api/src/feed/feed.service.ts`:

  ```
  score = 100·is_breaking + 60·city_match + 30·state_match
        + 20·section_followed − 5·hours_since_publish + 15·is_editor_pick
  ```

  The formula is deterministic, with no ML, so it can be explained to an editor
  and tuned by changing six numbers. `section_followed` is deferred until enough
  read events exist.
- **Keyset pagination on `(score, id)`** as a row comparison.
- The cursor **pins the reference time** for the whole scroll. Otherwise scores
  drift between requests and the boundary row comes back on the next page.
- The score is cast to `double precision` so it round-trips exactly through the
  JSON cursor. As `numeric`, the tie case never matched.

## Alternatives considered

- Ranking on the client: web and app would diverge, and changes would need an app
  release.
- Offset pagination: duplicates and skipped stories as new articles are published.

## Consequences

Verified by walking the feed to exhaustion with no duplicates. Any new score term
must remain stable for a fixed reference time.
