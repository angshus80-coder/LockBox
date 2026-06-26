param(
  [switch]$UseGoRun
)

$ErrorActionPreference = "Stop"
$agentDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$exePath = Join-Path $agentDir "lockbox-agent.exe"
$testExePath = Join-Path $agentDir "lockbox-agent-test.exe"

if ($UseGoRun) {
  $command = "Set-Location -LiteralPath '$agentDir'; go run ./cmd/lockbox-agent"
} elseif (Test-Path $exePath) {
  $command = "Set-Location -LiteralPath '$agentDir'; .\lockbox-agent.exe"
} elseif (Test-Path $testExePath) {
  $command = "Set-Location -LiteralPath '$agentDir'; .\lockbox-agent-test.exe"
} else {
  $command = "Set-Location -LiteralPath '$agentDir'; go run ./cmd/lockbox-agent"
}

Write-Host "LockBox Agent will open in an Administrator PowerShell window."
Write-Host "Approve the Windows UAC prompt to allow USB and website-blocking controls."
Start-Process powershell.exe -Verb RunAs -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $command
