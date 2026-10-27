# 0001. One TypeScript monorepo on pnpm + Turborepo

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commit:** `a0f7ef6`

## Context

Newsodaya has four surfaces (API, CMS, web, mobile) that read the same entities.
If each kept its own types, validation and design values, they would drift apart.

## Decision

- One pnpm workspace orchestrated by Turborepo: `apps/{api,cms,web,mobile}` and
  `packages/{types,ui-tokens,api-client,config}`.
- Each entity gets one `zod` schema in `packages/types`. API validation and web
  and app forms all use it.
- `packages/types` compiles to **CommonJS**. Nest cannot `require()` an ESM
  package, and Node's type-stripping does not remap `.js` specifiers to `.ts`.
- `pnpm-workspace.yaml` explicitly allows install scripts for `sharp`, `argon2`,
  `esbuild` and `@swc/core`. pnpm blocks them by default, and a silent `sharp`
  build failure shows up much later as an unrelated-looking Payload resize error.

## Alternatives considered

- Separate repos per app: no shared types, and every cross-surface change needs
  coordinated releases.
- Nx: more capability than needed. Turborepo's task graph covers the one build
  dependency that matters (`ui-tokens#build` before web).

## Consequences

- A schema change is a single PR across every surface.
- Module format becomes our problem: Metro, Next, Nest and tsx all resolve
  imports differently (see [0012](0012-design-tokens-in-typescript.md)).
