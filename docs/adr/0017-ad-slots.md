# 0017. Ad slots reserve fixed height and render nothing while ads are off

- **Status:** Accepted
- **Date:** 2026-08-19 (ads switched off 2026-10-10)
- **Commits:** `950d597`, `95a93c7`, `3b52c3c`, `a40aca0`

## Context

Layout shift from ads is the main reason Indian publishers fail Core Web Vitals.
There is no AdSense account yet; the product owner decided on 2026-10-10 that ads
come later, once there is enough content (UI review §8).

## Decision

- `AdSlot` sets a fixed `height` inline, never `min-height`. The placeholder is the
  same height as a real ad. A test checks that every slot on the page has one.
- **While ads are off, slots render nothing.** The component and its heights stay
  in the code for when ads are switched on.
- There is no in-article ad in stories shorter than five paragraphs.
- Placement: the above-the-fold unit sits **below** the hero block, not above the
  lead story. Above it, the ad pushed the LCP element off a 360px screen. It is
  an in-feed unit filling the column, not a 300×250 box with blank space either side.

## Consequences

Turning ads on is a configuration change plus the ADSENSE-READINESS checklist.
Google Ad Manager and AdMob (ARCHITECTURE §1) are not integrated.
