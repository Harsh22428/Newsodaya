# 0012. Design tokens in TypeScript, generating CSS; Tailwind v4

- **Status:** Accepted
- **Date:** 2026-08-19 (breakpoints revised 2026-09-09)
- **Commits:** `a0f7ef6`, `d48a426`, `97c02a3`, `13cb66a`

## Context

The web uses CSS, but React Native has no CSS variables. Both must share one
palette and one type scale, taken from `design/newsodaya-ui.html`.

## Decision

- `packages/ui-tokens` holds the tokens as TypeScript. Its build **generates the
  CSS** for the web, and mobile imports `@newsodaya/ui-tokens/native` as TS
  source.
- The Tailwind v4 preset uses `@theme inline`, so semantic colours re-resolve when
  the theme flips instead of baking in the light values.
- `ui-tokens` uses **extensionless relative imports**. This is the one form that
  Metro, Next's `transpilePackages` and tsx all resolve.
- The breakpoint scale follows devices, not the design deck's phone frame:
  `xs 400 / sm 480 / md 768 / lg 1024 / xl 1280 / 2xl 1536` (`13cb66a`). The old
  `lg` of 720px put the two-column desktop layout on portrait tablets.

## Consequences

- The generator kebab-cases camelCase names but leaves a trailing digit attached:
  `surface2` becomes `--surface2`, not `--surface-2`. A wrong `var()` drops the
  whole declaration silently. Five call sites were broken this way (`97c02a3`).
- The web must run `ui-tokens#build` first, which is why `dev:web` goes through
  Turbo ([0024](0024-dev-scripts-per-app.md)).
