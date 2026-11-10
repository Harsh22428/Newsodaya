param([Parameter(Mandatory = $true)][string]$ImageTag)
$ErrorActionPreference = 'Stop'
$subscription = 'd7ab52b4-ea38-41ad-962a-15402f929095'
if ((az.cmd account show --query id -o tsv) -ne $subscription) { throw 'Wrong Azure subscription.' }
if ($ImageTag -notmatch '^[a-f0-9]{40}$') { throw 'Use the verified image commit SHA.' }
$secretDirectory = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../.azure-deploy'))
$secrets = Import-Clixml -LiteralPath (Join-Path $secretDirectory 'runtime-secrets.clixml')
function Read-Secret($value) {
  return (New-Object Management.Automation.PSCredential('secret', $value)).GetNetworkCredential().Password
}
$resourceRoot = "/subscriptions/$subscription/resourceGroups/rg-newsodaya-pilot"
$environmentId = "$resourceRoot/providers/Microsoft.App/managedEnvironments/newsodaya-pilot-env"
$pullIdentity = "$resourceRoot/providers/Microsoft.ManagedIdentity/userAssignedIdentities/newsodaya-runtime-pull"
$domain = 'greenisland-f5fc4a1f.eastasia.azurecontainerapps.io'
$site = 'https://newsodaya.com'
$cms = 'https://cms.newsodaya.com'
$api = 'https://api.newsodaya.com/v1'
$databaseHost = 'newsodaya-pg-929095.postgres.database.azure.com'
$blobConnection = az.cmd storage account show-connection-string -g rg-newsodaya-pilot -n newsodayamedia929095 --query connectionString -o tsv
if ($LASTEXITCODE -ne 0) { throw 'Unable to read storage connection.' }
$cmsDb = 'postgres://newsodaya_cms:' + [uri]::EscapeDataString((Read-Secret $secrets.cmsDatabase)) + '@' + $databaseHost + '/newsodaya?sslmode=verify-full'
$apiDb = 'postgres://newsodaya_api:' + [uri]::EscapeDataString((Read-Secret $secrets.apiDatabase)) + '@' + $databaseHost + '/newsodaya?sslmode=verify-full'

foreach ($service in @('api', 'cms', 'web')) {
  $privateValues = @{}
  $publicValues = @{ NODE_ENV = 'production' }
  $cpu = 0.25; $memory = '0.5Gi'
  switch ($service) {
    'api' {
      $port = 8080; $healthPath = '/v1/health'; $readinessPath = '/v1/health/ready'
      $privateValues = @{ DATABASE_URL=$apiDb; JWT_ACCESS_SECRET=(Read-Secret $secrets.jwtAccess); JWT_REFRESH_SECRET=(Read-Secret $secrets.jwtRefresh) }
      $publicValues.PORT='8080'; $publicValues.CORS_ORIGINS="$site,https://www.newsodaya.com,$cms"; $publicValues.PAYLOAD_URL=$cms
    }
    'cms' {
      $port = 3001; $healthPath = '/health'; $readinessPath = '/health'; $cpu = 0.5; $memory = '1Gi'
      $privateValues = @{ DATABASE_URI=$cmsDb; PAYLOAD_SECRET=(Read-Secret $secrets.payload); REVALIDATE_SECRET=(Read-Secret $secrets.revalidate); AZURE_STORAGE_CONNECTION_STRING=$blobConnection }
      $publicValues.PORT='3001'; $publicValues.PAYLOAD_PUSH='false'; $publicValues.PAYLOAD_PUBLIC_SERVER_URL=$cms; $publicValues.NEXT_PUBLIC_SITE_URL=$site
      $publicValues.AZURE_STORAGE_CONTAINER='media'; $publicValues.AZURE_STORAGE_BASE_URL='https://newsodayamedia929095.blob.core.windows.net'
    }
    'web' {
      $port = 3000; $healthPath = '/api/health'; $readinessPath = '/api/health'
      $privateValues = @{ REVALIDATE_SECRET=(Read-Secret $secrets.revalidate) }
      $publicValues.PORT='3000'; $publicValues.NEXT_PUBLIC_SITE_URL=$site; $publicValues.NEXT_PUBLIC_API_URL=$api; $publicValues.API_INTERNAL_URL=$api; $publicValues.MEDIA_ORIGIN=$cms
    }
  }
  $environmentValues = @($publicValues.GetEnumerator() | ForEach-Object { @{ name=$_.Key; value=$_.Value } })
  $secretValues = @($privateValues.GetEnumerator() | ForEach-Object {
    $name = $_.Key.ToLower().Replace('_','-')
    $environmentValues += @{ name=$_.Key; secretRef=$name }
    @{ name=$name; value=$_.Value }
  })
  $spec = @{
    location='eastasia'
    identity=@{ type='UserAssigned'; userAssignedIdentities=@{ $pullIdentity=@{} } }
    properties=@{
      managedEnvironmentId=$environmentId
      configuration=@{
        activeRevisionsMode='Single'
        secrets=$secretValues
        registries=@(@{ server='newsodaya929095.azurecr.io'; identity=$pullIdentity })
        ingress=@{ external=$true; targetPort=$port; transport='auto'; allowInsecure=$false }
      }
      template=@{
        containers=@(@{
          name=$service; image="newsodaya929095.azurecr.io/newsodaya-${service}:$ImageTag"
          env=$environmentValues
          resources=@{ cpu=$cpu; memory=$memory }
          probes=@(
            @{ type='Startup'; httpGet=@{ path=$healthPath; port=$port; scheme='HTTP' }; periodSeconds=10; timeoutSeconds=5; failureThreshold=30 },
            @{ type='Liveness'; httpGet=@{ path=$healthPath; port=$port; scheme='HTTP' }; periodSeconds=30; timeoutSeconds=5; failureThreshold=3 },
            @{ type='Readiness'; httpGet=@{ path=$readinessPath; port=$port; scheme='HTTP' }; periodSeconds=10; timeoutSeconds=5; failureThreshold=3 }
          )
        })
        scale=@{ minReplicas=0; maxReplicas=1; rules=@(@{ name='http'; http=@{ metadata=@{ concurrentRequests='10' } } }) }
      }
    }
  }
  # Preserve managed-certificate hostname bindings on a full redeployment.
  $existingApp = az.cmd containerapp show -g rg-newsodaya-pilot -n "newsodaya-$service" -o json | ConvertFrom-Json
  if ($LASTEXITCODE -ne 0) { throw 'Unable to read existing app domain bindings.' }
  if ($existingApp.properties.configuration.ingress.customDomains) {
    $spec.properties.configuration.ingress.customDomains = $existingApp.properties.configuration.ingress.customDomains
  }
  $specPath = Join-Path $secretDirectory "${service}-request.json"
  try {
    $spec | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $specPath -Encoding UTF8
    az.cmd rest --method put --url "https://management.azure.com$resourceRoot/providers/Microsoft.App/containerApps/newsodaya-${service}?api-version=2025-01-01" --body "@$specPath" --query '{name:name,state:properties.provisioningState,host:properties.configuration.ingress.fqdn}' -o json
    if ($LASTEXITCODE -ne 0) { throw "Deployment failed: $service" }
  } finally {
    # Explicit, non-recursive removal of this generated secret request file.
    Remove-Item -LiteralPath $specPath -ErrorAction SilentlyContinue
  }
}
$blobConnection = $null
