$ErrorActionPreference = 'Stop'
$targetSubscription = 'd7ab52b4-ea38-41ad-962a-15402f929095'
$currentSubscription = az.cmd account show --query id -o tsv
if ($LASTEXITCODE -ne 0 -or $currentSubscription -ne $targetSubscription) {
  throw 'Select the authorized Azure subscription before provisioning.'
}

$secretDirectory = Join-Path $PSScriptRoot '../../.azure-deploy'
New-Item -ItemType Directory -Path $secretDirectory -Force | Out-Null
$secretFile = Join-Path $secretDirectory 'database-password.clixml'
if (Test-Path -LiteralPath $secretFile) {
  $databasePassword = Import-Clixml -LiteralPath $secretFile
} else {
  $randomBytes = New-Object byte[] 36
  $randomGenerator = [Security.Cryptography.RandomNumberGenerator]::Create()
  try { $randomGenerator.GetBytes($randomBytes) } finally { $randomGenerator.Dispose() }
  $databasePassword = ConvertTo-SecureString ('N9!' + [Convert]::ToBase64String($randomBytes)) -AsPlainText -Force
  # Windows DPAPI encryption, readable by this Windows user only.
  $databasePassword | Export-Clixml -LiteralPath $secretFile
}

$databaseCredential = New-Object Management.Automation.PSCredential('newsodaya_owner', $databasePassword)
$plainPassword = $databaseCredential.GetNetworkCredential().Password
try {
  az.cmd postgres flexible-server create `
    --subscription $targetSubscription `
    --resource-group rg-newsodaya-pilot `
    --name newsodaya-pg-929095 `
    --location eastasia `
    --sku-name Standard_B1ms `
    --tier Burstable `
    --version 16 `
    --storage-size 32 `
    --storage-auto-grow Disabled `
    --backup-retention 7 `
    --zonal-resiliency Disabled `
    --admin-user newsodaya_owner `
    --admin-password $plainPassword `
    --public-access None `
    --yes `
    --query '{name:name,state:state,sku:sku.name,storageGiB:storage.storageSizeGb,host:fullyQualifiedDomainName}' `
    --output json
  if ($LASTEXITCODE -ne 0) { throw 'Database provisioning failed. No larger SKU was substituted.' }
} finally {
  $plainPassword = $null
  $databaseCredential = $null
}
