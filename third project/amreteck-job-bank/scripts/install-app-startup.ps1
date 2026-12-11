# Starts the Amreteck Job Bank app (http://localhost:4321) automatically, with no window, whenever you sign in to Windows.
# Usage (PowerShell):  .\scripts\install-app-startup.ps1           -> start at every sign-in
#                      .\scripts\install-app-startup.ps1 -Remove   -> stop starting it at sign-in
# Start it now without signing out:  Start-ScheduledTask -TaskName "Amreteck Job Bank App"
param([switch]$Remove)

$TaskName = "Amreteck Job Bank App"

if ($Remove) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  Write-Output "Removed '$TaskName'. Start the app by hand with: npm start"
  return
}

$Root = Split-Path -Parent $PSScriptRoot
$Node = (Get-Command node -ErrorAction Stop).Source
$Server = Join-Path $Root "src\server.js"
New-Item -ItemType Directory -Force (Join-Path $Root "logs") | Out-Null

# conhost --headless runs the app without a console window, so it cannot be closed by accident.
$Action = New-ScheduledTaskAction -Execute "conhost.exe" `
  -Argument "--headless cmd.exe /c `"`"$Node`" `"$Server`" >> `"$Root\logs\server.log`" 2>&1`"" `
  -WorkingDirectory $Root
$Trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
# No time limit: the app keeps running until you sign out or shut down.
$Settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew

Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings `
  -Description "Runs the Amreteck Job Bank app at http://localhost:4321 after you sign in to Windows." `
  -Force | Out-Null

Write-Output "'$TaskName' will start the Job Bank at every sign-in: http://localhost:4321"
Write-Output "Start it now with:  Start-ScheduledTask -TaskName '$TaskName'"
