# 0022. Article formats, video and web stories

- **Status:** Accepted
- **Date:** 2026-10-10
- **Commits:** `3cc90f9`, `149277e` (decision: [UI review §8](../ui-review/README.md))

## Context

Competing Hindi sites carry live blogs, galleries, video and web stories. The
product owner decided: video yes, short video and reels no.

## Decision

- An article has a single `format`: `standard`, `live`, `photo` or `video`.
  - `live` adds a timeline of updates and `LiveBlogPosting` structured data.
  - `photo` adds a gallery.
  - `video` stores a link, and the player **loads YouTube only on tap**, to keep
    third-party JS off the critical path.
- Cards show a LIVE, play or photo badge.
- Hubs at `/video` and `/photos`.
- **Web stories** are a CMS collection, listed at `/web-stories`, and each story is
  served as an **AMP story** from a route handler.
- Quizzes, daily rates (with mandi prices), an election results board and weather
  are added as site config and API endpoints.

## Alternatives considered

Separate collections per format: more duplication of the article fields and
pipeline for no benefit.

## Consequences

Video hosting is behind an interface, so moving off YouTube is not blocked.
Web stories are the only AMP pages in the site.
