# Newsodaya Azure deployment plan

Status: revised for $100 credit and reported 12-month free benefits. Domain is owned and will be connected later. Exact subscription offer, expiry, and quotas remain to be verified.
Prepared 9 November 2026. This plan does not provision resources or change DNS.

## Budget-first pilot

The user prioritizes long runtime with minimal credit use. Treat the first deployment as a low-traffic pilot, with a target below $5/month of credit consumption and contingency left from the $100 balance. This is a spending target, not a price quote or a guaranteed forecast. $100 divided over twelve months is $8.33/month; actual credit expiry and benefit start dates must be checked.

Before provisioning, verify the subscription offer name, remaining credit, expiry, Free services usage meters, applicable service SKUs, regional quotas, and portal estimates. A $100 balance suggests Azure for Students but does not establish the offer. If it is a student offer, check applicable permitted-use terms before using it for a commercial publication.

Current published benefits, subject to actual subscription eligibility:

| Service                    | Published allowance                                                              | Pilot decision                                                  |
| -------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| PostgreSQL Flexible Server | B1ms, 750 hours/month, 32 GB storage and 32 GB backup storage for 12 months      | One eligible server; no HA or oversized storage                 |
| Container Apps Consumption | 180,000 vCPU-seconds, 360,000 GiB-seconds, 2 million requests/subscription/month | All three apps scale to zero; shared grant across apps and jobs |
| Container Registry         | Students listing includes one Standard registry for 12 months                    | Use only if confirmed included; retain few rollback images      |
| Blob storage               | Check actual offer's free storage and operations meters                          | Hot LRS, small media library, track variants and transfer       |

750 hours is a monthly allowance for the specified service/SKU, not a blanket allowance for every Azure resource. One 31-day month is 744 hours. The Container Apps grant is not an always-running allowance: an actively running 0.5-vCPU/1-GiB app exhausts both compute grants in 100 cumulative hours, before other apps/jobs. Requests alone do not determine costs.

### Initial configuration

- Minimum replicas 0, maximum replicas 1 per app. Trial web/API at 0.25 vCPU and 0.5 GiB, CMS at 0.5 vCPU and 1 GiB, then measure startup and peak memory. Image processing may require a larger CMS. Do not force allocations that fail runtime tests.
- Accept cold starts, including a website request waking the API. Use on-demand checks rather than frequent synthetic requests that prevent sleeping.
- Defer scheduled publishing/background timers until an explicit job or wake-up design is tested and costed. Sleeping applications cannot be assumed to execute timers on schedule.
- One B1ms database within confirmed free limits; bound CMS/API pools. No second staging database initially. Do not use development role passwords.
- Container Apps secret storage initially; Key Vault can be added later if justified. Keep secrets out of images, NEXT_PUBLIC settings, and build logs. Managed identity remains the preferred registry authentication.
- Avoid Front Door, NAT Gateway, private endpoints, dedicated compute, extra environments, and verbose logs initially. Price networking before selecting it. Trial PostgreSQL TLS plus narrowly scoped firewall rules for verified app/job outbound addresses. Never use all-Azure-service access as a shortcut. If egress cannot be safely and reliably scoped, cost a private-network alternative before proceeding.
- Build in GitHub Actions, not on a tiny Azure VM. Check GitHub build-minute and artifact allowances separately. Free VM hours do not prove that the eligible VM has enough RAM for two Next.js servers, NestJS, and builds; do not choose a small VM solely because its hours are free.
- If ACR is not included, compare a supported GHCR setup and its actual storage/pull terms before choosing paid ACR. No assumption that every registry is free.
- Budget notifications at $2, $5, and $8/month where supported, plus credit notifications. Budgets notify; they do not stop spending. Keep the subscription spending limit if available. Review actual usage after 24 hours, seven days, and one full month. Credit exhaustion may disable the deployment.
- PostgreSQL compute stop does not remove storage/backup charges, and stopped Flexible Server restarts automatically after seven days. Monitor backup/storage growth and the free-benefit expiry.

Domain connection is deferred as requested. Start with Azure-assigned URLs, then rebuild public URL settings and verify cookies/CORS when the owned domain is connected. This pilot cannot promise always-on production availability or a full year within $100.

These pilot decisions supersede the larger production options below. Private networking, Key Vault, always-warm replicas, and extra monitoring are later upgrades that require a revised estimate.

## Target architecture

Use one Azure region near the initial Indian audience, subject to subscription quotas and service availability. Compare Central India and South India before selecting a region.

