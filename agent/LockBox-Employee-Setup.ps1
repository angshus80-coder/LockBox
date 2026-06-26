$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$configPath = Join-Path $scriptDir "config.json"
$agentAdminScript = Join-Path $scriptDir "run-agent-admin.ps1"
$agentExe = Join-Path $scriptDir "lockbox-agent.exe"

function Show-Message($message, $title = "LockBox Setup") {
  [System.Windows.Forms.MessageBox]::Show($message, $title, [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::Information) | Out-Null
}

function Show-Error($message) {
  [System.Windows.Forms.MessageBox]::Show($message, "LockBox Setup Error", [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::Error) | Out-Null
}

function Normalize-ServerUrl($value) {
  $url = ($value | ForEach-Object { "$_".Trim() }).TrimEnd("/")
  if (-not $url) {
    throw "Server URL is required."
  }
  if ($url -notmatch "^https?://") {
    throw "Server URL must start with http:// or https://."
  }
  return $url
}

$form = New-Object System.Windows.Forms.Form
$form.Text = "LockBox Employee Device Setup"
$form.StartPosition = "CenterScreen"
$form.Size = New-Object System.Drawing.Size(560, 430)
$form.MinimumSize = New-Object System.Drawing.Size(560, 430)
$form.Font = New-Object System.Drawing.Font("Segoe UI", 10)

$title = New-Object System.Windows.Forms.Label
$title.Text = "Activate this device for LockBox"
$title.Font = New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Bold)
$title.Location = New-Object System.Drawing.Point(24, 22)
$title.Size = New-Object System.Drawing.Size(500, 34)
$form.Controls.Add($title)

$subtitle = New-Object System.Windows.Forms.Label
$subtitle.Text = "Paste the setup token your administrator gave you. LockBox will create the device configuration automatically."
$subtitle.Location = New-Object System.Drawing.Point(26, 62)
$subtitle.Size = New-Object System.Drawing.Size(492, 42)
$subtitle.ForeColor = [System.Drawing.Color]::FromArgb(80, 90, 105)
$form.Controls.Add($subtitle)

$serverLabel = New-Object System.Windows.Forms.Label
$serverLabel.Text = "Server URL"
$serverLabel.Location = New-Object System.Drawing.Point(28, 120)
$serverLabel.Size = New-Object System.Drawing.Size(490, 24)
$form.Controls.Add($serverLabel)

$serverBox = New-Object System.Windows.Forms.TextBox
$serverBox.Text = "http://localhost:3000"
$serverBox.Location = New-Object System.Drawing.Point(30, 146)
$serverBox.Size = New-Object System.Drawing.Size(486, 30)
$form.Controls.Add($serverBox)

$tokenLabel = New-Object System.Windows.Forms.Label
$tokenLabel.Text = "Employee Setup Token"
$tokenLabel.Location = New-Object System.Drawing.Point(28, 194)
$tokenLabel.Size = New-Object System.Drawing.Size(490, 24)
$form.Controls.Add($tokenLabel)

$tokenBox = New-Object System.Windows.Forms.TextBox
$tokenBox.Location = New-Object System.Drawing.Point(30, 220)
$tokenBox.Size = New-Object System.Drawing.Size(486, 30)
$tokenBox.CharacterCasing = "Upper"
$form.Controls.Add($tokenBox)

$status = New-Object System.Windows.Forms.Label
$status.Text = "Waiting for setup token."
$status.Location = New-Object System.Drawing.Point(30, 270)
$status.Size = New-Object System.Drawing.Size(486, 42)
$status.ForeColor = [System.Drawing.Color]::FromArgb(80, 90, 105)
$form.Controls.Add($status)

$activateButton = New-Object System.Windows.Forms.Button
$activateButton.Text = "Activate Device"
$activateButton.Location = New-Object System.Drawing.Point(30, 326)
$activateButton.Size = New-Object System.Drawing.Size(156, 38)
$activateButton.BackColor = [System.Drawing.Color]::FromArgb(15, 118, 110)
$activateButton.ForeColor = [System.Drawing.Color]::White
$activateButton.FlatStyle = "Flat"
$form.Controls.Add($activateButton)

$startButton = New-Object System.Windows.Forms.Button
$startButton.Text = "Start Agent as Admin"
$startButton.Location = New-Object System.Drawing.Point(200, 326)
$startButton.Size = New-Object System.Drawing.Size(172, 38)
$startButton.Enabled = (Test-Path $configPath)
$form.Controls.Add($startButton)

$closeButton = New-Object System.Windows.Forms.Button
$closeButton.Text = "Close"
$closeButton.Location = New-Object System.Drawing.Point(386, 326)
$closeButton.Size = New-Object System.Drawing.Size(130, 38)
$form.Controls.Add($closeButton)

$activateButton.Add_Click({
  try {
    $serverUrl = Normalize-ServerUrl $serverBox.Text
    $token = $tokenBox.Text.Trim()
    if (-not $token) {
      throw "Setup token is required."
    }

    $activateButton.Enabled = $false
    $status.Text = "Activating device..."
    $form.Refresh()

    $body = @{ token = $token } | ConvertTo-Json
    $response = Invoke-RestMethod -Method Post -Uri "$serverUrl/api/enrollment/claim" -ContentType "application/json" -Body $body
    if (-not $response.success -or -not $response.agentConfig) {
      throw "The server did not return a valid device configuration."
    }

    $response.agentConfig | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $configPath -Encoding UTF8
    $status.Text = "Device activated as '$($response.device.name)'. You can now start the LockBox Agent."
    $startButton.Enabled = $true
    Show-Message "Device activated successfully. You can now click Start Agent as Admin."
  } catch {
    $status.Text = "Activation failed."
    Show-Error $_.Exception.Message
  } finally {
    $activateButton.Enabled = $true
  }
})

$startButton.Add_Click({
  try {
    if (-not (Test-Path $configPath)) {
      throw "Device is not activated yet. Paste the setup token and click Activate Device first."
    }
    if (Test-Path $agentAdminScript) {
      Start-Process powershell.exe -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$agentAdminScript`"") -Verb RunAs
    } elseif (Test-Path $agentExe) {
      Start-Process -FilePath $agentExe -WorkingDirectory $scriptDir -Verb RunAs
    } else {
      throw "LockBox agent executable was not found."
    }
    Show-Message "Approve the Windows prompt. Keep the agent window open so policies can be applied."
  } catch {
    Show-Error $_.Exception.Message
  }
})

$closeButton.Add_Click({
  $form.Close()
})

[void]$form.ShowDialog()
