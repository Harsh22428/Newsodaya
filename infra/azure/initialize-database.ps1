$ErrorActionPreference = 'Stop'
$repoDirectory = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$secretDirectory = Join-Path $repoDirectory '.azure-deploy'
$runtimeFile = Join-Path $secretDirectory 'runtime-secrets.clixml'
function New-PilotSecret {
  $bytes = New-Object byte[] 36
  $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
  try { $generator.GetBytes($bytes) } finally { $generator.Dispose() }
  return ConvertTo-SecureString ('N9!' + [Convert]::ToBase64String($bytes)) -AsPlainText -Force
}
function Read-PilotSecret($value) {
  return (New-Object Management.Automation.PSCredential('secret', $value)).GetNetworkCredential().Password
}
if (-not (Test-Path -LiteralPath $runtimeFile)) {
  $values = @{}
  foreach ($key in @('cmsDatabase', 'apiDatabase', 'payload', 'jwtAccess', 'jwtRefresh', 'revalidate', 'adminPassword')) {
    $values[$key] = New-PilotSecret
  }
  $values | Export-Clixml -LiteralPath $runtimeFile
}
$secrets = Import-Clixml -LiteralPath $runtimeFile
$ownerPassword = Read-PilotSecret (Import-Clixml -LiteralPath (Join-Path $secretDirectory 'database-password.clixml'))
$databaseHost = 'newsodaya-pg-929095.postgres.database.azure.com'
$env:DATABASE_ADMIN_URL = 'postgres://newsodaya_owner:' + [uri]::EscapeDataString($ownerPassword) + '@' + $databaseHost + '/newsodaya?sslmode=verify-full'
$env:CMS_DATABASE_PASSWORD = Read-PilotSecret $secrets.cmsDatabase
$env:API_DATABASE_PASSWORD = Read-PilotSecret $secrets.apiDatabase
$env:DATABASE_URI = 'postgres://newsodaya_cms:' + [uri]::EscapeDataString($env:CMS_DATABASE_PASSWORD) + '@' + $databaseHost + '/newsodaya?sslmode=verify-full'
$env:DATABASE_URL = 'postgres://newsodaya_api:' + [uri]::EscapeDataString($env:API_DATABASE_PASSWORD) + '@' + $databaseHost + '/newsodaya?sslmode=verify-full'
$env:PAYLOAD_SECRET = Read-PilotSecret $secrets.payload
$env:PAYLOAD_PUSH = 'false'
$env:NODE_ENV = 'production'
$env:SEED_ADMIN_EMAIL = 'admin@newsodaya.com'
$env:SEED_ADMIN_PASSWORD = Read-PilotSecret $secrets.adminPassword
try {
  Set-Location -LiteralPath $repoDirectory
  node infra/azure/bootstrap-database.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Database bootstrap failed.' }
  pnpm.cmd --filter @newsodaya/cms db:migrate
  if ($LASTEXITCODE -ne 0) { throw 'CMS migration failed.' }
  pnpm.cmd --filter @newsodaya/api db:migrate
  if ($LASTEXITCODE -ne 0) { throw 'API migration failed.' }
  # Run grants through the same TLS-verified admin connection.
  node infra/azure/reconcile-grants.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Database grants failed.' }
  pnpm.cmd --filter @newsodaya/cms seed
  if ($LASTEXITCODE -ne 0) { throw 'Production seed failed.' }
} finally {
  foreach ($key in @('DATABASE_ADMIN_URL','CMS_DATABASE_PASSWORD','API_DATABASE_PASSWORD','DATABASE_URI','DATABASE_URL','PAYLOAD_SECRET','PAYLOAD_PUSH','NODE_ENV','SEED_ADMIN_EMAIL','SEED_ADMIN_PASSWORD')) {
    [Environment]::SetEnvironmentVariable($key, $null, 'Process')
  }
  $ownerPassword = $null
}
