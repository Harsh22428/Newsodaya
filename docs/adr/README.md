# Architecture Decision Records

One file per significant decision: what we chose, why, and what it costs. These
records were written on 2026-10-28, reconstructed from the commit history (21
commits, `a0f7ef6` to `149277e`), the code, [ARCHITECTURE.md](../ARCHITECTURE.md),
[PRD.md](../PRD.md) and the [UI review](../ui-review/README.md). Each ADR names
the commits it draws on.

For a new decision, copy [template.md](template.md) and take the next number. Do
not rewrite an accepted ADR when a decision changes. Write a new one and mark the
old one `Superseded by NNNN`.

## Index

| # | Decision | Status |
|---|---|---|
| [0001](0001-monorepo-pnpm-turborepo.md) | One TypeScript monorepo on pnpm + Turborepo | Accepted |
| [0002](0002-one-api-separate-frontends.md) | One API, separate web / app / CMS frontends | Accepted |
| [0003](0003-payload-cms.md) | Payload CMS 3 for the editorial admin | Accepted |
| [0004](0004-one-postgres-two-schemas.md) | One Postgres, two schemas, two owners | Accepted |
| [0005](0005-payload-read-models-drift-test.md) | Hand-written read-models of Payload tables, guarded by a drift test | Accepted |
| [0006](0006-publish-gate-in-hook.md) | Publishing is gated in a `beforeChange` hook | Accepted |
| [0007](0007-languages-and-url-scheme.md) | Article-level translations; Hindi canonical URLs without a prefix | Accepted |
| [0008](0008-feed-ranking-in-api.md) | Deterministic feed ranking in the API, keyset-paginated | Accepted |
| [0009](0009-auth-tokens-and-bff.md) | Short JWT + rotating opaque refresh token; web BFF, app SecureStore | Accepted |
| [0010](0010-api-conventions.md) | API conventions: `/v1`, envelope, RFC 7807, HTTP caching | Accepted |
| [0011](0011-web-ssr-nextjs.md) | Web: Next.js 16, server-rendered, CMS-triggered revalidation | Accepted |
| [0012](0012-design-tokens-in-typescript.md) | Design tokens in TypeScript, generating CSS; Tailwind v4 | Accepted |
| [0013](0013-media-pipeline-and-storage.md) | Image derivatives in Payload; S3-compatible storage adapter | Accepted |
| [0014](0014-search-postgres-fts.md) | Search on Postgres full-text (`simple` configuration) | Accepted |
| [0015](0015-defer-redis.md) | Defer Redis | Accepted |
| [0016](0016-ugc-public-report.md) | Public Report: pre-moderation, no ads, direct abuse reporting | Accepted |
| [0017](0017-ad-slots.md) | Ad slots reserve fixed height and render nothing while ads are off | Accepted |
| [0018](0018-short-news-no-per-item-url.md) | Short news has no per-item URL | Accepted |
| [0019](0019-first-party-analytics.md) | First-party read tracking alongside GA4 | Accepted |
| [0020](0020-mobile-expo.md) | Mobile: Expo SDK 57, sharing types, client and tokens | Accepted, runtime unverified |
| [0021](0021-extractive-highlights.md) | "मुख्य बातें" drafted extractively, editor approval required | Accepted |
| [0022](0022-article-formats-and-hubs.md) | Article formats, video and web stories | Accepted |
| [0023](0023-pwa-and-web-push.md) | PWA; web-push subscriptions stored, not yet sent | Accepted, sending pending |
| [0024](0024-dev-scripts-per-app.md) | Per-app dev scripts; mobile bypasses Turbo | Accepted |
| [0025](0025-front-page-structure.md) | Front page structured as a newspaper, not a card grid | Accepted |
| [0026](0026-ui-review-summary-only.md) | Keep the UI review as a written summary, not raw crawl data | Accepted |

## Where the build differs from ARCHITECTURE.md

| ARCHITECTURE.md planned | What was built | ADR |
|---|---|---|
| Next.js 15 | Next.js 16 | [0011](0011-web-ssr-nextjs.md) |
| Meilisearch | Postgres FTS, `simple` configuration | [0014](0014-search-postgres-fts.md) |
| Redis for cache and queues | Not used yet | [0015](0015-defer-redis.md) |
| Cloudflare R2 + Cloudflare Images | Payload + sharp derivatives, behind a generic S3 adapter | [0013](0013-media-pipeline-and-storage.md) |
| Ad Manager + AdMob | No ads yet; slots render nothing | [0017](0017-ad-slots.md) |
| FCM topics for push | Web-push subscriptions stored, nothing sent | [0023](0023-pwa-and-web-push.md) |
| Phone OTP as the primary login | Email + password only (`otp_request` table exists) | [0009](0009-auth-tokens-and-bff.md) |
| `force_update` flag | `minAppVersion` in site config | [0010](0010-api-conventions.md) |

## Still undecided

There are no ADRs yet for these, because no decision has been taken:

- **Hosting and deployment target** (Hetzner, Fly, Vercel or Cloudflare). Nothing
  is provisioned.
- **CI/CD.** The GitHub Actions pipeline in ARCHITECTURE §7.3 has not been built.
- **District data source.** It needs an LGD import; `lgd_code` is null throughout.
