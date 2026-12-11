# Registers a daily Windows Task Scheduler task that collects new jobs for the Amreteck Job Bank
# and then updates the live websites (npm run daily; set publish.autoDeploy to false in config.json to stop that).
# Usage (PowerShell):  .\scripts\install-schedule.ps1            -> every day at 7:00 AM
#                      .\scripts\install-schedule.ps1 -Time 6:30  -> every day at 6:30 AM
#                      .\scripts\install-schedule.ps1 -Remove     -> removes the task
param(
  [string]$Time = "7:00",
  [switch]$Remove
)

$TaskName = "Amreteck Job Bank Collector"

if ($Remove) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  Write-Output "Removed scheduled task '$TaskName'."
  return
}

$Root = Split-Path -Parent $PSScriptRoot
$Node = (Get-Command node -ErrorAction Stop).Source
$Collect = Join-Path $Root "src\daily.js"

# Run with no window (conhost --headless), so it cannot be closed by accident; output is appended to
# logs\scheduled.log as well as the daily collect log.
$Action = New-ScheduledTaskAction -Execute "conhost.exe" `
  -Argument "--headless cmd.exe /c `"`"$Node`" `"$Collect`" >> `"$Root\logs\scheduled.log`" 2>&1`"" `
  -WorkingDirectory $Root
$Trigger = New-ScheduledTaskTrigger -Daily -At $Time
# StartWhenAvailable: if the PC was off/asleep at that time, run as soon as it is back.
$Settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable `
  -ExecutionTimeLimit (New-TimeSpan -Hours 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries

Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings `
  -Description "Collects pharma / med-device CSV, CQV, validation, quality, QA, QC, engineering, PM and AI job postings into the Amreteck Job Bank, then updates the job listings on amreteck.com and aiimplementationbyamreteck.com." `
  -Force | Out-Null

Write-Output "Scheduled '$TaskName' to run daily at $Time."
Write-Output "Run it now with:  Start-ScheduledTask -TaskName '$TaskName'"
