# Run locally as the Windows user who performed deployment. Do not run in CI.
$ErrorActionPreference = 'Stop'
$secretFile = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../.azure-deploy/runtime-secrets.clixml'))
$secrets = Import-Clixml -LiteralPath $secretFile
$credential = New-Object Management.Automation.PSCredential('admin@newsodaya.com', $secrets.adminPassword)
Write-Output 'Admin email: admin@newsodaya.com'
Write-Output ('Admin password: ' + $credential.GetNetworkCredential().Password)
