$ErrorActionPreference = "Stop"

$agentDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$exePath = Join-Path $agentDir "lockbox-agent.exe"
$serviceName = "LockBoxAgent"

if (-not (Test-Path $exePath)) {
  throw "lockbox-agent.exe was not found in $agentDir. Build or copy the agent EXE first."
}

$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw "Run this script from an Administrator PowerShell window."
}

if (Get-Service -Name $serviceName -ErrorAction SilentlyContinue) {
  Stop-Service -Name $serviceName -ErrorAction SilentlyContinue
  sc.exe delete $serviceName | Out-Null
  Start-Sleep -Seconds 2
}

New-Service -Name $serviceName -BinaryPathName "`"$exePath`"" -DisplayName "LockBox Agent" -StartupType Automatic -Description "Visible LockBox endpoint policy agent for authorized managed Windows devices."
Start-Service -Name $serviceName
Write-Host "LockBox Agent service installed and started."
