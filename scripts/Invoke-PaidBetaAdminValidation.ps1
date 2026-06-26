param(
  [string]$ServerUrl = "http://127.0.0.1:3000",
  [string]$AdminEmail = "admin@lockbox.local",
  [string]$AdminPassword = "admin123",
  [string]$AgentExePath = "",
  [switch]$InstallService,
  [switch]$SkipService,
  [switch]$SkipUsb,
  [switch]$SkipHosts,
  [switch]$SkipClipboard,
  [switch]$SkipFileMonitor,
  [switch]$CleanupOnly
)

$ErrorActionPreference = "Stop"

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$agentRoot = Join-Path $root "agent"
if (-not $AgentExePath) {
  $AgentExePath = Join-Path $agentRoot "lockbox-agent.exe"
}

$reportDir = Join-Path $root ".test-tools\paid-beta-admin-validation"
$reportPath = Join-Path $reportDir "paid-beta-admin-validation-results.json"
$monitorPath = Join-Path $reportDir "monitor"
$agentRunDir = Join-Path $reportDir "agent"
$hostsPath = "C:\Windows\System32\drivers\etc\hosts"
$testDomain = "lockbox-paid-beta-test.local"
$serviceName = "LockBoxAgent"
$results = [ordered]@{}

function Add-Result($Name, $Status, $Detail = "") {
  $script:results[$Name] = [ordered]@{
    status = $Status
    detail = $Detail
  }
}

function Require-Admin {
  $principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
  if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw "Run this script from an Administrator PowerShell window."
  }
}

function Invoke-Api($Method, $Path, $Body = $null, $Headers = @{}) {
  $params = @{
    Method = $Method
    Uri = "$ServerUrl$Path"
    Headers = $Headers
    TimeoutSec = 20
  }
  if ($null -ne $Body) {
    $params.ContentType = "application/json"
    $params.Body = ($Body | ConvertTo-Json -Depth 20)
  }
  Invoke-RestMethod @params
}

function Wait-Until($Name, [scriptblock]$Check, [int]$Seconds = 30) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  do {
    if (& $Check) {
      return $true
    }
    Start-Sleep -Seconds 1
  } while ((Get-Date) -lt $deadline)
  Add-Result $Name "FAIL" "Timed out after $Seconds seconds."
  return $false
}

function Remove-LockBoxHostsSection {
  if (-not (Test-Path $hostsPath)) { return }
  $content = Get-Content -LiteralPath $hostsPath -Raw
  $next = [regex]::Replace($content, "(?s)\r?\n?# LOCKBOX_START.*?# LOCKBOX_END\r?\n?", "`r`n")
  Set-Content -LiteralPath $hostsPath -Value $next -Encoding ASCII
  ipconfig /flushdns | Out-Null
}

Require-Admin
New-Item -ItemType Directory -Force -Path $reportDir, $monitorPath, $agentRunDir | Out-Null