| Component              | Proposed service                              | Public address, examples only                 |
| ---------------------- | --------------------------------------------- | --------------------------------------------- |
| Next.js reader website | Azure Container Apps                          | https://newsodaya.com                         |
| Payload CMS            | Azure Container Apps                          | https://cms.newsodaya.com/admin               |
| NestJS API             | Azure Container Apps                          | https://api.newsodaya.com/v1                  |
| PostgreSQL 16          | Azure Database for PostgreSQL Flexible Server | TLS endpoint, restricted firewall initially   |
| Editorial media        | Azure Blob Storage with Payload Azure adapter | Storage endpoint or configured media hostname |
| Container images       | Azure Container Registry                      | No public application endpoint                |
| Runtime secrets        | Container Apps secrets; Key Vault later       | No public application endpoint                |
| Logs and alerts        | Azure Monitor / Log Analytics                 | Operator access only                          |

These apps use Node.js server features, so deploy the existing server applications as containers. Mobile app store distribution remains a separate Expo/EAS workflow.

For this pilot, start all three apps with scale-to-zero and one maximum replica each. Cost warm website/API replicas separately before a public launch, after measuring cold starts and traffic. Set maximum replicas and database pool sizes together. The API currently uses a five-connection pool per instance; explicitly bound the CMS pool too.

Do not add Redis, a search cluster, Front Door, or a second region until a measured requirement justifies them. Begin with one website replica; before horizontal scaling, resolve shared Next.js cache invalidation so a publish updates every replica. Container-local ISR caches are not a shared cache.

## Phase 1: confirm scope and estimate cost

Record the Azure tenant and subscription owner, deployment permissions, monthly budget, whether this is a test deployment or public launch, GitHub repository and release branch, domain ownership, and expected traffic/media volume. Do not collect passwords through chat.

Estimate region-specific costs for database compute and storage, three app replicas, registry, media storage and transfer, logs, Key Vault, backups, and the proposed private network. Set budget alerts and log retention. Budget alerts notify; they do not cap spending. Confirm the estimate before creating billable resources. No price estimate is committed in this plan.

## Phase 2: prepare the repository

- Add reproducible multistage Dockerfiles for web, CMS, and API, built from the monorepo root with the locked pnpm version. Add a .dockerignore excluding .env files, local media, dependencies, and local build output.
- Package Next.js standalone outputs, public assets, static assets, workspace dependencies, and API native dependencies correctly. Bind containers to 0.0.0.0 and configure their target ports explicitly.
- Classify build-time and runtime configuration. NEXT_PUBLIC values and next.config media settings must be supplied during the relevant image build. Never provide private credentials as public build variables or bake .env files into images.
- Add @payloadcms/storage-azure at a compatible Payload version and configure durable Blob uploads. Verify original images, generated crops, public image URLs, and next/image hostname rules. The existing S3 settings cannot simply be renamed to Azure Blob settings. Keeping R2 is an alternative if an all-Azure stack is not required.
- Add dedicated website/CMS startup and readiness checks. Reuse API /v1/health for liveness and /v1/health/ready for database readiness; confirm paths against the API prefix. Allow enough CMS startup time without turning a database outage into an endless process restart loop.
- Make migration execution work with injected environment variables. The current API migration script includes node --env-file=.env; production jobs should not require a local .env file.
- Verify builds without a live production database. If static generation needs API data, explicitly handle build-time availability and caching rather than exposing production secrets to image builds.

Acceptance: all three images build and run locally, existing lint/typecheck/API checks pass, media persists across restarts, and readiness distinguishes a healthy process from a reachable database.

## Phase 3: provision Azure infrastructure

Use reviewed Bicep templates for repeatable resource creation. Provision the resource group, Consumption Container Apps environment, eligible PostgreSQL, included registry if verified, Blob storage, identities, and minimal monitoring. Follow the pilot networking and secret-storage choices above; private networking and Key Vault are later costed upgrades.

Use managed identities for image pulls and Key Vault access. Grant deployment permissions only to the target resources. Provision role assignments with an identity authorized to assign roles; do not give the routine deployment workflow subscription-wide Owner access.

PostgreSQL must use TLS with verified certificate handling in the selected clients. Bootstrap separate newsodaya_cms and newsodaya_api roles, payload/app schemas, ownership, search paths, extensions, and cross-schema grants. Adapt infra/docker/initdb scripts for Azure administrative privileges and generated passwords; do not execute development passwords in production. Check Azure extension allowlisting for unaccent and pg_trgm.

## Phase 4: configure applications and initialize data

| App     | Configuration to set                                                                                                                                                  |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CMS     | DATABASE_URI, PAYLOAD_SECRET, PAYLOAD_PUBLIC_SERVER_URL, NEXT_PUBLIC_SITE_URL, REVALIDATE_SECRET, PAYLOAD_PUSH=false, chosen Blob adapter settings                    |
| API     | DATABASE_URL, distinct JWT_ACCESS_SECRET and JWT_REFRESH_SECRET, CORS_ORIGINS, COOKIE_DOMAIN as needed by verified cookie flows, PAYLOAD_URL, optional RESEND_API_KEY |
| Website | NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_API_URL including /v1, API_INTERNAL_URL including /v1, MEDIA_ORIGIN, NEXT_PUBLIC_MEDIA_HOST, REVALIDATE_SECRET                      |

