# Jyotishi (Project Celestia) - Windows local installer
# Installs prerequisites if missing, sets up local mode (no sign-in, no database),
# builds the portal and creates a desktop shortcut "Jyotishi (Local)".
$ErrorActionPreference = "Stop"
$ProjectDir = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $ProjectDir

function Write-Step($text) { Write-Host ""; Write-Host "==> $text" -ForegroundColor Cyan }
function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
}
function Have($command) { return [bool](Get-Command $command -ErrorAction SilentlyContinue) }
function Winget-Install($id, $extra = "") {
  if (-not (Have "winget")) { throw "winget is not available. Install 'App Installer' from the Microsoft Store, then run this installer again." }
  Write-Host "Installing $id ..."
  $cmd = "winget install --id $id -e --accept-source-agreements --accept-package-agreements $extra"
  Invoke-Expression $cmd
  Refresh-Path
}

Write-Host "Jyotishi local installer" -ForegroundColor Yellow
Write-Host "Folder: $ProjectDir"

# 1. Node.js
Write-Step "Checking Node.js"
Refresh-Path
$nodeOk = $false
if (Have "node") {
  $major = [int]((node -v).TrimStart("v").Split(".")[0])
  if ($major -ge 20) { $nodeOk = $true; Write-Host "Node.js $(node -v) found." }
}
if (-not $nodeOk) { Winget-Install "OpenJS.NodeJS.LTS" }
if (-not (Have "node")) { throw "Node.js could not be installed. Install it from https://nodejs.org (LTS) and run this installer again." }

# 2. Build tools for the Swiss Ephemeris native module (Python + C++ compiler)
Write-Step "Checking build tools for Swiss Ephemeris"
# Note: "python" may be the Microsoft Store alias that does not actually run, so test it for real.
function Find-RealPython {
  $candidates = @()
  foreach ($cmd in @("py", "python", "python3")) {
    $found = Get-Command $cmd -ErrorAction SilentlyContinue
    if ($found -and $found.Source -notlike "*WindowsApps*") { $candidates += $found.Source }
  }
  $candidates += Get-ChildItem "$env:LOCALAPPDATA\Programs\Python\Python3*\python.exe", "$env:ProgramFiles\Python3*\python.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | ForEach-Object { $_.FullName }
  foreach ($exe in $candidates) {
    try {
      $version = & $exe -c "import sys; print(sys.executable if sys.version_info >= (3, 6) else '')" 2>$null
      if ($LASTEXITCODE -eq 0 -and $version) { return $version.Trim() }
    } catch { }
  }
  return $null
}
$python = Find-RealPython
if (-not $python) {
  Winget-Install "Python.Python.3.12"
  $python = Find-RealPython
}
if (-not $python) { throw "Python 3 could not be found. Install it from https://www.python.org/downloads/ (tick 'Add python.exe to PATH') and run this installer again." }
Write-Host "Python: $python"
$env:npm_config_python = $python
$env:PYTHON = $python
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
$hasVc = $false
if (Test-Path $vswhere) {
  $vc = & $vswhere -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
  if ($vc) { $hasVc = $true }
}
if (-not $hasVc) {
  Write-Host "Installing Visual Studio C++ Build Tools (about 2-3 GB, one time only) ..."
  Winget-Install "Microsoft.VisualStudio.2022.BuildTools" '--override "--quiet --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"'
}

# 3. Local-mode settings
Write-Step "Configuring local mode (no sign-in, charts saved on this computer)"
$envFile = Join-Path $ProjectDir ".env.local"
if (-not (Test-Path $envFile)) {
  "NEXT_PUBLIC_LOCAL_MODE=true`r`nNEXT_TELEMETRY_DISABLED=1`r`n" | Out-File -FilePath $envFile -Encoding ascii
} elseif (-not (Select-String -Path $envFile -Pattern "NEXT_PUBLIC_LOCAL_MODE" -Quiet)) {
  "`r`nNEXT_PUBLIC_LOCAL_MODE=true`r`n" | Out-File -FilePath $envFile -Encoding ascii -Append
}

# 4. Install packages (compiles Swiss Ephemeris)
Write-Step "Installing packages (first run takes a few minutes)"
npm install --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw "npm install failed. Check the messages above (internet connection / build tools)." }

# 5. Asteroid ephemeris files (optional)
Write-Step "Downloading asteroid ephemeris files"
npm run fetch-ephe
if ($LASTEXITCODE -ne 0) { Write-Host "Asteroid files could not be downloaded now - planets still work. Run 'npm run fetch-ephe' later." -ForegroundColor Yellow }

# 6. Build
Write-Step "Building the portal"
npm run build
if ($LASTEXITCODE -ne 0) { throw "Build failed. Check the messages above." }

# 7. Desktop shortcut
Write-Step "Creating desktop shortcut"
$desktop = [Environment]::GetFolderPath("Desktop")
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut((Join-Path $desktop "Jyotishi (Local).lnk"))
$shortcut.TargetPath = Join-Path $ProjectDir "start-windows.bat"
$shortcut.WorkingDirectory = "$ProjectDir"
$shortcut.IconLocation = "$env:SystemRoot\System32\shell32.dll,13"
$shortcut.Save()

Write-Host ""
Write-Host "Done! Double-click 'Jyotishi (Local)' on your desktop (or start-windows.bat) to open the portal." -ForegroundColor Green
