$ErrorActionPreference = 'Stop'
if ((az.cmd account show --query id -o tsv) -ne 'd7ab52b4-ea38-41ad-962a-15402f929095') {
  throw 'Wrong Azure subscription.'
}
az.cmd containerapp update -g rg-newsodaya-pilot -n newsodaya-api --set-env-vars `
  'CORS_ORIGINS=https://newsodaya.com,https://www.newsodaya.com,https://cms.newsodaya.com' `
  'PAYLOAD_URL=https://cms.newsodaya.com' --output none
if ($LASTEXITCODE -ne 0) { throw 'API origin update failed.' }
az.cmd containerapp update -g rg-newsodaya-pilot -n newsodaya-cms --set-env-vars `
  'PAYLOAD_PUBLIC_SERVER_URL=https://cms.newsodaya.com' `
  'NEXT_PUBLIC_SITE_URL=https://newsodaya.com' --output none
if ($LASTEXITCODE -ne 0) { throw 'CMS origin update failed.' }
az.cmd containerapp update -g rg-newsodaya-pilot -n newsodaya-web --set-env-vars `
  'NEXT_PUBLIC_SITE_URL=https://newsodaya.com' `
  'NEXT_PUBLIC_API_URL=https://api.newsodaya.com/v1' `
  'API_INTERNAL_URL=https://api.newsodaya.com/v1' `
  'MEDIA_ORIGIN=https://cms.newsodaya.com' --output none
if ($LASTEXITCODE -ne 0) { throw 'Website origin update failed.' }
Write-Output 'Runtime origins updated. Rebuild website images for public build-time values.'
