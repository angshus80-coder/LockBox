$ErrorActionPreference = "Stop"

$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$outRoot = Join-Path $root "dist"
$packageName = "LockBox-Client-Demo"
$packageDir = Join-Path $outRoot $packageName
$zipPath = Join-Path $outRoot "$packageName.zip"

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
& "C:\Program Files (x86)\Go\bin\go.exe" build -o lockbox-agent.exe ./cmd/lockbox-agent
Pop-Location

Write-Host "Copying LockBox files..."
Copy-Directory (Join-Path $root "server") (Join-Path $packageDir "server") @("data")
Copy-Directory (Join-Path $root "admin-app") (Join-Path $packageDir "admin-app") @()
Copy-Directory (Join-Path $root "agent") (Join-Path $packageDir "agent") @("events.jsonl", "config.json")
Copy-Directory (Join-Path $root "docs") (Join-Path $packageDir "docs") @()

New-Item -ItemType Directory -Force -Path (Join-Path $packageDir "server\data") | Out-Null
New-Item -ItemType File -Force -Path (Join-Path $packageDir "server\data\.gitkeep") | Out-Null
New-Item -ItemType File -Force -Path (Join-Path $packageDir "agent\events.jsonl") | Out-Null

Copy-Item -LiteralPath (Join-Path $PSScriptRoot "Start-LockBox-Demo.bat") -Destination (Join-Path $packageDir "Start-LockBox-Demo.bat") -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot "Start-Agent-Admin.bat") -Destination (Join-Path $packageDir "Start-Agent-Admin.bat") -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot "README_CLIENT_TEST.md") -Destination (Join-Path $packageDir "README_CLIENT_TEST.md") -Force

$nodeDir = "C:\Program Files\nodejs"
if (Test-Path $nodeDir) {
  Write-Host "Bundling Node.js runtime..."
  New-Item -ItemType Directory -Force -Path (Join-Path $packageDir "runtime") | Out-Null
  Copy-Directory $nodeDir (Join-Path $packageDir "runtime\nodejs") @()
} else {
  Write-Warning "Node.js was not found at C:\Program Files\nodejs. Client machine will need Node.js installed."
}

if (Test-Path $zipPath) {
  Remove-Item -LiteralPath $zipPath -Force
}

Write-Host "Creating zip package..."
Compress-Archive -LiteralPath (Join-Path $packageDir "*") -DestinationPath $zipPath -Force

Write-Host "Client demo package ready:"
Write-Host $zipPath
