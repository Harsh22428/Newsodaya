# 0023. The web app is a PWA; web-push subscriptions are stored but not yet sent

- **Status:** Accepted (sending is pending)
- **Date:** 2026-10-10
- **Commits:** `3cc90f9`, `149277e`

## Context

The web launches before the app ([0020](0020-mobile-expo.md)). Readers on budget
Androids benefit from installability and an offline fallback, and push
notifications are the main return-visit lever.

## Decision

- A manifest with icons (including maskable), a hand-written service worker
  (`apps/web/public/sw.js`) and an offline page.
- A **soft notification prompt**: our own UI asks first, and the browser
  permission prompt only appears after the reader agrees.
- The API stores web-push subscriptions.

## Consequences

Nothing sends notifications yet. ARCHITECTURE.md plans FCM topics
(`city_<slug>`, `section_<slug>`, `breaking`), which will need a queue and
probably Redis ([0015](0015-defer-redis.md)).
