$ErrorActionPreference = 'Stop'
$repoDirectory = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$secrets = Import-Clixml -LiteralPath (Join-Path $repoDirectory '.azure-deploy/runtime-secrets.clixml')
$credential = New-Object Management.Automation.PSCredential('admin@newsodaya.com', $secrets.adminPassword)
$env:SEED_ADMIN_PASSWORD=$credential.GetNetworkCredential().Password
$env:VERIFY_ICON_PATH=Join-Path $repoDirectory 'apps/web/public/icon-192.png'
try {
  node (Join-Path $PSScriptRoot 'verify-live.mjs')
  if ($LASTEXITCODE -ne 0) { throw 'Live verification failed.' }
} finally {
  $env:SEED_ADMIN_PASSWORD=$null
  $env:VERIFY_ICON_PATH=$null
}
