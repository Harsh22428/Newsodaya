# 0021. "मुख्य बातें" are drafted extractively and need editor approval

- **Status:** Accepted
- **Date:** 2026-10-10
- **Commits:** `3cc90f9`, `149277e` (decision: [UI review §8](../ui-review/README.md))

## Context

The UI review recommended a three-point highlights box on articles. The product
owner decided that the CMS drafts the highlights and an editor reviews them.

## Decision

- `draftHighlights` in `apps/cms/src/hooks/articleFormat.ts` takes **the first
  full sentence of each of the first three paragraphs**. It splits on the danda
  and on Latin sentence ends, skips datelines, and caps each point at 160 characters.
- It is **extractive on purpose**: it cannot say anything the reporter did not
  write. No LLM is used.
- `highlightsApproved` stays false until an editor ticks it. Unapproved highlights
  are never shown.

## Alternatives considered

LLM summarisation: better prose, but it can introduce claims the reporter never
made. For a news desk that is the property that matters most.

## Consequences

Drafts are only as good as the reporter's opening sentences. An abstractive
drafter could replace this later, behind the same approval gate.
