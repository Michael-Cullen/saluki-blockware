# Plays the branch this file is checked out on, before it merges.
# Serves this checkout with packwiz on localhost:8080 and launches the
# "SB playtest" Prism instance, whose pre-launch command syncs from there.
# The server stops when the game closes. Players never download this file.
#
# Run it from anywhere:
#   powershell -ExecutionPolicy Bypass -File <path to this file>

$ErrorActionPreference = 'Stop'
$port = 8080
$url = "http://localhost:$port/pack.toml"
$instance = 'SB playtest'
$repo = $PSScriptRoot

$packwiz = Join-Path $HOME 'bin\packwiz.exe'
if (-not (Test-Path $packwiz)) { $packwiz = (Get-Command packwiz -ErrorAction Stop).Source }
$prism = Join-Path $env:LOCALAPPDATA 'Programs\PrismLauncher\prismlauncher.exe'
$instanceDir = Join-Path $env:APPDATA "PrismLauncher\instances\$instance"
$config = Join-Path $instanceDir 'instance.cfg'

if (-not (Test-Path $prism)) { throw "Prism Launcher isn't at $prism." }
if (-not (Test-Path $config)) { throw "Prism has no instance named '$instance'." }
if (-not (Select-String -Path $config -SimpleMatch $url -Quiet)) {
    throw "'$instance' doesn't sync from $url. Fix its pre-launch command in Prism (Edit > Settings > Custom commands)."
}
if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
    throw "Port $port is already in use. Close the other packwiz server (or whatever is using it) and try again."
}

function Get-LaunchedJava($since) {
    # The pre-launch installer and then the game, both started by Prism.
    # Sodium rewrites the game's command line, so match on the parent instead.
    $launchers = @(Get-Process prismlauncher -ErrorAction SilentlyContinue | ForEach-Object { $_.Id })
    Get-CimInstance Win32_Process -Filter "Name='java.exe' OR Name='javaw.exe'" |
        Where-Object { $launchers -contains $_.ParentProcessId -and $_.CreationDate -ge $since }
}

$server = Start-Process $packwiz -ArgumentList 'serve', '--port', $port -WorkingDirectory $repo -PassThru -WindowStyle Hidden
try {
    $ready = $false
    foreach ($i in 1..60) {
        if ($server.HasExited) { throw "packwiz serve stopped. Run '$packwiz serve' in $repo to see why." }
        try { Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 5 | Out-Null; $ready = $true; break } catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw "packwiz serve didn't answer on $url." }

    $branch = git -C $repo rev-parse --abbrev-ref HEAD
    Write-Host "Serving $branch from $repo"
    Write-Host "Launching '$instance'. Leave this window open while you play; it closes with the game."
    $launched = Get-Date
    Start-Process $prism -ArgumentList '--launch', "`"$instance`""

    $deadline = (Get-Date).AddMinutes(15)
    while (-not (Get-LaunchedJava $launched)) {
        if ((Get-Date) -gt $deadline) { throw "The game didn't start within 15 minutes. Check Prism for an error." }
        Start-Sleep 3
    }
    # Tolerate the short gap between the pre-launch sync and the game.
    $missing = 0
    while ($missing -lt 5) {
        Start-Sleep 3
        if (Get-LaunchedJava $launched) { $missing = 0 } else { $missing++ }
    }
}
finally {
    if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force }
}
