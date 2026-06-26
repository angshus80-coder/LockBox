param(
  [string]$ServerUrl,
  [string]$AdminEmail,
  [string]$AdminPassword,
  [string]$DeviceId = "",
  [string]$ServiceName = "LockBoxAgent"
)

$ErrorActionPreference = "Stop"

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

if (-not $ServerUrl -or -not $AdminEmail -or -not $AdminPassword) {
  throw "ServerUrl, AdminEmail, and AdminPassword are required."
}

$service = Get-Service -Name $ServiceName -ErrorAction Stop
if ($service.Status -ne "Running") {
  throw "$ServiceName is not running after reboot. Current status: $($service.Status)."
}

$login = Invoke-Api "POST" "/api/auth/login" @{ email = $AdminEmail; password = $AdminPassword }
if (-not $login.token) {
  throw "Login did not return a token."
}

$headers = @{ Authorization = "Bearer $($login.token)" }
if ($DeviceId) {
  $detail = Invoke-Api "GET" "/api/devices/$DeviceId" $null $headers
  if ($detail.device.status -ne "ONLINE") {
    throw "Device $DeviceId is not ONLINE after reboot. Current status: $($detail.device.status)."
  }
  Write-Host "PASS: $ServiceName is running and device $DeviceId is ONLINE."
} else {
  Write-Host "PASS: $ServiceName is running after reboot. Check the device is ONLINE in the admin app, or rerun with -DeviceId."
}
