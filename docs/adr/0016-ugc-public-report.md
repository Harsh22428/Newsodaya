# 0016. Public Report (UGC): pre-moderation, no ads, direct abuse reporting

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commits:** `950d597`, `c37c1dc`

## Context

Readers submit local reports. Under India's IT Rules 2021, the publisher needs a
UGC disclaimer, a way to report abuse, and acknowledgement of complaints within
24 hours.

## Decision

- **Pre-moderation:** every submission waits in a CMS queue until it is approved.
- **No ad slots on Public Report pages.** Ads next to UGC make the publisher liable
  for whatever is on the page, and it is an AdSense risk (ADSENSE-READINESS §2.4).
- Every post carries the disclaimer and a report-abuse route. Tests assert both.
- Abuse reports are **inserted directly** by the API through a narrow grant. The
  first version called the CMS over HTTP and timed out; a route with a 24-hour
  legal obligation must not depend on another service being up.
- The submission throttle defaults to **15 per hour** (`THROTTLE_UGC_PER_HOUR`).
  The guard runs before validation, so failed attempts count too, and 5 per hour
  locked out first-time posters. Pre-moderation is the real abuse control.
- Signup includes the DPDP consent block.

## Consequences

Moderators carry the load. The "आज का डेस्क" panel ([0003](0003-payload-cms.md))
shows abuse reports that are past the 24-hour clock.