Use NODE_ENV=production everywhere. Keep ads disabled until approved. Ensure no deployed URL silently falls back to localhost. Keep the shared revalidation secret identical in web and CMS; keep JWT secrets distinct.

Run database work once through a Container Apps Job with scoped database network access, not once per application replica. Bootstrap roles/schemas, apply CMS migrations, apply API migrations, and reconcile narrow cross-schema grants against the resulting tables. Serialize deployments against the same database and stop if migrations fail. Validate ordering against the migration dependencies before implementation.

Choose either a fresh production seed or an intentional local-data migration. For a fresh seed, provide a unique admin email and generated password through job secrets, and never deploy the documented default password or demo content. If retaining existing content, back up and migrate PostgreSQL plus existing media, then verify referenced URLs. Re-running the current seed does not reset an existing admin password.

## Phase 5: connect GitHub Actions to Azure

Configure OIDC trust for the existing GitHub repository and the selected branch or protected deployment environment in the target Azure tenant. The GitHub and Azure account emails may differ.

Store AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID and resource names as GitHub configuration. These identifiers are not login passwords. Store runtime database, JWT, CMS, mail, and storage secrets in Container Apps secrets for the pilot; adopt Key Vault references later if required. Pin third-party actions to reviewed commit SHAs and use minimum workflow permissions, including id-token: write only where login requires it.

Pipeline:

1. Pull requests run relevant checks and image-build verification.
2. A push to the chosen release branch builds images tagged with the Git commit SHA.
3. The deployment job authenticates with Azure through OIDC and pushes images to ACR.
4. Run required migrations once using the migration job and wait for successful completion.
5. Deploy compatible CMS/API revisions, then the website. Verify startup and readiness before routing traffic to new revisions.
6. Run public and authenticated smoke checks; record deployed image digests and revision names.

Use deployment concurrency controls. Automatic production deployment is the intended steady state once the initial environment passes acceptance. A separate staging environment is preferable if the budget supports it; otherwise use a controlled initial test deployment and document the reduced isolation.

## Phase 6: verify and connect domains

First validate using Azure-assigned hostnames, with images built for the corresponding URLs. Then configure verified custom domains, HTTPS certificates, canonical www/apex redirects, and rebuild any images whose public build-time URLs change. No public port numbers are needed.

Test admin login/logout, reader registration/login/session refresh, article draft/publish/edit, revalidation, media upload and image transformations, moderation, API CORS, mobile layouts, and fresh browser sessions. Check secure cookies and forwarded request handling behind ingress. Keep admin and authenticated responses out of public caches.

Enable availability checks, error/latency alerts, database connection/storage monitoring, and backup retention appropriate to the agreed recovery target. Perform a restore exercise before launch.

## Rollback and launch acceptance

Retain prior image digests and working revisions. Roll application traffic back to compatible prior revisions when needed. Database changes need backward-compatible migrations; reverting an image does not revert its database schema. Take a recovery point before destructive data changes and document restore consequences.

Launch only when domains/HTTPS, production credentials, durable media, publishing/revalidation, database backups and restore, monitoring, and an application rollback have been verified. Record owners for billing, GitHub, Azure, DNS, and editorial administration.

## References

- [Azure Container Apps plans](https://learn.microsoft.com/en-us/azure/container-apps/plans)
- [Azure PostgreSQL overview](https://learn.microsoft.com/azure/postgresql/overview)
- [GitHub OIDC to Azure](https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure-openid-connect)
- [Container Apps GitHub deployments](https://learn.microsoft.com/en-us/azure/container-apps/github-actions)
- [Container Apps secrets and Key Vault](https://learn.microsoft.com/en-us/azure/container-apps/manage-secrets)
- [Custom domains and certificates](https://learn.microsoft.com/en-us/azure/container-apps/custom-domains-certificates)
- [Payload storage adapters](https://payloadcms.com/docs/upload/storage-adapters)

- [Azure Students service allowances and offer](https://azure.microsoft.com/en-in/free/students/)
- [Container Apps shared usage allowance](https://azure.microsoft.com/en-us/pricing/details/container-apps/)
- [Verify free service eligibility](https://learn.microsoft.com/en-us/azure/cost-management-billing/manage/create-free-services)
- [PostgreSQL stop and restart behavior](https://learn.microsoft.com/en-za/azure/postgresql/flexible-server/how-to-stop-server)
