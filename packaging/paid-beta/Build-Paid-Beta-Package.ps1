$ErrorActionPreference = "Stop"

$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$outRoot = Join-Path $root "dist"
$packageName = "LockBox-Paid-Beta"
$packageDir = Join-Path $outRoot $packageName
$zipPath = Join-Path $outRoot "$packageName.zip"
$readinessReport = Join-Path $root ".test-tools\publishing-readiness-results.json"

function Copy-Directory($from, $to, [string[]]$excludeNames = @()) {
  if (Test-Path $to) {
    Remove-Item -LiteralPath $to -Recurse -Force
  }
  New-Item -ItemType Directory -Force -Path $to | Out-Null
  Get-ChildItem -LiteralPath $from -Force | ForEach-Object {
    if ($excludeNames -contains $_.Name) { return }
    $target = Join-Path $to $_.Name
    if ($_.PSIsContainer) {
      Copy-Directory $_.FullName $target $excludeNames
    } else {
      Copy-Item -LiteralPath $_.FullName -Destination $target -Force
    }
  }
}

New-Item -ItemType Directory -Force -Path $outRoot | Out-Null
if (Test-Path $packageDir) {
  Remove-Item -LiteralPath $packageDir -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $packageDir | Out-Null

Write-Host "Building Go agent..."
Push-Location (Join-Path $root "agent")
go build -o lockbox-agent.exe ./cmd/lockbox-agent
Pop-Location

Write-Host "Copying paid beta files..."
Copy-Directory (Join-Path $root "server") (Join-Path $packageDir "server") @("data", "node_modules")
Copy-Directory (Join-Path $root "admin-app") (Join-Path $packageDir "admin-app") @("node_modules")
Copy-Directory (Join-Path $root "agent") (Join-Path $packageDir "agent") @("events.jsonl", "config.json", "last-policy-version.txt")
Copy-Directory (Join-Path $root "docs") (Join-Path $packageDir "docs") @()
Copy-Directory (Join-Path $root "scripts") (Join-Path $packageDir "scripts") @()

New-Item -ItemType Directory -Force -Path (Join-Path $packageDir "server\data") | Out-Null
New-Item -ItemType File -Force -Path (Join-Path $packageDir "server\data\.gitkeep") | Out-Null
New-Item -ItemType File -Force -Path (Join-Path $packageDir "agent\events.jsonl") | Out-Null

Copy-Item -LiteralPath (Join-Path $root "README.md") -Destination (Join-Path $packageDir "README.md") -Force
if (Test-Path $readinessReport) {
  $readiness = Get-Content -LiteralPath $readinessReport -Raw | ConvertFrom-Json
  $failedReadiness = @($readiness.PSObject.Properties | Where-Object { $_.Value.status -eq "FAIL" })
  if ($failedReadiness.Count -eq 0) {
    Copy-Item -LiteralPath $readinessReport -Destination (Join-Path $packageDir "PUBLISHING-READINESS-RESULTS.json") -Force
  } else {
    Write-Warning "Publishing readiness has FAIL items; PUBLISHING-READINESS-RESULTS.json will not be included."
  }
}

$releaseReadme = @"
LockBox Paid Beta Package

Before giving this to a paid customer:

1. Deploy the server on HTTPS.
2. Set server/.env with:
   - NODE_ENV=production
   - JWT_SECRET=<strong random secret>
   - APP_BASE_URL=<https://your-domain>
   - SEED_ADMIN_EMAIL=<real admin email>
   - SEED_ADMIN_PASSWORD=<strong temporary password>
3. Run npm install, npm run migrate, and npm run seed inside server/.
4. Run admin-app with npm install and npm run start, or package it with your preferred Electron packager.
5. Run scripts/Invoke-PaidBetaAdminValidation.ps1 from Administrator PowerShell on a Windows test device.
6. Reboot the device and run scripts/Confirm-LockBoxRebootAutostart.ps1 to prove service autostart.
7. Run scripts/Test-PublishingReadiness.ps1 and confirm every item is PASS.
8. Do not charge until the package includes PUBLISHING-READINESS-RESULTS.json with no FAIL items.

Manual support is required for paid beta customers.
"@

Set-Content -LiteralPath (Join-Path $packageDir "README-PAID-BETA.txt") -Value $releaseReadme -Encoding ASCII

if (Test-Path $zipPath) {
  Remove-Item -LiteralPath $zipPath -Force
}

Write-Host "Creating zip package..."
Compress-Archive -Path $packageDir -DestinationPath $zipPath -Force

Write-Host "Paid beta package ready:"
Write-Host $zipPath
