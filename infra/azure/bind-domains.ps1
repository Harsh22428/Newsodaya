param(
  [ValidateSet('newsodaya-api','newsodaya-cms','newsodaya-web')]
  [string[]]$Apps=@('newsodaya-api','newsodaya-cms','newsodaya-web')
)
$ErrorActionPreference = 'Stop'
$subscription = 'd7ab52b4-ea38-41ad-962a-15402f929095'
if ((az.cmd account show --query id -o tsv) -ne $subscription) { throw 'Wrong Azure subscription.' }
$bindings = @(
  @{ App='newsodaya-api'; Domains=@('api.newsodaya.com'); Validation='CNAME' },
  @{ App='newsodaya-cms'; Domains=@('cms.newsodaya.com'); Validation='CNAME' },
  @{ App='newsodaya-web'; Domains=@('newsodaya.com','www.newsodaya.com'); Validation='HTTP' }
)
foreach ($binding in ($bindings | Where-Object { $Apps -contains $_.App })) {
  try {
    az.cmd containerapp update -g rg-newsodaya-pilot -n $binding.App --min-replicas 1 --output none
    if ($LASTEXITCODE -ne 0) { throw 'Unable to temporarily warm the app.' }
    foreach ($hostname in $binding.Domains) {
      $existingNames = @(az.cmd containerapp hostname list -g rg-newsodaya-pilot -n $binding.App --query '[].name' -o tsv)
      if ($LASTEXITCODE -ne 0) { throw 'Unable to read existing hostnames.' }
      if ($existingNames -notcontains $hostname) {
        az.cmd containerapp hostname add -g rg-newsodaya-pilot -n $binding.App --hostname $hostname --output none
        if ($LASTEXITCODE -ne 0) { throw "Hostname validation failed: $hostname" }
      }
      $validation = if ($hostname -eq 'newsodaya.com') { 'HTTP' } else { 'CNAME' }
      az.cmd containerapp hostname bind -g rg-newsodaya-pilot -n $binding.App --hostname $hostname --environment newsodaya-pilot-env --validation-method $validation --output none
      if ($LASTEXITCODE -ne 0) { throw "Certificate binding failed: $hostname" }
      Write-Output "HTTPS configured: $hostname"
    }
  } finally {
    az.cmd containerapp update -g rg-newsodaya-pilot -n $binding.App --min-replicas 0 --output none
    if ($LASTEXITCODE -ne 0) { Write-Warning "Restore minimum replicas to zero manually for $($binding.App)." }
  }
}
