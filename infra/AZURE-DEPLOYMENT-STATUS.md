# Azure pilot deployment

Deployed 10 November 2026 (Asia/Calcutta). Live functional smoke tests and the full automatic build, migration, deployment, and HTTPS verification workflow passed.

## Live applications

| Application | Address                                                                         |
| ----------- | ------------------------------------------------------------------------------- |
| Website     | https://newsodaya.com       |
| Admin CMS   | https://cms.newsodaya.com/admin |
| API         | https://api.newsodaya.com/v1    |

Azure account: sharma980446@gmail.com, Azure for Students, subscription ending 929095. Resource group: rg-newsodaya-pilot. Region: East Asia, allowed by subscription policy and supporting B1ms. The allowed India South Central database capability response did not list B1ms.

## Resources and spending

- Consumption-only environment newsodaya-pilot-env; no paid log-ingestion workspace configured.
- Three apps, minimum replicas 0 and maximum 1 each. Web/API: 0.25 vCPU and 0.5 GiB. CMS: 0.5 vCPU and 1 GiB.
- PostgreSQL 16 newsodaya-pg-929095: B1ms, 32 GB, no HA, seven-day backups, storage autogrow disabled. Separate CMS/API roles and schemas; pools bounded to five connections per app instance.
- TLS database endpoint, firewall limited to app outbound IP 20.255.135.115. Reconcile exact addresses if Azure changes egress. Temporary initializer IP removed.
- Standard ACR newsodaya929095 with separate runtime-pull and GitHub-push identities.
- LRS storage newsodayamedia929095, private media container, account anonymous Blob access disabled. Editorial images are delivered through Payload's access checks.
- Recurring job newsodaya-migrate. One-time database-owner bootstrap job deleted after success.
- Students spending limit is On. Monitor actual credit balance, benefit expiry, and billed usage in Cost Management; these settings do not guarantee a fixed monthly bill or a full year within $100.

## GitHub deployment

Private repository Harsh22428/Newsodaya. Deployment branch: deployment/azure-pilot. Main was not changed. Workflow: .github/workflows/azure-pilot.yml. PILOT_DEPLOY_ENABLED is true after initial verification.

Builds four SHA-tagged images, tests startup for all three applications, runs migrations once, updates API/CMS/web, and checks HTTPS endpoints. OIDC trust uses GitHub's actual repository-ID-based subject restricted to this branch. Custom deployment permissions apply only to the three apps and recurring job; registry push and environment read access have separate scopes. No resource-group Contributor or role-administration access was granted.

Verified automatically deployed application image: 630fc7672bc0fa062261527d49b4f5f653c9af22. Successful workflow: https://github.com/Harsh22428/Newsodaya/actions/runs/42968350195. Retain known-good image tags for compatible application rollbacks. Reverting an image does not revert database migrations.

## Validation and limitations

Passed: CMS/web lint and typechecks; API build and 27 tests; all Linux image builds; application startup checks; recurring migration job; live database readiness, seeded taxonomy, admin authentication, private Blob upload and anonymous image delivery, deletion of test media, website HTML, health, and ads.txt.

Database initialized fresh with taxonomy, 36 states, 725 districts, 725 cities, policy drafts, site configuration, and generated admin. Public state lookup and city search passed. Local articles/media were not copied. On 10 November 2026, the user explicitly requested the existing demo seed on this pilot: it added 33 articles with sample photos, 6 short-news items, 8 public reports, 12 Hindi horoscopes, 3 quizzes, one web story, and one cartoon. Images use private Blob Storage, content caches were refreshed, and the one-time seed job was removed. This is sample content for testing. Email delivery is not configured. Scheduled/background work requires a separately tested design with scale-to-zero. Custom domains were connected on 11 November 2026 through Hostinger DNS and Azure managed HTTPS certificates. See [domain setup](azure/DOMAIN-SETUP.md).

## Admin access

Email: admin@newsodaya.com. Development default password is not used. Display the generated password locally as the Windows user who deployed:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File infra/azure/show-admin-login.ps1
```

Credentials are DPAPI-encrypted under .azure-deploy and excluded from Git/Docker. Back them up in a password manager; these encrypted files are tied to the Windows user. Never upload decrypted contents.

Repeat functional checks:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File infra/azure/verify-live.ps1
```


## CMS blank-page fix (11 November 2026)

The CMS returned HTTP 200 but displayed a blank page because storage plugins were registered only when runtime credentials existed. The credential-free image build therefore generated an import map without the Azure upload provider. At runtime Payload wrapped all admin content in that missing provider and silently rendered null.

Both storage adapters are now registered consistently, with storage operations enabled only for the configured backend. The CMS build checks every configured admin provider against the generated map. The check was verified with Azure enabled and with an intentionally missing provider, which it rejected.

Release 630fc7672bc0fa062261527d49b4f5f653c9af22 passed the automatic build/migration/deployment workflow. A fresh Chrome session verified the visible login form, /admin redirect, successful administrator sign-in, and visible dashboard with no browser JavaScript errors. API/database, private Blob upload/read/delete, website health, and ads.txt checks also passed. HTTP-only health checks are insufficient to validate admin rendering.
