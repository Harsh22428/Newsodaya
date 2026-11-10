# newsodaya.com domain setup

Domain owner/registrar: Hostinger. Application hosting: Azure Container Apps, East Asia. Hostinger and Azure accounts may use different email addresses. DNS ownership verification links the domain to Azure.

## DNS records verified on 11 November 2026

| Type  | Hostinger name | Value                                                             |
| ----- | -------------- | ----------------------------------------------------------------- |
| A     | @              | 57.158.85.20                                                      |
| CNAME | www            | newsodaya-web.greenisland-f5fc4a1f.eastasia.azurecontainerapps.io |
| CNAME | cms            | newsodaya-cms.greenisland-f5fc4a1f.eastasia.azurecontainerapps.io |
| CNAME | api            | newsodaya-api.greenisland-f5fc4a1f.eastasia.azurecontainerapps.io |
| TXT   | asuid          | Azure verification value below                                    |
| TXT   | asuid.www      | Azure verification value below                                    |
| TXT   | asuid.cms      | Azure verification value below                                    |
| TXT   | asuid.api      | Azure verification value below                                    |

All four TXT records use this public domain-verification value:

```text
086147E62E6C7AAA2E31B6C3538653B120A4EB475AFFD382A76DABA3FA1E79A2
```

The records were published with TTL 300. Public DNS showed no authoritative apex AAAA record and no CAA restriction during validation. Email/MX records were not modified by the deployment tools. Keep the validation records in place.

## Azure mapping

| Domain            | Container App | Validation          |
| ----------------- | ------------- | ------------------- |
| newsodaya.com     | newsodaya-web | HTTP, apex A record |
| www.newsodaya.com | newsodaya-web | CNAME               |
| cms.newsodaya.com | newsodaya-cms | CNAME               |
| api.newsodaya.com | newsodaya-api | CNAME               |

Azure-managed certificates provide HTTPS. [Azure managed certificate requirements](https://learn.microsoft.com/en-us/azure/container-apps/custom-domains-managed-certificates). Certificate issuance and binding must complete before considering a domain ready. Managed certificates do not require buying a Hostinger certificate or hosting plan.

The helper bind-domains.ps1 accepts an optional Apps parameter for independent app bindings. It temporarily sets minimum replicas to 1 during issuance and restores 0 in its cleanup block. Issuance may take several minutes. Only run it against the intended subscription; it is specific to this deployment.

## Application configuration

- Website canonical origin: https://newsodaya.com.
- www redirects permanently to the apex domain after the website release.
- API public/base URL: https://api.newsodaya.com/v1.
- CMS public origin and media origin: https://cms.newsodaya.com.
- Revalidation webhooks target the new website origin.
- API CORS allows the website, www, and CMS origins.
- Public build arguments in azure-pilot.yml use the custom domains; changes to those arguments require rebuilding images.
- Full app deployment helpers preserve existing certificate/domain bindings.

The custom domain does not change replica CPU/memory allocations, database configuration, or the approved database firewall. Daily warm-hour scheduling has not been enabled by this setup. Temporary issuance warm-up must be restored to the pilot's min 0/max 1 settings afterward.

## Verification

Check DNS, the four certificate states, SNI hostname bindings, HTTPS without bypassing certificate validation, www-to-apex redirection, API database readiness, admin login, image delivery, cache invalidation, and the workflow's custom-domain health checks. The existing verify-live.ps1 helper uses these custom origins.

Keep Azure-generated hostnames as infrastructure endpoints. Hostinger remains the registrar/DNS provider; no domain transfer or nameserver migration was required.

### Completed release

Verified on 11 November 2026: all four managed certificates succeeded and all four hostname bindings use SniEnabled. GitHub Actions run [42901164398](https://github.com/Harsh22428/Newsodaya/actions/runs/42901164398) successfully built, migrated, deployed, and checked release `e2b0eb0ba9d1eb50540911551a738965242d452e`.

Post-release checks passed for API database readiness, administrator authentication, private Blob upload/read/delete, website health, and ads.txt. HTTP redirects to HTTPS. The www redirect returns 308 and preserves paths and query strings. The sitemap uses newsodaya.com and contains no Azure-generated hostname. The admin login page returns HTTP 200. Existing administrator credentials remain unchanged.
