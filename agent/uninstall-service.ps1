$ErrorActionPreference = "Stop"

$serviceName = "LockBoxAgent"
$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw "Run this script from an Administrator PowerShell window."
}

if (-not (Get-Service -Name $serviceName -ErrorAction SilentlyContinue)) {
  Write-Host "LockBox Agent service is not installed."
  exit 0
}

Stop-Service -Name $serviceName -ErrorAction SilentlyContinue
sc.exe delete $serviceName | Out-Null
Write-Host "LockBox Agent service removed."
