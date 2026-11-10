param(
  [Parameter(Mandatory = $true)][string]$ImageTag,
  [ValidateSet('initialize','migrate','verify','geo','demo')][string]$Mode='migrate'
)
$ErrorActionPreference = 'Stop'
$subscription = 'd7ab52b4-ea38-41ad-962a-15402f929095'
if ((az.cmd account show --query id -o tsv) -ne $subscription) { throw 'Wrong Azure subscription.' }
if ($ImageTag -notmatch '^[a-f0-9]{40}$') { throw 'Use a verified image commit SHA.' }
$secretDirectory = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../.azure-deploy'))
$secrets = Import-Clixml -LiteralPath (Join-Path $secretDirectory 'runtime-secrets.clixml')
function Read-Secret($value) {
  return (New-Object Management.Automation.PSCredential('secret', $value)).GetNetworkCredential().Password
}
$resourceRoot = "/subscriptions/$subscription/resourceGroups/rg-newsodaya-pilot"
$pullIdentity = "$resourceRoot/providers/Microsoft.ManagedIdentity/userAssignedIdentities/newsodaya-runtime-pull"
$hostName = 'newsodaya-pg-929095.postgres.database.azure.com'
$cmsPassword = Read-Secret $secrets.cmsDatabase
$apiPassword = Read-Secret $secrets.apiDatabase
$privateValues = @{
  DATABASE_URI=('postgres://newsodaya_cms:' + [uri]::EscapeDataString($cmsPassword) + '@' + $hostName + '/newsodaya?sslmode=verify-full')
  DATABASE_URL=('postgres://newsodaya_api:' + [uri]::EscapeDataString($apiPassword) + '@' + $hostName + '/newsodaya?sslmode=verify-full')
  PAYLOAD_SECRET=(Read-Secret $secrets.payload)
}
$command = @('node','infra/azure/migrate.mjs')
if ($Mode -eq 'geo') {
  $privateValues.Remove('DATABASE_URL')
  $command=@('node','apps/cms/node_modules/tsx/dist/cli.mjs','apps/cms/src/seed/geo.ts')
}
if ($Mode -eq 'verify') {
  $privateValues = @{ SEED_ADMIN_PASSWORD=(Read-Secret $secrets.adminPassword) }
  $command=@('node','--input-type=module','-e',(Get-Content -LiteralPath (Join-Path $PSScriptRoot 'verify-live.mjs') -Raw))
}
if ($Mode -eq 'initialize') {
  $ownerPassword = Read-Secret (Import-Clixml -LiteralPath (Join-Path $secretDirectory 'database-password.clixml'))
  $privateValues.DATABASE_ADMIN_URL='postgres://newsodaya_owner:' + [uri]::EscapeDataString($ownerPassword) + '@' + $hostName + '/newsodaya?sslmode=verify-full'
  $privateValues.CMS_DATABASE_PASSWORD=$cmsPassword
  $privateValues.API_DATABASE_PASSWORD=$apiPassword
  $privateValues.SEED_ADMIN_PASSWORD=Read-Secret $secrets.adminPassword
  $command=@('sh','-c','node infra/azure/bootstrap-database.mjs && pnpm --filter @newsodaya/cms db:migrate && pnpm --filter @newsodaya/api db:migrate && node infra/azure/reconcile-grants.mjs && pnpm --filter @newsodaya/cms seed')
}
$jobEnvironment=@(@{name='NODE_ENV';value='production'}, @{name='PAYLOAD_PUSH';value='false'}, @{name='SEED_ADMIN_EMAIL';value='admin@newsodaya.com'})
if ($Mode -eq 'demo') {
  $privateValues.Remove('DATABASE_URL')
  $storageConnection = az.cmd storage account show-connection-string -g rg-newsodaya-pilot -n newsodayamedia929095 --query connectionString -o tsv
  if ($LASTEXITCODE -ne 0) { throw 'Unable to read durable media storage configuration.' }
  $privateValues.AZURE_STORAGE_CONNECTION_STRING=$storageConnection
  $privateValues.REVALIDATE_SECRET=Read-Secret $secrets.revalidate
  $command=@('node','apps/cms/node_modules/tsx/dist/cli.mjs','apps/cms/src/seed/demo.ts')
  $jobEnvironment += @(
    @{name='AZURE_STORAGE_CONTAINER';value='media'},
    @{name='AZURE_STORAGE_BASE_URL';value='https://newsodayamedia929095.blob.core.windows.net'},
    @{name='PAYLOAD_PUBLIC_SERVER_URL';value='https://newsodaya-cms.greenisland-f5fc4a1f.eastasia.azurecontainerapps.io'},
    @{name='NEXT_PUBLIC_SITE_URL';value='https://newsodaya-web.greenisland-f5fc4a1f.eastasia.azurecontainerapps.io'}
  )
}
$jobSecrets=@($privateValues.GetEnumerator() | ForEach-Object {
  $secretName=$_.Key.ToLower().Replace('_','-')
  $jobEnvironment += @{name=$_.Key;secretRef=$secretName}
  @{name=$secretName;value=$_.Value}
})
$jobName="newsodaya-$Mode"
$spec=@{
  location='eastasia'
  identity=@{type='UserAssigned';userAssignedIdentities=@{$pullIdentity=@{}}}
  properties=@{
    environmentId="$resourceRoot/providers/Microsoft.App/managedEnvironments/newsodaya-pilot-env"
    configuration=@{
      triggerType='Manual'; replicaTimeout=1200; replicaRetryLimit=0
      manualTriggerConfig=@{replicaCompletionCount=1;parallelism=1}
      secrets=$jobSecrets
      registries=@(@{server='newsodaya929095.azurecr.io';identity=$pullIdentity})
    }
    template=@{containers=@(@{
      name='migrate';image="newsodaya929095.azurecr.io/newsodaya-migrations:$ImageTag"
      command=$command;env=$jobEnvironment;resources=@{cpu=0.5;memory='1Gi'}
    })}
  }
}
$specPath=Join-Path $secretDirectory "$Mode-request.json"
try {
  $spec | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $specPath -Encoding UTF8
  az.cmd rest --method put --url "https://management.azure.com$resourceRoot/providers/Microsoft.App/jobs/${jobName}?api-version=2025-01-01" --body "@$specPath" --query '{name:name,state:properties.provisioningState}' -o json
  if ($LASTEXITCODE -ne 0) { throw 'Job creation failed.' }
} finally {
  Remove-Item -LiteralPath $specPath -ErrorAction SilentlyContinue
}
