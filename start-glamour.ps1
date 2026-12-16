# Starts MariaDB and the Glamour Touch Node server if they are not already running.
# Called at Windows sign-in from the Startup folder. Safe to run again.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$logDir = Join-Path $root 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir 'startup.log'

function Write-Log($message) {
  "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $message" | Add-Content -Path $log -Encoding utf8
}

function Test-Port([int]$port) {
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $wait = $client.BeginConnect('127.0.0.1', $port, $null, $null)
    $ok = $wait.AsyncWaitHandle.WaitOne(700, $false) -and $client.Connected
    return [bool]$ok
  } catch {
    return $false
  } finally {
    $client.Close()
  }
}

Write-Log 'sign-in check'

if (Test-Port 3306) {
  Write-Log 'MySQL already running on port 3306'
} else {
  Write-Log 'starting MySQL'
  Start-Process -FilePath 'C:\xampp\mysql\bin\mysqld.exe' `
    -ArgumentList '--defaults-file=C:\xampp\mysql\bin\my.ini','--standalone' `
    -WindowStyle Hidden
  $ready = $false
  foreach ($i in 1..40) {
    Start-Sleep -Seconds 1
    & 'C:\xampp\mysql\bin\mysql.exe' -uroot -e 'SELECT 1' 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
  }
  Write-Log $(if ($ready) { 'MySQL is ready' } else { 'MySQL did not become ready in 40 seconds' })
}

if (Test-Port 3000) {
  Write-Log 'Node already running on port 3000'
} else {
  Write-Log 'starting Node'
  Start-Process -FilePath 'C:\Program Files\nodejs\node.exe' `
    -ArgumentList 'server.js' `
    -WorkingDirectory $root `
    -WindowStyle Hidden
  $ready = $false
  foreach ($i in 1..20) {
    Start-Sleep -Seconds 1
    if (Test-Port 3000) { $ready = $true; break }
  }
  Write-Log $(if ($ready) { 'Node is ready at http://localhost:3000' } else { 'Node did not become ready in 20 seconds' })
}
