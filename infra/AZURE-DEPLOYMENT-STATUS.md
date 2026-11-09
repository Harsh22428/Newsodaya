# Azure deployment status

Deployment is not live. Account selection is on hold at the user's request.

## Prepared locally

- Budget-first architecture: docs/AZURE-DEPLOYMENT-PLAN.md.
- Container build targets for website, CMS, API, and migration jobs: infra/docker/Dockerfile.
- Docker context exclusions for environment files, local media, credentials, and local builds.

## Validation still required

Docker Desktop's Linux engine was unavailable during preparation. These images have not been built or run yet. Build each target and smoke-test it before provisioning.

Example, from repository root, after selecting the eventual public service URLs:

```powershell
docker build -f infra/docker/Dockerfile --target web --build-arg NEXT_PUBLIC_SITE_URL=https://WEB-HOST --build-arg NEXT_PUBLIC_API_URL=https://API-HOST/v1 --build-arg MEDIA_ORIGIN=https://CMS-HOST -t newsodaya-web:local .
docker build -f infra/docker/Dockerfile --target cms -t newsodaya-cms:local .
docker build -f infra/docker/Dockerfile --target api -t newsodaya-api:local .
docker build -f infra/docker/Dockerfile --target migrations -t newsodaya-migrations:local .
```

## Resume requirements

1. User selects the intended Azure account. Do not log in, switch subscriptions, or provision using the currently cached account.
2. Verify the intended subscription's free-service meters, expiry, regional quotas, and cost estimate.
3. Authenticate GitHub CLI for Harsh22428/Newsodaya when workflow configuration is needed. No GitHub authentication was available at preparation time.
4. Finish Blob storage integration, production env validation, bounded CMS DB pool, health probes, API migration env handling, and secure production database bootstrap.
5. Build/test containers, prepare infrastructure and OIDC workflow, provision, migrate, deploy, and verify live endpoints.

No Azure login, resource creation, DNS changes, or GitHub push was performed. A read-only CLI check observed an existing cached Azure for Students session, which has not been selected as the deployment account.
