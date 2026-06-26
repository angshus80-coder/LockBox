param(
  [string]$ValidationReportPath = ".test-tools\paid-beta-admin-validation\paid-beta-admin-validation-results.json",
  [string]$SupportEmail = ${env:LOCKBOX_SUPPORT_EMAIL},
  [string]$SupportPhone = ${env:LOCKBOX_SUPPORT_PHONE},
  [string]$IssueTrackerPath = ${env:LOCKBOX_ISSUE_TRACKER_PATH},
  [switch]$AllowBlockedAdminChecks
)

$ErrorActionPreference = "Stop"

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$resolvedReport = Join-Path $root $ValidationReportPath
$results = [ordered]@{}

function Add-Result($Name, $Status, $Detail = "") {
  $script:results[$Name] = [ordered]@{
    status = $Status
    detail = $Detail
  }
}

function Test-Pass($Name, $Report) {
  $item = $Report.PSObject.Properties[$Name]
  if (-not $item) {
    Add-Result $Name "FAIL" "Missing from validation report."
    return
  }
  if ($item.Value.status -eq "PASS") {
    Add-Result $Name "PASS" $item.Value.detail
    return
  }
  if ($AllowBlockedAdminChecks -and $item.Value.status -eq "BLOCKED") {
    Add-Result $Name "BLOCKED" $item.Value.detail
    return
  }
  Add-Result $Name "FAIL" "Expected PASS, got $($item.Value.status): $($item.Value.detail)"
}

if (-not (Test-Path $resolvedReport)) {
  Add-Result "Validation report exists" "FAIL" "Run scripts\Invoke-PaidBetaAdminValidation.ps1 from Administrator PowerShell first."
} else {
  Add-Result "Validation report exists" "PASS" $resolvedReport
  $report = Get-Content -LiteralPath $resolvedReport -Raw | ConvertFrom-Json
  foreach ($check in @(
    "Server health",
    "Admin login",
    "Add device and config",
    "Policy update",
    "Agent stays running",
    "Device ONLINE",
    "USB BLOCK registry",
    "USB ALLOW registry",
    "Website block hosts section",
    "Website unblock hosts section",
    "Clipboard BLOCK",
    "Clipboard ALLOW",
    "Event USB_POLICY_APPLIED",
    "Event WEB_POLICY_APPLIED",
    "Event POLICY_APPLIED",
    "Wrong agent key rejected",
    "Disabled device rejected",
    "Windows service install"
  )) {
    Test-Pass $check $report
  }
}

if ($SupportEmail -and $SupportEmail -match "^[^@\s]+@[^@\s]+\.[^@\s]+$") {
  Add-Result "Support email" "PASS" $SupportEmail
} else {
  Add-Result "Support email" "FAIL" "Set LOCKBOX_SUPPORT_EMAIL or pass -SupportEmail before publishing."
}

if ($SupportPhone) {
  Add-Result "Support phone/contact" "PASS" $SupportPhone
} else {
  Add-Result "Support phone/contact" "FAIL" "Set LOCKBOX_SUPPORT_PHONE or pass -SupportPhone before publishing."
}

if ($IssueTrackerPath -and (Test-Path $IssueTrackerPath)) {
  Add-Result "Issue tracker" "PASS" $IssueTrackerPath
} else {
  Add-Result "Issue tracker" "FAIL" "Set LOCKBOX_ISSUE_TRACKER_PATH or pass -IssueTrackerPath to an existing customer issue tracker."
}

$hasFailures = $false
$results.GetEnumerator() | ForEach-Object {
  if ($_.Value.status -eq "FAIL") { $hasFailures = $true }
  Write-Host ("{0}: {1} - {2}" -f $_.Key, $_.Value.status, $_.Value.detail)
}

$outPath = Join-Path $root ".test-tools\publishing-readiness-results.json"
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $outPath) | Out-Null
($results | ConvertTo-Json -Depth 10) | Set-Content -LiteralPath $outPath -Encoding UTF8
Write-Host "Publishing readiness report written to $outPath"

if ($hasFailures) {
  throw "LockBox is not ready for public paid-beta publishing. Fix FAIL items and rerun this script."
}
