# Copies quests edited in game from the "SB playtest" instance into this checkout.
# Type /ftbquests editing_mode in game to edit, then leave the world so it saves.
# Players never download this file.
#
#   powershell -ExecutionPolicy Bypass -File <path to this file>

param([string]$From = (Join-Path $env:APPDATA 'PrismLauncher\instances\SB playtest\minecraft\config\ftbquests\quests'))

$ErrorActionPreference = 'Stop'
$to = Join-Path $PSScriptRoot 'config\ftbquests\quests'
if (-not (Test-Path (Join-Path $From 'data.snbt'))) { throw "No quest book at $From." }

# Mirror the book, so a chapter deleted in game is deleted here too.
if (Test-Path $to) { Remove-Item $to -Recurse -Force }
$utf8 = New-Object System.Text.UTF8Encoding $false
$root = (Resolve-Path $From).ProviderPath.TrimEnd('\')
Get-ChildItem $root -Recurse -File -Filter *.snbt | ForEach-Object {
    $target = Join-Path $to $_.FullName.Substring($root.Length + 1)
    New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
    # The game writes Windows line endings and git stores Unix ones. packwiz hashes
    # must match what git stores, or players can't download the files.
    [IO.File]::WriteAllText($target, [IO.File]::ReadAllText($_.FullName).Replace("`r`n", "`n"), $utf8)
}

$packwiz = Join-Path $HOME 'bin\packwiz.exe'
if (-not (Test-Path $packwiz)) { $packwiz = (Get-Command packwiz -ErrorAction Stop).Source }
Push-Location $PSScriptRoot
try {
    & $packwiz refresh
    git status --short
}
finally { Pop-Location }
Write-Host 'Saved. Look over the changes with git diff, then commit them.'
