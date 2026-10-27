# 0025. Front page structured as a newspaper, not a card grid

- **Status:** Accepted
- **Date:** 2026-08-25, revised 2026-09-09 and 2026-10-10
- **Commits:** `95a93c7`, `3b52c3c`, `a40aca0`, `149277e` (plan: [UI review](../ui-review/README.md))

## Context

The first home page was two identical six-card grids. Readers could not tell
story 7 from story 13, and the right rail ran out a third of the way down the
page. The UI review benchmarked eight Indian news sites and set targets: sticky
chrome no taller than 56px, lead headline within 350px, and at least 200 links
on the home page.

## Decision

- A lead story with a companion stack of headlines. Section, city and time sit on
  the photo under a scrim.
- **One strip per nav section** in alternating layouts. A section with only one
  story gets a single row, not a half-empty block.
- A local-first "आपके शहर की खबरें" strip once a city is chosen (PRD §6.2 block 5).
- Breaking news is shown **once**: a masthead strip, placed after the lead on a
  phone.
- **"संपादक की पसंद" is built from `isEditorPick`, not "most read".** There is no
  popularity data, and an invented ranking would be a lie in the shape of a number.
- On mobile, short news and राशिफल appear mid-page, because the rail stacks below
  the whole feed.
- Only the logo row and nav are sticky. The logo row slides away on a phone while
  scrolling down.
- Stories without a photo get a branded paper-tint card, not a neon gradient.
- No letter-spacing on Devanagari labels, and Hindi clock times.
- States are ordered with Uttar Pradesh and Delhi first, then the large states.

## Consequences

Measured on the demo seed: sticky chrome went from 211px to 53px, the lead from
738px to 220px, and home-page links from 93 to 198, with zero layout shift. Each
section strip is one more fetch per home render, which the data cache absorbs.