try {
  if ($CleanupOnly) {
    Remove-LockBoxHostsSection
    Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR" -Name Start -Value 3
    if (Get-Service -Name $serviceName -ErrorAction SilentlyContinue) {
      Stop-Service -Name $serviceName -ErrorAction SilentlyContinue
      sc.exe delete $serviceName | Out-Null
    }
    Add-Result "Cleanup only" "PASS" "USB allowed, LockBox hosts section removed, service removed if present."
    return
  }

  $health = Invoke-RestMethod -Uri "$ServerUrl/health" -TimeoutSec 20
  if ($health.ok -eq $true) {
    Add-Result "Server health" "PASS" "Server responded at $ServerUrl."
  } else {
    Add-Result "Server health" "FAIL" "Unexpected health response."
  }

  $login = Invoke-Api "POST" "/api/auth/login" @{ email = $AdminEmail; password = $AdminPassword }
  $token = $login.token
  if (-not $token) { throw "Login did not return a token." }
  $adminHeaders = @{ Authorization = "Bearer $token" }
  Add-Result "Admin login" "PASS" "JWT received."

  $device = Invoke-Api "POST" "/api/devices" @{ name = "Paid Beta Admin Validation PC" } $adminHeaders
  $deviceId = $device.device.id
  $agentKey = $device.agentConfig.agentKey
  if (-not $deviceId -or -not $agentKey) { throw "Device creation did not return device ID and agent key." }
  Add-Result "Add device and config" "PASS" "Device $deviceId created."

  Copy-Item -LiteralPath $AgentExePath -Destination (Join-Path $agentRunDir "lockbox-agent.exe") -Force
  $config = @{
    deviceId = $deviceId
    agentKey = $agentKey
    apiBaseUrl = $ServerUrl
    pollIntervalSeconds = 2
    agentVersion = "paid-beta-admin-validation"
  } | ConvertTo-Json -Depth 10
  [System.IO.File]::WriteAllText((Join-Path $agentRunDir "config.json"), $config, [System.Text.Encoding]::ASCII)

  $policy = @{
    usbMode = "BLOCK"
    clipboardMode = "BLOCK"
    blockedWebsites = @($testDomain)
    allowedWebsites = @()
    fileMonitoringEnabled = $true
    monitorPaths = @($monitorPath)
  }
  Invoke-Api "PUT" "/api/devices/$deviceId/policy" $policy $adminHeaders | Out-Null
  Add-Result "Policy update" "PASS" "BLOCK policy saved."

  $agentProc = Start-Process (Join-Path $agentRunDir "lockbox-agent.exe") -WorkingDirectory $agentRunDir -PassThru -WindowStyle Hidden
  Start-Sleep -Seconds 10
  if ($agentProc.HasExited) {
    Add-Result "Agent stays running" "FAIL" "Agent exited with code $($agentProc.ExitCode)."
  } else {
    Add-Result "Agent stays running" "PASS" "Agent process is active."
  }

  $deviceOnline = Wait-Until "Device ONLINE" {
    $detail = Invoke-Api "GET" "/api/devices/$deviceId" $null $adminHeaders
    $detail.device.status -eq "ONLINE"
  } 30
  if ($deviceOnline) { Add-Result "Device ONLINE" "PASS" "Device became ONLINE." }

  if (-not $SkipUsb) {
    $usbStart = (Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR" -Name Start).Start
    if ($usbStart -eq 4) { Add-Result "USB BLOCK registry" "PASS" "USBSTOR Start = 4." } else { Add-Result "USB BLOCK registry" "FAIL" "Expected 4, got $usbStart." }
  }

  if (-not $SkipHosts) {
    $hosts = Get-Content -LiteralPath $hostsPath -Raw
    if ($hosts -match "# LOCKBOX_START" -and $hosts -match "# LOCKBOX_END" -and $hosts -match [regex]::Escape($testDomain)) {
      Add-Result "Website block hosts section" "PASS" "LockBox hosts section contains $testDomain."
    } else {
      Add-Result "Website block hosts section" "FAIL" "LockBox hosts section/domain missing."
    }
  }

  if (-not $SkipClipboard) {
    Set-Clipboard -Value "LOCKBOX_ADMIN_VALIDATION_CLIPBOARD"
    Start-Sleep -Seconds 2
    $clip = Get-Clipboard -Raw -ErrorAction SilentlyContinue
    if ([string]::IsNullOrEmpty($clip)) { Add-Result "Clipboard BLOCK" "PASS" "Clipboard cleared." } else { Add-Result "Clipboard BLOCK" "FAIL" "Clipboard still contained data." }
  }

  if (-not $SkipFileMonitor) {
    $fileA = Join-Path $monitorPath "alpha.txt"
    $fileB = Join-Path $monitorPath "beta.txt"
    Set-Content -LiteralPath $fileA -Value "create"
    Start-Sleep -Milliseconds 800
    Add-Content -LiteralPath $fileA -Value "modify"
    Start-Sleep -Milliseconds 800
    Rename-Item -LiteralPath $fileA -NewName "beta.txt"
    Start-Sleep -Milliseconds 800
    Remove-Item -LiteralPath $fileB -Force
    Start-Sleep -Seconds 5
  }

  $safePolicy = @{
    usbMode = "ALLOW"
    clipboardMode = "ALLOW"
    blockedWebsites = @()
    allowedWebsites = @()
    fileMonitoringEnabled = $false
    monitorPaths = @()
  }
  Invoke-Api "PUT" "/api/devices/$deviceId/policy" $safePolicy $adminHeaders | Out-Null
  Start-Sleep -Seconds 8

  if (-not $SkipUsb) {
    $usbStart = (Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR" -Name Start).Start
    if ($usbStart -eq 3) { Add-Result "USB ALLOW registry" "PASS" "USBSTOR Start = 3." } else { Add-Result "USB ALLOW registry" "FAIL" "Expected 3, got $usbStart." }
  }

  if (-not $SkipHosts) {
    $hosts = Get-Content -LiteralPath $hostsPath -Raw
    if ($hosts -notmatch [regex]::Escape($testDomain)) {
      Add-Result "Website unblock hosts section" "PASS" "Test domain removed from hosts."
    } else {
      Add-Result "Website unblock hosts section" "FAIL" "Test domain still present in hosts."
    }
  }

  if (-not $SkipClipboard) {
    Set-Clipboard -Value "LOCKBOX_ADMIN_VALIDATION_ALLOW"
    Start-Sleep -Seconds 2
    $clip = Get-Clipboard -Raw -ErrorAction SilentlyContinue
    if ($clip -match "LOCKBOX_ADMIN_VALIDATION_ALLOW") { Add-Result "Clipboard ALLOW" "PASS" "Clipboard remained usable." } else { Add-Result "Clipboard ALLOW" "FAIL" "Clipboard was still cleared." }
  }

  $events = Invoke-Api "GET" "/api/events?limit=500" $null $adminHeaders
  $types = @($events.events | ForEach-Object { $_.event_type })
  foreach ($eventType in @(
    "USB_POLICY_APPLIED",
    "WEB_POLICY_APPLIED",
    "CLIPBOARD_BLOCK_ENABLED",
    "CLIPBOARD_BLOCK_DISABLED",
    "FILE_CREATED",
    "FILE_MODIFIED",
    "FILE_RENAMED",
    "FILE_DELETED",
    "POLICY_APPLIED"
  )) {
    if ($types -contains $eventType) {
      Add-Result "Event $eventType" "PASS" "Observed."
    } else {
      Add-Result "Event $eventType" "FAIL" "Not observed."
    }
  }

  $badHeaders = @{ "X-Device-Id" = $deviceId; "X-Agent-Key" = "wrong-key" }
  try {
    Invoke-Api "GET" "/api/agent/policy" $null $badHeaders | Out-Null
    Add-Result "Wrong agent key rejected" "FAIL" "Wrong key was accepted."
  } catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401) { Add-Result "Wrong agent key rejected" "PASS" "Returned 401." } else { Add-Result "Wrong agent key rejected" "FAIL" $_.Exception.Message }
  }

  Invoke-Api "POST" "/api/devices/$deviceId/disable" @{} $adminHeaders | Out-Null
  $goodHeaders = @{ "X-Device-Id" = $deviceId; "X-Agent-Key" = $agentKey }
  try {
    Invoke-Api "GET" "/api/agent/policy" $null $goodHeaders | Out-Null
    Add-Result "Disabled device rejected" "FAIL" "Disabled device was accepted."
  } catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 403) { Add-Result "Disabled device rejected" "PASS" "Returned 403." } else { Add-Result "Disabled device rejected" "FAIL" $_.Exception.Message }
  }
  Invoke-Api "POST" "/api/devices/$deviceId/enable" @{} $adminHeaders | Out-Null

  if ($InstallService -and -not $SkipService) {
    Copy-Item -LiteralPath (Join-Path $agentRoot "install-service.ps1") -Destination $agentRunDir -Force
    Copy-Item -LiteralPath (Join-Path $agentRoot "uninstall-service.ps1") -Destination $agentRunDir -Force
    & (Join-Path $agentRunDir "install-service.ps1")
    $service = Get-Service -Name $serviceName -ErrorAction Stop
    if ($service.StartType -eq "Automatic" -and $service.Status -eq "Running") {
      Add-Result "Windows service install" "PASS" "Service is Automatic and Running. Reboot is still required for autostart proof."
    } else {
      Add-Result "Windows service install" "FAIL" "Service status: $($service.Status), start type: $($service.StartType)."
    }
  }
} finally {
  if ($agentProc -and -not $agentProc.HasExited) {
    Stop-Process -Id $agentProc.Id -Force -ErrorAction SilentlyContinue
  }
  Remove-LockBoxHostsSection
  Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR" -Name Start -Value 3
  ($results | ConvertTo-Json -Depth 10) | Set-Content -LiteralPath $reportPath -Encoding UTF8
  Write-Host "Validation report written to $reportPath"
  $results.GetEnumerator() | ForEach-Object {
    Write-Host ("{0}: {1} - {2}" -f $_.Key, $_.Value.status, $_.Value.detail)
  }
}
